-- 🌐 Jarvis: próximos artículos de la web y «cómo vamos en Google» (Tito, 29/11/2026: «Quiero saber en Jarvis cuáles serán los
-- próximos artículos… que me diga siempre cómo vamos en Google… conectado con Google Sheets en función de las búsquedas de la gente»).
-- web_cola: la cola de artículos (la rellena web/cola-jarvis.cjs desde el repositorio cada vez que la tarea de la web publica).
-- google_busquedas: Search Console (la manda cada día el Apps Script de la Hoja «Ferjusanz · Búsquedas en Google» con guardar_google).
-- google_maps y google_ficha: puestos en Maps (scripts/seo/pos.cjs) y reseñas de la ficha (scripts/seo/guardar-google.cjs).
-- Solo lectura para oficina y admin, a través de web_google_estado(); nadie las cambia desde la app.

create table if not exists public.web_cola (orden int primary key, codigo text, titulo text not null, busqueda text,
  fecha_prevista timestamptz, actualizado timestamptz not null default now());
create table if not exists public.google_busquedas (
  fecha date not null,          -- último día de la ventana
  dias int not null,            -- 7 o 28 días
  tipo text not null check (tipo in ('total', 'consulta', 'pagina')),
  clave text not null default '',
  clics int not null default 0, impresiones int not null default 0, ctr numeric, posicion numeric,
  cargado timestamptz not null default now(),
  primary key (fecha, dias, tipo, clave));
create table if not exists public.google_maps (fecha date not null, busqueda text not null, puesto int, de int, primero text,
  primary key (fecha, busqueda));
create table if not exists public.google_ficha (fecha date primary key, resenas int, nota numeric, sin_contestar int);
alter table public.web_cola enable row level security;
alter table public.google_busquedas enable row level security;
alter table public.google_maps enable row level security;
alter table public.google_ficha enable row level security;
-- Sin políticas: la app no las lee directamente (solo web_google_estado) ni las escribe.

-- Secreto del Apps Script (no es la clave de nadie: solo deja guardar filas de Search Console).
insert into public.jarvis_ajustes (clave, valor) values ('google_secreto', replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''))
  on conflict (clave) do nothing;

-- La llama el Apps Script (con la clave pública anon): p_filas = [{fecha, dias, tipo, clave, clics, impresiones, ctr, posicion}, …].
create or replace function public.guardar_google(p_secreto text, p_filas jsonb) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if p_secreto is null or p_secreto is distinct from (select valor from jarvis_ajustes where clave = 'google_secreto') then
    raise exception 'Secreto no válido';
  end if;
  if jsonb_typeof(p_filas) <> 'array' or jsonb_array_length(p_filas) > 5000 then raise exception 'Filas no válidas'; end if;
  insert into google_busquedas (fecha, dias, tipo, clave, clics, impresiones, ctr, posicion)
  select (f->>'fecha')::date, (f->>'dias')::int, f->>'tipo', left(coalesce(f->>'clave', ''), 300),
    coalesce((f->>'clics')::numeric, 0)::int, coalesce((f->>'impresiones')::numeric, 0)::int, (f->>'ctr')::numeric, (f->>'posicion')::numeric
  from jsonb_array_elements(p_filas) f
  on conflict (fecha, dias, tipo, clave) do update set clics = excluded.clics, impresiones = excluded.impresiones,
    ctr = excluded.ctr, posicion = excluded.posicion, cargado = now();
  get diagnostics n = row_count;
  delete from google_busquedas where fecha < current_date - 400;  -- más de un año no hace falta
  return n;
end $$;
revoke all on function public.guardar_google(text, jsonb) from public;
grant execute on function public.guardar_google(text, jsonb) to anon, authenticated;

