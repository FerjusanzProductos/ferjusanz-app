-- Rapidez (Tito, 6/12/2026: «va muy lento lo de abrir quién debe y ver facturas»).
-- Las reglas de permisos llamaban a rol_actual() en CADA fila (en golden_lineas, 38.000 veces por consulta).
-- Con «(select rol_actual())» Postgres la calcula una vez por consulta. Quién puede ver o cambiar qué NO cambia.
do $$
declare p record; q text; w text; s text;
begin
  for p in select tablename, policyname, qual, with_check from pg_policies where schemaname = 'public'
           and (qual ~ 'rol_actual\(\)' or with_check ~ 'rol_actual\(\)') loop
    q := regexp_replace(p.qual, '(?<!SELECT )rol_actual\(\)', '(SELECT rol_actual())', 'g');
    w := regexp_replace(p.with_check, '(?<!SELECT )rol_actual\(\)', '(SELECT rol_actual())', 'g');
    s := format('alter policy %I on public.%I', p.policyname, p.tablename);
    if q is not null then s := s || ' using (' || q || ')'; end if;
    if w is not null then s := s || ' with check (' || w || ')'; end if;
    execute s;
  end loop;
end $$;
-- Índice para buscar las líneas de un albarán («Alb. %/5018 de %»), que se pide desde cada tarjeta de Deudas
create extension if not exists pg_trgm with schema extensions;
create index if not exists golden_lineas_albaran_trgm on public.golden_lineas using gin (albaran extensions.gin_trgm_ops);
