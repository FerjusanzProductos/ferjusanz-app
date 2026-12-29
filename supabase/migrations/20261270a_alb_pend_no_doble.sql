-- Un albarán que ya va dentro de una factura no cuenta además suelto, aunque la copia de albaranes de Golden llegue después que la de facturas (29/12/2026). Solo lectura.
create or replace function public._alb_pend(a golden_albaranes) returns numeric
language sql stable set search_path to 'public' as $$
  select case when not a.facturado
      and not exists (select 1 from golden_lineas l where l.albaran = 'Alb. ' || a.serie || '/' || a.numero || ' de ' || to_char(a.fecha, 'DD/MM/YYYY'))
      and not exists (select 1 from golden_albaranes_cobrados k where k.serie = a.serie and k.numero = a.numero and upper(k.codigo) = upper(a.cliente_codigo))
      and coalesce((select p.medio = 'debe' from albaran_pagos p where p.serie = a.serie and p.numero = a.numero and upper(p.cliente_codigo) = upper(a.cliente_codigo) limit 1),
                   a.forma_pago = '11' and not exists (select 1 from clientes c where upper(c.codigo) = upper(a.cliente_codigo) and c.sin_iva))
    then greatest(0, round(a.total - coalesce(a.a_cuenta, 0), 2)) end
$$;
-- Para que el seguro de _alb_pend no frene la ficha
create index if not exists golden_lineas_albaran_idx on public.golden_lineas (albaran);
