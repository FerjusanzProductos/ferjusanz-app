-- Informe del datáfono para Jorge (Tito, 09/12/2026: «Sí, ponlo en Informes para Jorge»). Cada cobro del datáfono que llega en el
-- cuaderno 43 del banco, con de quién es y qué albaranes paga. Lo rehace scripts/banco/tpv-clientes.py --guardar (cada día, tarea
-- «Dudas de Carmen»). La app lo enseña en «📤 Informes para Jorge» por semanas. Solo lectura para oficina y admin.
create table if not exists public.tpv_cobros (
  aparato text not null,
  dia date not null,            -- día de la venta (el DDMM del concepto)
  abono date not null,          -- día que llegó al banco
  importe numeric(12,2) not null,
  nivel text not null check (nivel in ('seguro', 'posible', 'sin identificar')),
  clientes text,
  documentos text,
  diferencia numeric(12,2),
  primary key (aparato, dia)
);
alter table public.tpv_cobros enable row level security;
drop policy if exists leer on public.tpv_cobros;
create policy leer on public.tpv_cobros for select to authenticated using ((select rol_actual()) = any (array['oficina','admin']));
-- Dani y Cristian (sin_cifras) no ven cifras de la empresa (REGLAS_INTERNAS): fuera.
drop policy if exists leer on public.tpv_cobros;
create policy leer on public.tpv_cobros for select to authenticated using ((select rol_actual()) = any (array['oficina','admin'])
  and not exists (select 1 from public.sin_cifras s where s.user_id = (select auth.uid())));
