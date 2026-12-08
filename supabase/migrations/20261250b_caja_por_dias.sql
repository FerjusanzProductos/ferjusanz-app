-- Caja día a día (Tito, 8/12/2026: «que añada… texto explicando dinero, he pagado esto por tal… este dinero pertenece a tal… que sea por día, comprobaciones»).
-- 1. «Explicación» libre en cada apunte (nota). Añadirla o cambiarla después no pide motivo (como el justificante), pero queda en el registro.
-- 2. Cierre de cada día: lo que Carmen ha contado en la caja y lo que decía la app en ese momento (para ver si cuadra).
alter table public.caja_movimientos add column if not exists nota text;
create or replace function public.caja__antes() returns trigger language plpgsql security definer set search_path = public as $$
declare
  d jsonb := '{}'::jsonb; c text; acc text;
  o jsonb; n jsonb;
begin
  if tg_op = 'DELETE' then raise exception 'Un apunte de caja no se borra: anúlalo con un motivo'; end if;
  if tg_op = 'INSERT' then
    new.creado_por := auth.uid(); new.created_at := now(); new.anulado := false;
    new.modificado_por := null; new.modificado_en := null; new.motivo_cambio := null;
    return new;
  end if;
  -- UPDATE
  if old.anulado then raise exception 'Este apunte está anulado: ya no se puede cambiar'; end if;
  if new.id <> old.id or new.creado_por is distinct from old.creado_por or new.created_at <> old.created_at then
    raise exception 'Eso no se puede cambiar'; end if;
  o := to_jsonb(old); n := to_jsonb(new);
  foreach c in array array['caja', 'fecha', 'tipo', 'importe', 'persona', 'nif', 'cliente_id', 'proveedor_id', 'concepto', 'documento', 'justificante_ruta', 'nota', 'anulado'] loop
    if (o -> c) is distinct from (n -> c) then d := d || jsonb_build_object(c, jsonb_build_object('antes', o -> c, 'despues', n -> c)); end if;
  end loop;
  if d = '{}'::jsonb then new.motivo_cambio := null; return new; end if;
  acc := case when new.anulado then 'anulado'
              when (d - 'documento' - 'justificante_ruta' - 'nota') = '{}'::jsonb then 'justificante'
              else 'cambio' end;
  if acc = 'anulado' and (d - 'anulado') <> '{}'::jsonb then raise exception 'Al anular no se puede cambiar nada más'; end if;
  if acc in ('cambio', 'anulado') and coalesce(btrim(new.motivo_cambio), '') = '' then
    raise exception 'Hay que poner el motivo'; end if;
  insert into public.caja_cambios (movimiento_id, accion, detalle, motivo)
    values (new.id, acc, d, nullif(btrim(coalesce(new.motivo_cambio, '')), ''));
  new.modificado_por := auth.uid(); new.modificado_en := now(); new.motivo_cambio := null;
  return new;
end $$;


create table if not exists public.caja_cierres (
  caja smallint not null check (caja in (1, 2)),
  fecha date not null,
  contado numeric(12,2) not null check (contado >= 0),
  saldo_app numeric(12,2) not null,
  nota text,
  creado_por uuid default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (caja, fecha));
alter table public.caja_cierres enable row level security;
grant select, insert, update on public.caja_cierres to authenticated;
drop policy if exists leer on public.caja_cierres;
create policy leer on public.caja_cierres for select to authenticated using (rol_actual() in ('oficina', 'admin'));
drop policy if exists apuntar on public.caja_cierres;
create policy apuntar on public.caja_cierres for insert to authenticated with check (rol_actual() in ('oficina', 'admin'));
drop policy if exists corregir on public.caja_cierres;
create policy corregir on public.caja_cierres for update to authenticated using (rol_actual() in ('oficina', 'admin')) with check (rol_actual() in ('oficina', 'admin'));
-- quién y cuándo lo vuelve a contar: siempre el que lo hace ahora
create or replace function public.caja_cierres__quien() returns trigger language plpgsql security definer set search_path = public as $$
begin new.creado_por := auth.uid(); new.created_at := now(); return new; end $$;
drop trigger if exists trg_caja_cierres_quien on public.caja_cierres;
create trigger trg_caja_cierres_quien before insert or update on public.caja_cierres for each row execute function public.caja_cierres__quien();
