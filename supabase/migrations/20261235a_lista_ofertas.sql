-- Lista de ofertas Ferjusanz (Tito, 2/12/2026).
-- 1) lista_ofertas: altas desde la web («Únase…» y «Quisiera saber el precio de…»). Tito aprueba cada una en la app
--    (Comercial › ⭐ Recomendaciones). Se marca sola si ya parece cliente de Golden, para que no vea precios más bajos que los suyos.
-- 2) ajustes_privados: la clave del enlace privado /ofertas/<clave>/ pasa del KV de la web a aquí, para que la app la vea.
--    La web solo puede preguntar «¿es esta la clave?» (ofertas_clave_ok); leerla, solo oficina y admin.

create table if not exists public.ajustes_privados (clave text primary key, valor text not null, updated_at timestamptz not null default now());
alter table public.ajustes_privados enable row level security;
drop policy if exists ajustes_privados_leer on public.ajustes_privados;
create policy ajustes_privados_leer on public.ajustes_privados for select to authenticated using (rol_actual() = any (array['oficina', 'admin']));

create or replace function public.ofertas_clave_ok(p_clave text)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from public.ajustes_privados where clave = 'ofertas-clave' and length(valor) >= 16 and valor = p_clave)
$$;
revoke all on function public.ofertas_clave_ok(text) from public;
grant execute on function public.ofertas_clave_ok(text) to anon, authenticated;

create table if not exists public.lista_ofertas (
  id uuid primary key default gen_random_uuid(),
  prospecto_id uuid references public.prospectos(id) on delete set null,
  persona text, negocio text not null, email text, telefono text,
  productos jsonb not null default '[]'::jsonb, otros text,
  cliente_golden text,               -- «Nombre (código) · última factura dd/mm/aaaa» si ya parece cliente
  estado text not null default 'pendiente' check (estado in ('pendiente', 'aprobado', 'rechazado')),
  decidido_at timestamptz, created_at timestamptz not null default now());
alter table public.lista_ofertas enable row level security;
drop policy if exists lista_ofertas_leer on public.lista_ofertas;
create policy lista_ofertas_leer on public.lista_ofertas for select to authenticated using (rol_actual() = any (array['oficina', 'admin']));
drop policy if exists lista_ofertas_decidir on public.lista_ofertas;
-- Aprobar o rechazar: solo admin (Tito aprueba cada alta).
create policy lista_ofertas_decidir on public.lista_ofertas for update to authenticated using (rol_actual() = 'admin') with check (rol_actual() = 'admin');

drop function if exists public.web_lista_ofertas(text, text, text, text, boolean, jsonb, text, text);
-- p_productos: [id de producto] de «Quisiera saber el precio de…»; nombre y unidad se toman de productos.
create or replace function public.web_lista_ofertas(p_persona text, p_negocio text, p_email text, p_telefono text, p_acepta boolean,
  p_productos jsonb default '[]'::jsonb, p_otros text default null, p_trampa text default null)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare v_neg text; v_tel text; v_mail text; v_prod jsonb; v_pro uuid; v_gold text; v_hoy date := (now() at time zone 'Europe/Madrid')::date;
