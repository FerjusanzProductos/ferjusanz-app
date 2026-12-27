-- Copia nocturna a Google Drive (27/12/2026): la primera noche tras 20261265a terminó bien, pero en 5 min 53 s de los 6.
-- Las seis tablas que más tardan (82 s entre todas) van por turno, una cada noche. Drive guarda 8 noches, así que
-- siempre hay copia de todas; enteras van cada noche en la copia de GitLab. No se borra nada de la base.
CREATE OR REPLACE FUNCTION public.copia_tablas(p_clave text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
 SET statement_timeout TO '30s'
AS $function$
declare
  r jsonb := '[]'::jsonb; v_tabla text; v_hay boolean;
  -- tabla → día de la semana (0 = domingo) en que se copia
  v_turno jsonb := '{"documentos_empresa":1,"golden_lineas":2,"golden_series":3,"golden_compras_lineas":4,"web_visitas":5,"google_busquedas":6}';
  v_hoy int := extract(dow from now() at time zone 'Europe/Madrid');
begin
  if not public.copia_ok(p_clave) then raise exception 'clave incorrecta'; end if;
  for v_tabla in
    select t.table_name from information_schema.tables t
    where t.table_schema = 'public' and t.table_type = 'BASE TABLE' and t.table_name <> 'copia_config'
      and coalesce((v_turno ->> t.table_name)::int, v_hoy) = v_hoy
    order by t.table_name
  loop
    execute format('select exists (select 1 from public.%I)', v_tabla) into v_hay;
    if v_hay then r := r || to_jsonb(v_tabla); end if;
  end loop;
  return r;
end $function$;
