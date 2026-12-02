# Caja del banco + cobros y pagos de Golden + lo que se gana al mes (Tito, 01/12/2026: «cuántas veces nos hemos quedado a cero… cuánto tardan
# en pagar los clientes… que no falte ningún cliente… el pago a nuestros proveedores… cuánto ganamos al mes»).
# Uso: NODE_USE_ENV_PROXY=1 node scripts/pyg-html.mjs   (deja docs/pyg.html, de ahí salen ventas, coste, personal y gastos fijos)
#      python3 -I scripts/banco/caja-datos.py <movimientos.xlsx de CaixaBank> > datos.json
# Solo LEE (Supabase real por la API y el Excel). Con --sql saca además el SQL para apuntar en la ficha de cada cliente cuándo suele pagar.
import openpyxl, datetime as dt, json, sys, re, subprocess, collections, statistics as st

HOY = dt.date.today()
def sql(q):
    r = subprocess.run(['curl', '-sS', '-X', 'POST', 'https://api.supabase.com/v1/projects/hvydnjaswdexttogsyen/database/query',
                        '-H', 'Authorization: Bearer proxy-injected', '-H', 'Content-Type: application/json', '--data-binary', '@-'],
                       input=json.dumps({'query': q}), capture_output=True, text=True, check=True)
    d = json.loads(r.stdout)
    if not isinstance(d, list): raise SystemExit('Supabase: ' + r.stdout[:300])
    return d
D_ = dt.date.fromisoformat
def mas_meses(d, k, dia):  # día «dia» del mes que cae k meses después de d
    y, m = divmod(d.year * 12 + d.month - 1 + k, 12); m += 1
    fin = (dt.date(y + (m == 12), m % 12 + 1, 1) - dt.timedelta(1)).day
    return dt.date(y, m, min(dia, fin))
def mes_contable(r):  # las facturas P de un mes a veces se hacen los primeros días del siguiente: cuentan en su mes
    f = D_(r['fecha_factura'])
    return (f.replace(day=1) - dt.timedelta(1)) if r['serie'] == 'P' and f.day <= 7 else f

# ---------- Banco ----------
rows = list(openpyxl.load_workbook(sys.argv[1], read_only=True).active.iter_rows(values_only=True))[3:]
def fecha(v):
    if isinstance(v, dt.datetime): return dt.date(v.year, v.day, v.month)  # el Excel de CaixaBank gira día y mes cuando el día es ≤ 12
    d, m, y = map(int, v.split('/')); return dt.date(y, m, d)
num = lambda s: float(s.replace('EUR', '').replace('.', '').replace(',', '.'))
mov = [(str(r[0]).strip(), fecha(r[1]), float(r[2]), num(r[3])) for r in rows if isinstance(r[2], (int, float))][::-1]  # cronológico
assert all(abs(a[3] + b[2] - b[3]) < 0.01 for a, b in zip(mov, mov[1:])), 'el saldo no cuadra fila a fila'
ini = dt.date(2026, 3, 1)  # enero y febrero la cuenta casi no se movió (se usaba la de la C.B.)
eod, lo = {}, {}
for c, f, i, s in mov: eod[f] = s; lo[f] = min(lo.get(f, s), s)
bal = [s for c, f, i, s in mov if f < ini][-1]
serie, d = [], ini
while d <= mov[-1][1]:
    bal = eod.get(d, bal); serie.append([d.isoformat(), round(bal, 2), round(lo.get(d, bal), 2)]); d += dt.timedelta(1)
ep, cur = [], None
for f, b, l in serie:
    if b < 0:
        if not cur: cur = {'desde': f, 'min': b, 'fmin': f}
        cur['hasta'] = f
        if l < cur['min']: cur['min'], cur['fmin'] = l, f
    elif cur: cur['vuelve'] = f; ep.append(cur); cur = None
if cur: ep.append(cur)
for e in ep: e['dias'] = (D_(e['hasta']) - D_(e['desde'])).days + 1
mx = max(serie, key=lambda x: x[1]); mn = min(serie, key=lambda x: x[2])
dom = collections.defaultdict(list)
for f, b, l in serie:
    if D_(f).month < HOY.month or D_(f).year < HOY.year: dom[D_(f).day].append(b)

