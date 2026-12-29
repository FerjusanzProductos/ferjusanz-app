-- Precio de compra sin unidad en la factura: ni se hereda la anterior ni mueve listas si no cuadra (Tito, 29/12/2026).
CREATE OR REPLACE FUNCTION public.precio_compra_desde_factura()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if new.producto_id is null or new.proveedor_id is null or new.fecha is null
     or coalesce(new.precio, 0) <= 0 or coalesce(new.dudoso, false) then
    return new;
  end if;
  insert into tarifas_compra (producto_id, proveedor_id, precio, fecha, unidad, origen, updated_at)
  values (new.producto_id, new.proveedor_id, new.precio, new.fecha, nullif(new.unidad, ''), 'factura (auto)', now())
  on conflict (producto_id, proveedor_id) do update
     set precio = excluded.precio, fecha = excluded.fecha,
         unidad = case when tarifas_compra.fecha = excluded.fecha and tarifas_compra.precio = excluded.precio then coalesce(excluded.unidad, tarifas_compra.unidad) else excluded.unidad end, origen = excluded.origen, updated_at = now()
   where tarifas_compra.fecha is null or excluded.fecha >= tarifas_compra.fecha;
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.recalcular_listas_auto(p_producto uuid DEFAULT NULL::uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  it record; c record; v_coste numeric; v_precio numeric; v_aviso text; v_kg numeric; v_sin boolean; n int := 0;
begin
  for it in
    select i.*, l.margen_auto, l.margen_kg_caja, p.codigo, p.unidad_venta, p.unidad_compra, p.compra_trae
      from listas_precios_items i
      join listas_precios l on l.id = i.lista_id
      left join productos p on p.id = i.producto_id
     where l.margen_auto is not null and not i.precio_fijo
       and (p_producto is null or i.producto_id = p_producto)
  loop
    v_coste := null; v_aviso := null; c := null; v_sin := false;
    if it.producto_id is null then
      v_aviso := 'Sin producto enlazado';
    else
      -- Última compra: factura leída en la app (tarifas_compra) o compra de Golden; la más reciente.
      select * into c from (
        select tc.fecha, tc.precio, coalesce(nullif(tc.unidad, ''), it.unidad_venta) unidad,
               'factura ' || coalesce(pr.nombre, '') origen, 1 pref,
               (tc.origen = 'factura (auto)' and nullif(tc.unidad, '') is null) sin_unidad
          from tarifas_compra tc left join proveedores pr on pr.id = tc.proveedor_id
         where tc.producto_id = it.producto_id and tc.precio > 0
        union all
        -- Compra registrada en la app (lote con precio): cuenta la fecha de la compra.
        select c2.fecha, lo.precio_compra, coalesce(nullif(lo.unidad, ''), it.unidad_venta), 'compra ' || coalesce(pr2.nombre, ''), 1, false
          from lotes lo join compras c2 on c2.id = lo.compra_id left join proveedores pr2 on pr2.id = c2.proveedor_id
         where lo.producto_id = it.producto_id and lo.precio_compra > 0 and coalesce(lo.archivado, false) = false
        union all
        -- Golden apunta en la unidad en que se compra (p. ej. coliflor por caja de 6) si el producto la tiene.
        select g.fecha, gl.precio, coalesce(nullif(it.unidad_compra, ''), it.unidad_venta), 'Golden ' || coalesce(g.proveedor_nombre, ''), 2, false
          from golden_compras_lineas gl join golden_compras g on g.numero = gl.compra_numero
         where it.codigo is not null and gl.producto_codigo = it.codigo and gl.precio > 0 and coalesce(gl.cantidad, 1) > 0
      ) x order by fecha desc nulls last, pref,
        -- dos proveedores el mismo día: se queda el que ya estaba (antes salía uno al azar)
        (x.precio = it.compra_ref and x.origen = it.compra_origen) desc nulls last, x.precio limit 1;
      v_sin := coalesce(c.sin_unidad, false);
      if c is null then
        v_aviso := 'Sin precio de compra';
      elsif lower(trim(c.unidad)) = lower(trim(it.unidad)) then
        v_coste := c.precio;
      elsif it.compra_trae > 0 and lower(trim(c.unidad)) = lower(trim(it.unidad_compra)) and lower(trim(it.unidad)) = lower(trim(it.unidad_venta)) then
        v_coste := round(c.precio / it.compra_trae, 3);
      elsif lower(trim(c.unidad)) = 'kg' and (select max(peso_estimado_kg) from formatos_producto f
              where f.producto_id = it.producto_id and lower(f.formato) = lower(trim(it.unidad)) and f.peso_estimado_kg > 0) is not null then
        -- Se compra por kilo y se vende por caja/pieza: precio del kilo × kilos que trae (sacado de las facturas, «📦 Formatos»).
        v_coste := round(c.precio * (select max(peso_estimado_kg) from formatos_producto f
              where f.producto_id = it.producto_id and lower(f.formato) = lower(trim(it.unidad)) and f.peso_estimado_kg > 0), 3);
      else
        v_aviso := 'Se compra por ' || coalesce(c.unidad, '?') || ' (' || c.precio || ' €) y la lista va por ' || coalesce(it.unidad, '?') || ': ponlo a mano';
      end if;
    end if;

    -- La factura no dice la unidad y el precio se dispara o se hunde: será otra unidad (una caja por un kilo). No se toca la lista.
    if v_coste is not null and v_sin and it.coste > 0 and (v_coste > it.coste * 2.5 or v_coste < it.coste * 0.4) then
      v_aviso := 'La factura no dice la unidad y ' || c.precio || ' € no cuadra con lo anterior (' || it.coste || ' €): ponlo a mano';
      v_coste := null;
    end if;

    if v_coste is null then
      update listas_precios_items set auto_aviso = v_aviso, auto_at = now()
       where id = it.id and auto_aviso is distinct from v_aviso;
      continue;
    end if;

    -- Cajas con sus kilos conocidos: margen por kilo (Tito, 23/11/2026: «las cajas 0,30 € el kilo»).
    select max(f.peso_estimado_kg) into v_kg from formatos_producto f
     where f.producto_id = it.producto_id and lower(f.formato) = 'caja' and f.peso_estimado_kg > 0;
    v_precio := round(v_coste + case when lower(trim(it.unidad)) = 'caja' and it.margen_kg_caja is not null and v_kg is not null
                                     then it.margen_kg_caja * v_kg else it.margen_auto end, 2);
    if it.precio is distinct from v_precio then
      insert into listas_precios_cambios (lista_id, item_id, nombre, unidad, antes, despues, compra, compra_fecha, compra_origen)
      values (it.lista_id, it.id, it.nombre, it.unidad, it.precio, v_precio, v_coste, c.fecha, c.origen);
      n := n + 1;
    end if;
    update listas_precios_items
       set precio = v_precio, coste = v_coste, compra_ref = c.precio, compra_fecha = c.fecha, compra_origen = c.origen,
           auto_aviso = null, auto_at = now()
     where id = it.id
       and (precio is distinct from v_precio or coste is distinct from v_coste or compra_fecha is distinct from c.fecha
            or compra_origen is distinct from c.origen or auto_aviso is not null);
  end loop;
  return n;
end $function$;

-- Las que ya habían heredado la unidad: se quita donde la línea leída no la dice.
update public.tarifas_compra t set unidad = null
 where t.origen = 'factura (auto)'
   -- la que puso la oficina para esa misma factura se respeta
   and not exists (select 1 from public.historial h where h.tabla = 'tarifas_compra' and h.registro_id = t.id and h.antes->>'origen' = 'app' and nullif(h.antes->>'unidad', '') is not null and h.antes->>'fecha' = t.fecha::text and (h.antes->>'precio')::numeric = t.precio)
   and nullif(t.unidad, '') is not null
   and exists (select 1 from public.lineas_factura_leida x where x.producto_id = t.producto_id and x.proveedor_id = t.proveedor_id and x.fecha = t.fecha and x.precio = t.precio)
   and not exists (select 1 from public.lineas_factura_leida x where x.producto_id = t.producto_id and x.proveedor_id = t.proveedor_id and x.fecha = t.fecha and x.precio = t.precio and nullif(x.unidad, '') is not null);

-- Ganancia de cada venta: si la factura no dice la unidad, la del producto.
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
  select c.precio, c.fecha, c.fuente, pv.nombre, coalesce(nullif(c.unidad, ''), (select unidad_venta from public.productos where id = p_producto)), c.grupo <> 0
  from c left join public.proveedores pv on pv.id = c.proveedor_id
  order by c.grupo, case when c.fecha = p_fecha then 0 when c.fecha = p_fecha - 1 then 1 else 2 end, abs(c.fecha - p_fecha), c.rk
  limit 1 $function$;
