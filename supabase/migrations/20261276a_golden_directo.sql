-- Golden → app en 1 minuto (Tito, 30/12/2026: «que en el momento en el que lo está poniendo se ponga»).
-- Un programa del ordenador de la oficina (scripts/golden/directo.ps1) manda aquí los albaranes SIN facturar nuevos o cambiados.
-- Los ya facturados los sigue poniendo la carga diaria, junto con su factura, para que nunca falte ni se cuente dos veces.
create table if not exists public.golden_directo (
  id int primary key default 1 check (id = 1),
  codigo_hash text, codigo_caduca timestamptz,   -- código de un solo uso para instalar
  clave_hash text,                               -- clave que se inventa el propio ordenador
  ultimo timestamptz, ultimo_cambio timestamptz);
alter table public.golden_directo enable row level security;   -- sin políticas: solo las funciones de abajo
revoke all on public.golden_directo from anon, authenticated;
insert into public.golden_directo (id) values (1) on conflict do nothing;

create or replace function public.golden_directo_alta(p_codigo text, p_clave text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
begin
  if length(coalesce(p_clave, '')) < 32 then return false; end if;
  update golden_directo set clave_hash = encode(digest(p_clave, 'sha256'), 'hex'), codigo_hash = null, codigo_caduca = null
   where codigo_hash = encode(digest(p_codigo, 'sha256'), 'hex') and codigo_caduca > now();
  return found;
end $$;

-- p_albaranes: [{contador, serie, numero, fecha, cliente, fiscal, comercial, base, total, pago, a_cuenta, obs, lineas: [...]}]
-- p_vivos: contadores de TODOS los albaranes que Golden tiene desde p_desde (null = no quitar nada)
create or replace function public.golden_directo(p_clave text, p_albaranes jsonb default '[]', p_vivos bigint[] default null, p_desde date default null) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare a jsonb; v golden_albaranes; n int := 0; q int := 0;
begin
  perform 1 from golden_directo where clave_hash = encode(digest(p_clave, 'sha256'), 'hex') for update;
  if not found then raise exception 'clave no válida' using errcode = '28000'; end if;
  for a in select * from jsonb_array_elements(coalesce(p_albaranes, '[]')) loop
    continue when upper(a->>'cliente') like 'NULA%';
    select * into v from golden_albaranes where contador = (a->>'contador')::int;
    if found then
      continue when v.facturado or v.serie = 'W';
      -- año nuevo en Golden: si reutiliza contadores, no pisar los de antes
      continue when abs(v.fecha - (a->>'fecha')::date) > 60;
      delete from golden_albaran_lineas where serie = v.serie and numero = v.numero;
    end if;
    delete from golden_albaran_lineas where serie = a->>'serie' and numero = a->>'numero';
    insert into golden_albaranes (contador, serie, numero, fecha, cliente_codigo, nombre_fiscal, nombre_comercial, base, total, forma_pago, facturado, a_cuenta, observaciones)
    values ((a->>'contador')::int, a->>'serie', a->>'numero', (a->>'fecha')::date, a->>'cliente', btrim(a->>'fiscal', E' \t\r\n'), nullif(btrim(a->>'comercial', E' \t\r\n'), ''),
            (a->>'base')::numeric, (a->>'total')::numeric, nullif(a->>'pago', ''), false, nullif((a->>'a_cuenta')::numeric, 0), nullif(btrim(a->>'obs', E' \t\r\n'), ''))
    on conflict (contador) do update set serie = excluded.serie, numero = excluded.numero, fecha = excluded.fecha, cliente_codigo = excluded.cliente_codigo,
      nombre_fiscal = excluded.nombre_fiscal, nombre_comercial = excluded.nombre_comercial, base = excluded.base, total = excluded.total,
      forma_pago = excluded.forma_pago, a_cuenta = excluded.a_cuenta, observaciones = excluded.observaciones, actualizado = now();
    insert into golden_albaran_lineas (contador, serie, numero, orden, producto_codigo, descripcion, cantidad, precio, iva, importe, neto)
    select l.contador, a->>'serie', a->>'numero', l.orden, nullif(l.producto, ''), btrim(l.descripcion, E' \t\r\n'), l.cantidad, l.precio, l.iva, round(l.neto * (1 + l.iva / 100), 2), l.neto
      from jsonb_to_recordset(coalesce(a->'lineas', '[]')) as l(contador bigint, orden int, producto text, descripcion text, cantidad numeric, precio numeric, iva numeric, neto numeric)
    on conflict (contador) do nothing;
    n := n + 1;
  end loop;
  if p_desde > current_date - 60 and cardinality(p_vivos) > 0 then
    select count(*) into q from golden_albaranes where not facturado and serie <> 'W' and fecha >= p_desde and contador <> all (p_vivos);
    if q between 1 and 20 then   -- más de 20 de golpe no es normal: no se toca (lo mira la carga diaria)
      delete from golden_albaran_lineas l using golden_albaranes g where l.serie = g.serie and l.numero = g.numero
         and not g.facturado and g.serie <> 'W' and g.fecha >= p_desde and g.contador <> all (p_vivos);
      delete from golden_albaranes where not facturado and serie <> 'W' and fecha >= p_desde and contador <> all (p_vivos);
    end if;
  end if;
  update golden_directo set ultimo = now(), ultimo_cambio = case when n + q > 0 then now() else ultimo_cambio end where id = 1;
  return jsonb_build_object('puestos', n, 'de_menos', q);
end $$;
revoke all on function public.golden_directo_alta(text, text), public.golden_directo(text, jsonb, bigint[], date) from public;
grant execute on function public.golden_directo_alta(text, text), public.golden_directo(text, jsonb, bigint[], date) to anon;
