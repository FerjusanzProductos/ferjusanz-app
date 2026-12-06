-- Su página (portal del cliente, ?c=token): sus facturas de Golden, lo que debe y los albaranes sin facturar, y cada factura con sus líneas
-- (Tito, 6/12/2026: «que ese registro de cada cliente se pueda enviar por WhatsApp y por correo… no me han mandado la factura…
-- lo que debe es esto… que puedan clicar en sus facturas… y en el portal de clientes también»).
-- security definer: el cliente no tiene usuario; solo ve lo SUYO por el token de su enlace (cliente_enlaces). Solo lee. Sin costes ni márgenes.

create or replace function public._portal_codigo(p_token text)
returns text language sql stable security definer set search_path to 'public' as $$
  select c.codigo from public.cliente_enlaces e join public.clientes c on c.id = e.cliente_id
  where p_token is not null and length(p_token) = 32 and e.token = p_token and c.codigo is not null;
$$;
revoke all on function public._portal_codigo(text) from public, anon, authenticated;

create or replace function public.portal_facturas(p_token text)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare v_cod text := public._portal_codigo(p_token); v_desde date := (now() at time zone 'Europe/Madrid')::date - 400; r jsonb;
begin
  if v_cod is null then return jsonb_build_object('ok', false); end if;
  with t as (
    select t.serie, t.numero, t.estado, t.fecha_cobro_pago, t.vencimiento,
           greatest(0, round(t.total - coalesce((select sum((p->>'importe')::numeric) from jsonb_array_elements(
             case when jsonb_typeof(t.observacion_partes) = 'array' then t.observacion_partes else '[]'::jsonb end) p), 0), 2)) pend,
           exists (select 1 from golden_cobros_confirmados c where c.serie = t.serie and c.numero = t.numero and upper(c.codigo) = upper(t.codigo)) conf
    from golden_tesoreria t where t.tipo = 'C' and upper(t.codigo) = upper(v_cod)
  ), f as (
    select f.numero, f.serie, f.fecha, f.base, f.total, t.estado, t.fecha_cobro_pago, t.pend, t.conf,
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
        'pend', case when estado = 'PEN' and not conf then pend end, 'pagada_el', case when estado = 'CO' then fecha_cobro_pago end, 'albaranes', albaranes)
        order by fecha desc, numero desc) from f), '[]'::jsonb),
    'albaranes', coalesce((select jsonb_agg(jsonb_build_object('numero', a.serie || '/' || a.numero, 'fecha', a.fecha, 'total', a.total) order by a.fecha desc)
        from golden_albaranes a where upper(a.cliente_codigo) = upper(v_cod) and not a.facturado and a.total <> 0), '[]'::jsonb))
  into r;
  return r;
end $$;
revoke all on function public.portal_facturas(text) from public;
grant execute on function public.portal_facturas(text) to anon, authenticated;

-- Una factura con sus líneas (sin coste), solo si es de ese cliente
create or replace function public.portal_factura(p_token text, p_numero text)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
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
    'lineas', coalesce((select jsonb_agg(jsonb_build_object('albaran', albaran, 'descripcion', descripcion, 'cantidad', cantidad, 'precio', precio, 'iva', iva, 'neto', coalesce(neto, round(importe / (1 + coalesce(iva, 0) / 100), 2))) order by orden)
                        from golden_lineas where factura_numero = v_f.numero and not coalesce(repetida, false)), '[]'::jsonb));
end $$;
revoke all on function public.portal_factura(text, text) from public;
grant execute on function public.portal_factura(text, text) to anon, authenticated;
