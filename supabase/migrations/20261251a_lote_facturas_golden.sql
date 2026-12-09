-- Lote (trazabilidad) en las facturas de Golden (Tito, 9/12/2026: «quiero que las facturas que ya están hechas en Golden…
-- estado de cuentas, portal del cliente, ver como cliente, tanto PDF, JPG, Excel… lo tienes que añadir a todo»).
-- Golden no guarda lotes. Regla elegida por Tito: «último lote antes» = el lote (o lotes, si ese día hubo varias compras)
-- de la ÚLTIMA compra de ese producto hecha el día de la entrega o hasta 14 días antes. Si no hay: «sin lote».
-- Antes del 28/10/2026 la app no tenía lotes de compras: no se pone nada.
-- Solo lee; no cambia ninguna factura, precio, cobro ni dato.

create or replace function public.golden_lote(p_codigo text, p_fecha date)
returns text language sql stable set search_path = public as $$
  with c as (
    select l.codigo_lote, nullif(trim(l.origen), '') origen, co.fecha
    from lotes l join productos p on p.id = l.producto_id join compras co on co.id = l.compra_id
    where p.codigo = p_codigo and co.fecha <= p_fecha and co.fecha >= p_fecha - 14 and coalesce(trim(l.codigo_lote), '') <> '')
  select string_agg(distinct codigo_lote || coalesce(' · Origen ' || origen, ''), ', ')
  from c where fecha = (select max(fecha) from c)
$$;

-- Columna calculada: en la app se pide como golden_lineas?select=*,lote
create or replace function public.lote(g public.golden_lineas)
returns text language sql stable set search_path = public as $$
  select case when coalesce(trim(g.producto_codigo), '') = '' then null
    else (select case when d < date '2026-10-28' then null else coalesce(public.golden_lote(g.producto_codigo, d), 'sin lote') end
          from (select coalesce(to_date(substring(g.albaran from 'de ([0-9]{2}/[0-9]{2}/[0-9]{4})'), 'DD/MM/YYYY'),
                                (select f.fecha from golden_facturas f where f.numero = g.factura_numero)) d) x)
  end
$$;

revoke all on function public.golden_lote(text, date) from public, anon;
revoke all on function public.lote(public.golden_lineas) from public, anon;
grant execute on function public.golden_lote(text, date) to authenticated;
grant execute on function public.lote(public.golden_lineas) to authenticated;

-- Portal del cliente («Su página»): cada línea lleva su lote
create or replace function public.portal_factura(p_token text, p_numero text)
 returns jsonb language plpgsql stable security definer set search_path to 'public'
as $function$
declare v_cod text := public._portal_codigo(p_token); v_f golden_facturas;
begin
  if v_cod is null then return jsonb_build_object('ok', false); end if;
  select * into v_f from golden_facturas where numero = p_numero and upper(cliente_codigo) = upper(v_cod) and not borrador;
  if v_f.numero is null then return jsonb_build_object('ok', false); end if;
  return jsonb_build_object('ok', true, 'numero', v_f.numero, 'fecha', v_f.fecha, 'cliente', v_f.cliente_nombre, 'base', v_f.base, 'total', v_f.total,
    'cliente_datos', (select jsonb_build_object('nombre', c.nombre, 'nif', c.nif, 'direccion', c.direccion, 'cp', c.codigo_postal, 'localidad', c.localidad)
                      from clientes c where upper(c.codigo) = upper(v_cod) order by c.activo desc limit 1),
    'iva', coalesce((select jsonb_agg(jsonb_build_object('tipo', tipo_iva, 'base', base, 'cuota', cuota, 'tipo_re', tipo_re, 'cuota_re', cuota_re) order by tipo_iva)
                     from golden_facturas_iva where factura_numero = v_f.numero), '[]'::jsonb),
    'lineas', coalesce((select jsonb_agg(jsonb_build_object('albaran', g.albaran, 'descripcion', g.descripcion, 'cantidad', g.cantidad, 'precio', g.precio, 'iva', g.iva,
                          'neto', coalesce(g.neto, round(g.importe / (1 + coalesce(g.iva, 0) / 100), 2)), 'lote', public.lote(g)) order by g.orden)
                        from golden_lineas g where g.factura_numero = v_f.numero and not coalesce(g.repetida, false)), '[]'::jsonb));
end $function$;

notify pgrst, 'reload schema';
