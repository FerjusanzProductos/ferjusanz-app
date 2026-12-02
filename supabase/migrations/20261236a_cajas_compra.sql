-- Formatos de caja de Mercamadrid sacados de las compras de Golden (Tito, 2/12/2026: «solo se compran cajas enteras… calcula lo que va a sobrar»).
-- Lo rellena scripts/cajas-golden.mjs (se puede volver a lanzar). Solo lectura para la app; no toca precios.
create table if not exists public.cajas_compra (
  producto_id uuid not null references public.productos(id) on delete cascade,
  trae numeric not null check (trae > 0),
  unidad text not null,
  veces integer not null default 0,
  origen text not null default 'golden',
  actualizado timestamptz not null default now(),
  primary key (producto_id, trae)
);
alter table public.cajas_compra enable row level security;
drop policy if exists leer on public.cajas_compra;
create policy leer on public.cajas_compra for select using (public.rol_actual() is not null);
