-- Tito, 17/12/2026: «El asurcado es una variedad del tomate raf». Golden ya lo apunta como Tomate raf (91-C).
-- 1) Alias del producto: cualquier «asurcado» de cualquier proveedor se reconoce como Tomate raf.
update productos set alias = array(select distinct unnest(coalesce(alias,'{}') || array['tomate asurcado','asurcado']))
 where codigo = '91-C';
-- 2) Alias de compra de Madremia para su texto exacto (manda sobre el parecido).
insert into alias_compra (proveedor_id, texto, producto_id, actualizado)
select pr.id, 'tomate asurcado g cal sin calibre es cat e p l', p.id, now()
  from proveedores pr, productos p where pr.nombre = 'MADREMIA S.L' and p.codigo = '91-C'
on conflict (proveedor_id, texto) do update set producto_id = excluded.producto_id, actualizado = now();
-- 3) Las facturas ya leídas con «TOMATE ASURCADO G» (salían como Tomate 1ª, de baja) pasan a Tomate raf.
update lineas_factura_leida set producto_id = (select id from productos where codigo = '91-C'), dudoso = false
 where texto ilike 'TOMATE ASURCADO G %';
