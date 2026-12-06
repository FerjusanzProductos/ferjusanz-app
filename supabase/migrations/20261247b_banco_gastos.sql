-- Salidas del banco clasificadas (Tito, 6/12/2026: «Gastos y cobros con todo. Recuerda lo de las nóminas y gastos de oficina y tal»).
-- Mismas reglas que scripts/banco/gastos-banco.py (Excel de la 4501), adaptadas al concepto del fichero C43:
--   «referencia · ORDENANTE o COMERCIO · concepto libre · beneficiario». En las transferencias que mandamos nosotros el 2.º trozo
--   es Ferjusanz, así que se mira el concepto libre y el beneficiario. Solo lee: no cambia movimientos.
-- en_resultado: cuenta en la Cuenta de resultados como gasto. Mercancía (ya está en el coste de Golden) y nóminas/Seguridad Social
-- (ya en gastos_personal) no; préstamo, Hacienda, socios y traspasos tampoco (salen aparte).
create or replace function public.banco_clave(concepto text)
returns text language sql immutable set search_path = public as $$
  select case when p2 ~* '^FERJUSANZ' and p3 <> '' then upper(p3 || ' / ' || p4) else upper(p2) end
  from (select regexp_replace(regexp_replace(regexp_replace(split_part(concepto, ' · ', 2),
               '^Fecha de operaci[oó]n: \S+ ', '', 'i'), '^CORE', ''), '^[0-9]{8}[A-Z]{3} ', '') p2,
               split_part(concepto, ' · ', 3) p3, split_part(concepto, ' · ', 4) p4) x;
$$;

create or replace function public.banco_clase(concepto text, importe numeric)
returns table(grupo text, gasto text, en_resultado boolean)
language sql immutable set search_path = public as $$
  with k as (select banco_clave(concepto) k)
  select g, c, r from k, lateral (select * from (values
    (1, k ~ '^(\S+ / )?(NOMINA|SUELDO|SIELDO)', 'Nóminas', 'Nóminas (transferencias)', false),
    (2, k ~ '(TGSS|SEGURIDAD SOCIAL)', 'Seguridad Social e IRPF', 'Seguridad Social (TGSS)', false),
    (3, k ~ 'I\.?R\.?P\.?F\.? MOD\.? ?111', 'Seguridad Social e IRPF', 'IRPF de las nóminas (modelo 111)', false),
    (4, k ~ '^LIQUIDACION/FINIQ', 'Personal (otros)', 'Finiquito', true),
    (5, k ~ '^EUROPREVEN', 'Personal (otros)', 'Prevención de riesgos laborales', true),
    (6, k ~ '^PREVENTIA', 'Personal (otros)', 'Formación', true),
    (10, k ~ '^(PAGARE|FRUTAS|FRUTS|PATATAS|EUROPATATAS|PALACIOS ROCA|COMERCIO DE PATAT|GREEN SELECT|HIJOS DE SINFOROS|MANGUAN|EJ GALVEZ|MORENO HUERTA|CENTRIMERCA|HERMANOS BONILLA|RIEGO FRESH|FRUITS CMR|JOSE M NADADOR|EUROPEA DE FRUTAS|RIAZA|IBERICA DE PATATA|CIA FRU VER|TORRES HNOS|FACTURAS? |FAC\.|ALB\. N|MITAD FACTURA|SEGUNDA MITAD|PAGO FACTURA)'
        or k ~ '/ (EL PARLENO|COMERCIAL PATALETA|PYFEM|RECTIFICADOS CAS|HERMANOS FERNANDEZ)', 'Proveedores (mercancía)', 'Pagos a proveedores de género', false),
    (11, k = 'MERCAMADRID' and round(importe, 2) <> 68.40, 'Proveedores (mercancía)', 'Compras con tarjeta en los puestos', false),
    (20, k ~ '^TELEFURGO', 'Furgonetas', 'Alquiler de furgonetas (Telefurgo)', true),
    (21, k ~ '^TRANSOLVER', 'Furgonetas', 'Leasing (Transolver)', true),
    (22, k ~ '^(KINTO|PAGO LEASING FERN|RCI BANQUE)', 'Furgonetas', 'Renting / leasing de furgoneta', true),
    (23, k ~ '^PAGO DE FURGONETA', 'Furgonetas', 'Pago de furgoneta', true),
    (24, k ~ '^(FACTURA TOYOTA|AUTOS SANCHEZ|ACR HORTALEZA)', 'Furgonetas', 'Taller', true),
    (25, k ~ '^AGUILA NEUMATICOS', 'Furgonetas', 'Neumáticos', true),
    (26, k ~ '^ITV', 'Furgonetas', 'ITV', true),
    (27, k ~ '^(CASTELLANA DE AUT|VIA T)', 'Furgonetas', 'Peajes y Vía T', true),
    (28, k ~ '^(HNOS LLORENTE|GASOLINERA|E\.? ?S\.|ES AUTOVIA|ESTACION|MOEVE|CEPSA|SEMUTRANSA|REPSOL|GALP|BP )', 'Furgonetas', 'Gasoil', true),
    (30, k ~ '^MERCAMADRID PUNTO', 'Mercamadrid', 'Entradas a Mercamadrid', true),
    (31, k ~ '^MERCAMADRID' and round(importe, 2) = 68.40, 'Mercamadrid', 'Abono de parking', true),
    (40, k ~ '^(DELOLEGAL|PECO ROJO|FISCONSA|GOLDEN SOFT|SEVIAM|.*MYBOX)', 'Gestoría y servicios', 'Gestoría, Golden y servicios', true),
    (41, k ~ '^(VODAFONE|ORANGE)', 'Oficina', 'Teléfonos', true),
    (42, k ~ '^(GOOGLE|TIKTOK)', 'Oficina', 'Google y TikTok', true),
    (43, k ~ '^(FERRETERIA|LAUDELAN|MANTENIMIENTO|COMPRA CON TARJETA|ESTANCO)', 'Oficina', 'Compras pequeñas con tarjeta', true),
    (44, k ~ '^(HIDROGESTION|COMERCIALIZADORA REGULADA|CANAL DE ISABEL|IBERDROLA|ENDESA|NATURGY)', 'Oficina', 'Luz, gas y agua', true),
    (45, k ~ '^(ALQUILER DESPACHO|PARTE PROPORCIONA)', 'Oficina', 'Alquiler (ya en gastos fijos)', false),
    (50, k ~ '^(AXA|ALLIANZ|ZURICH|OCCIDENT|MAPFRE)', 'Seguros', 'Seguros', true),
    (51, k ~ '^(RESTAURANTE|BURGER|NARCEA|MACHUPICHU|ASADOR|BAR |LA BARRIKA|CASTILLEJO|ALDEA DEL FRESNO|SANSE I)', 'Comidas', 'Desayunos y comidas', true),
    (52, k ~ '^MASTER CORPORATE', 'Tarjeta de empresa', 'Recibo de la tarjeta Mastercard', true),
    (53, k ~ '^(SERVICIO FACTURAS|SERV\.|INTERES\.|PRECIO|CUOTA T\.|LIQUIDACION CTA|PAGO TIMBRES|T\.PLANAMYCOMMERCE|PR\.|TARIFA PLANA|MANTENIMIENTO TPV|V\.NEGOCIOS|C\.AGROBANK)', 'Banco', 'Comisiones, intereses y datáfono', true),
    (54, k ~ '^(ITP|PAGO AYTO|AYUNTAMIENTO|ORGANISMO AUTONOMO)', 'Impuestos y tasas', 'Ayuntamiento (IBI, tasas) e ITP', true),
    (55, k ~ '^DIF\.INGRESO CAJERO', 'Descuadres', 'Descuadre al ingresar efectivo', true),
    (56, k ~ '^DEVOLUCI[OÓ]N CHEQUE|^PRECIO DEVOL', 'Banco', 'Cheques devueltos', true),
    (59, k ~ 'ERROR CUENTA BANCARIA', 'Fuera de resultados', 'Devoluciones a clientes (pagaron a otra cuenta)', false),
    (60, k ~ 'PRESTAMO', 'Fuera de resultados', 'Préstamo (cuotas)', false),
    (61, k ~ '^LUBRIMATIC', 'Fuera de resultados', 'Lubrimatic (deuda de 2025)', false),
    (62, k ~ '^(TRASPASO A FERNAN|FERNANDO SANZ|TRASFE A FERNANDO|JULIAN SANZ|TRASPASO )', 'Fuera de resultados', 'Pagos a los socios fuera de nómina', false),
    (63, k ~ '(IMPUESTOS|PAGO HACIENDA|I\.V\.A\.|MODELO 303|MOD\. ?115|MOD\. ?303)', 'Fuera de resultados', 'Hacienda (IVA y retenciones del alquiler)', false),
    (64, k ~ 'DETIR|EMBARGOS', 'Fuera de resultados', 'Anticipos devueltos y embargos', false),
    (65, k ~ '^(FERJUSANZ|PAGO TRASPASOS)', 'Fuera de resultados', 'Traspasos a otra cuenta', false),
    (99, true, 'Por identificar', 'Sin clasificar', true)
  ) v(o, ok, g, c, r) where ok order by o limit 1) x;
