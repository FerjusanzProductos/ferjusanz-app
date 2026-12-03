-- «Así va tu pedido», como Amazon (Tito, 3/12/2026: «que yo en todo momento, e incluso los clientes que están esperando
-- su pedido, puedan ver por dónde va su pedido en tiempo real»).
-- Pasos: 1 Recibido · 2 Preparando · 3 Preparado · 4 En la furgoneta · 5 En camino · 6 Entregado.
-- «En camino» = su repartidor ya ha empezado a entregar ese día, o es el siguiente y todo está cargado.
-- Al cliente solo se le dice cuántas entregas van antes que la suya: nunca nombres de otros clientes.

create or replace function public._seguimiento_pedido(p_pedido uuid)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare p record; v_tot int; v_prep int; v_carg int; v_antes int := null; v_ent timestamptz; v_empezo boolean := false; v_paso int;
  v_hoy date := (now() at time zone 'Europe/Madrid')::date;
begin
  select id, fecha_entrega, estado, repartidor_id, orden_reparto into p from public.pedidos where id = p_pedido;
  if p.id is null then return null; end if;
  select count(*), count(*) filter (where l.estado <> 'pendiente'),
         count(*) filter (where l.estado = 'no_disponible' or coalesce(l.peso_real, 1) = 0
                           or exists (select 1 from public.carga_lineas c where c.linea_id = l.id and c.cargado))
    into v_tot, v_prep, v_carg from public.lineas_pedido l where l.pedido_id = p.id;
  select max(e.entregado_at) into v_ent from public.entregas e where e.pedido_id = p.id;
  if p.repartidor_id is not null then
    v_empezo := p.fecha_entrega = v_hoy and exists (select 1 from public.entregas e join public.pedidos q on q.id = e.pedido_id
                  where q.repartidor_id = p.repartidor_id and q.fecha_entrega = p.fecha_entrega);
    if p.orden_reparto is not null then
      select count(*) into v_antes from public.pedidos q
       where q.repartidor_id = p.repartidor_id and q.fecha_entrega = p.fecha_entrega and q.id <> p.id
         and q.estado not in ('anulado', 'previsto') and not coalesce(q.archivado, false)
         and q.orden_reparto is not null and q.orden_reparto < p.orden_reparto
         and not exists (select 1 from public.entregas e where e.pedido_id = q.id);
    end if;
  end if;
  v_paso := case
    when v_ent is not null then 6
    when v_tot > 0 and v_carg = v_tot and p.fecha_entrega = v_hoy and (v_empezo or v_antes = 0) then 5
    when v_tot > 0 and v_carg = v_tot then 4
    when v_tot > 0 and v_prep = v_tot or p.estado = 'terminado' then 3
    when v_prep > 0 or p.estado = 'en_preparacion' then 2
    else 1 end;
  return jsonb_build_object('pedido', p.id, 'fecha', p.fecha_entrega, 'paso', v_paso, 'entregado_at', v_ent,
    'antes', case when v_paso = 5 then v_antes end, 'lineas', v_tot, 'preparadas', v_prep, 'cargadas', v_carg);
end $$;
revoke all on function public._seguimiento_pedido(uuid) from public, anon, authenticated;

-- Para el cliente, con el enlace de su página (?c=…): sus pedidos de hoy (o el próximo si hoy no tiene).
create or replace function public.portal_seguimiento(p_token text)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare v_cli uuid; v_hoy date := (now() at time zone 'Europe/Madrid')::date; v_dia date; v jsonb;
begin
  if p_token is null or length(p_token) <> 32 then return jsonb_build_object('ok', false); end if;
  select cliente_id into v_cli from public.cliente_enlaces where token = p_token;
  if v_cli is null then return jsonb_build_object('ok', false); end if;
  select min(fecha_entrega) into v_dia from public.pedidos
   where cliente_id = v_cli and fecha_entrega >= v_hoy and estado not in ('anulado', 'previsto') and not coalesce(archivado, false);
  if v_dia is null then return jsonb_build_object('ok', true, 'pedidos', '[]'::jsonb); end if;
  select coalesce(jsonb_agg(public._seguimiento_pedido(id) order by created_at), '[]'::jsonb) into v from public.pedidos
   where cliente_id = v_cli and fecha_entrega = v_dia and estado not in ('anulado', 'previsto') and not coalesce(archivado, false);
  return jsonb_build_object('ok', true, 'pedidos', v);
end $$;
revoke all on function public.portal_seguimiento(text) from public;
grant execute on function public.portal_seguimiento(text) to anon, authenticated;

-- Para el equipo: todos los pedidos de un día con su paso.
create or replace function public.seguimiento_dia(p_fecha date)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare v jsonb;
begin
  if public.rol_actual() is null then raise exception 'SIN_PERMISO'; end if;
  select coalesce(jsonb_agg(public._seguimiento_pedido(p.id) || jsonb_build_object('cliente', coalesce(nullif(c.nombre_comercial, ''), c.nombre),
           'repartidor', r.nombre, 'orden', p.orden_reparto) order by r.nombre nulls last, p.orden_reparto nulls last, c.nombre), '[]'::jsonb)
    into v from public.pedidos p join public.clientes c on c.id = p.cliente_id left join public.perfiles r on r.id = p.repartidor_id
   where p.fecha_entrega = p_fecha and p.estado not in ('anulado', 'previsto') and not coalesce(p.archivado, false);
  return v;
end $$;
revoke all on function public.seguimiento_dia(date) from public, anon;
grant execute on function public.seguimiento_dia(date) to authenticated;
