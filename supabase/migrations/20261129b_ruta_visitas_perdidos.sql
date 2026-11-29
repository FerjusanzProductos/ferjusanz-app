-- 🚗 Ruta de visitas, 2.ª vuelta (Tito, 29/11/2026: «el centro no me gusta y he visto que el lunes hay mucho. Vamos a priorizar
-- clientes perdidos o sitios más cerca» · «Centro de Madrid no me refiero a por ejemplo Ponzano. Sino sitios donde solo aparcar en parking entre semana»).
--  1. Fuera el distrito Centro de Madrid (zona de bajas emisiones, solo parking): caja de Bailén/Ferraz a Prado/Recoletos y de Alberto Aguilera/Génova
--     a las Rondas. Chamberí (Ponzano), Salamanca o Retiro SÍ entran.
--  2. Lunes con menos paradas (p_paradas_lunes, 4).
--  3. Orden: interesados → clientes perdidos (compraron en 3+ meses y llevan 45+ días sin factura en Golden, igual que oficina_estado) →
--     lo más cerca de Mercamadrid.
--  4. visitas puede ser de un contacto (prospecto_id) o de un cliente (cliente_id). Del cliente no se toca su ficha: la nota queda en la visita.

alter table visitas alter column prospecto_id drop not null,
  add column if not exists cliente_id uuid references clientes(id) on delete cascade;
alter table visitas drop constraint if exists visitas_de_quien;
alter table visitas add constraint visitas_de_quien check ((prospecto_id is null) <> (cliente_id is null));
create index if not exists visitas_cliente on visitas (cliente_id);

drop function if exists ruta_en_centro(double precision, double precision);
-- Por el mapa o, si el mapa falla, por el código postal de la dirección (28004, 28005, 28012 y 28013 son del distrito Centro).
create or replace function ruta_en_centro(a double precision, o double precision, dir text default null) returns boolean language sql immutable as $$
  select (a between 40.4045 and 40.4300 and o between -3.7180 and -3.6915) or coalesce(dir, '') ~ '(^|[^0-9])280(04|05|12|13)([^0-9]|$)'
$$;

drop function if exists ruta_planificar(date, int, int, int[], double precision);
create or replace function ruta_planificar(p_desde date default null, p_dias int default 8, p_paradas int default 7,
  p_dias_semana int[] default '{1,3,4,5}', p_radio double precision default 5, p_paradas_lunes int default 4)
returns json language plpgsql security invoker set search_path = public as $$
declare
  d0 date := greatest(coalesce(p_desde, (now() at time zone 'Europe/Madrid')::date + 1), (now() at time zone 'Europe/Madrid')::date);   -- nunca días pasados
  dd date; k int := 0; vueltas int := 0; total int := 0; cupo int;
  s record; x record; plat double precision; plng double precision; t int; o int; tardes boolean;
  mlat constant double precision := 40.3706; mlng constant double precision := -3.6520;   -- Mercamadrid
  dias json[] := '{}';