begin
  if coalesce(p_trampa, '') <> '' then return jsonb_build_object('ok', true); end if; -- robot: se ignora en silencio
  if p_acepta is not true then return jsonb_build_object('ok', false, 'error', 'acepta'); end if;
  v_neg := left(nullif(trim(coalesce(p_negocio, '')), ''), 100);
  if v_neg is null or length(v_neg) < 2 then return jsonb_build_object('ok', false, 'error', 'nombre'); end if;
  v_tel := regexp_replace(coalesce(p_telefono, ''), '\D', '', 'g');
  if length(v_tel) = 11 and v_tel like '34%' then v_tel := substr(v_tel, 3); end if;
  if v_tel = '' then v_tel := null; elsif v_tel !~ '^[6789][0-9]{8}$' then return jsonb_build_object('ok', false, 'error', 'telefono'); end if;
  v_mail := nullif(lower(trim(coalesce(p_email, ''))), '');
  if v_mail is not null and (length(v_mail) > 120 or v_mail !~ '^[^@\s]+@[^@\s]+\.[a-z]{2,}$') then return jsonb_build_object('ok', false, 'error', 'email'); end if;
  if v_tel is null and v_mail is null then return jsonb_build_object('ok', false, 'error', 'contacto'); end if;
  if (select count(*) from public.lista_ofertas where created_at > now() - interval '1 day') >= 40 then return jsonb_build_object('ok', false, 'error', 'muchos'); end if;
  select coalesce(jsonb_agg(jsonb_build_object('producto_id', i.id, 'nombre', trim(i.nombre), 'unidad', i.unidad_venta) order by i.nombre), '[]'::jsonb) into v_prod
    from (select distinct (e #>> '{}')::uuid id from jsonb_array_elements(case when jsonb_typeof(p_productos) = 'array' then p_productos else '[]'::jsonb end) e
           where jsonb_typeof(e) = 'string' and (e #>> '{}') ~ '^[0-9a-f-]{36}$' limit 100) x
    join public.productos i on i.activo and i.id = x.id;
  -- ¿Ya es cliente? Por móvil, correo o nombre en clientes (los de Golden); con su última factura de Golden.
  select c.nombre || coalesce(' (' || c.codigo || ')', '') || coalesce(' · última factura ' || to_char(max(g.fecha), 'DD/MM/YYYY'), '') into v_gold
    from public.clientes c left join public.golden_facturas g on g.cliente_codigo = c.codigo
   where (v_tel is not null and regexp_replace(coalesce(c.telefono, ''), '\D', '', 'g') like '%' || v_tel || '%')
      or (v_mail is not null and lower(coalesce(c.email, '')) like '%' || v_mail || '%')
      or lower(trim(c.nombre)) = lower(v_neg) or lower(trim(coalesce(c.nombre_comercial, ''))) = lower(v_neg) or exists (select 1 from unnest(c.alias) a where lower(trim(a)) = lower(v_neg))
   group by c.id, c.nombre, c.codigo order by max(g.fecha) desc nulls last limit 1;
  -- Contacto: el del mismo móvil o correo; si no, uno nuevo (solo se rellena lo vacío).
  select id into v_pro from public.prospectos
   where (v_tel is not null and regexp_replace(coalesce(telefono, ''), '\D', '', 'g') like '%' || v_tel) or (v_mail is not null and lower(email) = v_mail)
   order by created_at desc limit 1;
  if v_pro is null then
    insert into public.prospectos (nombre, tipo, telefono, email, fuente, estado, proximo_contacto)
    values (v_neg, 'otro', v_tel, v_mail, 'Web: Lista de ofertas', 'interesado', v_hoy) returning id into v_pro;
  else
    update public.prospectos set telefono = coalesce(telefono, v_tel), email = coalesce(email, v_mail),
      estado = case when estado in ('nuevo', 'contactado') then 'interesado' else estado end where id = v_pro;
  end if;
  insert into public.lista_ofertas (prospecto_id, persona, negocio, email, telefono, productos, otros, cliente_golden)
  values (v_pro, left(nullif(trim(coalesce(p_persona, '')), ''), 80), v_neg, v_mail, v_tel, v_prod, left(nullif(trim(coalesce(p_otros, '')), ''), 500), v_gold);
  insert into public.avisos (tipo, para, titulo, texto, fijado, caduca, creado_por)
  values ('aviso', 'equipo', '⭐ Alta en la Lista de ofertas: ' || v_neg,
          case when v_gold is not null then '⚠️ Parece que ya es cliente: ' || v_gold || '. ' else '' end
          || 'Apruébala o recházala en Comercial → ⭐ Recomendaciones.', true, v_hoy + 3, null);
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.web_lista_ofertas(text, text, text, text, boolean, jsonb, text, text) from public;
grant execute on function public.web_lista_ofertas(text, text, text, text, boolean, jsonb, text, text) to anon, authenticated;
