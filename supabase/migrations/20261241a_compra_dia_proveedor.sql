-- Tito 3/12/2026: «desde la aplicación poner un tick si ya se ha comprado y al mismo tiempo anotar a quién lo ha comprado y si se puede el precio».
-- Lo comprado ya se guarda en compra_dia (compartido con Compras › Qué comprar). Se le añade a quién se compró.
-- El precio va a precios_compra_dia con guardar_precio_compra_dia (la que ya existe: así salen solos los precios de venta).
-- No toca precios de venta, facturas ni cobros.
alter table public.compra_dia add column if not exists proveedor text;
alter table public.compra_dia add column if not exists proveedor_id uuid references public.proveedores(id);

create or replace function public.anotar_compra(p_fecha date, p_producto uuid, p_unidad text, p_cantidad numeric, p_proveedor text, p_proveedor_id uuid)
returns void language plpgsql security definer set search_path to 'public' as $$
declare v text := nullif(btrim(coalesce(p_proveedor, '')), '');
begin
  if public.rol_actual() is null then raise exception 'SIN_PERMISO'; end if;
  if p_fecha is null or p_producto is null or coalesce(btrim(p_unidad), '') = '' then raise exception 'DATOS_NO_VALIDOS'; end if;
  if p_cantidad is null then delete from public.compra_dia where fecha = p_fecha and producto_id = p_producto and unidad = p_unidad; return; end if;
  insert into public.compra_dia (fecha, producto_id, unidad, cantidad, proveedor, proveedor_id, por, en)
  values (p_fecha, p_producto, p_unidad, p_cantidad, v, case when v is null then null else p_proveedor_id end, auth.uid(), now())
  on conflict (fecha, producto_id, unidad) do update set cantidad = excluded.cantidad, proveedor = excluded.proveedor, proveedor_id = excluded.proveedor_id, por = excluded.por, en = excluded.en;
end $$;
revoke all on function public.anotar_compra(date, uuid, text, numeric, text, uuid) from public, anon;
grant execute on function public.anotar_compra(date, uuid, text, numeric, text, uuid) to authenticated;
