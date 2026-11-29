-- 🚗 Ruta de visitas comerciales (Tito, 29/11/2026: «una ruta de comercial para hacer visitas a los contactados.
-- Los martes no hago visitas. Que conecte con jarvis»).
-- Qué hace:
--  1. prospectos: coordenadas (lat/lng) y cuándo se buscaron (geo_buscado). Si cambia la dirección, se borran para volver a buscarlas.
--  2. Tabla visitas (una fila = una parada de un día) con RLS como prospectos (solo oficina y admin).
--     La base NO deja poner visitas en martes ni en domingo (restricción), venga de la app, de Jarvis o de donde sea.
--  3. Funciones: ruta_planificar (rehace lo pendiente), ruta_marcar (hecha / no estaba / reprogramar, y apunta en el contacto)
--     y ruta_poner (mover una visita o añadir un contacto a un día). Las usan la app y Jarvis: la regla está en un solo sitio.

alter table prospectos add column if not exists lat double precision, add column if not exists lng double precision,
  add column if not exists geo_buscado timestamptz;

create or replace function prospectos_geo_reset() returns trigger language plpgsql as $$
begin
  if (new.direccion is distinct from old.direccion or new.localidad is distinct from old.localidad)
     and new.lat is not distinct from old.lat and new.lng is not distinct from old.lng then
    new.lat := null; new.lng := null; new.geo_buscado := null;
  end if;
  return new;
end $$;
drop trigger if exists trg_prospectos_geo_reset on prospectos;
create trigger trg_prospectos_geo_reset before update on prospectos for each row execute function prospectos_geo_reset();

create table if not exists visitas (
  id uuid primary key default gen_random_uuid(),
  prospecto_id uuid not null references prospectos(id) on delete cascade,
  fecha date not null constraint visitas_ni_martes_ni_domingo check (extract(isodow from fecha) not in (2, 7)),
  orden int not null default 0,
  hora time,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'hecha', 'no_estaba', 'reprogramar')),
  nota text,
  resultado text,
  autor text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists visitas_fecha on visitas (fecha, orden);
create index if not exists visitas_prospecto on visitas (prospecto_id);
alter table visitas enable row level security;
drop policy if exists visitas_leer on visitas; drop policy if exists visitas_insertar on visitas;
drop policy if exists visitas_cambiar on visitas; drop policy if exists visitas_borrar on visitas;
create policy visitas_leer on visitas for select to authenticated using (rol_actual() = any (array['oficina', 'admin']));
create policy visitas_insertar on visitas for insert to authenticated with check (rol_actual() = any (array['oficina', 'admin']));
create policy visitas_cambiar on visitas for update to authenticated using (rol_actual() = any (array['oficina', 'admin'])) with check (rol_actual() = any (array['oficina', 'admin']));
create policy visitas_borrar on visitas for delete to authenticated using (rol_actual() = any (array['oficina', 'admin']));

-- Distancia en línea recta (km)
create or replace function ruta_km(a1 double precision, o1 double precision, a2 double precision, o2 double precision)
returns double precision language sql immutable as $$
  select 2 * 6371 * asin(sqrt(power(sin(radians(a2 - a1) / 2), 2) + cos(radians(a1)) * cos(radians(a2)) * power(sin(radians(o2 - o1) / 2), 2)))
$$;

-- Planificar: borra lo pendiente desde p_desde y lo rehace. Días de visita: p_dias_semana (1=lunes … 6=sábado; nunca 2=martes ni 7=domingo).
-- Primero «interesado», luego «contactado» por proximo_contacto (nunca antes de esa fecha). Un día = una zona (todo a ≤ p_radio km
-- de la primera parada). Orden: colegios, escuelas y residencias por la mañana; restaurantes y bares de 10:30 a 13:00 o desde las 16:30.
-- Salida desde Mercamadrid. No vuelve a meter a quien tuvo visita hecha en los últimos 60 días.
create or replace function ruta_planificar(p_desde date default null, p_dias int default 8, p_paradas int default 7,
  p_dias_semana int[] default '{1,3,4,5}', p_radio double precision default 8)
returns json language plpgsql security invoker set search_path = public as $$
declare
  d0 date := greatest(coalesce(p_desde, (now() at time zone 'Europe/Madrid')::date + 1), (now() at time zone 'Europe/Madrid')::date);   -- nunca días pasados
  dd date; k int := 0; vueltas int := 0; total int := 0;
  s record; x record; plat double precision; plng double precision; t int; o int; tardes boolean;
  mlat constant double precision := 40.3706; mlng constant double precision := -3.6520;   -- Mercamadrid
  dias json[] := '{}';
