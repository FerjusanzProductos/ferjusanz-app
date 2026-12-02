-- Tito, 2/12/2026.
-- 1) «sin_cifras»: quien está aquí no ve las cifras de la empresa en la app (Panel de la empresa, paneles, Resumen y correo,
--    Informes para Jorge, Banco). Sí ve cobros, deudas, precios de compra y de venta. Primero: Dani y Cristian.
-- 2) «enlaces_entrada»: enlace personal para entrar sin contraseña (función «entrar»). Solo se guarda la huella SHA-256
--    de la clave, nunca la clave. Solo lo lee el admin; lo escribe Claude con la API. Para quitar un enlace: activo = false.
create table if not exists public.sin_cifras (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nombre text,
  creado timestamptz not null default now()
);
alter table public.sin_cifras enable row level security;
drop policy if exists sin_cifras_leer on public.sin_cifras;
create policy sin_cifras_leer on public.sin_cifras for select to authenticated using (user_id = auth.uid() or rol_actual() = 'admin');
grant select on public.sin_cifras to authenticated;

create table if not exists public.enlaces_entrada (
  user_id uuid primary key references auth.users(id) on delete cascade,
  token_hash text not null unique,
  activo boolean not null default true,
  creado timestamptz not null default now(),
  usado timestamptz
);
alter table public.enlaces_entrada enable row level security;
drop policy if exists enlaces_entrada_admin on public.enlaces_entrada;
create policy enlaces_entrada_admin on public.enlaces_entrada for select to authenticated using (rol_actual() = 'admin');
grant select on public.enlaces_entrada to authenticated;