begin
  if coalesce(rol_actual(), '') not in ('oficina', 'admin') then raise exception 'SIN_PERMISO'; end if;
  if p_dias_semana && array[2, 7] then raise exception 'MARTES_NO: los martes (y los domingos) no hay visitas'; end if;
  if p_dias < 1 or p_dias > 30 or p_paradas < 1 or p_paradas > 12 or p_paradas_lunes < 1 then raise exception 'DATOS_MAL'; end if;
  delete from visitas where estado = 'pendiente' and fecha >= d0;
  drop table if exists _cand; drop table if exists _dia;
  create temp table _cand on commit drop as
    with perdidos as (
      select c.id, c.lat, c.lng, concat_ws(' ', c.direccion, c.codigo_postal) dir from clientes c
      join (select max(cliente_codigo) cod from golden_facturas
            where not borrador and fecha >= current_date - interval '18 months'
            group by upper(trim(cliente_nombre))
            having count(distinct date_trunc('month', fecha)) >= 3 and max(fecha) < current_date - 45) g
        on upper(trim(c.codigo)) = upper(trim(g.cod))
      where c.lat is not null and c.lng is not null),
    todos as (
      select p.id pid, null::uuid cid, p.lat, p.lng, p.tipo, p.direccion dir, case when p.estado = 'interesado' then 1 else 3 end grupo
      from prospectos p
      where p.estado in ('interesado', 'contactado') and p.lat is not null and p.lng is not null
        and not exists (select 1 from visitas v where v.prospecto_id = p.id and (v.estado = 'pendiente' or (v.estado = 'hecha' and v.fecha > d0 - 60)))
      union all
      select null, c.id, c.lat, c.lng, 'cliente', c.dir, 2 from perdidos c
      where not exists (select 1 from visitas v where v.cliente_id = c.id and (v.estado = 'pendiente' or (v.estado = 'hecha' and v.fecha > d0 - 60))))
    select coalesce(pid, cid) id, pid, cid, lat, lng, tipo,
      row_number() over (order by grupo, ruta_km(mlat, mlng, lat, lng)) prio
    from todos where not ruta_en_centro(lat, lng, dir);
  create temp table _dia (id uuid, pid uuid, cid uuid, lat double precision, lng double precision, tipo text, hecho boolean default false) on commit drop;
  dd := d0;
  while k < p_dias and vueltas < 120 loop
    vueltas := vueltas + 1;
    if extract(isodow from dd)::int = any (p_dias_semana) then
      select * into s from _cand c order by c.prio limit 1;
      exit when not found;
      cupo := case when extract(isodow from dd) = 1 then least(p_paradas, p_paradas_lunes) else p_paradas end;
      truncate _dia;
      insert into _dia (id, pid, cid, lat, lng, tipo)
        select c.id, c.pid, c.cid, c.lat, c.lng, c.tipo from _cand c
        where ruta_km(s.lat, s.lng, c.lat, c.lng) <= p_radio
        order by c.id = s.id desc, ruta_km(s.lat, s.lng, c.lat, c.lng) limit cupo;
      -- recorrido: el más cercano cada vez; primero la mañana (colegios, escuelas, residencias) y luego hostelería y clientes
      plat := mlat; plng := mlng; t := 9 * 60; o := 0;
      for tardes in select unnest(array[false, true]) loop
        loop
          select * into x from _dia where not hecho and (tipo in ('restaurante', 'bar', 'cliente')) = tardes
            order by ruta_km(plat, plng, lat, lng) limit 1;
          exit when not found;
          t := (t + greatest(10, round(ruta_km(plat, plng, x.lat, x.lng) * 1.4 / 25 * 60)::int) + 2) / 5 * 5;   -- 25 km/h por ciudad, a 5 minutos
          if tardes and t < 10 * 60 + 30 then t := 10 * 60 + 30; end if;
          if tardes and t >= 13 * 60 and t < 16 * 60 + 30 then t := 16 * 60 + 30; end if;
          o := o + 1;
          insert into visitas (prospecto_id, cliente_id, fecha, orden, hora) values (x.pid, x.cid, dd, o, make_time(t / 60, t % 60, 0));
          update _dia set hecho = true where id = x.id;
          plat := x.lat; plng := x.lng; t := t + 20;   -- 20 minutos por visita
        end loop;
      end loop;
      delete from _cand where id in (select id from _dia);
      total := total + o; k := k + 1;
      dias := dias || json_build_object('fecha', dd, 'paradas', o);
    end if;
    dd := dd + 1;
  end loop;
  return json_build_object('desde', d0, 'visitas', total, 'dias', to_json(dias),
    'quedan_sin_planificar', (select count(*) from _cand),
    'sin_coordenadas', (select count(*) from prospectos where estado in ('interesado', 'contactado') and (lat is null or lng is null)));
end $$;

-- Igual que antes; si la visita es de un cliente, solo se apunta en la visita (su ficha no se toca).
create or replace function ruta_marcar(p_visita uuid, p_resultado text, p_nota text default null,
  p_estado_contacto text default null, p_fecha date default null, p_volver date default null)
