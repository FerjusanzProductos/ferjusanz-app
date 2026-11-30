-- Pone como cobradas en la copia de la app las facturas de golden_cobros_confirmados que Golden sigue dando «PEN».
-- Lo repite scripts/golden/compras-sql.py en cada carga. Cuando Carmen las marque en Golden, ya llegan 'CO' solas.
update golden_tesoreria g set estado = 'CO', fecha_cobro_pago = coalesce(g.fecha_cobro_pago, c.fecha_cobro), actualizado = now()
from golden_cobros_confirmados c
where g.tipo = 'C' and g.estado = 'PEN' and g.serie = c.serie and g.numero = c.numero and upper(g.codigo) = upper(c.codigo);
