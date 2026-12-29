-- Harvey: un papel sin proveedor (p. ej. una factura nuestra reenviada al correo) no cuenta como coste de compra.
CREATE OR REPLACE FUNCTION harvey.coste_compra(p uuid)
 RETURNS TABLE(precio numeric, fecha date, fuente text, unidad text, proveedor text, aviso text)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'harvey'
AS $function$
  with pref as (select pp.proveedor_id, pp.aviso from harvey.proveedor_preferido pp join public.productos pr on pr.id = p where pr.nombre ~* pp.patron limit 1),
  x as (
    select precio, fecha, 'precio de compra del día'::text as fuente, unidad, null::uuid as proveedor_id from public.precios_compra_dia where producto_id = p
    union all select precio, fecha, 'factura de proveedor', unidad, proveedor_id from public.tarifas_compra where producto_id = p
    union all select precio, fecha, case when coalesce(dudoso, false) then 'factura leída (revisar)' else 'factura leída' end, unidad, proveedor_id from public.lineas_factura_leida where producto_id = p and proveedor_id is not null
    union all select l.precio_compra, l.created_at::date, 'lote', l.unidad, c.proveedor_id from public.lotes l left join public.compras c on c.id = l.compra_id where l.producto_id = p and l.precio_compra is not null)
  select x.precio, x.fecha, x.fuente, x.unidad, pv.nombre, (select aviso from pref)
  from x left join public.proveedores pv on pv.id = x.proveedor_id
  where x.precio > 0 and x.fecha > current_date - 30
    and (not exists (select 1 from pref) or x.proveedor_id = (select proveedor_id from pref))
  order by x.fecha desc limit 1 $function$;
