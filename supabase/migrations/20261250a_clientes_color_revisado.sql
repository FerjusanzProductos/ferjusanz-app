-- Clientes azules y naranjas (Tito, 8/12/2026: «que Carmen lo ponga en la app… señalar los clientes que son naranjas o azules para que conste»).
-- El color sigue en clientes.sin_iva (true = azul). Esta columna guarda cuándo se confirmó; vacía = sin revisar (cuenta como naranja).
alter table public.clientes add column if not exists color_revisado timestamptz;
notify pgrst, 'reload schema';
