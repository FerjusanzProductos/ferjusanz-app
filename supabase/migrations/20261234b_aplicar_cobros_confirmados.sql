-- Pone como cobradas en la copia de la app las facturas de golden_cobros_confirmados que Golden sigue dando «PEN».
-- Lo repite scripts/golden/compras-sql.py en cada carga. Cuando Carmen las marque en Golden, ya llegan 'CO' solas.
-- Antes, apunta si Golden aún la da pendiente (lista «Carmen: marcar en Golden», 20261245a); si ya no, sale de su lista.
-- Contraste (20261245b): si el importe de Golden no es el pagado en el banco, manda Golden y se avisa a Carmen en el chat (una vez).
update golden_cobros_confirmados c set pendiente_golden = exists (select 1 from golden_tesoreria g
  where g.tipo = 'C' and g.estado = 'PEN' and g.serie = c.serie and g.numero = c.numero and upper(g.codigo) = upper(c.codigo));
with dif as (
  update golden_cobros_confirmados c set diferencia = 'Golden da ' || g.total || ' € y el banco ' || c.importe || ' €'
  from golden_tesoreria g
  where c.importe is not null and c.diferencia is null and g.tipo = 'C' and g.serie = c.serie and g.numero = c.numero
    and upper(g.codigo) = upper(c.codigo) and abs(g.total - c.importe) >= 0.01
  returning c.serie, c.numero, c.codigo, c.diferencia)
insert into mensajes (autor, texto)
select (select id from perfiles order by (id = 'dd57089e-662e-48cc-b888-cf52ea1eeea2') desc, (rol = 'admin') desc limit 1), '⚠️ Carmen: la factura ' || serie || '/' || numero || ' (' || codigo || ') no cuadra con el pago del banco: ' || diferencia || '. En la app queda como dice Golden; revísala.'
from dif;
update golden_tesoreria g set estado = 'CO', fecha_cobro_pago = coalesce(g.fecha_cobro_pago, c.fecha_cobro), actualizado = now()
from golden_cobros_confirmados c
where g.tipo = 'C' and g.estado = 'PEN' and g.serie = c.serie and g.numero = c.numero and upper(g.codigo) = upper(c.codigo)
  and (c.importe is null or abs(g.total - c.importe) < 0.01);
