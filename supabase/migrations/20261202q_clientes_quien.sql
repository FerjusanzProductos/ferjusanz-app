-- «Quién es» del cliente: solo para el equipo. La app lo pone al lado del nombre
-- (p. ej. «TRANSGOURMET (Anuja)») y nunca en albaranes, facturas ni la página del cliente.
alter table public.clientes add column if not exists quien text;
comment on column public.clientes.quien is 'Quién es (interno): sale al lado del nombre en la app, nunca en documentos del cliente';
update public.clientes set quien = 'Anuja' where codigo = 'ANUJA' and quien is null;