begin
  if coalesce(rol_actual(), '') not in ('oficina', 'admin') then raise exception 'SIN_PERMISO'; end if;
  if p_dias_semana && array[2, 7] then raise exception 'MARTES_NO: los martes (y los domingos) no hay visitas'; end if;
  if p_dias < 1 or p_dias > 30 or p_paradas < 1 or p_paradas > 12 then raise exception 'DATOS_MAL'; end if;
  delete from visitas where estado = 'pendiente' and fecha >= d0;
  drop table if exists _cand; drop table if exists _dia;
  create temp table _cand on commit drop as
    select p.id, p.lat, p.lng, p.tipo, p.proximo_contacto prox,
      row_number() over (order by (p.estado = 'interesado') desc, p.proximo_contacto nulls last, p.created_at) prio
    from prospectos p
    where p.estado in ('interesado', 'contactado') and p.lat is not null and p.lng is not null
      and not exists (select 1 from visitas v where v.prospecto_id = p.id
        and (v.estado = 'pendiente' or (v.estado = 'hecha' and v.fecha > d0 - 60)));
  create temp table _dia (id uuid, lat double precision, lng double precision, tipo text, hecho boolean default false) on commit drop;
  dd := d0;
  while k < p_dias and vueltas < 120 loop
    vueltas := vueltas + 1;
    if extract(isodow from dd)::int = any (p_dias_semana) then
      select * into s from _cand c where coalesce(c.prox, dd) <= dd order by c.prio limit 1;
      exit when not found and not exists (select 1 from _cand c where c.prox > dd);
      if found then
        truncate _dia;
        insert into _dia (id, lat, lng, tipo)
          select c.id, c.lat, c.lng, c.tipo from _cand c
          where coalesce(c.prox, dd) <= dd and ruta_km(s.lat, s.lng, c.lat, c.lng) <= p_radio
          order by ruta_km(s.lat, s.lng, c.lat, c.lng) limit p_paradas;
        -- recorrido: el más cercano cada vez, primero la mañana (no hostelería) y luego hostelería
        plat := mlat; plng := mlng; t := 9 * 60; o := 0;
        for tardes in select unnest(array[false, true]) loop
          loop
            select * into x from _dia where not hecho and (tipo in ('restaurante', 'bar')) = tardes
              order by ruta_km(plat, plng, lat, lng) limit 1;
            exit when not found;
            t := (t + greatest(10, round(ruta_km(plat, plng, x.lat, x.lng) * 1.4 / 25 * 60)::int) + 2) / 5 * 5;   -- 25 km/h por ciudad, a 5 minutos
            if tardes and t < 10 * 60 + 30 then t := 10 * 60 + 30; end if;
            if tardes and t >= 13 * 60 and t < 16 * 60 + 30 then t := 16 * 60 + 30; end if;
            o := o + 1;
            insert into visitas (prospecto_id, fecha, orden, hora) values (x.id, dd, o, make_time(t / 60, t % 60, 0));
            update _dia set hecho = true where id = x.id;
            plat := x.lat; plng := x.lng; t := t + 20;   -- 20 minutos por visita
          end loop;
        end loop;
        delete from _cand where id in (select id from _dia);
        total := total + o; k := k + 1;
        dias := dias || json_build_object('fecha', dd, 'paradas', o);
      end if;
    end if;
    dd := dd + 1;
  end loop;
  return json_build_object('desde', d0, 'visitas', total, 'dias', to_json(dias),
    'quedan_sin_planificar', (select count(*) from _cand),
    'sin_coordenadas', (select count(*) from prospectos where estado in ('interesado', 'contactado') and (lat is null or lng is null)));
end $$;

-- Apuntar el resultado de una visita y dejarlo en la ficha del contacto (la nota se AÑADE, nunca se borra).
-- p_resultado: hecha | no_estaba | reprogramar (con p_fecha: crea la visita nueva ese día). p_estado_contacto opcional.
-- p_volver: fecha de «volver a llamar» (opcional; en reprogramar, por defecto la nueva fecha).
create or replace function ruta_marcar(p_visita uuid, p_resultado text, p_nota text default null,
  p_estado_contacto text default null, p_fecha date default null, p_volver date default null)
