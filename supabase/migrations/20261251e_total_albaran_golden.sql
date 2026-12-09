-- Total de cada albarán tal como lo guarda Golden (con IVA y, si el cliente lo lleva, recargo de equivalencia), para la «Suma del albarán» de las facturas.
-- Tito, 9/12/2026: «sin fallos y que coincida todo… con sus facturas antiguas». La app lo usa si no se aleja más de un 6 % de lo que suman sus líneas
-- (si se aleja, la cabecera de Golden se quedó vieja, p. ej. F/2403 de 20/03/2026, y vale la suma de las líneas).
create index if not exists golden_albaranes_sn on public.golden_albaranes (serie, numero);
create or replace function public.total_alb(g public.golden_lineas) returns numeric language sql stable set search_path = public as $$
  select a.total from golden_albaranes a
  where a.serie = substring(g.albaran from '([A-Za-z0-9]+)/[0-9.]+') and a.numero = replace(substring(g.albaran from '/([0-9.]+)'), '.', '')
  order by (a.factura = g.factura_numero) desc nulls last, a.fecha desc limit 1   -- el de su factura (por si Golden repite números otro año)
$$;
revoke all on function public.total_alb(public.golden_lineas) from public, anon;
grant execute on function public.total_alb(public.golden_lineas) to authenticated;

CREATE OR REPLACE FUNCTION public.portal_factura(p_token text, p_numero text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
                          'neto', coalesce(g.neto, round(g.importe / (1 + coalesce(g.iva, 0) / 100), 2)), 'lote', public.lote(g), 'total_alb', public.total_alb(g)) order by g.orden)
                        from golden_lineas g where g.factura_numero = v_f.numero and not coalesce(g.repetida, false)), '[]'::jsonb));
end $function$

;
notify pgrst, 'reload schema';
