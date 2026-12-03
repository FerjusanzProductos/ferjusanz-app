-- Compra y previstos (Tito, 3/12/2026).
--  1) «Pasar a mañana»: el pedido recuerda de qué día viene (pedidos.viene_de): su género ya va en la furgoneta y NO se vuelve a comprar.
--  2) Previstos: cuando entra el pedido de verdad de ese cliente para ese día (por WhatsApp, a mano, Dani…), el previsto se descarta solo.
--     («hoy coincidían muchos»). No se toca si el nuevo también viene de un pedido fijo.
--  3) Lo comprado en Mercamadrid, compartido entre todos (compra_dia): al marcarlo se guarda cuánto se compró.
--  4) Compra extra: si después de empezar la compra de un día entra o sube algo, aviso al móvil de TODOS (y Jarvis).
-- __REF__ = proyecto (real hvydnjaswdexttogsyen, pruebas pbeuxbwbpmlanbhhnpgy): se cambia al lanzarlo.

-- 1) ---------------------------------------------------------------------------------------------
alter table public.pedidos add column if not exists viene_de date;
comment on column public.pedidos.viene_de is 'Día en que no se pudo entregar (pasar a mañana): su género ya va en la furgoneta y no se compra';

create or replace function public.pasar_a_manana(p_pedidos uuid[])
returns date language plpgsql security definer set search_path to 'public' as $$
declare
  v_rol text := public.rol_actual(); v_yo uuid := auth.uid(); v_gest boolean; r record; v_dia date := null; v_nota text; v_hechos text[] := '{}';
begin
  if v_rol is null then raise exception 'SIN_PERMISO'; end if;
  v_gest := v_rol in ('admin', 'oficina');
  if p_pedidos is null or coalesce(array_length(p_pedidos, 1), 0) = 0 then raise exception 'DATOS_NO_VALIDOS'; end if;
  for r in select id, fecha_entrega, repartidor_id, estado, archivado, notas from public.pedidos where id = any(p_pedidos) order by id for update loop
    if r.estado = 'anulado' or coalesce(r.archivado, false) then raise exception 'PEDIDO_NO_DISPONIBLE'; end if;
    if exists (select 1 from public.entregas e where e.pedido_id = r.id) then raise exception 'PEDIDO_YA_ENTREGADO'; end if;
    if not v_gest and r.repartidor_id is distinct from v_yo then raise exception 'PEDIDO_DE_OTRO'; end if;
    v_dia := r.fecha_entrega + 1;
    if extract(dow from v_dia) = 0 then v_dia := v_dia + 1; end if;
    if r.repartidor_id is not null and not (r.repartidor_id::text || v_dia::text) = any(v_hechos) then
      v_hechos := v_hechos || (r.repartidor_id::text || v_dia::text);
      update public.pedidos set orden_reparto = orden_reparto + 1
       where fecha_entrega = v_dia and repartidor_id = r.repartidor_id and orden_reparto is not null and id <> all(p_pedidos);
    end if;
    v_nota := '⚠ URGENTE: llegar pronto (no se pudo llevar el ' || to_char(r.fecha_entrega, 'DD/MM') || ')';
    update public.pedidos set fecha_entrega = v_dia, viene_de = coalesce(viene_de, r.fecha_entrega),
      orden_reparto = case when r.repartidor_id is null then null else 1 end,
      notas = case when coalesce(notas, '') like '⚠ URGENTE%' then notas else v_nota || coalesce(' · ' || nullif(notas, ''), '') end
     where id = r.id;
  end loop;
  return v_dia;
end $$;

-- 2) ---------------------------------------------------------------------------------------------
create or replace function public.descartar_previsto_al_llegar()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if new.estado not in ('previsto', 'anulado') and not coalesce(new.archivado, false) and coalesce(new.hash_origen, '') not like 'fijo:%' then
    update public.pedidos set estado = 'anulado', notas = concat_ws(' · ', nullif(notas, ''), 'Descartado solo: llegó el pedido de verdad')
     where cliente_id = new.cliente_id and fecha_entrega = new.fecha_entrega and estado = 'previsto' and id <> new.id;
  end if;
  return null;
end $$;
drop trigger if exists descartar_previsto on public.pedidos;
create trigger descartar_previsto after insert or update of estado, fecha_entrega, cliente_id on public.pedidos
  for each row execute function public.descartar_previsto_al_llegar();

-- 3) ---------------------------------------------------------------------------------------------
create table if not exists public.compra_dia (
  fecha date not null, producto_id uuid not null references public.productos(id), unidad text not null,
  cantidad numeric not null, por uuid default auth.uid(), en timestamptz not null default now(),
  primary key (fecha, producto_id, unidad));
