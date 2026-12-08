-- «🧮 Volver a contar» no borra lo contado antes (revisor, 8/12/2026: en la caja nada se borra): cada recuento sustituido queda aquí.
create table if not exists public.caja_cierres_historial (
  id bigserial primary key, caja smallint not null, fecha date not null, contado numeric(12,2), saldo_app numeric(12,2), nota text,
  contado_por uuid, contado_el timestamptz, sustituido_por uuid default auth.uid(), sustituido_el timestamptz not null default now());
alter table public.caja_cierres_historial enable row level security;
grant select on public.caja_cierres_historial to authenticated;
drop policy if exists leer on public.caja_cierres_historial;
create policy leer on public.caja_cierres_historial for select to authenticated using (rol_actual() in ('oficina', 'admin'));
create or replace function public.caja_cierres__quien() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' then
    insert into public.caja_cierres_historial (caja, fecha, contado, saldo_app, nota, contado_por, contado_el)
      values (old.caja, old.fecha, old.contado, old.saldo_app, old.nota, old.creado_por, old.created_at);
  end if;
  new.creado_por := auth.uid(); new.created_at := now(); return new;
end $$;
