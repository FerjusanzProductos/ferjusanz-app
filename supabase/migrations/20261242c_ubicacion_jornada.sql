-- Ubicación del equipo durante la jornada (Tito, 3/12/2026: «Ya he avisado a los trabajadores. Quiero ver en todo momento por dónde van.
-- Y mi padre y Juli también lo pueden ver. Solo nosotros 3. Esto incluye a Carmen para saber a la hora que entra a la oficina. Ya lo sabe»).
-- comparte_ubicacion: su móvil manda la posición mientras tiene la app abierta en horario de trabajo (Cristian, Dani, Carmen).
-- ve_ubicaciones: solo Tito, su padre y Julián.
-- Se guarda la última posición y la primera del día (hora y sitio), nada más.

alter table public.perfiles add column if not exists comparte_ubicacion boolean not null default false;
alter table public.perfiles add column if not exists ve_ubicaciones boolean not null default false;
update public.perfiles set comparte_ubicacion = true where nombre in ('Cristian Ferjusanz', 'Daniel Ferjusanz', 'Carmen Segura');
update public.perfiles set ve_ubicaciones = true where nombre in ('Fernando Sanz (hijo)', 'Fernando Sanz Boss', 'Julián Sanz');

alter table public.posicion_furgoneta add column if not exists dia date;
alter table public.posicion_furgoneta add column if not exists primera_en timestamptz;
alter table public.posicion_furgoneta add column if not exists primera_lat double precision;
alter table public.posicion_furgoneta add column if not exists primera_lng double precision;

create or replace function public.ve_ubicaciones() returns boolean language sql stable security definer set search_path to 'public' as $$
  select coalesce((select ve_ubicaciones from public.perfiles where id = auth.uid() and activo), false) $$;
revoke all on function public.ve_ubicaciones() from public, anon;
grant execute on function public.ve_ubicaciones() to authenticated;

drop policy if exists leer on public.posicion_furgoneta;
create policy leer on public.posicion_furgoneta for select using (public.ve_ubicaciones());

create or replace function public.guardar_posicion(p_lat double precision, p_lng double precision, p_precision integer)
returns void language plpgsql security definer set search_path to 'public' as $$
declare v_dia date := (now() at time zone 'Europe/Madrid')::date;
begin
  if public.rol_actual() is null then raise exception 'SIN_PERMISO'; end if;
  if p_lat is null then   -- deja de compartir: se quita la última, se queda la primera del día
    update public.posicion_furgoneta set en = now() - interval '1 day' where repartidor_id = auth.uid(); return; end if;
  if p_lat not between -90 and 90 or p_lng not between -180 and 180 then raise exception 'UBICACION_NO_VALIDA'; end if;
  insert into public.posicion_furgoneta (repartidor_id, lat, lng, precision_m, en, dia, primera_en, primera_lat, primera_lng)
  values (auth.uid(), p_lat, p_lng, p_precision, now(), v_dia, now(), p_lat, p_lng)
  on conflict (repartidor_id) do update set lat = excluded.lat, lng = excluded.lng, precision_m = excluded.precision_m, en = excluded.en, dia = excluded.dia,
    primera_en = case when posicion_furgoneta.dia is distinct from excluded.dia then excluded.en else posicion_furgoneta.primera_en end,
    primera_lat = case when posicion_furgoneta.dia is distinct from excluded.dia then excluded.lat else posicion_furgoneta.primera_lat end,
    primera_lng = case when posicion_furgoneta.dia is distinct from excluded.dia then excluded.lng else posicion_furgoneta.primera_lng end;
end $$;

create or replace function public.posiciones_furgonetas()
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare v jsonb; v_dia date := (now() at time zone 'Europe/Madrid')::date;
begin
  if not public.ve_ubicaciones() then raise exception 'SIN_PERMISO'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('repartidor_id', f.repartidor_id, 'repartidor', p.nombre, 'lat', f.lat, 'lng', f.lng, 'precision', f.precision_m,
           'en', f.en, 'activa', f.en > now() - interval '15 minutes', 'primera_en', f.primera_en, 'primera_lat', f.primera_lat, 'primera_lng', f.primera_lng) order by p.nombre), '[]'::jsonb)
    into v from public.posicion_furgoneta f join public.perfiles p on p.id = f.repartidor_id where f.dia = v_dia;
  return v;
end $$;