returns json language plpgsql security invoker set search_path = public as $$
declare v visitas; p prospectos; quien text; linea text; nueva uuid; est text;
begin
  if coalesce(rol_actual(), '') not in ('oficina', 'admin') then raise exception 'SIN_PERMISO'; end if;
  if p_resultado not in ('hecha', 'no_estaba', 'reprogramar') then raise exception 'RESULTADO_MAL'; end if;
  if p_estado_contacto is not null and p_estado_contacto not in ('nuevo', 'contactado', 'interesado', 'cliente', 'descartado') then raise exception 'ESTADO_MAL'; end if;
  select * into v from visitas where id = p_visita and estado = 'pendiente'; if not found then raise exception 'VISITA_NO_EXISTE: ya estaba apuntada o no existe'; end if;
  select * into p from prospectos where id = v.prospecto_id;
  if p_resultado = 'reprogramar' and p_fecha is null then raise exception 'FALTA_FECHA'; end if;
  if p_fecha is not null and extract(isodow from p_fecha) in (2, 7) then raise exception 'MARTES_NO: los martes (y los domingos) no hay visitas'; end if;
  if p_fecha < (now() at time zone 'Europe/Madrid')::date then raise exception 'FECHA_PASADA'; end if;
  select nombre into quien from perfiles where id = auth.uid();
  update visitas set estado = p_resultado, nota = nullif(trim(coalesce(p_nota, '')), ''), resultado = p_estado_contacto,
    autor = quien, updated_at = now() where id = v.id;
  if p_resultado = 'reprogramar' then
    delete from visitas where prospecto_id = p.id and estado = 'pendiente' and id <> v.id;
    insert into visitas (prospecto_id, fecha, orden, hora) values (p.id, p_fecha, 99, null) returning id into nueva;
  end if;
  est := coalesce(p_estado_contacto, case when p.estado = 'nuevo' and p_resultado = 'hecha' then 'contactado' end, p.estado);
  linea := '[' || to_char((now() at time zone 'Europe/Madrid')::date, 'DD/MM/YYYY') || ' · ' || coalesce(quien, 'oficina') || ' · visita] '
    || case p_resultado when 'hecha' then 'Visitado' when 'no_estaba' then 'Fui y no estaba' else 'Visita cambiada al ' || to_char(p_fecha, 'DD/MM/YYYY') end
    || coalesce(': ' || nullif(trim(coalesce(p_nota, '')), ''), '') || '.';
  update prospectos set estado = est, notas = right(concat_ws(E'\n', nullif(trim(coalesce(notas, '')), ''), linea), 4000),
    proximo_contacto = coalesce(p_volver, case when p_resultado = 'reprogramar' then p_fecha end, proximo_contacto)
    where id = p.id;
  return json_build_object('ok', true, 'contacto', p.nombre, 'estado_contacto', est, 'nota', linea, 'visita_nueva', nueva);
end $$;

-- Mover una visita pendiente a otro día (p_visita) o poner un contacto en un día (p_prospecto). Va al final de ese día.
create or replace function ruta_poner(p_fecha date, p_visita uuid default null, p_prospecto uuid default null)
returns json language plpgsql security invoker set search_path = public as $$
declare pid uuid; n int; nom text;
begin
  if coalesce(rol_actual(), '') not in ('oficina', 'admin') then raise exception 'SIN_PERMISO'; end if;
  if p_fecha is null or extract(isodow from p_fecha) in (2, 7) then raise exception 'MARTES_NO: los martes (y los domingos) no hay visitas'; end if;
  if p_fecha < (now() at time zone 'Europe/Madrid')::date then raise exception 'FECHA_PASADA'; end if;
  pid := coalesce(p_prospecto, (select prospecto_id from visitas where id = p_visita and estado = 'pendiente'));
  if pid is null then raise exception 'VISITA_NO_EXISTE'; end if;
  select nombre into nom from prospectos where id = pid; if nom is null then raise exception 'CONTACTO_NO_EXISTE'; end if;
  select coalesce(max(orden), 0) + 1 into n from visitas where fecha = p_fecha;
  delete from visitas where prospecto_id = pid and estado = 'pendiente';
  insert into visitas (prospecto_id, fecha, orden) values (pid, p_fecha, n);
  return json_build_object('ok', true, 'contacto', nom, 'fecha', p_fecha, 'orden', n);
end $$;

grant execute on function ruta_planificar(date, int, int, int[], double precision), ruta_marcar(uuid, text, text, text, date, date),
  ruta_poner(date, uuid, uuid), ruta_km(double precision, double precision, double precision, double precision) to authenticated;
