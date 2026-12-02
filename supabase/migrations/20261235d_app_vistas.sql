-- Qué versión de la app tiene cada móvil (Tito, 2/12/2026: el iPhone de su padre parecía tener una versión vieja
-- y no quiere tocar su móvil). La app apunta sola, al abrirse, su versión, desde qué dirección se abrió y el móvil.
-- Solo lo ve el admin. No guarda nada más.
create table if not exists public.app_vistas (
  user_id uuid not null references auth.users(id) on delete cascade,
  movil text not null,
  version text,
  origen text,
  visto timestamptz not null default now(),
  primary key (user_id, movil)
);
alter table public.app_vistas enable row level security;
drop policy if exists app_vistas_propia on public.app_vistas;
create policy app_vistas_propia on public.app_vistas for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists app_vistas_admin on public.app_vistas;
create policy app_vistas_admin on public.app_vistas for select to authenticated using (rol_actual() = 'admin');
grant select, insert, update on public.app_vistas to authenticated;
