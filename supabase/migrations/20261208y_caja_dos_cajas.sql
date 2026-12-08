-- Dos cajas, como las lleva Carmen (Tito, 8/12/2026: «sí» a empezar con los saldos de sus hojas del 3/12).
--   Caja 1 = lo que pagan los clientes en efectivo. Caja 2 = gastos del día (desayunos, comidas, cajas, parte de sueldo…), clientes varios y redondeos.
-- 1. Columna «caja» (1 o 2) en los apuntes; los que ya hubiera quedan en la 1.
-- 2. Cambiar de caja un apunte también queda en el registro de cambios y pide motivo.
alter table public.caja_movimientos add column if not exists caja smallint not null default 1 check (caja in (1, 2));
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
  foreach c in array array['caja', 'fecha', 'tipo', 'importe', 'persona', 'nif', 'cliente_id', 'proveedor_id', 'concepto', 'documento', 'justificante_ruta', 'anulado'] loop
    if (o -> c) is distinct from (n -> c) then d := d || jsonb_build_object(c, jsonb_build_object('antes', o -> c, 'despues', n -> c)); end if;
  end loop;
  if d = '{}'::jsonb then new.motivo_cambio := null; return new; end if;
  acc := case when new.anulado then 'anulado'
              when (d - 'documento' - 'justificante_ruta') = '{}'::jsonb then 'justificante'
              else 'cambio' end;
  if acc = 'anulado' and (d - 'anulado') <> '{}'::jsonb then raise exception 'Al anular no se puede cambiar nada más'; end if;
  if acc in ('cambio', 'anulado') and coalesce(btrim(new.motivo_cambio), '') = '' then
    raise exception 'Hay que poner el motivo'; end if;
  insert into public.caja_cambios (movimiento_id, accion, detalle, motivo)
    values (new.id, acc, d, nullif(btrim(coalesce(new.motivo_cambio, '')), ''));
  new.modificado_por := auth.uid(); new.modificado_en := now(); new.motivo_cambio := null;
  return new;
end $$;

-- 3. Saldos de las últimas hojas de Carmen (lanzado aparte en las dos bases, 8/12/2026):
-- insert into caja_movimientos (caja, fecha, tipo, importe, persona, concepto, documento) values
--  (1, '2026-12-03', 'entrada', 2647.22, 'Carmen (hoja de Excel)', 'Saldo inicial', 'Hoja CAJA1 nº 73, saldo al 3/12/2026'),
--  (2, '2026-12-03', 'entrada', 1902.27, 'Carmen (hoja de Excel)', 'Saldo inicial', 'Hoja CAJA2 nº 68, saldo al 3/12/2026');
