-- 📄 Documentos de cada cliente (ficha firmada, condiciones…) en su ficha de la app (Tito, 18/12/2026: «que quede dentro de la app cuando busco su cliente»).
-- Almacén privado «clientes-docs»; carpeta = id del cliente. Solo oficina y admin ven, suben y cambian.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('clientes-docs', 'clientes-docs', false, 15728640, array['application/pdf', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;
drop policy if exists clientes_docs_ver on storage.objects;
drop policy if exists clientes_docs_subir on storage.objects;
drop policy if exists clientes_docs_cambiar on storage.objects;
create policy clientes_docs_ver on storage.objects for select to authenticated using (bucket_id = 'clientes-docs' and public.rol_actual() = any (array['oficina', 'admin']));
create policy clientes_docs_subir on storage.objects for insert to authenticated with check (bucket_id = 'clientes-docs' and public.rol_actual() = any (array['oficina', 'admin']));
create policy clientes_docs_cambiar on storage.objects for update to authenticated using (bucket_id = 'clientes-docs' and public.rol_actual() = any (array['oficina', 'admin']));
