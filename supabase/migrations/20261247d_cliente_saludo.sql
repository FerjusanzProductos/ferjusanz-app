-- A quién se saluda en los mensajes al cliente (Tito, 6/12/2026: «buenas tardes Molinero y se llama Álvaro»): nombre de la persona.
-- Si está vacío, el mensaje dice solo «Buenas tardes:» (sin el nombre del negocio).
alter table public.clientes add column if not exists saludo text;
