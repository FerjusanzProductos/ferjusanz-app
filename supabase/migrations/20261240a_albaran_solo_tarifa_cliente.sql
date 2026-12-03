-- Parte 4 del flujo del día (Tito, 3/12/2026: «es lógico que se tiene que entregar el Albarán con peso y con precio»).
--  1) clientes.tarifa: qué tarifa le toca al poner precios según la compra (colectivos = compra + 0,20 · hostelería = compra + 0,40).
--     Vacío = la app lo deduce del nombre (colegio, residencia, escuela… = colectivos; el resto, hostelería).
--  2) Albarán solo: cuando un pedido tiene TODO pesado (ninguna línea por hacer) y con precio lo que se sirve,
--     se cierra solo y se crea su albarán, igual que al pulsar «Terminar» (terminar_pedido).

alter table public.clientes add column if not exists tarifa text check (tarifa in ('colectivos', 'hosteleria'));
comment on column public.clientes.tarifa is 'Tarifa al poner precios según la compra: colectivos (+0,20) u hosteleria (+0,40). Vacío = según el nombre';

create or replace function public.albaran_solo(p_pedido uuid)
returns integer language plpgsql security definer set search_path to 'public' as $$
declare v_estado text; v_arch boolean; v_num integer;
begin
  select estado, coalesce(archivado, false) into v_estado, v_arch from public.pedidos where id = p_pedido for update;
  if v_estado is null or v_estado not in ('pendiente', 'en_preparacion') or v_arch then return null; end if;
  -- algo sin preparar, o algo que se sirve sin precio (o por kilo sin pesar): todavía no
  if not exists (select 1 from public.lineas_pedido where pedido_id = p_pedido) then return null; end if;
  if exists (select 1 from public.lineas_pedido l where l.pedido_id = p_pedido and (
        l.estado = 'pendiente'
     or (l.estado <> 'no_disponible' and coalesce(l.peso_real, 1) <> 0 and (l.precio is null or (l.unidad_precio = 'kg' and l.peso_real is null))))) then
    return null; end if;
  -- lo que no se sirve no cuenta: un pedido entero sin nada que servir no se cierra solo
  if not exists (select 1 from public.lineas_pedido l where l.pedido_id = p_pedido and l.estado <> 'no_disponible' and coalesce(l.peso_real, 1) <> 0) then return null; end if;
  update public.pedidos set estado = 'terminado' where id = p_pedido;
  select numero into v_num from public.albaranes where pedido_id = p_pedido;
  if v_num is null then insert into public.albaranes (pedido_id) values (p_pedido) returning numero into v_num; end if;
  return v_num;
end $$;
revoke all on function public.albaran_solo(uuid) from public, anon, authenticated;

create or replace function public.albaran_solo_lineas()
returns trigger language plpgsql security definer set search_path to 'public' as $$
declare v uuid;
begin
  for v in select distinct pedido_id from nuevas loop perform public.albaran_solo(v); end loop;
  return null;
end $$;
drop trigger if exists albaran_solo on public.lineas_pedido;
create trigger albaran_solo after update on public.lineas_pedido referencing new table as nuevas
  for each statement execute function public.albaran_solo_lineas();