$$;

-- Una fila por salida del banco, con su tipo de gasto. security_invoker: con los permisos de quien mira (banco: oficina y admin).
create or replace view public.v_banco_gastos with (security_invoker = true) as
select m.id, m.cuenta, m.fecha, m.importe, m.concepto, m.estado, m.persona, c.grupo, c.gasto, c.en_resultado
from public.banco_movimientos m, lateral public.banco_clase(m.concepto, m.importe) c
where m.tipo = 'salida';
grant select on public.v_banco_gastos to authenticated;
grant execute on function public.banco_clase(text, numeric) to authenticated;
grant execute on function public.banco_clave(text) to authenticated;

do $$ begin
  assert (select grupo from banco_clase('618042660174 · FERJUSANZ PRODUCTOS HORTOFRUTICOLAS, S.L. · Nomina Junio/26 FERJUSANZ · Fernando Sanz Horrillo', 2000)) = 'Nóminas', 'nómina';
  assert (select grupo from banco_clase('0521072804058212 · CORETGSS. COTIZACION 001 REGIMEN GENERAL', 900)) = 'Seguridad Social e IRPF', 'tgss';
  assert (select grupo from banco_clase('5531530207661078 · Fecha de operación: 03-03-2026 COMERCIO DE PATAT · 04', 50)) = 'Proveedores (mercancía)', 'tarjeta proveedor';
  assert (select grupo from banco_clase('126D7203E764 · FERJUSANZ PRODUCTOS HORTOFRUTICOLAS, S.L. · FACTURA MARZO/26 FERJUSANZ · EL PARLENO SL', 5000)) = 'Proveedores (mercancía)', 'factura proveedor';
  assert (select grupo from banco_clase('x · 01800069PRS VTO. PRESTAMO', 250)) = 'Fuera de resultados', 'préstamo';
  assert (select grupo from banco_clase('x · CORETELEFURGO MADRID · y', 500)) = 'Furgonetas', 'telefurgo';
end $$;
