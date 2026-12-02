-- Lista de ofertas: envío semanal (Tito, 2/12/2026: «El correo semanal que sea el martes a las 8 am»).
-- ultimo_envio: fecha del último correo (para no mandar dos la misma semana). estado «baja»: contestó «baja», no se le escribe más.
alter table public.lista_ofertas add column if not exists ultimo_envio date;
alter table public.lista_ofertas drop constraint if exists lista_ofertas_estado_check;
alter table public.lista_ofertas add constraint lista_ofertas_estado_check check (estado in ('pendiente', 'aprobado', 'rechazado', 'baja'));
