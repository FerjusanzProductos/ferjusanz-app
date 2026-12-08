-- Tito, 8/12/2026: «que sigan estando presentes ahí hasta que paguen… si lo tengo que recordar 5 veces, me da igual».
-- Antes, al apuntar un aviso el cliente salía de «Hoy toca recordar». Ahora solo sale cuando paga (Golden, cobro confirmado o banco confirmado).
CREATE OR REPLACE FUNCTION public.cobros_recordar(p_dia date DEFAULT ((now() AT TIME ZONE 'Europe/Madrid'::text))::date)
 RETURNS TABLE(codigo text, cliente_id uuid, nombre_comercial text, nombre_fiscal text, telefono text, debe numeric, vencido numeric, n_facturas integer, mas_antigua date, frec text, dia integer, origen text, vence date, avisar_desde date, proximo_aviso date, toca_hoy boolean, atrasado boolean, pago_banco date, pago_banco_importe numeric, pago_sin_confirmar date, ultimo_pago date, ultimo_aviso date, facturas jsonb)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
with pen as (
  select upper(t.codigo) k, t.codigo, t.nombre, t.serie, t.numero, t.fecha_factura, t.vencimiento, t.total,
         greatest(0, round(t.total - coalesce((select sum((p->>'importe')::numeric) from jsonb_array_elements(
           case when jsonb_typeof(t.observacion_partes) = 'array' then t.observacion_partes else '[]'::jsonb end) p), 0)
           - public._cobrado_golden(t.serie, t.numero, t.codigo), 2)) pend
  from golden_tesoreria t
  where t.tipo = 'C' and t.estado = 'PEN'
    and not exists (select 1 from golden_cobros_confirmados c where c.serie = t.serie and c.numero = t.numero and upper(c.codigo) = upper(t.codigo))
), g as (
  select k, min(codigo) codigo, min(nombre) nombre, sum(pend) debe, count(*)::int n, min(coalesce(fecha_factura, vencimiento)) antigua,
         jsonb_agg(jsonb_build_object('serie', serie, 'numero', numero, 'fecha', coalesce(fecha_factura, vencimiento), 'total', total, 'pend', pend)
                   order by coalesce(fecha_factura, vencimiento), numero) facturas
  from pen where pend > 0.009 group by k
), c as (
  select g.*, cl.id cid, cl.nombre_comercial, cl.nombre cl_nombre, cl.telefono, cl.pago_frecuencia, cl.pago_dia,
         b.pagos, b.cada_dias, b.dia_mes, b.ultimo
  from g left join lateral (select * from clientes x where upper(x.codigo) = g.k order by x.activo desc limit 1) cl on true
  left join v_banco_pagos_cliente b on b.cliente_id = cl.id
), f as (
  select c.*,
    case when pago_frecuencia is not null then pago_frecuencia
         when pagos >= 3 and cada_dias <= 10 then 'semanal' when pagos >= 3 and cada_dias <= 20 then 'quincenal' else 'mensual' end fr,
    case when pago_frecuencia is not null then pago_dia::int when pagos >= 3 and cada_dias between 21 and 45 then dia_mes end di,
    case when pago_frecuencia is not null then 'ficha' when pagos >= 3 and cada_dias <= 45 then 'banco' else 'supuesto' end ori
  from c
), v as (
  select f.*, fecha_pago_prevista(antigua, fr, di) ve,
    (select sum((e->>'pend')::numeric) from jsonb_array_elements(f.facturas) e where fecha_pago_prevista((e->>'fecha')::date, f.fr, f.di) < p_dia) venc,
    (select max(a.fecha) from cobro_avisos a where upper(a.codigo) = f.k) av
  from f
), w as (
  select v.*, ultimo_dia_pago(case when ori = 'supuesto' then p_dia - 7 else p_dia end, ve, fr, di) desde,  -- sin costumbre conocida: una semana de margen
    (select max(m.fecha) from banco_movimientos m where m.cliente_id = v.cid and m.tipo = 'entrada' and m.estado = 'confirmado'
       and m.fecha between greatest(antigua, p_dia - 10) and p_dia) pb,
    (select max(m.fecha) from banco_movimientos m where m.cliente_id = v.cid and m.tipo = 'entrada' and m.estado <> 'confirmado'
       and m.fecha between greatest(antigua, p_dia - 10) and p_dia) psc
  from v
), r as (
  select w.*, (desde is not null and pb is null) toca from w
)
select r.codigo, r.cid, r.nombre_comercial, coalesce(r.cl_nombre, r.nombre), r.telefono,
       round(r.debe, 2), round(coalesce(r.venc, 0), 2), r.n, r.antigua,
       r.fr, r.di, r.ori, r.ve, case when r.toca then r.desde end,
       case when r.toca then p_dia when r.ori = 'supuesto' then proximo_dia_pago(greatest(r.ve, p_dia - 6), r.ve, r.fr, r.di) + 7
            else proximo_dia_pago(greatest(r.ve, p_dia + 1), r.ve, r.fr, r.di) end,
       r.toca, r.ve < p_dia,
       r.pb, (select sum(m.importe) from banco_movimientos m where m.cliente_id = r.cid and m.tipo = 'entrada' and m.estado = 'confirmado' and m.fecha = r.pb),
       r.psc, r.ultimo, r.av, r.facturas
from r order by r.toca desc, r.debe desc;
$function$

;
