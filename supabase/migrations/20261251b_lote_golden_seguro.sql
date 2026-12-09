-- Lote en facturas de Golden: dos arreglos del revisor (9/12/2026).
-- 1) Una fecha imposible en el texto del albarán (p. ej. 31/02) ya no rompe la factura: se usa la fecha de la factura.
-- 2) El origen sale una sola vez por grupo: «261104-21, 261104-21-2 · Origen España» (antes se repetía en cada lote y no cabía).
-- Solo lee: no cambia ninguna factura, precio, cobro ni dato.

create or replace function public._fecha_albaran(t text)
returns date language plpgsql immutable set search_path = public as $$
begin
  return to_date(substring(t from 'de ([0-9]{2}/[0-9]{2}/[0-9]{4})'), 'DD/MM/YYYY');
exception when others then return null;
end $$;

create or replace function public.golden_lote(p_codigo text, p_fecha date)
returns text language sql stable set search_path = public as $$
  with c as (
    select trim(l.codigo_lote) codigo_lote, nullif(trim(l.origen), '') origen, co.fecha
    from lotes l join productos p on p.id = l.producto_id join compras co on co.id = l.compra_id
    where p.codigo = p_codigo and co.fecha <= p_fecha and co.fecha >= p_fecha - 14 and coalesce(trim(l.codigo_lote), '') <> ''),
  u as (select * from c where fecha = (select max(fecha) from c)),
  g as (select string_agg(distinct codigo_lote, ', ' order by codigo_lote) || coalesce(' · Origen ' || origen, '') t, min(codigo_lote) k from u group by origen)
  select string_agg(t, ', ' order by k) from g
$$;

create or replace function public.lote(g public.golden_lineas)
returns text language sql stable set search_path = public as $$
  select case when coalesce(trim(g.producto_codigo), '') = '' then null
    else (select case when d is null or d < date '2026-10-28' then null else coalesce(public.golden_lote(g.producto_codigo, d), 'sin lote') end
          from (select coalesce(public._fecha_albaran(g.albaran), (select f.fecha from golden_facturas f where f.numero = g.factura_numero)) d) x)
  end
$$;

revoke all on function public._fecha_albaran(text) from public, anon;
grant execute on function public._fecha_albaran(text) to authenticated;
revoke all on function public.golden_lote(text, date) from public, anon;
grant execute on function public.golden_lote(text, date) to authenticated;
notify pgrst, 'reload schema';
