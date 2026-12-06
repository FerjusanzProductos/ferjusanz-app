-- Deudas de clientes: albaranes de Golden, avisos de cobro y «a quién toca recordar hoy» (Tito, 6/12/2026: «Que salgan sus albaranes.
-- Facturas y pago… Pendiente y debe cuando busco en cliente… Listado de lo que deben… Albaranes sueltos sin estar cobrados… mensaje cordial…
-- recordamos su día de fecha en la que suele pagar… programado… que se vaya actualizando»).
-- Todo sale de Golden (golden_tesoreria, golden_albaranes) y del banco. No cambia facturas, cobros ni precios.

-- 1) Albaranes de Golden (Tipo A de «Cabecera Facturacion»). Copia: la rellena scripts/golden/albaranes-sql.py en cada carga.
create table if not exists public.golden_albaranes (
  contador int primary key,              -- «Contador» de Golden
  serie text, numero text, fecha date,
  cliente_codigo text, nombre_fiscal text, nombre_comercial text,
  base numeric, total numeric, forma_pago text,
  facturado boolean not null default false,
  factura text,                          -- «P/20.633» cuando ya está facturado
  a_cuenta numeric,
  observaciones text,
  actualizado timestamptz not null default now());
create index if not exists golden_albaranes_cli on public.golden_albaranes (upper(cliente_codigo)) where not facturado;
alter table public.golden_albaranes enable row level security;
revoke all on public.golden_albaranes from anon;
drop policy if exists leer on public.golden_albaranes;
create policy leer on public.golden_albaranes for select to authenticated using (rol_actual() = any (array['oficina','admin']));

-- 2) Avisos de cobro que alguien ha mandado (a mano, con el botón de WhatsApp o copiando el texto). Nunca se manda nada solo.
create table if not exists public.cobro_avisos (
  id bigint generated always as identity primary key,
  codigo text not null,                  -- código del cliente en Golden
  fecha date not null default (now() at time zone 'Europe/Madrid')::date,
  importe numeric,
  como text,                             -- 'whatsapp' | 'copiado'
  usuario uuid default auth.uid(),
  creado timestamptz not null default now());
create index if not exists cobro_avisos_cod on public.cobro_avisos (upper(codigo), fecha desc);
alter table public.cobro_avisos enable row level security;
revoke all on public.cobro_avisos from anon;
drop policy if exists leer on public.cobro_avisos;
drop policy if exists apuntar on public.cobro_avisos;
create policy leer on public.cobro_avisos for select to authenticated using (rol_actual() = any (array['oficina','admin']));
create policy apuntar on public.cobro_avisos for insert to authenticated with check (rol_actual() = any (array['oficina','admin']) and usuario = auth.uid());
grant select, insert on public.cobro_avisos to authenticated;

-- 3) Día en que le toca pagar una factura (igual que fechaPrevista() de la app). Mensual sin día: el 7 del mes siguiente.
create or replace function public.fecha_pago_prevista(ff date, frec text, dia int)
returns date language sql immutable set search_path = public as $$
  select case
    when ff is null then null
    when frec = 'contado' then ff
    when frec = 'quincenal' then ff + 15
    when frec = 'semanal' and dia between 1 and 7 then ff + (((dia - extract(isodow from ff)::int + 6) % 7) + 1)
    when frec = 'semanal' then ff + 7
    else (date_trunc('month', ff) + interval '1 month')::date
         + (least(coalesce(dia, 7), extract(day from date_trunc('month', ff) + interval '2 month' - interval '1 day')::int) - 1)
  end;
$$;

-- Primer día habitual de pago en o después de «base» (mensual: su día cada mes; semanal: su día de la semana; si no, cada 7 o 15 días desde «vence»).
create or replace function public.proximo_dia_pago(base date, vence date, frec text, dia int)
returns date language sql immutable set search_path = public as $$
  with m as (select date_trunc('month', base)::date m0)
  select case
    when frec = 'semanal' and dia between 1 and 7 then base + ((dia - extract(isodow from base)::int + 7) % 7)
    when frec in ('semanal', 'contado') then vence + (ceil(greatest(base - vence, 0) / 7.0) * 7)::int
    when frec = 'quincenal' then vence + (ceil(greatest(base - vence, 0) / 15.0) * 15)::int
    else (select case when d >= base then d else
            ((m0 + interval '1 month')::date + (least(coalesce(dia, 7), extract(day from m0 + interval '2 month' - interval '1 day')::int) - 1)) end
          from (select m0, m0 + (least(coalesce(dia, 7), extract(day from m0 + interval '1 month' - interval '1 day')::int) - 1) d from m) x)
  end;
$$;

