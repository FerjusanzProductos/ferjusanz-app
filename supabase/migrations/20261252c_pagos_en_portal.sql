-- Cómo se pagó cada albarán, también en su página (portal), el estado de cuenta, el PDF y el Excel (Tito, 09/12/2026: «Quiero que se vea ya cada albarán cómo se ha pagado»).
-- Al cliente solo se le enseña lo pagado (datáfono, efectivo, transferencia, recibo) con el día; «lo debe», «anulado» y quién lo dijo, no.
-- Las tres funciones son las que había en la base, con «pago»/«pagos» añadido. No cambian importes.
create or replace function public._pago_alb(s text, n text) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('medio', p.medio, 'fecha', p.fecha) from albaran_pagos p where p.serie = s and p.numero = n and p.medio in ('datafono', 'efectivo', 'transferencia', 'recibo')
$$;
revoke all on function public._pago_alb(text, text) from public, anon;
revoke all on function public._pago_alb(text, text) from authenticated;   -- solo la usan por dentro las funciones del portal

CREATE OR REPLACE FUNCTION public._cuenta_codigo(v_cod text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_desde date := (now() at time zone 'Europe/Madrid')::date - 400; r jsonb;
begin
  if v_cod is null then return jsonb_build_object('ok', false); end if;
  with t as (
    select t.serie, t.numero, t.estado, t.fecha_cobro_pago, t.vencimiento, t.observacion_partes partes,
           greatest(0, round(t.total - coalesce((select sum((p->>'importe')::numeric) from jsonb_array_elements(
             case when jsonb_typeof(t.observacion_partes) = 'array' then t.observacion_partes else '[]'::jsonb end) p), 0)
           - public._cobrado_golden(t.serie, t.numero, t.codigo), 2)) pend,
           exists (select 1 from golden_cobros_confirmados c where c.serie = t.serie and c.numero = t.numero and upper(c.codigo) = upper(t.codigo)) conf
    from golden_tesoreria t where t.tipo = 'C' and upper(t.codigo) = upper(v_cod)
  ), f as (
    select f.numero, f.serie, f.fecha, f.base, f.total, t.estado, t.fecha_cobro_pago, t.pend, t.conf, t.partes,
           (select jsonb_agg(jsonb_build_object('numero', a.serie || '/' || a.numero, 'n', a.numero, 'fecha', a.fecha, 'total', a.total, 'pago', public._pago_alb(a.serie, a.numero)) order by a.fecha, a.numero)
              from golden_albaranes a where a.factura = f.numero and upper(a.cliente_codigo) = upper(v_cod)) albs,
           (select string_agg(distinct substring(l.albaran from 'Alb\. ([A-Z0-9]+/[0-9]+)'), ', ') from golden_lineas l where l.factura_numero = f.numero and l.albaran is not null) albaranes
    from golden_facturas f
    left join t on t.serie = f.serie and t.numero = regexp_replace(split_part(f.numero, '/', 2), '\D', '', 'g')
    where upper(f.cliente_codigo) = upper(v_cod) and not f.borrador and f.fecha >= v_desde
  )
  select jsonb_build_object('ok', true,
    'iban', (select iban from empresa limit 1), 'nif_empresa', (select nif from empresa limit 1),
    'debe', coalesce((select sum(pend) from t where estado = 'PEN' and not conf), 0),   -- todo lo pendiente, sea de la fecha que sea
    'facturas', coalesce((select jsonb_agg(jsonb_build_object('numero', numero, 'fecha', fecha, 'base', base, 'total', total,
        'estado', case when estado = 'PEN' and not conf and pend > 0.009 then 'pendiente' when estado = 'AN' then 'anulada' when estado is null then 'sin dato' else 'pagada' end,
        'pend', case when estado = 'PEN' and not conf then pend end, 'pagada_el', case when estado = 'CO' then fecha_cobro_pago end, 'albaranes', albaranes,
        'albs', albs, 'partes', case when estado = 'PEN' and not conf then (select jsonb_agg(jsonb_build_object('importe', p->'importe', 'albaranes', p->'albaranes')) from jsonb_array_elements(case when jsonb_typeof(partes) = 'array' then partes else '[]'::jsonb end) p) end,
        'cobros', (select jsonb_agg(jsonb_build_object('fecha', g.fecha, 'forma', g.forma, 'importe', g.importe) order by g.fecha) from cobros_golden g
                   where not g.anulado and g.serie = f.serie and g.numero = regexp_replace(split_part(f.numero, '/', 2), '\D', '', 'g') and upper(g.codigo) = upper(v_cod)))
        order by fecha desc, numero desc) from f), '[]'::jsonb),
    'albaranes', coalesce((select jsonb_agg(jsonb_build_object('numero', a.serie || '/' || a.numero, 'fecha', a.fecha, 'total', a.total, 'pago', public._pago_alb(a.serie, a.numero)) order by a.fecha desc)
        from golden_albaranes a where upper(a.cliente_codigo) = upper(v_cod) and not a.facturado and a.total <> 0), '[]'::jsonb))
  into r;
  return r;
end $function$

;

CREATE OR REPLACE FUNCTION public.portal_albaran_golden(p_token text, p_serie text, p_numero text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select case when a.numero is null then jsonb_build_object('ok', false) else jsonb_build_object('ok', true, 'serie', a.serie, 'numero', a.numero, 'fecha', a.fecha,
    'total', a.total, 'facturado', a.facturado, 'factura', a.factura, 'pago', public._pago_alb(a.serie, a.numero),
    'lineas', coalesce((select jsonb_agg(jsonb_build_object('producto_codigo', l.producto_codigo, 'descripcion', l.descripcion, 'cantidad', l.cantidad, 'precio', l.precio,
      'iva', l.iva, 'importe', l.importe, 'neto', l.neto, 'lote', public.lote(l)) order by l.orden, l.contador) from golden_albaran_lineas l where l.serie = a.serie and l.numero = a.numero), '[]'::jsonb)) end
  from (select 1) x left join lateral (select * from golden_albaranes g where g.serie = p_serie and g.numero = p_numero
    and upper(g.cliente_codigo) = upper(public._portal_codigo(p_token)) order by g.fecha desc limit 1) a on true
$function$

;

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
    'pagos', (select jsonb_object_agg(a.serie || '/' || a.numero, public._pago_alb(a.serie, a.numero)) from golden_albaranes a
              where a.factura = v_f.numero and upper(a.cliente_codigo) = upper(v_cod) and public._pago_alb(a.serie, a.numero) is not null),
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
