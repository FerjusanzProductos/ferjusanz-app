-- Documentos de la empresa (Tito, 8/12/2026: «para que las tengas… por si algún día te pido algo»).
-- Tarjeta del CIF, DNI… Solo los ve un admin; nadie los cambia ni los borra desde la app (se suben por la API de Supabase).
create table if not exists public.documentos_empresa (
  id bigserial primary key,
  nombre text not null,
  archivo text not null,               -- el PDF en base64
  tipo text not null default 'application/pdf',
  nota text,
  created_at timestamptz not null default now()
);
alter table public.documentos_empresa enable row level security;
drop policy if exists solo_admin on public.documentos_empresa;
create policy solo_admin on public.documentos_empresa for select to authenticated using (public.rol_actual() = 'admin');
revoke insert, update, delete on public.documentos_empresa from anon, authenticated;
