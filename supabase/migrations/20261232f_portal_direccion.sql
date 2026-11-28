-- Portal de clientes: el cliente ve también su dirección de entrega (dirección y CP), para comprobarla (Tito, 28/11/2026).
CREATE OR REPLACE FUNCTION public.portal_cliente(p_token text, p_desde date DEFAULT NULL::date, p_hasta date DEFAULT NULL::date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
                                declare v_cli uuid; v_nom jsonb; v_lista jsonb; v_lim date := public._portal_limite(); v_desde date;
                                begin
                                  if p_token is null or length(p_token) <> 32 then return jsonb_build_object('ok', false); end if;
                                    select cliente_id into v_cli from public.cliente_enlaces where token = p_token;
                                      if v_cli is null then return jsonb_build_object('ok', false); end if;
                                        v_desde := coalesce(p_desde, date_trunc('month', current_date)::date);
                                          if v_lim is not null and v_desde < v_lim then v_desde := v_lim; end if;
                                            select jsonb_build_object('nombre', c.nombre, 'nombre_comercial', c.nombre_comercial, 'nif', c.nif, 'direccion', c.direccion, 'codigo_postal', c.codigo_postal, 'localidad', c.localidad) into v_nom from public.clientes c where c.id = v_cli;
                                              select coalesce(jsonb_agg(public._albaran_json(x.pedido_id) - 'firma_png' order by x.fecha desc, x.numero desc), '[]'::jsonb) into v_lista
                                                  from (select a.pedido_id, a.fecha, a.numero from public.albaranes a join public.pedidos p on p.id = a.pedido_id join public.albaran_portal ap on ap.pedido_id = a.pedido_id
                                                             where p.cliente_id = v_cli and a.numero is not null and a.estado = 'emitido' and a.fecha >= v_desde and a.fecha <= coalesce(p_hasta, current_date)
                                                                        order by a.fecha desc, a.numero desc limit 200) x;
                                                                          return jsonb_build_object('ok', true, 'cliente', v_nom, 'albaranes', v_lista, 'limite', v_lim);
                                                                          end $function$

;
