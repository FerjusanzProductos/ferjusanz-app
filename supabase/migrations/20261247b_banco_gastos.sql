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

-- plpgsql «el primero que encaje y fuera»: con VALUES miraba todas las reglas en cada fila y el año tardaba 10 s.
drop function if exists public.banco_clase(text, numeric) cascade;
create or replace function public.banco_clase(concepto text, importe numeric)
returns table(grupo text, gasto text, en_resultado boolean)
language plpgsql immutable set search_path = public as $$
declare k text := banco_clave(concepto);
begin
  if k ~ '^(\S+ / )?(NOMINA|SUELDO|SIELDO)' then grupo := 'Nóminas'; gasto := 'Nóminas (transferencias)'; en_resultado := false; return next; return; end if;
  if k ~ '(TGSS|SEGURIDAD SOCIAL)' then grupo := 'Seguridad Social e IRPF'; gasto := 'Seguridad Social (TGSS)'; en_resultado := false; return next; return; end if;
  if k ~ 'I\.?R\.?P\.?F\.? MOD\.? ?111' then grupo := 'Seguridad Social e IRPF'; gasto := 'IRPF de las nóminas (modelo 111)'; en_resultado := false; return next; return; end if;
  if k ~ '^LIQUIDACION/FINIQ' then grupo := 'Personal (otros)'; gasto := 'Finiquito'; en_resultado := true; return next; return; end if;
  if k ~ '^EUROPREVEN' then grupo := 'Personal (otros)'; gasto := 'Prevención de riesgos laborales'; en_resultado := true; return next; return; end if;
  if k ~ '^PREVENTIA' then grupo := 'Personal (otros)'; gasto := 'Formación'; en_resultado := true; return next; return; end if;
  if k ~ '^(PAGARE|FRUTAS|FRUTS|PATATAS|EUROPATATAS|PALACIOS ROCA|COMERCIO DE PATAT|GREEN SELECT|HIJOS DE SINFOROS|MANGUAN|EJ GALVEZ|MORENO HUERTA|CENTRIMERCA|HERMANOS BONILLA|RIEGO FRESH|FRUITS CMR|JOSE M NADADOR|EUROPEA DE FRUTAS|RIAZA|IBERICA DE PATATA|CIA FRU VER|TORRES HNOS|FACTURAS? |FAC\.|ALB\. N|MITAD FACTURA|SEGUNDA MITAD|PAGO FACTURA)' or k ~ '/ (EL PARLENO|COMERCIAL PATALETA|PYFEM|RECTIFICADOS CAS|HERMANOS FERNANDEZ)' then grupo := 'Proveedores (mercancía)'; gasto := 'Pagos a proveedores de género'; en_resultado := false; return next; return; end if;
  if k = 'MERCAMADRID' and round(importe, 2) <> 68.40 then grupo := 'Proveedores (mercancía)'; gasto := 'Compras con tarjeta en los puestos'; en_resultado := false; return next; return; end if;
  if k ~ '^TELEFURGO' then grupo := 'Furgonetas'; gasto := 'Alquiler de furgonetas (Telefurgo)'; en_resultado := true; return next; return; end if;
  if k ~ '^TRANSOLVER' then grupo := 'Furgonetas'; gasto := 'Leasing (Transolver)'; en_resultado := true; return next; return; end if;
  if k ~ '^(KINTO|PAGO LEASING FERN|RCI BANQUE)' then grupo := 'Furgonetas'; gasto := 'Renting / leasing de furgoneta'; en_resultado := true; return next; return; end if;
  if k ~ '^PAGO DE FURGONETA' then grupo := 'Furgonetas'; gasto := 'Pago de furgoneta'; en_resultado := true; return next; return; end if;
  if k ~ '^(FACTURA TOYOTA|AUTOS SANCHEZ|ACR HORTALEZA)' then grupo := 'Furgonetas'; gasto := 'Taller'; en_resultado := true; return next; return; end if;
  if k ~ '^AGUILA NEUMATICOS' then grupo := 'Furgonetas'; gasto := 'Neumáticos'; en_resultado := true; return next; return; end if;
  if k ~ '^ITV' then grupo := 'Furgonetas'; gasto := 'ITV'; en_resultado := true; return next; return; end if;
  if k ~ '^(CASTELLANA DE AUT|VIA T)' then grupo := 'Furgonetas'; gasto := 'Peajes y Vía T'; en_resultado := true; return next; return; end if;
  if k ~ '^(HNOS LLORENTE|GASOLINERA|E\.? ?S\.|ES AUTOVIA|ESTACION|MOEVE|CEPSA|SEMUTRANSA|REPSOL|GALP|BP )' then grupo := 'Furgonetas'; gasto := 'Gasoil'; en_resultado := true; return next; return; end if;
  if k ~ '^MERCAMADRID PUNTO' then grupo := 'Mercamadrid'; gasto := 'Entradas a Mercamadrid'; en_resultado := true; return next; return; end if;
  if k ~ '^MERCAMADRID' and round(importe, 2) = 68.40 then grupo := 'Mercamadrid'; gasto := 'Abono de parking'; en_resultado := true; return next; return; end if;
  if k ~ '^(DELOLEGAL|PECO ROJO|FISCONSA|GOLDEN SOFT|SEVIAM|.*MYBOX)' then grupo := 'Gestoría y servicios'; gasto := 'Gestoría, Golden y servicios'; en_resultado := true; return next; return; end if;
  if k ~ '^(VODAFONE|ORANGE)' then grupo := 'Oficina'; gasto := 'Teléfonos'; en_resultado := true; return next; return; end if;
  if k ~ '^(GOOGLE|TIKTOK)' then grupo := 'Oficina'; gasto := 'Google y TikTok'; en_resultado := true; return next; return; end if;
  if k ~ '^(FERRETERIA|LAUDELAN|MANTENIMIENTO|COMPRA CON TARJETA|ESTANCO)' then grupo := 'Oficina'; gasto := 'Compras pequeñas con tarjeta'; en_resultado := true; return next; return; end if;
  if k ~ '^(HIDROGESTION|COMERCIALIZADORA REGULADA|CANAL DE ISABEL|IBERDROLA|ENDESA|NATURGY)' then grupo := 'Oficina'; gasto := 'Luz, gas y agua'; en_resultado := true; return next; return; end if;
  if k ~ '^(ALQUILER DESPACHO|PARTE PROPORCIONA)' then grupo := 'Oficina'; gasto := 'Alquiler (ya en gastos fijos)'; en_resultado := false; return next; return; end if;
  if k ~ '^(AXA|ALLIANZ|ZURICH|OCCIDENT|MAPFRE)' then grupo := 'Seguros'; gasto := 'Seguros'; en_resultado := true; return next; return; end if;
  if k ~ '^(RESTAURANTE|BURGER|NARCEA|MACHUPICHU|ASADOR|BAR |LA BARRIKA|CASTILLEJO|ALDEA DEL FRESNO|SANSE I)' then grupo := 'Comidas'; gasto := 'Desayunos y comidas'; en_resultado := true; return next; return; end if;
  if k ~ '^MASTER CORPORATE' then grupo := 'Tarjeta de empresa'; gasto := 'Recibo de la tarjeta Mastercard'; en_resultado := true; return next; return; end if;
  if k ~ '^(SERVICIO FACTURAS|SERV\.|INTERES\.|PRECIO|CUOTA T\.|LIQUIDACION CTA|PAGO TIMBRES|T\.PLANAMYCOMMERCE|PR\.|TARIFA PLANA|MANTENIMIENTO TPV|V\.NEGOCIOS|C\.AGROBANK)' then grupo := 'Banco'; gasto := 'Comisiones, intereses y datáfono'; en_resultado := true; return next; return; end if;
  if k ~ '^(ITP|PAGO AYTO|AYUNTAMIENTO|ORGANISMO AUTONOMO)' then grupo := 'Impuestos y tasas'; gasto := 'Ayuntamiento (IBI, tasas) e ITP'; en_resultado := true; return next; return; end if;
  if k ~ '^DIF\.INGRESO CAJERO' then grupo := 'Descuadres'; gasto := 'Descuadre al ingresar efectivo'; en_resultado := true; return next; return; end if;
  if k ~ '^DEVOLUCI[OÓ]N CHEQUE|^PRECIO DEVOL' then grupo := 'Banco'; gasto := 'Cheques devueltos'; en_resultado := true; return next; return; end if;
  if k ~ 'ERROR CUENTA BANCARIA' then grupo := 'Fuera de resultados'; gasto := 'Devoluciones a clientes (pagaron a otra cuenta)'; en_resultado := false; return next; return; end if;
  if k ~ 'PRESTAMO' then grupo := 'Fuera de resultados'; gasto := 'Préstamo (cuotas)'; en_resultado := false; return next; return; end if;
  if k ~ '^LUBRIMATIC' then grupo := 'Fuera de resultados'; gasto := 'Lubrimatic (deuda de 2025)'; en_resultado := false; return next; return; end if;
  if k ~ '^(TRASPASO A FERNAN|FERNANDO SANZ|TRASFE A FERNANDO|JULIAN SANZ|TRASPASO )' then grupo := 'Fuera de resultados'; gasto := 'Pagos a los socios fuera de nómina'; en_resultado := false; return next; return; end if;
  if k ~ '(IMPUESTOS|PAGO HACIENDA|I\.V\.A\.|MODELO 303|MOD\. ?115|MOD\. ?303)' then grupo := 'Fuera de resultados'; gasto := 'Hacienda (IVA y retenciones del alquiler)'; en_resultado := false; return next; return; end if;
  if k ~ 'DETIR|EMBARGOS' then grupo := 'Fuera de resultados'; gasto := 'Anticipos devueltos y embargos'; en_resultado := false; return next; return; end if;
  if k ~ '^(FERJUSANZ|PAGO TRASPASOS)' then grupo := 'Fuera de resultados'; gasto := 'Traspasos a otra cuenta'; en_resultado := false; return next; return; end if;
  grupo := 'Por identificar'; gasto := 'Sin clasificar'; en_resultado := true; return next; return;
end;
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
