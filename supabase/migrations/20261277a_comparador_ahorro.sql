-- «Ved lo que os ahorráis» (Tito, 31/12/2026): cada listado de precios se manda a un cliente con un enlace privado a la web.
-- El cliente sube su factura o albarán, se transcribe y se compara producto a producto con ese listado.
-- Solo añade dos tablas. No toca precios, clientes ni pedidos. El archivo del cliente NO se guarda, solo lo leído.
-- Lo de fuera entra únicamente por la función «comparador» (clave de servicio); la app lo lee con oficina y admin.
create table if not exists public.comparador_enlaces (
  id uuid primary key default gen_random_uuid(),
  clave text not null unique default replace(gen_random_uuid()::text, '-', ''),
  lista_id uuid not null references public.listas_precios(id) on delete cascade,
  nombre text not null default '',            -- para quién es
  anulado boolean not null default false,     -- true = el enlace deja de abrir
  visitas integer not null default 0,
  visto_at timestamptz,
  creado_por uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists comparador_enlaces_lista on public.comparador_enlaces (lista_id);
create table if not exists public.comparador_lecturas (
  id uuid primary key default gen_random_uuid(),
  enlace_id uuid not null references public.comparador_enlaces(id) on delete cascade,
  documento jsonb,                            -- lo transcrito: proveedor, fecha, líneas
  resultado jsonb,                            -- lo que vio el cliente: pagado, nuestro, ahorro, líneas
  resultado_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists comparador_lecturas_enlace on public.comparador_lecturas (enlace_id, created_at desc);
alter table public.comparador_enlaces enable row level security;
alter table public.comparador_lecturas enable row level security;
revoke all on public.comparador_enlaces, public.comparador_lecturas from anon;
drop policy if exists leer on public.comparador_enlaces;
create policy leer on public.comparador_enlaces for select to authenticated using (rol_actual() = any (array['oficina', 'admin']));
drop policy if exists crear on public.comparador_enlaces;
create policy crear on public.comparador_enlaces for insert to authenticated with check (rol_actual() = any (array['oficina', 'admin']));
drop policy if exists cambiar on public.comparador_enlaces;
create policy cambiar on public.comparador_enlaces for update to authenticated using (rol_actual() = any (array['oficina', 'admin'])) with check (rol_actual() = any (array['oficina', 'admin']));
drop policy if exists leer on public.comparador_lecturas;
create policy leer on public.comparador_lecturas for select to authenticated using (rol_actual() = any (array['oficina', 'admin']));

-- Aviso al móvil la primera vez que un cliente ve su resultado.
create or replace function public.comparador_avisar() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare v_nom text;
begin
  if new.resultado is not null and old.resultado is null then
    select coalesce(nullif(e.nombre, ''), l.nombre) into v_nom from comparador_enlaces e join listas_precios l on l.id = e.lista_id where e.id = new.enlace_id;
    perform public.avisar_movil('💶 Han comparado su factura: ' || coalesce(v_nom, ''),
      'Pagan ' || coalesce(new.resultado->>'pagado', '?') || ' € y con nosotros serían ' || coalesce(new.resultado->>'nuestro', '?') || ' €. Míralo en Comercial → Listas → «💶 Lo que se ahorra».');
  end if;
  return new;
end $$;
revoke all on function public.comparador_avisar() from public, anon, authenticated;
drop trigger if exists comparador_avisar on public.comparador_lecturas;
create trigger comparador_avisar after update on public.comparador_lecturas for each row execute function public.comparador_avisar();