sys.path.insert(0, '')  # clasificador de gastos-banco.py (mismo sitio)
src = open(__file__.replace('caja-datos.py', 'gastos-banco.py')).read().split("if __name__")[0]
ns = {}; exec(src, ns); clasificar = ns['clasificar']
def tipo_salida(c, i):
    if re.match(r'^(Nomina|Sueldo|sueldo|Liquidacion/Finiq)', c): return 'nominas'
    if re.match(r'^(TGSS|I\.R\.P\.F)', c): return 'ss'
    g = clasificar(c, i)[0]
    if g == 'Fuera de resultados': return 'fuera'
    if g is None and not re.match(r'^(Alquiler despacho|Parte proporciona)', c): return 'prov'
    return 'gastos'
mes = collections.defaultdict(lambda: collections.Counter())
for c, f, i, s in mov:
    if f < ini: continue
    k = f.strftime('%Y-%m'); mes[k]['entra' if i > 0 else tipo_salida(c, i)] += abs(i)
intereses = [[f.isoformat(), -i] for c, f, i, s in mov if c.startswith('LIQUIDACION CTA')]
# coste del crédito: intereses ÷ (euros-día usados el mes anterior / 365)
uso = collections.Counter()
for f, b, l in serie:
    if b < 0: uso[f[:7]] += -b
tasa = []
for f, i in intereses:
    pm = (D_(f).replace(day=1) - dt.timedelta(1)).strftime('%Y-%m')
    if uso[pm] > 0: tasa.append([pm, round(i / (uso[pm] / 365) * 100, 1)])

# ---------- Golden: cobros (C) y pagos (P) ----------
tes = sql("select tipo,codigo,coalesce(nombre,'') nombre,serie,numero,fecha_factura::text fecha_factura,fecha_cobro_pago::text fc,estado,forma_pago,"
          "total::float total, greatest(0, total - coalesce((select sum((p->>'importe')::numeric) from jsonb_array_elements(observacion_partes) p),0))::float resto "
          "from golden_tesoreria where estado <> 'AN' and total > 0.009 order by fecha_factura")
fich = {r['c']: r for r in sql("select upper(codigo) c, nombre_comercial nc, pago_frecuencia, pago_dia, pago_nota from clientes where codigo is not null")}
mg = sql("""select upper(f.cliente_codigo) c, max(f.cliente_nombre) n, to_char(case when f.serie='P' and extract(day from f.fecha)<=7 then f.fecha - interval '1 month' else f.fecha end,'YYYY-MM') m,
  sum(l.neto)::float v, coalesce(sum(l.coste) filter (where l.coste>0),0)::float k
  from golden_facturas f join golden_lineas l on l.factura_numero=f.numero
  where not f.borrador and not l.repetida and f.serie <> 'D' group by 1,3""")
# El mes pasado cuenta en cuanto Golden ya trae sus facturas P de fin de mes (Tito, 2/12/2026: «por qué no me pones noviembre»)
fin_pasado = HOY.replace(day=1) - dt.timedelta(1)
p_hechas = sql(f"select count(*)::int n from golden_facturas where serie='P' and not borrador and fecha='{fin_pasado.isoformat()}'")[0]['n']
tope = HOY.strftime('%Y-%m') if p_hechas >= 50 else fin_pasado.strftime('%Y-%m')
meses_cerrados = sorted({x['m'] for x in mg if x['m'] < tope})
margen = collections.defaultdict(dict)
for x in mg: margen[x['c']][x['m']] = x['v'] - x['k']

