-- Los papeles leídos sin proveedor pueden ser facturas NUESTRAS a clientes (precio de venta): no cuentan como precio de compra (29/12/2026).
CREATE OR REPLACE FUNCTION public.coste_en_fecha(p_producto uuid, p_fecha date)
 RETURNS TABLE(precio numeric, fecha date, fuente text, proveedor text, unidad text, provisional boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'harvey'
AS $function$
  with pref as (select pp.proveedor_id from harvey.proveedor_preferido pp join public.productos pr on pr.id = p_producto where pr.nombre ~* pp.patron limit 1),
  x as (
    select precio, fecha, 'factura leída'::text as fuente, unidad, proveedor_id, 0 as rk from public.lineas_factura_leida where producto_id = p_producto and proveedor_id is not null
    union all select precio, fecha, 'factura de proveedor', unidad, proveedor_id, 0 from public.tarifas_compra where producto_id = p_producto
    union all select l.precio_compra, coalesce(c.fecha, l.created_at::date), 'lote', l.unidad, c.proveedor_id, 1 from public.lotes l left join public.compras c on c.id = l.compra_id where l.producto_id = p_producto and l.precio_compra is not null
    union all select precio, fecha, 'precio de compra del día', unidad, null::uuid, 2 from public.precios_compra_dia where producto_id = p_producto),
  c as (select x.*, case when x.fecha between p_fecha - 1 and p_fecha + 1 then 0 when x.fecha < p_fecha then 1 else 2 end as grupo
        from x where x.precio > 0 and x.fecha between p_fecha - 30 and p_fecha + 3
          and (not exists (select 1 from pref) or x.proveedor_id is null or x.proveedor_id = (select proveedor_id from pref)))
  select c.precio, c.fecha, c.fuente, pv.nombre, c.unidad, c.grupo <> 0
  from c left join public.proveedores pv on pv.id = c.proveedor_id
  order by c.grupo, case when c.fecha = p_fecha then 0 when c.fecha = p_fecha - 1 then 1 else 2 end, abs(c.fecha - p_fecha), c.rk
  limit 1 $function$;