-- Lo que Jarvis recibe siempre (app, Telegram y reunión de las 7): próximos artículos y cómo vamos en Google, solo datos guardados.
create or replace function public.web_google_estado() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare f7 date; f28 date; fm date; r jsonb;
begin
  if not exists (select 1 from perfiles where id = auth.uid() and rol in ('oficina', 'admin') and activo is not false) then
    raise exception 'Solo la oficina';
  end if;
  select max(fecha) into f7 from google_busquedas where dias = 7 and tipo = 'total';
  select max(fecha) into f28 from google_busquedas where dias = 28 and tipo = 'total';
  select max(fecha) into fm from google_maps;
  with act as (select clave, clics, impresiones, posicion from google_busquedas where fecha = f7 and dias = 7 and tipo = 'consulta'),
       ant as (select clave, clics, impresiones, posicion from google_busquedas where fecha = f7 - 7 and dias = 7 and tipo = 'consulta'),
       cmp as (select a.clave, a.impresiones, round(a.posicion, 1) puesto, round(b.posicion, 1) puesto_antes, round(b.posicion - a.posicion, 1) mejora
               from act a join ant b using (clave) where a.impresiones + b.impresiones >= 4)
  select jsonb_build_object(
    'proximos_articulos', (select coalesce(jsonb_agg(jsonb_build_object('titulo', titulo, 'busqueda', busqueda,
        'sale', to_char(fecha_prevista at time zone 'Europe/Madrid', 'DD/MM HH24:MI')) order by orden), '[]') from (select * from web_cola order by orden limit 6) c),
    'cola_actualizada', (select to_char(max(actualizado) at time zone 'Europe/Madrid', 'DD/MM HH24:MI') from web_cola),
    'articulos_en_cola', (select count(*) from web_cola),
    'search_console', case when f7 is null then to_jsonb('SIN DATOS: todavía no ha llegado nada de Search Console'::text) else jsonb_build_object(
      'datos_hasta', f7, 'cargado', (select to_char(max(cargado) at time zone 'Europe/Madrid', 'DD/MM HH24:MI') from google_busquedas where fecha = f7),
      'ultimos_7_dias', (select jsonb_build_object('clics', clics, 'impresiones', impresiones, 'puesto_medio', round(posicion, 1)) from google_busquedas where fecha = f7 and dias = 7 and tipo = 'total'),
      '7_dias_anteriores', (select jsonb_build_object('clics', clics, 'impresiones', impresiones, 'puesto_medio', round(posicion, 1)) from google_busquedas where fecha = f7 - 7 and dias = 7 and tipo = 'total'),
      'ultimos_28_dias', (select jsonb_build_object('clics', clics, 'impresiones', impresiones, 'puesto_medio', round(posicion, 1)) from google_busquedas where fecha = f28 and dias = 28 and tipo = 'total'),
      'suben', (select coalesce(jsonb_agg(c order by c.mejora desc), '[]') from (select * from cmp where mejora >= 2 order by mejora desc limit 5) c),
      'bajan', (select coalesce(jsonb_agg(c order by c.mejora), '[]') from (select * from cmp where mejora <= -2 order by mejora limit 5) c),
      'nuevas', (select coalesce(jsonb_agg(jsonb_build_object('busqueda', a.clave, 'impresiones', a.impresiones, 'puesto', round(a.posicion, 1)) order by a.impresiones desc), '[]')
          from (select * from act a where not exists (select 1 from ant b where b.clave = a.clave) order by impresiones desc limit 8) a),
      'mas_vistas_28_dias', (select coalesce(jsonb_agg(jsonb_build_object('busqueda', clave, 'clics', clics, 'impresiones', impresiones, 'puesto', round(posicion, 1)) order by impresiones desc), '[]')
          from (select * from google_busquedas where fecha = f28 and dias = 28 and tipo = 'consulta' order by impresiones desc limit 10) x),
      -- Ideas de artículo: lo que la gente busca y nos ve, pero lejos de la 1.ª página.
      'oportunidades', (select coalesce(jsonb_agg(jsonb_build_object('busqueda', clave, 'impresiones', impresiones, 'puesto', round(posicion, 1)) order by impresiones desc), '[]')
          from (select * from google_busquedas where fecha = f28 and dias = 28 and tipo = 'consulta' and posicion > 8 order by impresiones desc limit 10) x),
      'paginas_mas_vistas_28_dias', (select coalesce(jsonb_agg(jsonb_build_object('pagina', replace(clave, 'https://www.ferjusanz-frutas-verduras.es', ''), 'clics', clics, 'impresiones', impresiones) order by impresiones desc), '[]')
          from (select * from google_busquedas where fecha = f28 and dias = 28 and tipo = 'pagina' order by impresiones desc limit 5) x)) end,
    'maps', case when fm is null then to_jsonb('SIN DATOS'::text) else jsonb_build_object('fecha', fm,
      'puestos', (select jsonb_agg(jsonb_build_object('busqueda', m.busqueda, 'puesto', coalesce(m.puesto::text, 'no sale'), 'de', m.de,
          'antes', (select coalesce(p.puesto::text, 'no salía') from google_maps p where p.busqueda = m.busqueda and p.fecha < fm order by p.fecha desc limit 1)) order by m.puesto nulls last)
        from google_maps m where m.fecha = fm)) end,
    'ficha_google', (select jsonb_build_object('fecha', fecha, 'resenas', resenas, 'nota', nota, 'sin_contestar', sin_contestar,
        'resenas_antes', (select resenas from google_ficha p where p.fecha < f.fecha order by p.fecha desc limit 1)) from google_ficha f order by fecha desc limit 1)
  ) into r;
  return r;
end $$;
revoke all on function public.web_google_estado() from public, anon;
grant execute on function public.web_google_estado() to authenticated;
