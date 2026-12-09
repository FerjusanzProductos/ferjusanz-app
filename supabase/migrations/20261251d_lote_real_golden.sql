-- Lote REAL de Golden («Nº Serie» de la tabla Series) en cada línea de factura y de albarán.
-- Tito, 9/12/2026: «que salga del lote que pertenece a su factura original de Golden». Sustituye al lote deducido de las compras.
create table if not exists public.golden_series (
  contador bigint primary key, tipo text, serie text, numero int, linea bigint, articulo text, codigo text,
  unidades numeric, serie_alb text, numero_alb int, linea_alb bigint, fecha date);
create index if not exists golden_series_fac on public.golden_series (serie, numero, articulo) where tipo = 'F';
create index if not exists golden_series_alb on public.golden_series (linea) where tipo = 'A';
create index if not exists golden_series_lalb on public.golden_series (linea_alb);
alter table public.golden_series enable row level security;
drop policy if exists leer on public.golden_series;
create policy leer on public.golden_series for select to authenticated using ((select public.rol_actual()) = any (array['oficina', 'admin']));
revoke all on public.golden_series from anon;

-- Línea de factura: la factura y el albarán salen del texto; si un mismo producto se repite en el mismo albarán, va por orden.
create or replace function public.lote(g public.golden_lineas) returns text language sql stable set search_path = public as $$
  with k as (
    select split_part(g.factura_numero, '/', 1) se, nullif(replace(split_part(g.factura_numero, '/', 2), '.', ''), '')::int nu,
      nullif(substring(g.albaran from '/([0-9.]+)'), '')::text alb),
  n as (select count(*) n from golden_lineas h where h.factura_numero = g.factura_numero and h.producto_codigo = g.producto_codigo
          and h.albaran is not distinct from g.albaran and h.orden < g.orden),
  s as (select s.* from golden_series s, k where s.tipo = 'F' and s.serie = k.se and s.numero = k.nu and s.articulo = g.producto_codigo
          and (k.alb is null or s.numero_alb = replace(k.alb, '.', '')::int)),
  l as (select linea from (select distinct linea from s) d order by linea offset (select n from n) limit 1)
  select case when coalesce(trim(g.producto_codigo), '') = '' then null
    else coalesce((select string_agg(distinct s.codigo, ', ') from s where s.linea = (select linea from l) and s.codigo is not null),
      case when coalesce(public._fecha_albaran(g.albaran), (select f.fecha from golden_facturas f where f.numero = g.factura_numero)) >= date '2026-10-28'
        then 'lote no registrado' end) end
$$;

-- Línea de albarán: Golden la enlaza por su Contador (fila A del albarán o fila F de la factura que lo recoge).
create or replace function public.lote(g public.golden_albaran_lineas) returns text language sql stable set search_path = public as $$
  select case when coalesce(trim(g.producto_codigo), '') = '' then null
    else coalesce((select string_agg(distinct s.codigo, ', ') from golden_series s
                   where ((s.tipo = 'A' and s.linea = g.contador) or s.linea_alb = g.contador) and s.codigo is not null),
      case when (select max(fecha) from golden_albaranes where serie = g.serie and numero = g.numero) >= date '2026-10-28'
        then 'lote no registrado' end) end
$$;
