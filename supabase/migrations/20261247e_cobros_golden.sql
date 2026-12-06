-- Apuntar en la app un cobro de facturas de Golden (Tito, 6/12/2026: «me ha pagado el Molinero en efectivo… que se anote el día de las facturas
-- pendientes que se han pagado y la forma… pagado a Tito este día en efectivo… meterlo directamente en la aplicación… por si alguien cobra algo más»).
-- Golden sigue siendo lo oficial: si la factura queda pagada del todo, va a la lista naranja de Carmen «marcar como cobradas en Golden»
-- (golden_cobros_confirmados) y en la copia de la app sale cobrada. Si es una parte, se resta de lo que debe. No cambia importes de facturas.
create table if not exists public.cobros_golden (
  id bigint generated always as identity primary key,
  codigo text not null, serie text not null, numero text not null,   -- factura de Golden (numero sin serie ni puntos, como en golden_tesoreria)
  importe numeric not null check (importe > 0),
  forma text not null check (forma in ('efectivo', 'transferencia', 'bizum', 'tarjeta', 'cheque', 'otro')),
  fecha date not null default (now() at time zone 'Europe/Madrid')::date,
  cobrado_por uuid references public.perfiles(id), apuntado_por uuid default auth.uid(),
  nota text, anulado boolean not null default false, creado timestamptz not null default now());
create index if not exists cobros_golden_fac on public.cobros_golden (serie, numero) where not anulado;
alter table public.cobros_golden enable row level security;
revoke all on public.cobros_golden from anon;
drop policy if exists leer on public.cobros_golden;
create policy leer on public.cobros_golden for select to authenticated using (rol_actual() = any (array['oficina','admin']));
grant select on public.cobros_golden to authenticated;

create or replace function public._cobrado_golden(p_serie text, p_numero text, p_codigo text)
returns numeric language sql stable security definer set search_path = public as $$
  select coalesce(sum(importe), 0) from cobros_golden where not anulado and serie = p_serie and numero = p_numero and upper(codigo) = upper(p_codigo)
    and coalesce(public.rol_actual() in ('oficina', 'admin'), auth.uid() is null);   -- otros roles: 0 (la página del cliente entra sin sesión)
$$;
revoke all on function public._cobrado_golden(text, text, text) from public, anon;
grant execute on function public._cobrado_golden(text, text, text) to authenticated;