-- Último día habitual de pago en o antes de «p» (el aviso que toca desde entonces hasta que alguien lo mande o pague).
create or replace function public.ultimo_dia_pago(p date, vence date, frec text, dia int)
returns date language sql immutable set search_path = public as $$
  with m as (select date_trunc('month', p)::date m0)
  select case
    when vence is null or vence > p then null
    when frec = 'semanal' and dia between 1 and 7 then p - ((extract(isodow from p)::int - dia + 7) % 7)
    when frec in ('semanal', 'contado') then vence + (floor((p - vence) / 7.0) * 7)::int
    when frec = 'quincenal' then vence + (floor((p - vence) / 15.0) * 15)::int
    else (select case when d <= p then d else
            ((m0 - interval '1 month')::date + (least(coalesce(dia, 7), extract(day from m0 - interval '1 day')::int) - 1)) end
          from (select m0, m0 + (least(coalesce(dia, 7), extract(day from m0 + interval '1 month' - interval '1 day')::int) - 1) d from m) x)
  end;
$$;

-- 4) Quién debe, cuánto, desde cuándo, cuándo suele pagar y si toca recordárselo.
--    toca_hoy: ya ha llegado su día habitual de pago (y la factura más antigua ya tocaba pagarla), sigue sin pagar
--    y nadie le ha mandado el aviso desde ese día. Se quita solo al mandar el aviso (cobro_avisos), al confirmar su pago
--    en el banco o cuando Golden la da por cobrada. avisar_desde = desde qué día le toca.
--    Si no se sabe cuándo paga («supuesto»: el 7 del mes siguiente), se le da una semana más antes de recordárselo.
--    «vencido» = lo que ya tenía que haber pagado según su costumbre (no la fecha de Golden, que es la de la factura).
--    security invoker: lo ve quien puede ver la tesorería de Golden (oficina y admin). La tarea de las mañanas lo lee por la API.
drop function if exists public.cobros_recordar(date);
create or replace function public.cobros_recordar(p_dia date default (now() at time zone 'Europe/Madrid')::date)
returns table(codigo text, cliente_id uuid, nombre_comercial text, nombre_fiscal text, telefono text,
  debe numeric, vencido numeric, n_facturas int, mas_antigua date,
  frec text, dia int, origen text, vence date, avisar_desde date, proximo_aviso date, toca_hoy boolean, atrasado boolean,
  pago_banco date, pago_banco_importe numeric, pago_sin_confirmar date, ultimo_pago date, ultimo_aviso date, facturas jsonb)
language sql stable security invoker set search_path = public as $$
with pen as (
  select upper(t.codigo) k, t.codigo, t.nombre, t.serie, t.numero, t.fecha_factura, t.vencimiento, t.total,
         greatest(0, round(t.total - coalesce((select sum((p->>'importe')::numeric) from jsonb_array_elements(
           case when jsonb_typeof(t.observacion_partes) = 'array' then t.observacion_partes else '[]'::jsonb end) p), 0), 2)) pend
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
  select w.*, (desde is not null and pb is null and (av is null or av < desde)) toca from w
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
$$;
grant execute on function public.cobros_recordar(date) to authenticated;
grant execute on function public.fecha_pago_prevista(date, text, int) to authenticated;
grant execute on function public.proximo_dia_pago(date, date, text, int) to authenticated;
grant execute on function public.ultimo_dia_pago(date, date, text, int) to authenticated;

-- Comprobación de las fechas (falla si el cálculo cambia sin querer)
do $$ begin
  assert fecha_pago_prevista('2026-10-31', 'mensual', null) = '2026-11-07', 'mensual sin día';
  assert fecha_pago_prevista('2026-01-31', 'mensual', 30) = '2026-02-28', 'mensual día 30 en febrero';
  assert fecha_pago_prevista('2026-12-04', 'semanal', 5) = '2026-12-11', 'semanal viernes desde viernes';
  assert fecha_pago_prevista('2026-12-03', 'semanal', 5) = '2026-12-04', 'semanal viernes desde jueves';
  assert proximo_dia_pago('2026-12-06', '2026-11-07', 'mensual', null) = '2026-12-07', 'mensual ya pasado';
  assert proximo_dia_pago('2026-12-08', '2026-11-07', 'mensual', null) = '2027-01-07', 'mensual al mes siguiente';
  assert proximo_dia_pago('2026-12-06', '2026-11-10', 'mensual', 10) = '2026-12-10', 'mensual este mes';
  assert proximo_dia_pago('2026-12-07', '2026-12-07', 'mensual', 7) = '2026-12-07', 'hoy';
  assert proximo_dia_pago('2026-12-06', '2026-12-01', 'semanal', 1) = '2026-12-07', 'semanal lunes';
  assert proximo_dia_pago('2026-12-06', '2026-12-01', 'quincenal', null) = '2026-12-16', 'quincenal';
  assert ultimo_dia_pago('2026-12-07', '2026-12-05', 'mensual', 5) = '2026-12-05', 'día 5 cayó en sábado: toca el lunes';
  assert ultimo_dia_pago('2026-12-03', '2026-11-05', 'mensual', 5) = '2026-11-05', 'aún no ha llegado el de este mes';
  assert ultimo_dia_pago('2026-12-03', '2026-12-05', 'mensual', 5) is null, 'todavía no le toca';
  assert ultimo_dia_pago('2026-12-07', '2026-11-30', 'semanal', 5) = '2026-12-04', 'semanal viernes';
end $$;
