-- Estado de cuenta en la ficha del cliente (Tito, 6/12/2026): lo mismo que su página (portal_facturas), pero para la oficina,
-- por el id del cliente y SIN crear su enlace al portal (abrir la ficha no debe escribir nada). Solo lee; no cambia importes.
-- portal_facturas pasa a llamar a _cuenta_codigo: el cálculo es el mismo, letra por letra (antes estaba dentro de portal_facturas).
create or replace function public._cuenta_codigo(v_cod text)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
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
           (select jsonb_agg(jsonb_build_object('numero', a.serie || '/' || a.numero, 'n', a.numero, 'fecha', a.fecha, 'total', a.total) order by a.fecha, a.numero)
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
    'albaranes', coalesce((select jsonb_agg(jsonb_build_object('numero', a.serie || '/' || a.numero, 'fecha', a.fecha, 'total', a.total) order by a.fecha desc)
        from golden_albaranes a where upper(a.cliente_codigo) = upper(v_cod) and not a.facturado and a.total <> 0), '[]'::jsonb))
  into r;
  return r;
end $$;
revoke all on function public._cuenta_codigo(text) from public, anon, authenticated;

create or replace function public.portal_facturas(p_token text)
returns jsonb language sql stable security definer set search_path to 'public' as $$
  select public._cuenta_codigo(public._portal_codigo(p_token));
$$;
revoke all on function public.portal_facturas(text) from public;
grant execute on function public.portal_facturas(text) to anon, authenticated;

create or replace function public.estado_cuenta_cliente(p_cliente uuid)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
begin
  if coalesce(public.rol_actual(), '') not in ('oficina', 'admin') then raise exception 'SIN_PERMISO'; end if;
  return public._cuenta_codigo((select codigo from public.clientes where id = p_cliente));
end $$;
revoke all on function public.estado_cuenta_cliente(uuid) from public, anon;
grant execute on function public.estado_cuenta_cliente(uuid) to authenticated;