-- p_facturas: [{"serie":"P","numero":"20636"}, …] en el orden en que se pagan. Reparte p_importe de la más antigua a la más nueva.
create or replace function public.apuntar_cobro_golden(p_codigo text, p_facturas jsonb, p_importe numeric, p_forma text, p_fecha date, p_cobrado_por uuid, p_nota text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r record; v_rest numeric := round(p_importe, 2); v_pend numeric; v_a numeric; v_out jsonb := '[]'::jsonb; v_quien text;
begin
  if rol_actual() is null or rol_actual() <> all (array['oficina', 'admin']) then raise exception 'SIN_PERMISO'; end if;
  if v_rest is null or v_rest <= 0 then raise exception 'Pon cuánto ha pagado.'; end if;
  select nombre into v_quien from perfiles where id = coalesce(p_cobrado_por, auth.uid());
  for r in select t.serie, t.numero, t.codigo, t.total, t.fecha_factura,
                  greatest(0, round(t.total - coalesce((select sum((p->>'importe')::numeric) from jsonb_array_elements(
                    case when jsonb_typeof(t.observacion_partes) = 'array' then t.observacion_partes else '[]'::jsonb end) p), 0)
                    - _cobrado_golden(t.serie, t.numero, t.codigo), 2)) pend
           from jsonb_array_elements(p_facturas) e
           join golden_tesoreria t on t.tipo = 'C' and t.estado = 'PEN' and t.serie = e->>'serie' and t.numero = e->>'numero' and upper(t.codigo) = upper(p_codigo)
           order by t.fecha_factura, t.numero
  loop
    exit when v_rest <= 0;
    v_pend := r.pend; if v_pend <= 0 then continue; end if;
    v_a := least(v_rest, v_pend);
    insert into cobros_golden (codigo, serie, numero, importe, forma, fecha, cobrado_por, nota)
    values (r.codigo, r.serie, r.numero, v_a, p_forma, coalesce(p_fecha, (now() at time zone 'Europe/Madrid')::date), coalesce(p_cobrado_por, auth.uid()), nullif(trim(p_nota), ''));
    v_rest := round(v_rest - v_a, 2);
    if v_pend - v_a <= 0.10 then   -- pagada del todo: a la lista de Carmen y cobrada en la copia de la app
      insert into golden_cobros_confirmados (serie, numero, codigo, fecha_cobro, nota, importe)
      values (r.serie, r.numero, r.codigo, coalesce(p_fecha, (now() at time zone 'Europe/Madrid')::date),
              'App: cobrado' || coalesce(' por ' || v_quien, '') || ' en ' || p_forma || ' (' || to_char(v_a, 'FM999990.00') || ' €)' || coalesce(' · ' || nullif(trim(p_nota), ''), ''), r.total)
      on conflict do nothing;
      update golden_tesoreria set estado = 'CO', fecha_cobro_pago = coalesce(p_fecha, (now() at time zone 'Europe/Madrid')::date), actualizado = now()
       where tipo = 'C' and estado = 'PEN' and serie = r.serie and numero = r.numero and upper(codigo) = upper(r.codigo);
    end if;
    v_out := v_out || jsonb_build_object('serie', r.serie, 'numero', r.numero, 'importe', v_a, 'pagada', v_pend - v_a <= 0.10);
  end loop;
  if jsonb_array_length(v_out) = 0 then raise exception 'Esas facturas ya no están pendientes.'; end if;
  if v_rest > 0.10 then raise exception 'Sobran % € sobre lo que deben esas facturas: marca más facturas o pon menos importe.', to_char(v_rest, 'FM999990.00'); end if;
  return jsonb_build_object('ok', true, 'facturas', v_out);
end $$;
revoke all on function public.apuntar_cobro_golden(text, jsonb, numeric, text, date, uuid, text) from public, anon;
grant execute on function public.apuntar_cobro_golden(text, jsonb, numeric, text, date, uuid, text) to authenticated;

-- Deshacer un cobro mal apuntado: se marca anulado (queda el rastro), y la factura vuelve a pendiente si se había dado por pagada
create or replace function public.anular_cobro_golden(p_id bigint)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r cobros_golden;
begin
  if rol_actual() is null or rol_actual() <> all (array['oficina', 'admin']) then raise exception 'SIN_PERMISO'; end if;
  update cobros_golden set anulado = true where id = p_id and not anulado returning * into r;
  if r.id is null then return jsonb_build_object('ok', false); end if;
  if exists (select 1 from golden_cobros_confirmados c where c.serie = r.serie and c.numero = r.numero and upper(c.codigo) = upper(r.codigo) and c.nota like 'App: cobrado%') then
    delete from golden_cobros_confirmados c where c.serie = r.serie and c.numero = r.numero and upper(c.codigo) = upper(r.codigo) and c.nota like 'App: cobrado%';
    update golden_tesoreria set estado = 'PEN', fecha_cobro_pago = null, actualizado = now()
     where tipo = 'C' and estado = 'CO' and serie = r.serie and numero = r.numero and upper(codigo) = upper(r.codigo);
  end if;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.anular_cobro_golden(bigint) from public, anon;
grant execute on function public.anular_cobro_golden(bigint) to authenticated;

-- Lo que debe y su página restan lo cobrado en la app (cobros_recordar y portal_facturas, iguales a 20261247a/c más eso)
drop function if exists public.cobros_recordar(date);
create or replace function public.cobros_recordar(p_dia date default (now() at time zone 'Europe/Madrid')::date)
returns table(codigo text, cliente_id uuid, nombre_comercial text, nombre_fiscal text, telefono text,
  debe numeric, vencido numeric, n_facturas int, mas_antigua date,
  frec text, dia int, origen text, vence date, avisar_desde date, proximo_aviso date, toca_hoy boolean, atrasado boolean,
  pago_banco date, pago_banco_importe numeric, pago_sin_confirmar date, ultimo_pago date, ultimo_aviso date, facturas jsonb)
language sql stable security invoker set search_path = public as $$
with pen as (
  select upper(t.codigo) k, t.codigo, t.nombre, t.serie, t.numero, t.fecha_factura, t.vencimiento, t.total,
         greatest(0, round(t.total - coalesce((select sum((p->>'importe')::numeric) from jsonb_array_elements(
           case when jsonb_typeof(t.observacion_partes) = 'array' then t.observacion_partes else '[]'::jsonb end) p), 0)
           - public._cobrado_golden(t.serie, t.numero, t.codigo), 2)) pend
  from golden_tesoreria t
  where t.tipo = 'C' and t.estado = 'PEN'
    and not exists (select 1 from golden_cobros_confirmados c where c.serie = t.serie and c.numero = t.numero and upper(c.codigo) = upper(t.codigo))
), g as (
  select k, min(codigo) codigo, min(nombre) nombre, sum(pend) debe, count(*)::int n, min(coalesce(fecha_factura, vencimiento)) antigua,
         jsonb_agg(jsonb_build_object('serie', serie, 'numero', numero, 'fecha', coalesce(fecha_factura, vencimiento), 'total', total, 'pend', pend)
                   order by coalesce(fecha_factura, vencimiento), numero) facturas
  from pen where pend > 0.009 group by k
), c as (
  select g.*, cl.id cid, cl.nombre_comercial, cl.nombre cl_nombre, cl.telefono, cl.pago_frecuencia, cl.pago_dia,
         b.pagos, b.cada_dias, b.dia_mes, b.ultimo
  from g left join lateral (select * from clientes x where upper(x.codigo) = g.k order by x.activo desc limit 1) cl on true
  left join v_banco_pagos_cliente b on b.cliente_id = cl.id
), f as (
  select c.*,
    case when pago_frecuencia is not null then pago_frecuencia
         when pagos >= 3 and cada_dias <= 10 then 'semanal' when pagos >= 3 and cada_dias <= 20 then 'quincenal' else 'mensual' end fr,
    case when pago_frecuencia is not null then pago_dia::int when pagos >= 3 and cada_dias between 21 and 45 then dia_mes end di,
    case when pago_frecuencia is not null then 'ficha' when pagos >= 3 and cada_dias <= 45 then 'banco' else 'supuesto' end ori
  from c
), v as (
  select f.*, fecha_pago_prevista(antigua, fr, di) ve,
    (select sum((e->>'pend')::numeric) from jsonb_array_elements(f.facturas) e where fecha_pago_prevista((e->>'fecha')::date, f.fr, f.di) < p_dia) venc,
    (select max(a.fecha) from cobro_avisos a where upper(a.codigo) = f.k) av
  from f
), w as (
  select v.*, ultimo_dia_pago(case when ori = 'supuesto' then p_dia - 7 else p_dia end, ve, fr, di) desde,  -- sin costumbre conocida: una semana de margen
    (select max(m.fecha) from banco_movimientos m where m.cliente_id = v.cid and m.tipo = 'entrada' and m.estado = 'confirmado'
       and m.fecha between greatest(antigua, p_dia - 10) and p_dia) pb,
    (select max(m.fecha) from banco_movimientos m where m.cliente_id = v.cid and m.tipo = 'entrada' and m.estado <> 'confirmado'
       and m.fecha between greatest(antigua, p_dia - 10) and p_dia) psc
  from v
), r as (
  select w.*, (desde is not null and pb is null and (av is null or av < desde)) toca from w
)
select r.codigo, r.cid, r.nombre_comercial, coalesce(r.cl_nombre, r.nombre), r.telefono,
       round(r.debe, 2), round(coalesce(r.venc, 0), 2), r.n, r.antigua,
       r.fr, r.di, r.ori, r.ve, case when r.toca then r.desde end,
       case when r.toca then p_dia when r.ori = 'supuesto' then proximo_dia_pago(greatest(r.ve, p_dia - 6), r.ve, r.fr, r.di) + 7
            else proximo_dia_pago(greatest(r.ve, p_dia + 1), r.ve, r.fr, r.di) end,
       r.toca, r.ve < p_dia,
       r.pb, (select sum(m.importe) from banco_movimientos m where m.cliente_id = r.cid and m.tipo = 'entrada' and m.estado = 'confirmado' and m.fecha = r.pb),
       r.psc, r.ultimo, r.av, r.facturas
from r order by r.toca desc, r.debe desc;
$$;
grant execute on function public.cobros_recordar(date) to authenticated;

create or replace function public.portal_facturas(p_token text)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare v_cod text := public._portal_codigo(p_token); v_desde date := (now() at time zone 'Europe/Madrid')::date - 400; r jsonb;
begin
  if v_cod is null then return jsonb_build_object('ok', false); end if;
  with t as (
    select t.serie, t.numero, t.estado, t.fecha_cobro_pago, t.vencimiento,
           greatest(0, round(t.total - coalesce((select sum((p->>'importe')::numeric) from jsonb_array_elements(
             case when jsonb_typeof(t.observacion_partes) = 'array' then t.observacion_partes else '[]'::jsonb end) p), 0)
           - public._cobrado_golden(t.serie, t.numero, t.codigo), 2)) pend,
           exists (select 1 from golden_cobros_confirmados c where c.serie = t.serie and c.numero = t.numero and upper(c.codigo) = upper(t.codigo)) conf
    from golden_tesoreria t where t.tipo = 'C' and upper(t.codigo) = upper(v_cod)
  ), f as (
    select f.numero, f.serie, f.fecha, f.base, f.total, t.estado, t.fecha_cobro_pago, t.pend, t.conf,
           (select string_agg(distinct substring(l.albaran from 'Alb\. ([A-Z0-9]+/[0-9]+)'), ', ') from golden_lineas l where l.factura_numero = f.numero and l.albaran is not null) albaranes
    from golden_facturas f
    left join t on t.serie = f.serie and t.numero = regexp_replace(split_part(f.numero, '/', 2), '\D', '', 'g')
    where upper(f.cliente_codigo) = upper(v_cod) and not f.borrador and f.fecha >= v_desde
  )
  select jsonb_build_object('ok', true,
    'iban', (select iban from empresa limit 1), 'nif_empresa', (select nif from empresa limit 1),
    'debe', coalesce((select sum(pend) from t where estado = 'PEN' and not conf), 0),   -- todo lo pendiente, sea de la fecha que sea
    'facturas', coalesce((select jsonb_agg(jsonb_build_object('numero', numero, 'fecha', fecha, 'base', base, 'total', total,
        'estado', case when estado = 'PEN' and not conf and pend > 0.009 then 'pendiente' when estado = 'AN' then 'anulada' when estado is null then 'sin dato' else 'pagada' end,
        'pend', case when estado = 'PEN' and not conf then pend end, 'pagada_el', case when estado = 'CO' then fecha_cobro_pago end, 'albaranes', albaranes,
        'cobros', (select jsonb_agg(jsonb_build_object('fecha', g.fecha, 'forma', g.forma, 'importe', g.importe) order by g.fecha) from cobros_golden g
                   where not g.anulado and g.serie = f.serie and g.numero = regexp_replace(split_part(f.numero, '/', 2), '\D', '', 'g') and upper(g.codigo) = upper(v_cod)))
        order by fecha desc, numero desc) from f), '[]'::jsonb),
    'albaranes', coalesce((select jsonb_agg(jsonb_build_object('numero', a.serie || '/' || a.numero, 'fecha', a.fecha, 'total', a.total) order by a.fecha desc)
        from golden_albaranes a where upper(a.cliente_codigo) = upper(v_cod) and not a.facturado and a.total <> 0), '[]'::jsonb))
  into r;
  return r;
end $$;
revoke all on function public.portal_facturas(text) from public;
grant execute on function public.portal_facturas(text) to anon, authenticated;
