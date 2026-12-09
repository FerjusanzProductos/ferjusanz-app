#!/usr/bin/env python3
# Golden -> golden_series: el lote real («Nº Serie», columna Codigo de la tabla Series) de cada línea vendida.
# Tito, 9/12/2026: «que salga del lote que pertenece a su factura original de Golden».
# Uso: python3 -I scripts/golden/series-sql.py <Series.parteNN.csv>... > salida.sql   (basta con los 2 últimos trozos: van por Contador)
# Solo ventas (Clase V). Tipo A = línea de albarán (Linea = Contador de esa línea); Tipo F = línea de factura (SerieAlb/NumeroAlb/LineaAlb = su albarán).
# Es copia de Golden: pone al día cada fila por su Contador y quita las que Golden ya no tiene, solo dentro del tramo de cada trozo leído.
import csv, sys, json
from decimal import Decimal
num = lambda s: float(Decimal((s or '0').replace('.', '').replace(',', '.')))
ent = lambda s: int(s) if (s or '').strip().isdigit() else None
partes = sys.argv[1:]
if not partes: sys.exit('Falta algún «Series.parteNN.csv»')
S, T = {}, []
for p in partes:
    c = []
    for r in csv.DictReader(open(p, encoding='utf-8-sig'), delimiter=';'):
        if r['Clase'] != 'V' or r['Tipo'] not in ('A', 'F') or not ent(r['Numero']): continue
        f = r['Fecha'].split(' ')[0].split('/')
        S[int(r['Contador'])] = [int(r['Contador']), r['Tipo'], r['Serie'], ent(r['Numero']), ent(r['Linea']), r['Articulo'] or None,
            r['Codigo'].strip() or None, num(r['Unidades']), r['SerieAlb'] or None, ent(r['NumeroAlb']), ent(r['LineaAlb']), f'{f[2]}-{f[1]}-{f[0]}']
        c.append(int(r['Contador']))
    if c: T.append([min(c), max(c)])
if not S: sys.exit('Ninguna fila de venta')
assert all(len(x) == 12 for x in S.values())
datos = json.dumps(list(S.values()), ensure_ascii=False).replace("'", "''")
print(f"""begin;
create temp table _s on commit drop as select (a->>0)::bigint contador, a->>1 tipo, a->>2 serie, (a->>3)::int numero, (a->>4)::bigint linea, a->>5 articulo,
  a->>6 codigo, (a->>7)::numeric unidades, a->>8 serie_alb, (a->>9)::int numero_alb, (a->>10)::bigint linea_alb, (a->>11)::date fecha from jsonb_array_elements('{datos}'::jsonb) a;
insert into golden_series select * from _s
on conflict (contador) do update set tipo = excluded.tipo, serie = excluded.serie, numero = excluded.numero, linea = excluded.linea, articulo = excluded.articulo,
  codigo = excluded.codigo, unidades = excluded.unidades, serie_alb = excluded.serie_alb, numero_alb = excluded.numero_alb, linea_alb = excluded.linea_alb, fecha = excluded.fecha;
delete from golden_series g where exists (select 1 from jsonb_array_elements('{json.dumps(T)}'::jsonb) t where g.contador between (t->>0)::bigint and (t->>1)::bigint) and not exists (select 1 from _s where _s.contador = g.contador);
commit;""")
print(f"-- {len(S)} filas", file=sys.stderr)
