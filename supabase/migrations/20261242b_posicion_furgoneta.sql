-- Mapa en directo de la furgoneta (Tito, 3/12/2026: «Hazlo ahora», tras «que los clientes puedan ver por dónde va su pedido, como Amazon»).
-- Solo se guarda la ÚLTIMA posición de cada repartidor (nada de recorridos ni historial) y solo mientras está en el Modo reparto
-- con entregas pendientes; al terminar o fichar la salida se borra.
-- El cliente solo la ve cuando su pedido está «En camino» y la posición tiene menos de 15 minutos.

create table if not exists public.posicion_furgoneta (
  repartidor_id uuid primary key references public.perfiles(id) on delete cascade,
  lat double precision not null, lng double precision not null, precision_m integer, en timestamptz not null default now());
alter table public.posicion_furgoneta enable row level security;
drop policy if exists leer on public.posicion_furgoneta;
create policy leer on public.posicion_furgoneta for select using (public.rol_actual() is not null);

-- p_lat null = dejar de compartir (borra la posición)
create or replace function public.guardar_posicion(p_lat double precision, p_lng double precision, p_precision integer)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if public.rol_actual() is null then raise exception 'SIN_PERMISO'; end if;
  if p_lat is null then delete from public.posicion_furgoneta where repartidor_id = auth.uid(); return; end if;
  if p_lat not between -90 and 90 or p_lng not between -180 and 180 then raise exception 'UBICACION_NO_VALIDA'; end if;
  insert into public.posicion_furgoneta (repartidor_id, lat, lng, precision_m, en) values (auth.uid(), p_lat, p_lng, p_precision, now())
  on conflict (repartidor_id) do update set lat = excluded.lat, lng = excluded.lng, precision_m = excluded.precision_m, en = excluded.en;
end $$;
revoke all on function public.guardar_posicion(double precision, double precision, integer) from public, anon;
grant execute on function public.guardar_posicion(double precision, double precision, integer) to authenticated;

-- Para el equipo: dónde está cada furgoneta (con su nombre y hace cuánto).
create or replace function public.posiciones_furgonetas()
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare v jsonb;
begin
  if public.rol_actual() is null then raise exception 'SIN_PERMISO'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('repartidor_id', f.repartidor_id, 'repartidor', p.nombre, 'lat', f.lat, 'lng', f.lng, 'precision', f.precision_m, 'en', f.en) order by p.nombre), '[]'::jsonb)
    into v from public.posicion_furgoneta f join public.perfiles p on p.id = f.repartidor_id where f.en > now() - interval '12 hours';
  return v;
end $$;
revoke all on function public.posiciones_furgonetas() from public, anon;
grant execute on function public.posiciones_furgonetas() to authenticated;

-- El cliente: «Así va tu pedido» lleva la furgoneta solo si está en camino hacia él y la posición es reciente.
create or replace function public.portal_seguimiento(p_token text)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare v_cli uuid; v_hoy date := (now() at time zone 'Europe/Madrid')::date; v_dia date; v jsonb;
begin
  if p_token is null or length(p_token) <> 32 then return jsonb_build_object('ok', false); end if;
  select cliente_id into v_cli from public.cliente_enlaces where token = p_token;
  if v_cli is null then return jsonb_build_object('ok', false); end if;
  select min(fecha_entrega) into v_dia from public.pedidos
   where cliente_id = v_cli and fecha_entrega >= v_hoy and estado not in ('anulado', 'previsto') and not coalesce(archivado, false);
  if v_dia is null then return jsonb_build_object('ok', true, 'pedidos', '[]'::jsonb); end if;
  select coalesce(jsonb_agg(s || coalesce((select jsonb_build_object('furgoneta', jsonb_build_object('lat', round(f.lat::numeric, 4), 'lng', round(f.lng::numeric, 4), 'en', f.en))
                                            from public.posicion_furgoneta f
                                           where (s->>'paso')::int = 5 and f.repartidor_id = p.repartidor_id and f.en > now() - interval '15 minutes'), '{}'::jsonb)
                    order by p.created_at), '[]'::jsonb)
    into v from public.pedidos p cross join lateral (select public._seguimiento_pedido(p.id) s) x
   where p.cliente_id = v_cli and p.fecha_entrega = v_dia and p.estado not in ('anulado', 'previsto') and not coalesce(p.archivado, false);
  return jsonb_build_object('ok', true, 'pedidos', v);
end $$;
revoke all on function public.portal_seguimiento(text) from public;
grant execute on function public.portal_seguimiento(text) to anon, authenticated;
