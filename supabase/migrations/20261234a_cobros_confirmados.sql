-- Cobros que Golden tiene «pendientes» pero que ya están pagados (Tito, 30/11/2026: caso Pizza Jardín / Catena,
-- P/19880 de 138,46 € pagada en mayo y sin apuntar en Golden). Se apunta aquí, y 20261234b la pone 'CO' en la copia
-- de la app después de cada carga (la carga vuelve a poner el estado de Golden). Sin políticas: solo SQL/servicio.
create table if not exists public.golden_cobros_confirmados (
  serie text not null,
  numero text not null,
  codigo text not null,
  fecha_cobro date,          -- día real del pago si se sabe (banco); si no, null
  nota text,
  creado timestamptz not null default now(),
  primary key (serie, numero, codigo)
);
alter table public.golden_cobros_confirmados enable row level security;
insert into public.golden_cobros_confirmados (serie, numero, codigo, nota)
values ('P', '19880', 'CATENA', 'Tito 30/11/2026: pagada en mayo; Carmen no la marcó en Golden')
on conflict do nothing;
