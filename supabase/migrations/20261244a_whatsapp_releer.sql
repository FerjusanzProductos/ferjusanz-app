-- WhatsApp: volver a leer sola la tarjeta que quedó «sin leer» porque la IA no respondía
-- (Tito, 5/12/2026, foto de La Figal del 4/12: sin saldo en Claude y Gemini saturado).
alter table public.whatsapp_pedidos add column if not exists medio_id text;      -- número del archivo (foto/audio) en 360dialog
alter table public.whatsapp_pedidos add column if not exists intentos int not null default 0;

-- SOLO EN LA BASE REAL (en pruebas no hay webhook): cada 5 minutos la función «whatsapp» lee
-- una tarjeta sin leer de los 2 últimos días (hasta 12 intentos). Mismo secreto que la reunión de las 7.
-- select cron.schedule('whatsapp_releer', '*/5 * * * *', $$
--   select net.http_post(
--     url := 'https://hvydnjaswdexttogsyen.supabase.co/functions/v1/whatsapp',
--     headers := jsonb_build_object('Content-Type', 'application/json',
--       'x-jarvis-cron', (select valor from public.jarvis_ajustes where clave = 'cron_secreto')),
--     body := '{}'::jsonb);
-- $$);
