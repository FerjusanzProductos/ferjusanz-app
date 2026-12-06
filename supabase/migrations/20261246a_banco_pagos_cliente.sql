-- Pagos de cada cliente según el banco (Tito, 6/12/2026: «añade las fechas de pago de los que lo suelen hacer, últimas fechas de pago…
-- que quede reflejado cuando yo busco un cliente»).
-- Una fila por cliente con: nº de pagos, último pago (fecha e importe), día del mes en que suele pagar y cada cuántos días paga.
-- Sale de banco_movimientos (entradas con cliente: las confirmadas por la oficina y las propuestas por scripts/banco/subir-banco.mjs).
-- security_invoker: se ve con los permisos de quien mira (el banco, solo oficina y admin). No crea ni cambia datos.
create or replace view public.v_banco_pagos_cliente with (security_invoker = true) as
with p as (
  select cliente_id, fecha, importe, estado,
         fecha - lag(fecha) over (partition by cliente_id order by fecha) as hueco
  from public.banco_movimientos
  where tipo = 'entrada' and cliente_id is not null
)
select cliente_id,
       count(*)::int as pagos,
       count(*) filter (where estado = 'confirmado')::int as confirmados,
       max(fecha) as ultimo,
       (array_agg(importe order by fecha desc))[1] as ultimo_importe,
       round(avg(importe), 2) as medio,
       sum(importe) filter (where fecha >= current_date - 365) as ultimo_anio,
       (percentile_disc(0.5) within group (order by extract(day from fecha)))::int as dia_mes,
       (percentile_disc(0.5) within group (order by hueco))::int as cada_dias
from p
group by cliente_id;

grant select on public.v_banco_pagos_cliente to authenticated;
