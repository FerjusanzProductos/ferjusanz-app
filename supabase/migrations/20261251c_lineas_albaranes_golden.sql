-- Líneas de los albaranes de Golden (Tito, 9/12/2026): para ver qué lleva cada albarán aún sin facturar, con su lote.
-- Tabla nueva (copia de Golden, la llena scripts/golden/albaran-lineas-sql.py). No cambia nada de lo que ya hay.
create table if not exists public.golden_albaran_lineas (
  contador bigint primary key, serie text not null, numero text not null, orden int, producto_codigo text, descripcion text,
  cantidad numeric, precio numeric, iva numeric, importe numeric, neto numeric);
alter table public.golden_albaran_lineas add column if not exists neto numeric;
create index if not exists golden_albaran_lineas_alb on public.golden_albaran_lineas (serie, numero);
alter table public.golden_albaran_lineas enable row level security;
drop policy if exists leer on public.golden_albaran_lineas;
create policy leer on public.golden_albaran_lineas for select to authenticated using ((select public.rol_actual()) = any (array['oficina', 'admin']));
revoke all on public.golden_albaran_lineas from anon;

-- Lote de cada línea: la misma regla que en las facturas (última compra de ese producto hasta el día del albarán, 14 días; desde el 28/10/2026)
create or replace function public.lote(g public.golden_albaran_lineas)
returns text language sql stable set search_path = public as $$
  select case when coalesce(trim(g.producto_codigo), '') = '' then null
    else (select case when a.fecha is null or a.fecha < date '2026-10-28' then null else coalesce(public.golden_lote(g.producto_codigo, a.fecha), 'sin lote') end
          from (select max(fecha) fecha from golden_albaranes where serie = g.serie and numero = g.numero) a) end
$$;
revoke all on function public.lote(public.golden_albaran_lineas) from public, anon;
grant execute on function public.lote(public.golden_albaran_lineas) to authenticated;

-- Su página: un albarán de Golden de ESE cliente, con sus líneas y lotes
create or replace function public.portal_albaran_golden(p_token text, p_serie text, p_numero text)
returns jsonb language sql stable security definer set search_path = public as $$
  select case when a.numero is null then jsonb_build_object('ok', false) else jsonb_build_object('ok', true, 'serie', a.serie, 'numero', a.numero, 'fecha', a.fecha,
    'total', a.total, 'facturado', a.facturado, 'factura', a.factura,
    'lineas', coalesce((select jsonb_agg(jsonb_build_object('producto_codigo', l.producto_codigo, 'descripcion', l.descripcion, 'cantidad', l.cantidad, 'precio', l.precio,
      'iva', l.iva, 'importe', l.importe, 'neto', l.neto, 'lote', public.lote(l)) order by l.orden, l.contador) from golden_albaran_lineas l where l.serie = a.serie and l.numero = a.numero), '[]'::jsonb)) end
  from (select 1) x left join lateral (select * from golden_albaranes g where g.serie = p_serie and g.numero = p_numero
    and upper(g.cliente_codigo) = upper(public._portal_codigo(p_token)) order by g.fecha desc limit 1) a on true
$$;
revoke all on function public.portal_albaran_golden(text, text, text) from public;
grant execute on function public.portal_albaran_golden(text, text, text) to anon, authenticated;
notify pgrst, 'reload schema';
