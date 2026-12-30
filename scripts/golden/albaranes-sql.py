#!/usr/bin/env python3
# Golden -> golden_albaranes (Tito, 6/12/2026: «Que salgan sus albaranes… albaranes sueltos sin estar cobrados»).
# Uso: python3 -I scripts/golden/albaranes-sql.py <carpeta_csv> [desde AAAA-MM-DD] > salida.sql
# Lee los «Cabecera Facturacion.parteNN.csv» (la tabla ENTERA, Tipo A = albarán). Es una copia de Golden: pone al día cada
# albarán por su «Contador» (facturado o no, total, a cuenta) y quita de la copia los de las fechas leídas que Golden ya no tiene.
# Necesita los trozos enteros: los «Reciente …» solo traen facturas.
import csv, glob, sys, datetime, json
from decimal import Decimal
carpeta = sys.argv[1]
desde = datetime.date.fromisoformat(sys.argv[2]) if sys.argv[2:3] else datetime.date(datetime.date.today().year, 1, 1)
num = lambda s: Decimal((s or '0').replace('.', '').replace(',', '.')) if ',' in (s or '') else Decimal(s or '0')
fecha = lambda s: datetime.datetime.strptime(s.split()[0], '%d/%m/%Y').date()
numero = lambda serie, n: f"{serie}/{int(n):,}".replace(',', '.')
partes = sorted(glob.glob(f'{carpeta}/Cabecera Facturacion.parte*.csv'))
if not partes: sys.exit('No están los «Cabecera Facturacion.parteNN.csv» en ' + carpeta)
alb = {}
for p in partes:
    for r in csv.DictReader(open(p, encoding='utf-8-sig'), delimiter=';'):
        if r['Tipo'] != 'A' or not r['Fecha'] or fecha(r['Fecha']) < desde: continue
        if r['Cliente Proveedor'].upper().startswith('NULA'): continue   # «factura/albarán anulado» de Golden
        fact = r['Facturado'] == 'True'
        alb[int(r['Contador'])] = [int(r['Contador']), r['Serie'], r['Numero'], fecha(r['Fecha']).isoformat(), r['Cliente Proveedor'],
            r['Nombre Fiscal'].strip(), r['NombreComercial'].strip() or None, float(num(r['Base IRPF'])), float(num(r['Total Factura'])),
            r['F Pago'] or None, fact, numero(r['SerieFactura'], r['NumeroFactura']) if fact and r['SerieFactura'] and r['NumeroFactura'] not in ('', '0') else None,
            float(num(r['Importe a cuenta'])) or None, r['Observaciones'].strip() or None]
if not alb: sys.exit('Ningún albarán desde ' + desde.isoformat())
datos = json.dumps(list(alb.values()), ensure_ascii=False).replace("'", "''")
print(f"""begin;
insert into golden_albaranes (contador, serie, numero, fecha, cliente_codigo, nombre_fiscal, nombre_comercial, base, total, forma_pago, facturado, factura, a_cuenta, observaciones)
select (a->>0)::int, a->>1, a->>2, (a->>3)::date, a->>4, a->>5, a->>6, (a->>7)::numeric, (a->>8)::numeric, a->>9, (a->>10)::boolean, a->>11, (a->>12)::numeric, a->>13
from jsonb_array_elements('{datos}'::jsonb) a
on conflict (contador) do update set serie = excluded.serie, numero = excluded.numero, fecha = excluded.fecha, cliente_codigo = excluded.cliente_codigo,
  nombre_fiscal = excluded.nombre_fiscal, nombre_comercial = excluded.nombre_comercial, base = excluded.base, total = excluded.total,
  forma_pago = excluded.forma_pago, facturado = excluded.facturado, factura = excluded.factura, a_cuenta = excluded.a_cuenta,
  observaciones = excluded.observaciones, actualizado = now();
delete from golden_albaranes where serie <> 'W' and fecha >= '{desde.isoformat()}' and actualizado < now() - interval '3 hours' and contador <> all (array[{','.join(map(str, alb))}]);  -- lo recién llegado por golden_directo puede no estar aún en los CSV
select public.aplicar_albaranes_cobrados();  -- albaranes cobrados antes de facturar (20261256a)
commit;""")
print(f"-- {len(alb)} albaranes desde {desde}; sin facturar: {sum(1 for a in alb.values() if not a[10])}", file=sys.stderr)
