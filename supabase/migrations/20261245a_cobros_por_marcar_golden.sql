-- Cobros que la app ya da por cobrados (golden_cobros_confirmados) y Carmen aún tiene que marcar en Golden
-- (Tito, 5/12/2026: «ponlo dentro de lo pendiente que tiene que hacer Carmen… color y alerta… tú ya actualízalo en nuestra aplicación»).
-- pendiente_golden lo recalcula 20261234b en cada carga de Golden: cuando Golden la trae cobrada, se quita sola de la lista de Carmen.
alter table public.golden_cobros_confirmados add column if not exists pendiente_golden boolean not null default true;
drop policy if exists leer on public.golden_cobros_confirmados;
create policy leer on public.golden_cobros_confirmados for select to authenticated using (puede_ver_cobros());
