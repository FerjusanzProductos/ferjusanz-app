-- Ofertas de la semana que se renuevan solas (Tito, 28/12/2026: «Lo de ofertas aunque caduque que se genere de nuevo»).
-- Si no queda ninguna oferta con precio vigente, la última tanda pasa a la semana actual (lunes a domingo) con los mismos productos y precios.
-- Si hay ofertas vigentes no toca nada. No cambia precios ni reactiva las quitadas (activa = false).
create or replace function public.renovar_ofertas_semana() returns int
language plpgsql security definer set search_path = public as $$
declare v_hoy date := (now() at time zone 'Europe/Madrid')::date; v_lunes date := date_trunc('week', v_hoy)::date; n int;
begin
  if exists (select 1 from recomendaciones where activa and precio is not null and coalesce(hasta, v_hoy) >= v_hoy) then return 0; end if;
  update recomendaciones set desde = v_lunes, hasta = v_lunes + 6
   where activa and precio is not null
     and hasta = (select max(hasta) from recomendaciones where activa and precio is not null);
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.renovar_ofertas_semana() from public, anon, authenticated;
-- Cada noche a las 00:10-01:10 (Madrid): así también vale si las ofertas caducan a mitad de semana.
select cron.schedule('ofertas_semana', '10 23 * * *', 'select public.renovar_ofertas_semana()');