alter table public.compra_dia enable row level security;
drop policy if exists leer on public.compra_dia;
create policy leer on public.compra_dia for select using (public.rol_actual() is not null);

create or replace function public.marcar_comprado(p_fecha date, p_producto uuid, p_unidad text, p_cantidad numeric)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if public.rol_actual() is null then raise exception 'SIN_PERMISO'; end if;
  if p_cantidad is null then delete from public.compra_dia where fecha = p_fecha and producto_id = p_producto and unidad = p_unidad; return; end if;
  insert into public.compra_dia (fecha, producto_id, unidad, cantidad, por, en) values (p_fecha, p_producto, p_unidad, p_cantidad, auth.uid(), now())
  on conflict (fecha, producto_id, unidad) do update set cantidad = excluded.cantidad, por = excluded.por, en = excluded.en;
end $$;
revoke all on function public.marcar_comprado(date, uuid, text, numeric) from public, anon;
grant execute on function public.marcar_comprado(date, uuid, text, numeric) to authenticated;

-- 4) ---------------------------------------------------------------------------------------------
create or replace function public.avisar_movil(p_titulo text, p_texto text, p_todos boolean)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  perform net.http_post(
    url := 'https://__REF__.supabase.co/functions/v1/aviso-oficina',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-jarvis-cron', (select valor from public.jarvis_ajustes where clave = 'cron_secreto')),
    body := jsonb_build_object('titulo', left(p_titulo, 80), 'texto', left(p_texto, 1000), 'todos', p_todos, 'ir', 'compras'));
exception when others then null; -- un fallo del aviso nunca impide guardar el pedido
end $$;
revoke all on function public.avisar_movil(text, text, boolean) from public, anon, authenticated;

create or replace function public.compra_extra_aviso(p_lineas uuid[])
returns void language plpgsql security definer set search_path to 'public' as $$
declare v text; n int;
begin
  if coalesce(array_length(p_lineas, 1), 0) = 0 then return; end if;
  select string_agg(coalesce(nullif(c.nombre_comercial, ''), c.nombre) || ': ' || trim(to_char(l.cantidad_pedida, 'FM999990.###')) || ' ' || l.unidad_pedida || ' ' || pr.nombre
           || case when cd.producto_id is not null then ' (YA COMPRADO: comprar más)' else '' end, ' · ' order by c.nombre), count(*)
    into v, n
    from public.lineas_pedido l join public.pedidos p on p.id = l.pedido_id join public.clientes c on c.id = p.cliente_id join public.productos pr on pr.id = l.producto_id
    left join public.compra_dia cd on cd.fecha = p.fecha_entrega and cd.producto_id = l.producto_id and cd.unidad = l.unidad_pedida
   where l.id = any(p_lineas) and l.estado <> 'no_disponible' and p.estado not in ('previsto', 'anulado') and not coalesce(p.archivado, false) and p.viene_de is null
     and exists (select 1 from public.compra_dia x where x.fecha = p.fecha_entrega);
  if n > 0 then perform public.avisar_movil('🛒 Compra extra', v || '. Míralo en Compras › Qué comprar.', true); end if;
exception when others then null;
end $$;
revoke all on function public.compra_extra_aviso(uuid[]) from public, anon, authenticated;

create or replace function public.compra_extra_lineas()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if tg_op = 'INSERT' then perform public.compra_extra_aviso(array(select id from nuevas));
  else perform public.compra_extra_aviso(array(select n.id from nuevas n join viejas o on o.id = n.id
                                               where n.cantidad_pedida > o.cantidad_pedida or n.producto_id <> o.producto_id or n.unidad_pedida <> o.unidad_pedida));
  end if;
  return null;
end $$;
drop trigger if exists compra_extra_ins on public.lineas_pedido;
create trigger compra_extra_ins after insert on public.lineas_pedido referencing new table as nuevas
  for each statement execute function public.compra_extra_lineas();
drop trigger if exists compra_extra_upd on public.lineas_pedido;
create trigger compra_extra_upd after update on public.lineas_pedido referencing old table as viejas new table as nuevas
  for each statement execute function public.compra_extra_lineas();

create or replace function public.compra_extra_pedido()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  -- un previsto que se confirma, o un pedido que cambia de día, después de empezar la compra
  if (old.estado = 'previsto' and new.estado not in ('previsto', 'anulado')) or new.fecha_entrega <> old.fecha_entrega then
    perform public.compra_extra_aviso(array(select id from public.lineas_pedido where pedido_id = new.id));
  end if;
  return null;
end $$;
drop trigger if exists compra_extra_ped on public.pedidos;
create trigger compra_extra_ped after update of estado, fecha_entrega on public.pedidos
  for each row execute function public.compra_extra_pedido();
