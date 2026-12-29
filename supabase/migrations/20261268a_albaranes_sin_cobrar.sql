-- Estado de cuenta: marca qué albaranes sin facturar están sin cobrar (Tito, 29/12/2026, La Barrica). Solo lectura: no toca datos.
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
    'albaranes', coalesce((select jsonb_agg(jsonb_build_object('numero', a.serie || '/' || a.numero, 'fecha', a.fecha, 'total', a.total, 'pago', public._pago_alb(a.serie, a.numero),
          -- lo que falta por cobrar: «pendiente» (11) en Golden sin cobro anotado; los azules solo si consta «lo debe»
          'pend', case when not exists (select 1 from golden_albaranes_cobrados k where k.serie = a.serie and k.numero = a.numero and upper(k.codigo) = upper(v_cod))
            and coalesce((select p.medio = 'debe' from albaran_pagos p where p.serie = a.serie and p.numero = a.numero and upper(p.cliente_codigo) = upper(v_cod) limit 1),
                         a.forma_pago = '11' and not exists (select 1 from clientes c where upper(c.codigo) = upper(v_cod) and c.sin_iva))
            then greatest(0, round(a.total - coalesce(a.a_cuenta, 0), 2)) end) order by a.fecha desc)
        from golden_albaranes a where upper(a.cliente_codigo) = upper(v_cod) and not a.facturado and a.total <> 0), '[]'::jsonb))
  into r;
  return r;
end $function$;