returns json language plpgsql security invoker set search_path = public as $$
declare v visitas; p prospectos; quien text; linea text; nueva uuid; est text; nomcli text;
begin
  if coalesce(rol_actual(), '') not in ('oficina', 'admin') then raise exception 'SIN_PERMISO'; end if;
  if p_resultado not in ('hecha', 'no_estaba', 'reprogramar') then raise exception 'RESULTADO_MAL'; end if;
  if p_estado_contacto is not null and p_estado_contacto not in ('nuevo', 'contactado', 'interesado', 'cliente', 'descartado') then raise exception 'ESTADO_MAL'; end if;
  select * into v from visitas where id = p_visita and estado = 'pendiente'; if not found then raise exception 'VISITA_NO_EXISTE: ya estaba apuntada o no existe'; end if;
  if p_resultado = 'reprogramar' and p_fecha is null then raise exception 'FALTA_FECHA'; end if;
  if p_fecha is not null and extract(isodow from p_fecha) in (2, 7) then raise exception 'MARTES_NO: los martes (y los domingos) no hay visitas'; end if;
  if p_fecha < (now() at time zone 'Europe/Madrid')::date then raise exception 'FECHA_PASADA'; end if;
  select nombre into quien from perfiles where id = auth.uid();
  update visitas set estado = p_resultado, nota = nullif(trim(coalesce(p_nota, '')), ''), resultado = p_estado_contacto,
    autor = quien, updated_at = now() where id = v.id;
  if p_resultado = 'reprogramar' then
    delete from visitas where estado = 'pendiente' and id <> v.id and (prospecto_id = v.prospecto_id or cliente_id = v.cliente_id);
    insert into visitas (prospecto_id, cliente_id, fecha, orden, hora) values (v.prospecto_id, v.cliente_id, p_fecha, 99, null) returning id into nueva;
  end if;
  if v.cliente_id is not null then
    select coalesce(nombre_comercial, nombre) into nomcli from clientes where id = v.cliente_id;
    return json_build_object('ok', true, 'cliente', nomcli, 'nota', 'Apuntado en la visita (la ficha del cliente no se toca).', 'visita_nueva', nueva);
  end if;
  select * into p from prospectos where id = v.prospecto_id;
  est := coalesce(p_estado_contacto, case when p.estado = 'nuevo' and p_resultado = 'hecha' then 'contactado' end, p.estado);
  linea := '[' || to_char((now() at time zone 'Europe/Madrid')::date, 'DD/MM/YYYY') || ' · ' || coalesce(quien, 'oficina') || ' · visita] '
    || case p_resultado when 'hecha' then 'Visitado' when 'no_estaba' then 'Fui y no estaba' else 'Visita cambiada al ' || to_char(p_fecha, 'DD/MM/YYYY') end
    || coalesce(': ' || nullif(trim(coalesce(p_nota, '')), ''), '') || '.';
  update prospectos set estado = est, notas = right(concat_ws(E'\n', nullif(trim(coalesce(notas, '')), ''), linea), 4000),
    proximo_contacto = coalesce(p_volver, case when p_resultado = 'reprogramar' then p_fecha end, proximo_contacto)
    where id = p.id;
  return json_build_object('ok', true, 'contacto', p.nombre, 'estado_contacto', est, 'nota', linea, 'visita_nueva', nueva);
end $$;

-- Mover una visita pendiente (de contacto o de cliente) a otro día, o poner un contacto en un día. Va al final de ese día.
create or replace function ruta_poner(p_fecha date, p_visita uuid default null, p_prospecto uuid default null)
returns json language plpgsql security invoker set search_path = public as $$
declare n int; nom text; v visitas;
begin
  if coalesce(rol_actual(), '') not in ('oficina', 'admin') then raise exception 'SIN_PERMISO'; end if;
  if p_fecha is null or extract(isodow from p_fecha) in (2, 7) then raise exception 'MARTES_NO: los martes (y los domingos) no hay visitas'; end if;
  if p_fecha < (now() at time zone 'Europe/Madrid')::date then raise exception 'FECHA_PASADA'; end if;
  select coalesce(max(orden), 0) + 1 into n from visitas where fecha = p_fecha;
  if p_prospecto is null then
    select * into v from visitas where id = p_visita and estado = 'pendiente'; if not found then raise exception 'VISITA_NO_EXISTE'; end if;
    update visitas set fecha = p_fecha, orden = n, hora = null, updated_at = now() where id = v.id;
    select coalesce((select nombre from prospectos where id = v.prospecto_id), (select coalesce(nombre_comercial, nombre) from clientes where id = v.cliente_id)) into nom;
  else
    select nombre into nom from prospectos where id = p_prospecto; if nom is null then raise exception 'CONTACTO_NO_EXISTE'; end if;
    delete from visitas where prospecto_id = p_prospecto and estado = 'pendiente';
    insert into visitas (prospecto_id, fecha, orden) values (p_prospecto, p_fecha, n);
  end if;
  return json_build_object('ok', true, 'contacto', nom, 'fecha', p_fecha, 'orden', n);
end $$;

grant execute on function ruta_planificar(date, int, int, int[], double precision, int), ruta_en_centro(double precision, double precision, text) to authenticated;