def resumen(rs, es_cliente):
    plazo = [r for r in rs if r['forma_pago'] != '00']
    pag = [r for r in plazo if r['estado'] in ('CO', 'PA') and r['fc']]
    pen = [r for r in rs if r['estado'] == 'PEN' and r['resto'] > 0.009]
    o = {'c': rs[0]['codigo'], 'n': (collections.Counter(r['nombre'].strip() for r in rs if r['nombre'].strip()).most_common(1) or [[rs[0]['codigo']]])[0][0],
         'nc': sum(r['forma_pago'] == '00' for r in rs), 'tc': round(sum(r['total'] for r in rs if r['forma_pago'] == '00'), 2),
         'np': len(plazo), 'tp': round(sum(r['total'] for r in plazo), 2),
         'deb': round(sum(r['resto'] for r in pen), 2)}
    if pag:
        w = sum(r['total'] for r in pag)
        o['dias'] = round(sum((D_(r['fc']) - D_(r['fecha_factura'])).days * r['total'] for r in pag) / w)
        ks = [(D_(r['fc']).year * 12 + D_(r['fc']).month) - (mes_contable(r).year * 12 + mes_contable(r).month) for r in pag]
        k = round(st.median(ks)); dias_k = [D_(r['fc']).day for r, kk in zip(pag, ks) if kk == k] or [D_(r['fc']).day for r in pag]
        dia = round(st.median(dias_k)); o['k'], o['dia'] = k, dia
        o['fijo'] = sum(1 for r in pag if abs((D_(r['fc']) - mas_meses(mes_contable(r), k, dia)).days) <= 7) / len(pag)
    for r in pen:
        r['prev'] = mas_meses(mes_contable(r), o['k'], o['dia']).isoformat() if 'k' in o else None
    o['f'] = [[r['serie'] + '/' + r['numero'], r['fecha_factura'], round(r['total'], 2), r['fc'] if r['estado'] in ('CO', 'PA') else None,
               (D_(r['fc']) - D_(r['fecha_factura'])).days if r['estado'] in ('CO', 'PA') and r['fc'] else None,
               round(r['resto'], 2) if r['estado'] == 'PEN' else 0, r.get('prev')] for r in plazo + [r for r in pen if r['forma_pago'] == '00']]
    tarde = [r for r in pen if r.get('prev') and D_(r['prev']) < HOY]
    o['tarde'] = max(((HOY - D_(r['prev'])).days for r in tarde), default=0)
    o['prox'] = min((r['prev'] for r in pen if r.get('prev') and D_(r['prev']) >= HOY), default=None)
    o['viejo'] = max(((HOY - D_(r['fecha_factura'])).days for r in pen), default=0)
    if es_cliente:
        m = margen.get(o['c'].upper(), {}); act = [x for x in meses_cerrados if x in m]
        o['mg'] = round(sum(m[x] for x in act), 2); o['mgm'] = round(o['mg'] / len(act), 2) if act else 0; o['meses'] = len(act)
        fi = fich.get(o['c'].upper()) or {}
        o['ficha'] = [fi.get('pago_frecuencia'), fi.get('pago_dia'), fi.get('pago_nota')] if fi else None
    return o

por = collections.defaultdict(list)
for r in tes: por[(r['tipo'], r['codigo'])].append(r)
cli = sorted([resumen(v, True) for (t, c), v in por.items() if t == 'C'], key=lambda o: -(o['tc'] + o['tp']))
pro = sorted([resumen(v, False) for (t, c), v in por.items() if t == 'P'], key=lambda o: -(o['tc'] + o['tp']))

# ---------- Lo que se gana al mes (mismos números que la Cuenta de resultados) ----------
t = open(__file__.replace('scripts/banco/caja-datos.py', 'docs/pyg.html')).read()
P = json.loads(re.search(r'const D\s*=\s*(\{.*?\});\n', t, re.S).group(1))
pyg = [{'m': m, 'v': 0, 'k': 0, 'pe': 0, 'fi': 0, 'fu': 0} for m in P['meses']]
for m, c, p, v, k, vk, q, pe in P['v']: pyg[m]['v'] += v; pyg[m]['k'] += k
for m, tr, b, ss, est, nota in P['pe']: pyg[m]['pe'] += b + ss
for m, g, c, i, nota, una in P['fi']: pyg[m]['fi'] += i
fuera = collections.Counter()
for m, g, c, i, nota, una in P['fu']: pyg[m]['fu'] += i; fuera[c] += i
gfij = collections.Counter()
for m, g, c, i, nota, una in P['fi']: gfij[g] += i
for x in pyg:
    for k in ('v', 'k', 'pe', 'fi', 'fu'): x[k] = round(x[k], 2)
    x['r'] = round(x['v'] - x['k'] - x['pe'] - x['fi'], 2); x['cerrado'] = x['m'] in meses_cerrados

# ---------- Qué ha cambiado (Tito, 01/12/2026: «los clientes que se han perdido o qué hay distinto para que ahora estemos tan en rojo») ----------
dia1 = [[f, b] for f, b, l in serie if f.endswith('-01')]
B_, A_ = meses_cerrados[-2:], meses_cerrados[-8:-3]  # los 2 últimos meses cerrados frente a 5 meses de antes (sin el de en medio)
nomg = {x['c']: (x['n'] or x['c']).strip() for x in mg}
cmb = []
for c, m in margen.items():
    ven = collections.defaultdict(float)
    for x in mg:
        if x['c'] == c: ven[x['m']] = x['v']
    ga, gb = sum(m.get(x, 0) for x in A_) / len(A_), sum(m.get(x, 0) for x in B_) / len(B_)
    va, vb = sum(ven[x] for x in A_) / len(A_), sum(ven[x] for x in B_) / len(B_)
    if abs(gb - ga) >= 100: cmb.append([nomg[c], c, round(va), round(vb), round(ga), round(gb), max(x for x in m if x in meses_cerrados) if any(x in meses_cerrados for x in m) else ''])
