#!/usr/bin/env python3
# Golden -> golden_albaran_lineas: las líneas de los albaranes (Tipo A), para ver lo que lleva cada albarán aún sin facturar
# y su lote (Tito, 9/12/2026: «que los albaranes también estén puestos… lo más exacto posible»).
# Uso: python3 -I scripts/golden/albaran-lineas-sql.py <carpeta_csv> > salida.sql
# Lee los «Lineas Facturacion.parteNN.csv» que haya en la carpeta (basta con los 2 últimos: van por Contador, lo nuevo al final).
# Es copia de Golden: pone al día cada línea por su «Contador» y, de cada albarán leído, quita las líneas que Golden ya no tiene.
import csv, glob, sys, json
from decimal import Decimal
carpeta = sys.argv[1]
num = lambda s: Decimal((s or '0').replace('.', '').replace(',', '.')) if ',' in (s or '') else Decimal(s or '0')
partes = sorted(glob.glob(f'{carpeta}/Lineas Facturacion.parte*.csv'))
if not partes: sys.exit('No están los «Lineas Facturacion.parteNN.csv» en ' + carpeta)
L = {}
for p in partes:
    for l in csv.DictReader(open(p, encoding='utf-8-sig'), delimiter=';'):
        if l['Tipo'] != 'A': continue
        iva = num(l['% IVA'])
        L[int(l['Contador'])] = [int(l['Contador']), l['Serie'], str(int(l['Numero'])), int(l['Linea'] or 0), l['Producto'] or None, l['Descripcion'].strip(),
            float(num(l['Uds Servidas'])), float(num(l['PVP de la Unidad'])), float(iva), float(round(num(l['Importe Neto']) * (1 + iva / 100), 2)), float(num(l['Importe Neto']))]
if not L: sys.exit('Ninguna línea de albarán')
assert all(len(x) == 11 for x in L.values())
datos = json.dumps(list(L.values()), ensure_ascii=False).replace("'", "''")
print(f"""begin;
create temp table _l on commit drop as select (a->>0)::bigint contador, a->>1 serie, a->>2 numero, (a->>3)::int orden, a->>4 producto_codigo, a->>5 descripcion,
  (a->>6)::numeric cantidad, (a->>7)::numeric precio, (a->>8)::numeric iva, (a->>9)::numeric importe, (a->>10)::numeric neto from jsonb_array_elements('{datos}'::jsonb) a;
insert into golden_albaran_lineas select * from _l
on conflict (contador) do update set serie = excluded.serie, numero = excluded.numero, orden = excluded.orden, producto_codigo = excluded.producto_codigo,
  descripcion = excluded.descripcion, cantidad = excluded.cantidad, precio = excluded.precio, iva = excluded.iva, importe = excluded.importe, neto = excluded.neto;
delete from golden_albaran_lineas g where exists (select 1 from _l where _l.serie = g.serie and _l.numero = g.numero) and g.contador >= (select min(contador) from _l) and not exists (select 1 from _l where _l.contador = g.contador);  -- lo de antes del primer trozo leído no se toca
commit;""")
print(f"-- {len(L)} líneas de {len(set((x[1], x[2]) for x in L.values()))} albaranes", file=sys.stderr)
