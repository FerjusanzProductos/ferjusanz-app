-- Revisión 3/12/2026: «viene_de» (pasado a mañana, no se compra) se borra solo si el pedido cambia de día por otro camino
-- (p. ej. desde Semana). Si no, seguiría saliendo «Ya en la furgoneta» y su género no se compraría.
create or replace function public.pasar_a_manana(p_pedidos uuid[])
returns date language plpgsql security definer set search_path to 'public' as $$
declare
  v_rol text := public.rol_actual(); v_yo uuid := auth.uid(); v_gest boolean; r record; v_dia date := null; v_nota text; v_hechos text[] := '{}';
begin
  if v_rol is null then raise exception 'SIN_PERMISO'; end if;
  v_gest := v_rol in ('admin', 'oficina');
  if p_pedidos is null or coalesce(array_length(p_pedidos, 1), 0) = 0 then raise exception 'DATOS_NO_VALIDOS'; end if;
  perform set_config('fj.pasar_a_manana', '1', true);   -- el disparador de abajo sabe que el cambio de día viene de aquí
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

create or replace function public.viene_de_otro_dia()
returns trigger language plpgsql set search_path to 'public' as $$
begin
  if new.viene_de is not null and new.fecha_entrega is distinct from old.fecha_entrega
     and coalesce(current_setting('fj.pasar_a_manana', true), '') <> '1' then new.viene_de := null; end if;
  return new;
end $$;
drop trigger if exists viene_de_otro_dia on public.pedidos;
create trigger viene_de_otro_dia before update of fecha_entrega on public.pedidos
  for each row execute function public.viene_de_otro_dia();
