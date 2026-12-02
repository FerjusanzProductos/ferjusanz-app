-- Tito, 3/12/2026: «que pueda editar un producto, porque ahora solo había opción de quitarlos».
-- editar_pedido acepta en cada línea {"producto": "<uuid>"} para cambiar el producto (solo si la línea
-- no está preparada, igual que para quitarla). IVA y forma de cobro (kg/unidad) del producto nuevo; se borran precio de lista y pesos de formato.
create or replace function public.editar_pedido(p_pedido uuid, p_cliente uuid default null, p_fecha date default null, p_notas text default null, p_cambiar_notas boolean default false, p_lineas jsonb default '[]'::jsonb)
returns void language plpgsql security definer set search_path to 'public' as $function$
declare
  v_rol text := public.rol_actual(); v_estado text; x jsonb; v_lin record; v_iva numeric; v_up text;
begin
  if v_rol is null then raise exception 'SIN_PERMISO'; end if;
  select estado into v_estado from public.pedidos where id = p_pedido for update;
  if v_estado is null then raise exception 'PEDIDO_NO_EXISTE'; end if;
  if v_estado in ('terminado','anulado') then raise exception 'PEDIDO_CERRADO'; end if;

  if p_cliente is not null then
    if not exists (select 1 from public.clientes where id = p_cliente) then raise exception 'CLIENTE_NO_EXISTE'; end if;
    update public.pedidos set cliente_id = p_cliente where id = p_pedido;
  end if;
  if p_fecha is not null then update public.pedidos set fecha_entrega = p_fecha where id = p_pedido; end if;
  if p_cambiar_notas then update public.pedidos set notas = nullif(trim(coalesce(p_notas,'')),'') where id = p_pedido; end if;

  for x in select * from jsonb_array_elements(coalesce(p_lineas,'[]'::jsonb)) loop
    select id, estado, peso_real, producto_id into v_lin from public.lineas_pedido
      where id = (x->>'id')::uuid and pedido_id = p_pedido for update;
    if v_lin.id is null then raise exception 'LINEA_NO_ES_DE_ESTE_PEDIDO'; end if;
    if coalesce((x->>'quitar')::boolean,false) then
      if v_lin.estado <> 'pendiente' or v_lin.peso_real is not null
         or exists (select 1 from public.asignaciones_lote where linea_id = v_lin.id) then
        raise exception 'LINEA_YA_PREPARADA';
      end if;
      update public.incidencias set linea_id = null where linea_id = v_lin.id;
      delete from public.lineas_pedido where id = v_lin.id;
    else
      if nullif(x->>'producto','') is not null and (x->>'producto')::uuid <> v_lin.producto_id then
        if v_lin.estado <> 'pendiente' or v_lin.peso_real is not null
           or exists (select 1 from public.asignaciones_lote where linea_id = v_lin.id) then
          raise exception 'LINEA_YA_PREPARADA';
        end if;
        select iva, unidad_precio into v_iva, v_up from public.productos where id = (x->>'producto')::uuid;
        if not found then raise exception 'PRODUCTO_NO_EXISTE'; end if;
        update public.lineas_pedido set producto_id = (x->>'producto')::uuid, iva = coalesce(v_iva, iva), unidad_precio = coalesce(v_up, unidad_precio),
          precio_lista = null, formato_peso_kg = null, peso_estimado = null, peso_variable = false where id = v_lin.id;
      end if;
      if x ? 'cantidad' then
        if (x->>'cantidad')::numeric is null or (x->>'cantidad')::numeric <= 0 then raise exception 'CANTIDAD_NO_VALIDA'; end if;
        update public.lineas_pedido set cantidad_pedida = (x->>'cantidad')::numeric where id = v_lin.id;
      end if;
      if x ? 'unidad' and nullif(x->>'unidad','') is not null then
        update public.lineas_pedido set unidad_pedida = x->>'unidad' where id = v_lin.id;
      end if;
      if coalesce((x->>'cambiar_precio')::boolean,false) then
        if x->>'precio' is not null and (x->>'precio')::numeric < 0 then raise exception 'PRECIO_NO_VALIDO'; end if;
        update public.lineas_pedido set precio = (x->>'precio')::numeric where id = v_lin.id;
      end if;
    end if;
  end loop;
end $function$;
