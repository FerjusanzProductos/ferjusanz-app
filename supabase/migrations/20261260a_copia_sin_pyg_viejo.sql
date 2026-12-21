-- Copia nocturna: desde el 15/12/2026 daba «Exceeded maximum execution time» (Google corta a los 6 min;
-- la del 14/12 ya tardó 5 min 44 s). panel_pyg guarda cada día la página, el PDF y el Excel de la
-- Cuenta de resultados (~1,3 MB/día, 28 MB). Son copias que se rehacen con los datos: en la copia va
-- entera solo la fila más reciente (la que usa la app); las demás, sin html/pdf/xlsx. No se borra nada.
CREATE OR REPLACE FUNCTION public.copia_pagina(p_clave text, p_tabla text, p_desde integer, p_limite integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare r jsonb; v_orden text; v_fila text := 'to_jsonb(t)';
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
  select string_agg(quote_ident(a.attname), ', ' order by array_position(i.indkey::int2[], a.attnum))
    into v_orden
  from pg_index i
  join pg_attribute a on a.attrelid = i.indrelid and a.attnum = any(i.indkey::int2[])
  where i.indrelid = format('public.%I', p_tabla)::regclass and i.indisprimary;
  execute format(
    'select coalesce(jsonb_agg(%s), ''[]''::jsonb) from (select * from public.%I order by %s offset %s limit %s) t',
    v_fila, p_tabla, coalesce(v_orden, '1, ctid'),
    greatest(coalesce(p_desde, 0), 0), least(greatest(coalesce(p_limite, 1000), 1), 2000))
  into r;
  return r;
end $function$;
