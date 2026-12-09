-- Preguntas a Carmen: albaranes de meses anteriores que siguen sin factura en Golden y de los que no sabemos cómo se pagaron.
-- Se puede lanzar cuantas veces se quiera (no repite: clave única). Las dudas van a Carmen (perfil «Carmen Segura»).
insert into dudas (clave, tipo, para, titulo, detalle, opciones, pide_fecha, datos)
select 'alb:' || a.serie || '/' || a.numero, 'albaran', (select id from perfiles where nombre = 'Carmen Segura' limit 1),
  coalesce(nullif(a.nombre_comercial, ''), a.nombre_fiscal, a.cliente_codigo) || ': albarán ' || a.serie || '/' || a.numero || ' del ' || to_char(a.fecha, 'DD/MM/YYYY') || ' (' || replace(to_char(a.total, 'FM999990D00'), '.', ',') || ' €)',
  'No está en ninguna factura de Golden. ¿Cómo se pagó?',
  '[{"v":"efectivo","t":"💶 Pagado en efectivo"},{"v":"datafono","t":"💳 Pagado con datáfono"},{"v":"transferencia","t":"🏦 Pagado por transferencia"},{"v":"otra_factura","t":"🧾 Va en otra factura"},{"v":"debe","t":"⏳ No está pagado: lo debe"},{"v":"anulado","t":"❌ Anulado / no se llegó a servir"}]'::jsonb,
  true, jsonb_build_object('serie', a.serie, 'numero', a.numero, 'cliente', a.cliente_codigo, 'fecha', a.fecha, 'total', a.total)
from golden_albaranes a
where not a.facturado and a.total <> 0 and a.fecha < date_trunc('month', current_date - 10)   -- el mes anterior, solo cuando Carmen ya ha facturado (a partir del día 11)
  and not exists (select 1 from albaran_pagos p where p.serie = a.serie and p.numero = a.numero)
  and not exists (select 1 from clientes c where upper(c.codigo) = upper(a.cliente_codigo) and c.sin_iva)   -- azules: siempre en efectivo
on conflict (clave) do nothing;
update dudas set para = (select id from perfiles where nombre = 'Carmen Segura' limit 1) where para is null;
select tipo, count(*) from dudas group by 1;
