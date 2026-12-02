-- Tito 2/12/2026: «corrige» las líneas de facturas de proveedores leídas con el producto equivocado. Sin tocar precios ni facturas.
update public.lineas_factura_leida set producto_id = (select id from public.productos where codigo = '52'), dudoso = false where id = '51a505dd-9a68-4298-8b9e-9031a56e60a7';   -- LEG ALUBIA PINTA SC 10 KG: era «piña», es Judías Pinta
update public.lineas_factura_leida set producto_id = (select id from public.productos where codigo = '50'), dudoso = false where id in ('3aaf81a3-c701-40c9-b0aa-cdac438ff0a1', 'bc1ddeb1-484a-4063-b275-92873e352204');   -- LEG ALUBIA BLANCA RIÑON: era «Piñones», es Judías Blancas Riñón
update public.lineas_factura_leida set producto_id = null, dudoso = true where id in ('555ad7ed-4a08-44eb-b256-7aff893de010', 'cbae1d4d-f0fd-467a-8453-59a59154d530');   -- NAVE D PTOS MERCAMADRID (dirección del proveedor, no es nabo) y F-GRANADILLA (no hay producto granadilla): sin producto, para revisar
-- Para que la próxima factura de Ibérica las reconozca bien
insert into public.alias_compra (proveedor_id, texto, producto_id)
select l.proveedor_id, a.texto, p.id from (values ('leg alubia pinta sc 10 kg', '52'), ('leg alubia blanca rinon sc 10 kg', '50')) a(texto, codigo)
join public.productos p on p.codigo = a.codigo
join (select proveedor_id from public.lineas_factura_leida where id = '51a505dd-9a68-4298-8b9e-9031a56e60a7') l on true
on conflict (proveedor_id, texto) do update set producto_id = excluded.producto_id, actualizado = now();
