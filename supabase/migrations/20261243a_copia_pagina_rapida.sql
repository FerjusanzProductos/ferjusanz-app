-- Copia nocturna: «historial» daba «statement timeout» (03/12/2026).
-- Ordenar por «1, ctid» obligaba a leer la tabla entera en cada página (1,1 s en historial).
-- Ahora ordena por la clave primaria (va por índice, 37 ms); si la tabla no tiene, como antes.
CREATE OR REPLACE FUNCTION public.copia_pagina(p_clave text, p_tabla text, p_desde integer, p_limite integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare r jsonb; v_orden text;
begin
  if not public.copia_ok(p_clave) then raise exception 'clave incorrecta'; end if;
  if p_tabla = 'copia_config' or not exists (
     select 1 from information_schema.tables
     where table_schema = 'public' and table_type = 'BASE TABLE' and table_name = p_tabla) then
    raise exception 'tabla no permitida';
  end if;
  select string_agg(quote_ident(a.attname), ', ' order by array_position(i.indkey::int2[], a.attnum))
    into v_orden
  from pg_index i
  join pg_attribute a on a.attrelid = i.indrelid and a.attnum = any(i.indkey::int2[])
  where i.indrelid = format('public.%I', p_tabla)::regclass and i.indisprimary;
  execute format(
    'select coalesce(jsonb_agg(to_jsonb(t)), ''[]''::jsonb) from (select * from public.%I order by %s offset %s limit %s) t',
    p_tabla, coalesce(v_orden, '1, ctid'),
    greatest(coalesce(p_desde, 0), 0), least(greatest(coalesce(p_limite, 1000), 1), 2000))
  into r;
  return r;
end $function$;
