-- Contraste con Golden (Tito, 5/12/2026: «si Golden no es igual y hay una diferencia, la corriges el próximo día que se actualice Golden»).
-- importe = lo que vimos pagado en el banco. En cada carga (20261234b): si Golden da para esa factura otro importe, manda Golden
-- (no se pone «CO»), se apunta la diferencia y sale un aviso en el chat para Carmen una sola vez.
alter table public.golden_cobros_confirmados add column if not exists importe numeric, add column if not exists diferencia text;
update public.golden_cobros_confirmados c set importe = g.total from public.golden_tesoreria g
 where c.importe is null and g.tipo = 'C' and g.serie = c.serie and g.numero = c.numero and upper(g.codigo) = upper(c.codigo);
