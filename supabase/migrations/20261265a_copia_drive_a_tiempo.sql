-- Copia nocturna a Google Drive (26/12/2026, Tito: «Arreglar la copia»). Dos fallos:
-- 1) «statement timeout» en documentos_empresa e historial: el script entra como anon, con tope de 3 s por consulta.
--    PostgREST aplica el statement_timeout de la función a toda la llamada, así que basta con ponerlo aquí.
-- 2) «Exceeded maximum execution time» (Google corta a los 6 min): se quitan llamadas.
--    · copia_tablas ya no da las tablas vacías (cada una costaba ~1,7 s para guardar un archivo vacío).
--    · historial: solo los últimos 14 días. El historial entero va cada noche en la copia de GitLab (90 días).
-- No se borra nada de la base.
CREATE OR REPLACE FUNCTION public.copia_tablas(p_clave text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
 SET statement_timeout TO '30s'
AS $function$
declare r jsonb := '[]'::jsonb; v_tabla text; v_hay boolean;
begin
  if not public.copia_ok(p_clave) then raise exception 'clave incorrecta'; end if;
  for v_tabla in
    select t.table_name from information_schema.tables t
    where t.table_schema = 'public' and t.table_type = 'BASE TABLE' and t.table_name <> 'copia_config'
    order by t.table_name
  loop
    execute format('select exists (select 1 from public.%I)', v_tabla) into v_hay;
    if v_hay then r := r || to_jsonb(v_tabla); end if;
  end loop;
  return r;
end $function$;

-- El filtro de historial tiene que ser el mismo en copia_conteo y en copia_pagina.
CREATE OR REPLACE FUNCTION public.copia_conteo(p_clave text, p_tabla text)
 RETURNS bigint
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
 SET statement_timeout TO '30s'
AS $function$
declare n bigint; v_donde text := '';
begin
  if not public.copia_ok(p_clave) then raise exception 'clave incorrecta'; end if;
  if p_tabla = 'copia_config' or not exists (
     select 1 from information_schema.tables
     where table_schema = 'public' and table_type = 'BASE TABLE' and table_name = p_tabla) then
    raise exception 'tabla no permitida';
  end if;
  if p_tabla = 'historial' then v_donde := 'where fecha >= current_date - 14'; end if;
  execute format('select count(*) from public.%I %s', p_tabla, v_donde) into n;
  return n;
end $function$;

CREATE OR REPLACE FUNCTION public.copia_pagina(p_clave text, p_tabla text, p_desde integer, p_limite integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
 SET statement_timeout TO '30s'
AS $function$
declare r jsonb; v_orden text; v_fila text := 'to_jsonb(t)'; v_donde text := '';
begin
  if not public.copia_ok(p_clave) then raise exception 'clave incorrecta'; end if;
  if p_tabla = 'copia_config' or not exists (
     select 1 from information_schema.tables
     where table_schema = 'public' and table_type = 'BASE TABLE' and table_name = p_tabla) then
    raise exception 'tabla no permitida';
  end if;
  if p_tabla = 'panel_pyg' then
    v_fila := 'case when t.fecha = (select max(fecha) from public.panel_pyg) then to_jsonb(t) '
           || 'else to_jsonb(t) - ''html'' - ''pdf'' - ''xlsx'' end';
  end if;
  if p_tabla = 'historial' then v_donde := 'where fecha >= current_date - 14'; end if;
  select string_agg(quote_ident(a.attname), ', ' order by array_position(i.indkey::int2[], a.attnum))
    into v_orden
  from pg_index i
  join pg_attribute a on a.attrelid = i.indrelid and a.attnum = any(i.indkey::int2[])
  where i.indrelid = format('public.%I', p_tabla)::regclass and i.indisprimary;
  execute format(
    'select coalesce(jsonb_agg(%s), ''[]''::jsonb) from (select * from public.%I %s order by %s offset %s limit %s) t',
    v_fila, p_tabla, v_donde, coalesce(v_orden, '1, ctid'),
    greatest(coalesce(p_desde, 0), 0), least(greatest(coalesce(p_limite, 1000), 1), 2000))
  into r;
  return r;
end $function$;

notify pgrst, 'reload schema';
