-- Formatos de compra sacados de las facturas de proveedores (Tito, 2/12/2026: «mira todas las compras a proveedores y los formatos en los que se compran»).
-- bulto: saco, bolsa o caja. Los de origen 'factura' mandan sobre los deducidos de Golden (la app ya no usa los de Golden de ese producto).
alter table public.cajas_compra add column if not exists bulto text not null default 'caja';
insert into public.cajas_compra (producto_id, trae, unidad, bulto, veces, origen)
select p.id, f.trae, 'kg', f.bulto, 0, 'factura'
from (values
  ('01-L','saco',15),('06','saco',10),('09-F','saco',25),('COSAN01','saco',25),
  ('10','bolsa',5),('10-BA','bolsa',5),('10-BR','bolsa',5),('10-P','bolsa',5),
  ('21','saco',25),('21','saco',15),('21','caja',10),('25','caja',10),('26','bolsa',5),('27','caja',10),
  ('30','caja',6),('34','bolsa',1),('159','bolsa',5),('60','saco',10),
  ('166','caja',3),('176','caja',5),('108','caja',5),('251','caja',7),('251','caja',6),
  ('91-D','caja',6),('91-E','caja',5),('91-EN','caja',6),('91-M','caja',10),('92','caja',9),('91-AZ','caja',5),
  ('45','caja',10),('45-B','caja',10),('110','caja',6),('110','caja',7),('110-B','caja',10),('110-B','caja',4),('110-B','caja',6),('110-B','caja',5),
  ('111','caja',6),('111-B','caja',10),('111-B','caja',5),('118','caja',6)
) f(codigo, bulto, trae)
join public.productos p on p.codigo = f.codigo and p.unidad_venta = 'kg'
on conflict (producto_id, trae) do update set bulto = excluded.bulto, origen = 'factura', actualizado = now();
-- 09-F: el saco de 10 kg de la factura es patata de interior; Tito: «cada saco son 25 kg»
delete from public.cajas_compra c using public.productos p where p.id = c.producto_id and p.codigo = '09-F' and c.trae = 10;
-- Tito 2/12/2026: «pera conferencia sí que suele ser 12 kilos, pero depende del calibre»
insert into public.cajas_compra (producto_id, trae, unidad, bulto, veces, origen)
select id, 12, 'kg', 'caja', 0, 'tito' from public.productos where codigo = '49' and unidad_venta = 'kg'
on conflict (producto_id, trae) do update set bulto = 'caja', origen = 'tito', actualizado = now();
-- Fresón: la «caja de 1 kg» sacada de facturas era la tarrina
delete from public.cajas_compra c using public.productos p where p.id = c.producto_id and p.codigo = '97' and c.origen = 'factura';
-- Tito 2/12/2026: la caja de banana son 10 kg (Golden decía 18,5)
insert into public.cajas_compra (producto_id, trae, unidad, bulto, veces, origen)
select id, 10, 'kg', 'caja', 0, 'tito' from public.productos where codigo = '104-C' and unidad_venta = 'kg'
on conflict (producto_id, trae) do update set bulto = 'caja', origen = 'tito', actualizado = now();