cmb.sort(key=lambda x: x[5] - x[4])
NOTAS_CMB = {'INFORMATICA': 'Facultad de Informática. Perdida (Tito, 24/11/2026): se notará desde diciembre', 'DOCU': 'Facultad de Documentación. Perdida (Tito, 24/11/2026): se notará desde diciembre'}
for x in cmb: x.append(NOTAS_CMB.get(x[1], ''))
saldos = sql("""select tipo, x.d::text d, round(sum(t.total))::float t from generate_series(date_trunc('year', current_date) + interval '2 month', current_date - interval '1 month', '1 month') g(d0)
  cross join lateral (select (date_trunc('month', g.d0) + interval '1 month - 1 day')::date d) x
  join golden_tesoreria t on t.forma_pago <> '00' and t.estado <> 'AN' and t.fecha_factura <= x.d and (t.fecha_cobro_pago is null or t.fecha_cobro_pago > x.d)
  group by 1, 2 order by 1, 2""")
out = {'hoy': HOY.isoformat(), 'banco_hasta': mov[-1][1].isoformat(), 'saldo': mov[-1][3], 'serie': serie, 'ep': ep,
       'max': mx[:2], 'min': [mn[0], mn[2]], 'dom': [[k, round(sum(v) / len(v))] for k, v in sorted(dom.items())],
       'mes': [[k, round(v['entra']), round(v['prov']), round(v['nominas']), round(v['ss']), round(v['gastos']), round(v['fuera'])] for k, v in sorted(mes.items())],
       'intereses': intereses, 'tasa': tasa, 'cli': cli, 'pro': pro, 'pyg': pyg,
       'fuera': sorted([[c, round(v)] for c, v in fuera.items()], key=lambda x: -x[1]), 'gfij': sorted([[g, round(v)] for g, v in gfij.items()], key=lambda x: -x[1]),
       'meses_cerrados': meses_cerrados, 'dia1': dia1, 'cmb': cmb, 'mA': A_, 'mB': B_, 'saldos': saldos}
for o in pro: o['f'] = [x for x in o['f'] if x[5]]  # de proveedores solo lo pendiente (la página no necesita las 1.700 pagadas)
NOTAS = {'TOPE': 'Paga todo de una vez cada año; se va a poner al día en breve. Sin problema (Tito, 01/12/2026).'}
for o in cli: o['nota'] = NOTAS.get(o['c'].upper())
if '--html' in sys.argv:  # docs/caja-banco.html (lleva márgenes y nóminas del banco: NO se sube al repositorio)
    plant = open(__file__.replace('caja-datos.py', 'caja-plantilla.html')).read()
    open(__file__.replace('scripts/banco/caja-datos.py', 'docs/caja-banco.html'), 'w').write(plant.replace('__DATA__', json.dumps(out, ensure_ascii=False).replace('</', '<\\/')))
else: json.dump(out, sys.stdout, ensure_ascii=False)

if '--sql' in sys.argv:  # apuntar en la ficha cuándo suele pagar (solo si la ficha aún no tiene nada apuntado)
    q = lambda s: "'" + s.replace("'", "''") + "'"
    ls = []
    for o in cli:
        fi = fich.get(o['c'].upper())
        if not fi or fi.get('pago_frecuencia'): continue
        if 'k' in o:
            nota = f"Del historial de Golden 2026: suele pagar hacia el día {o['dia']} " + ('del mes siguiente' if o['k'] <= 1 else f"a los {o['k']} meses (el aviso saldrá antes de tiempo)") + f" ({o['dias']} días de media)."
            ls.append(f"update clientes set pago_frecuencia='mensual', pago_dia={min(28, o['dia']) if o['k'] <= 1 else 28}, pago_nota={q(nota)} where upper(codigo)={q(o['c'].upper())} and pago_frecuencia is null;")
        elif o['np'] == 0 and o['nc'] > 0:
            ls.append(f"update clientes set pago_frecuencia='contado', pago_nota='Del historial de Golden 2026: paga al contado.' where upper(codigo)={q(o['c'].upper())} and pago_frecuencia is null;")
    open('/dev/stderr', 'w').write('begin;\n' + '\n'.join(ls) + '\ncommit;\n')
