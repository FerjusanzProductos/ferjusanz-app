-- Pone como cobradas en la copia de la app las facturas de golden_cobros_confirmados que Golden sigue dando «PEN».
-- Lo repite scripts/golden/compras-sql.py en cada carga. Cuando Carmen las marque en Golden, ya llegan 'CO' solas.
-- Antes, apunta si Golden aún la da pendiente (lista «Carmen: marcar en Golden», 20261245a); si ya no, sale de su lista.
update golden_cobros_confirmados c set pendiente_golden = exists (select 1 from golden_tesoreria g
  where g.tipo = 'C' and g.estado = 'PEN' and g.serie = c.serie and g.numero = c.numero and upper(g.codigo) = upper(c.codigo));
update golden_tesoreria g set estado = 'CO', fecha_cobro_pago = coalesce(g.fecha_cobro_pago, c.fecha_cobro), actualizado = now()
from golden_cobros_confirmados c
where g.tipo = 'C' and g.estado = 'PEN' and g.serie = c.serie and g.numero = c.numero and upper(g.codigo) = upper(c.codigo);
