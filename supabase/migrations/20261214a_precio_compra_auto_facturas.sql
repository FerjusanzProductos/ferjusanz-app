-- Tito, 14/12/2026: «quiero los últimos precios de compra… en la aplicación, cuando me meto a ver precio de compra del
-- tomate, me sale el del día 7, el del día 6, y no los actuales… que se registre automáticamente, aunque yo no le dé».
-- Causa: los precios de las facturas de proveedor leídas (lineas_factura_leida) solo pasaban a «precio de compra»
-- (tarifas_compra) al pulsar «Revisar y registrar». Había 102 facturas sin registrar.
-- Ahora: cada línea leída con producto, precio y sin «dudoso» deja su precio en tarifas_compra (uno por producto y
-- proveedor, el de la fecha más reciente). El registro de la factura (lotes, stock) sigue siendo a mano, como antes.
-- Las tarifas automáticas (Hostelería +0,40, colegios +0,20) se recalculan solas por el disparador de tarifas_compra.

create or replace function public.precio_compra_desde_factura()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.producto_id is null or new.proveedor_id is null or new.fecha is null
     or coalesce(new.precio, 0) <= 0 or coalesce(new.dudoso, false) then
    return new;
  end if;
  insert into tarifas_compra (producto_id, proveedor_id, precio, fecha, unidad, origen, updated_at)
  values (new.producto_id, new.proveedor_id, new.precio, new.fecha, nullif(new.unidad, ''), 'factura (auto)', now())
  on conflict (producto_id, proveedor_id) do update
     set precio = excluded.precio, fecha = excluded.fecha,
         unidad = coalesce(excluded.unidad, tarifas_compra.unidad), origen = excluded.origen, updated_at = now()
   where tarifas_compra.fecha is null or excluded.fecha >= tarifas_compra.fecha;
  return new;
end $$;

drop trigger if exists trg_precio_compra_auto on public.lineas_factura_leida;
create trigger trg_precio_compra_auto
  after insert or update of producto_id, precio, dudoso, unidad, fecha on public.lineas_factura_leida
  for each row execute function public.precio_compra_desde_factura();

-- Pasar ya lo leído que aún no estaba (la última línea de cada producto y proveedor).
insert into tarifas_compra (producto_id, proveedor_id, precio, fecha, unidad, origen, updated_at)
select producto_id, proveedor_id, precio, fecha, nullif(unidad, ''), 'factura (auto)', now()
  from (select distinct on (producto_id, proveedor_id) *
          from lineas_factura_leida
         where producto_id is not null and proveedor_id is not null and fecha is not null
           and precio > 0 and not coalesce(dudoso, false)
         order by producto_id, proveedor_id, fecha desc, leido_en desc nulls last) u
on conflict (producto_id, proveedor_id) do update
   set precio = excluded.precio, fecha = excluded.fecha,
       unidad = coalesce(excluded.unidad, tarifas_compra.unidad), origen = excluded.origen, updated_at = now()
 where tarifas_compra.fecha is null or excluded.fecha > tarifas_compra.fecha;

select public.recalcular_listas_auto();
