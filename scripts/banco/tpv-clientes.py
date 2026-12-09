# Qué clientes pagan con datáfono (TPV) y qué albaranes hay dentro de cada cobro del datáfono (Tito, 09/12/2026: «los que pagan en
# datáfonos siempre suelen ser los mismos… contrasta importes de albaranes, facturas… con esos pagos del TPV… referenciado a cliente…
# cada semana… le queda mucho más claro a Jorge… por importes, cantidades exactas»).
# El banco da UNA suma por aparato y día de venta («ON <aparato> <DDMM>», abonada al día siguiente; vale el DDMM). Golden pone el albarán
# ±1 día (Carmen lo mete al día siguiente). Una «pieza» = lo que un cliente compró un día (suma de sus albaranes de ese día) o una factura
# que Golden da cobrada ±3 días de ese cobro. Pasos:
#   1. Semillas: cobros que son justo la pieza de UN cliente (±3 céntimos), sin otro cliente que dé lo mismo.
#   2. Clientes de datáfono = con 2 o más semillas en días distintos. Se repite: cobros que son la suma de piezas de esos clientes
#      (hasta 5, un solo reparto posible), y clientes nuevos que aparecen 2+ veces junto a ellos (una pieza de otro, un solo reparto).
#   3. Cada prueba se compara con un «placebo» (las mismas cuentas con los albaranes de otras semanas): lo que sale por casualidad.
# Solo LEE Golden y el banco. Con --guardar apunta en albaran_pagos los albaranes pagados con datáfono y deja en «dudas» los cobros sin dueño.
# Uso: python3 -I scripts/banco/tpv-clientes.py [--semana AAAA-MM-DD] [--excel salida.xlsx] [--guardar [--todo] [--dudas]]
#      --semana: el informe de esa semana (lunes a domingo, por día de venta); sin ella, la semana pasada.
import sys, os, re, json, itertools, collections, datetime as dt
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'esquema'))
from api import q

D = dt.date.fromisoformat
cent = lambda x: int(round(float(x) * 100))
TOL = 3          # céntimos de margen (redondeos de Golden y tecleo en el datáfono)
MAXS = 5         # piezas como mucho en un cobro
DESDE = dt.date(2026, 1, 3)
arg = lambda k, d=None: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d

# Albaranes de facturas pagadas por transferencia (Tito, 09/12/2026: «muchos pagos son por transferencia»): ingreso de un cliente en el
# banco que lleva sus facturas de Golden y cuyo importe es la suma de esas facturas (±5 céntimos). Esos albaranes no son del datáfono.
TRANSF = ("with m as (select m.id, m.fecha, m.importe from banco_movimientos m where m.tipo = 'entrada' and m.quien_tipo = 'cliente' "
          "and m.concepto !~ 'ON [0-9]{9} [0-9]{4}' and jsonb_array_length(coalesce(m.facturas, '[]')) > 0 "
          "and abs(m.importe - (select sum((f->>'total')::numeric) from jsonb_array_elements(m.facturas) f)) <= 0.05 "
          "and not exists (select 1 from jsonb_array_elements(m.facturas) f where f->>'tipo' <> 'golden')), "
          "t as (select a.serie, a.numero, a.cliente_codigo, a.total, min(m.fecha) fecha from m, jsonb_array_elements((select facturas from banco_movimientos where id = m.id)) f "
          "join golden_albaranes a on a.factura = f->>'numero' group by 1, 2, 3, 4) ")

# Cobros que Tito o Claude ya confirmaron a mano con el banco o la caja (golden_cobros_confirmados): su nota dice cómo se pagó. Se apunta
# en sus albaranes con el día del cobro de verdad (el datáfono no suele ser el día que Golden lo da cobrado). Lo de arriba manda.
CONFIRMADOS = (" with g as (select *, case when nota ~* 'dat[aá]fono|tarjeta' then 'datafono' when nota ~* 'transferencia' then 'transferencia'"
               " when nota ~* 'efectivo' then 'efectivo' end medio from golden_cobros_confirmados where fecha_cobro is not null)"
               " insert into albaran_pagos (serie, numero, cliente_codigo, medio, fecha, importe, fuente, nota)"
               " select distinct on (a.serie, a.numero) a.serie, a.numero, a.cliente_codigo, g.medio, g.fecha_cobro, a.total,"
               " case g.medio when 'efectivo' then 'caja' else 'banco' end, 'Cobro confirmado: ' || left(g.nota, 200)"
               " from g join golden_albaranes a on replace(a.factura, '.', '') = g.serie || '/' || g.numero or (a.serie = g.serie and a.numero = g.numero)"
               " where g.medio is not null and not exists (select 1 from clientes c where upper(c.codigo) = upper(a.cliente_codigo) and c.sin_iva)"
               " order by a.serie, a.numero, g.fecha_cobro on conflict (serie, numero) do nothing;")

# Cómo paga cada cliente, según Carmen (dudas tipo 'cliente_pago', 9/12/2026): 'datafono'/'mezcla' = cliente de datáfono;
# 'efectivo'/'transferencia'/'recibo' = sus albaranes no van en el datáfono.
import functools
# Clientes que, según Tito, pagan SIEMPRE con tarjeta: cuentan como de datáfono y, si el banco no da otra cosa, sus albaranes se apuntan
# con datáfono (fuente 'tito'; lo del banco manda y lo pisa). Tito, 09/12/2026: «del vicens lo sé 100%».
TARJETA_TITO = {'VICENS': 'Tito 09/12/2026: Vicens paga siempre con tarjeta'}
@functools.lru_cache(None)
def pago_clientes():
    r = q("select datos->>'cliente' c, respuesta from dudas where tipo = 'cliente_pago' and respuesta is not null and respuesta <> 'no_se'")
    return {x['c'] for x in r if x['respuesta'] in ('datafono', 'mezcla')} | set(TARJETA_TITO), {x['c'] for x in r if x['respuesta'] in ('efectivo', 'transferencia', 'recibo')}

def cargar():
    tpv = q("select fecha, importe, concepto from banco_movimientos where importe > 0 and concepto ~ 'ON [0-9]{9} [0-9]{4}'")
    alb = q(TRANSF + "select serie, numero, fecha, cliente_codigo, coalesce(nullif(nombre_comercial,''), nombre_fiscal) nom, total, forma_pago, factura "
            "from golden_albaranes g where total > 0 and not exists (select 1 from clientes c where upper(c.codigo) = upper(g.cliente_codigo) and c.sin_iva)"  # azules: siempre en efectivo
            " and not exists (select 1 from t where t.serie = g.serie and t.numero = g.numero)"
            # pagados en efectivo según las hojas de caja de Carmen (fuente 'caja', 9/12/2026): no pueden ir en un cobro del datáfono
            " and not exists (select 1 from albaran_pagos p where p.serie = g.serie and p.numero = g.numero and p.medio = 'efectivo' and p.fuente = 'caja')")
    tes = q("select serie, numero, codigo, nombre, total, fecha_cobro_pago from golden_tesoreria "
            "where tipo = 'C' and estado = 'CO' and fecha_cobro_pago is not null and total > 0")
    SI, NO = pago_clientes()
    alb = [a for a in alb if a['cliente_codigo'] not in NO]; tes = [t for t in tes if t['codigo'] not in NO]
    return tpv, alb, tes

def liquidaciones(tpv):
    out = []
    for x in tpv:
        m = re.search(r'ON (\d{9}) (\d{2})(\d{2})', x['concepto'])
        ab = D(x['fecha']); d, mo = int(m.group(2)), int(m.group(3))
        try: dia = dt.date(ab.year - (1 if mo > ab.month else 0), mo, d)
        except ValueError: continue
        if dia >= DESDE: out.append(dict(ap=m.group(1), dia=dia, imp=cent(x['importe']), abono=ab))
    return sorted(out, key=lambda l: (l['dia'], l['ap']))

def piezas(alb, tes):
    """por día -> lista de piezas (cli, imp, dia, docs)"""
    g = collections.defaultdict(list)
    for a in alb: g[(D(a['fecha']), a['cliente_codigo'])].append(a)
    pd = collections.defaultdict(list)
    for (d, c), xs in g.items():
        pd[d].append(dict(cli=c, imp=sum(cent(a['total']) for a in xs), dia=d, tipo='alb',
                          docs=[f"{a['serie']}/{a['numero']} {float(a['total']):.2f}" for a in xs],
                          refs=[(a['serie'], a['numero'], a['total']) for a in xs]))
    fac = collections.defaultdict(list)  # facturas que Golden da cobradas un día: se buscan ±3 días
    # sus albaranes, para apuntar cómo se pagaron (Tito, 09/12/2026: la factura cobrada otro día con el datáfono también cuenta)
    porfac = collections.defaultdict(list)
    for a in alb: porfac[a['factura'] or f"{a['serie']}/{a['numero']}"].append((a['serie'], a['numero'], a['total']))
    for t in tes: fac[D(t['fecha_cobro_pago'])].append(dict(cli=t['codigo'], imp=cent(t['total']), dia=D(t['fecha_cobro_pago']), tipo='fac',
                                                            docs=[f"Fra. {t['serie']}/{t['numero']} {float(t['total']):.2f}"],
                                                            refs=porfac.get(f"{t['serie']}/{int(t['numero']):,}".replace(',', '.')) or porfac.get(f"{t['serie']}/{t['numero']}", [])))
    return pd, fac

def ventana(pd, fac, d, k=1, kf=3):
    return [p for j in range(-k, k + 1) for p in pd.get(d + dt.timedelta(j), [])] + \
           [p for j in range(-kf, kf + 1) for p in fac.get(d + dt.timedelta(j), [])]

def repartos(imp, ps, maxn, otros=(), max_otros=0, limite=2):
    """Grupos de piezas (de clientes distintos) que suman imp (± TOL + 1 por pieza). Para en cuanto hay más de 'limite' (=ambiguo)."""
    sols = []
    for no in range(0, max_otros + 1):
        for oc in itertools.combinations(otros, no):
            resto = imp - sum(p['imp'] for p in oc)
            if resto < -TOL: continue
            for n in range(0 if no else 1, maxn + 1):
                for c in itertools.combinations(ps, n):
                    g = c + oc
                    if abs(sum(p['imp'] for p in c) - resto) <= TOL + len(g) - 1 and len({p['cli'] for p in g}) == len(g):
                        sols.append(g)
                        if len(sols) > limite: return sols
        if sols: return sols   # el grupo con menos piezas «de otros» manda
    return sols

def analizar(liqs, pd, fac, desp=0, descubrir=True):
    """Devuelve (clientes de datáfono, cobros identificados: idx -> (grupo, nivel)).
    seguro = la semilla, o el único reparto posible con piezas de clientes de datáfono. probable = con una pieza de otro cliente.
    Una pieza (lo de un cliente un día) solo puede ir en UN cobro: si sale en dos, ninguno de los dos vale."""
    mover = lambda d: d + dt.timedelta(desp)
    semillas = collections.defaultdict(list); ident = {}
    for i, L in enumerate(liqs):
        ps = [p for p in ventana(pd, {}, mover(L['dia'])) if abs(p['imp'] - L['imp']) <= TOL]
        if len({p['cli'] for p in ps}) == 1 and len(ps) == 1: semillas[ps[0]['cli']].append(i); ident[i] = ([ps[0]], 'seguro')
    S = {c for c, v in semillas.items() if len({liqs[i]['dia'] for i in v}) >= 2} | pago_clientes()[0]
    for i in list(ident):
        if ident[i][0][0]['cli'] not in S: ident[i] = (ident[i][0], 'probable')
    for i, L in enumerate(liqs):
        if i in ident: continue
        ps = ventana(pd, fac, mover(L['dia']))
        pS = [p for p in ps if p['cli'] in S]
        s = repartos(L['imp'], pS, MAXS, limite=1)
        if len(s) == 1: ident[i] = (s[0], 'seguro'); continue
        if s or not descubrir: continue
        pO = [p for p in ps if p['cli'] not in S]
        s = repartos(L['imp'], pS, 3, pO, 1, limite=1)
        if len(s) == 1: ident[i] = (s[0], 'probable')
    uso = collections.Counter((p['cli'], p['dia'], p['tipo'], p['imp']) for g, _ in ident.values() for p in g)
    for i in list(ident):
        if any(uso[(p['cli'], p['dia'], p['tipo'], p['imp'])] > 1 for p in ident[i][0]): del ident[i]
    return S, ident

def main():
    tpv, alb, tes = cargar()
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import transf_importe as TI   # transferencias sin factura que cuadran con UNA factura o UN albarán del cliente
    seg_ti, dud_ti = TI.buscar(*TI.cargar(q, TRANSF))
    ya_ti = {(a['serie'], a['numero']) for _, al in seg_ti for a in al}
    alb = [a for a in alb if (a['serie'], a['numero']) not in ya_ti]   # pagados por transferencia: no son del datáfono
    print(f"transferencias por importe: {len(seg_ti)} seguras ({len(ya_ti)} albaranes) · {len(dud_ti)} con varias opciones (no se apuntan)")
    liqs = liquidaciones(tpv); pd, fac = piezas(alb, tes)
    nom = {a['cliente_codigo']: a['nom'] for a in alb}
    S, ident = analizar(liqs, pd, fac)
    plac = [analizar(liqs, pd, fac, k) for k in (-21, -14, -7, 7, 14, 21)]
    pS = sum(len(x[0]) for x in plac) / 6; pI = sum(len(x[1]) for x in plac) / 6
    pSeg = sum(sum(1 for g, n in x[1].values() if n == 'seguro') for x in plac) / 6
    print(f"seguros: {sum(1 for g, n in ident.values() if n == 'seguro')} (placebo {pSeg:.1f}) · probables: {sum(1 for g, n in ident.values() if n == 'probable')}")
    print(f"{len(liqs)} cobros de datáfono ({liqs[0]['dia']} a {liqs[-1]['dia']}). Identificados: {len(ident)} (placebo {pI:.0f}); "
          f"clientes de datáfono: {len(S)} (placebo {pS:.0f})")
    # resumen por cliente
    veces = collections.defaultdict(list)
    for i, (g, niv) in ident.items():
        for p in g: veces[p['cli']].append((liqs[i], p, niv))
    clientes = []
    for c in sorted(veces, key=lambda c: -len(veces[c])):
        v = veces[c]; segs = [x for x in v if x[2] == 'seguro']
        nivel = 'seguro' if c in S and len({x[0]['dia'] for x in segs}) >= 2 else 'probable' if len({x[0]['dia'] for x in v}) >= 2 else 'una vez'
        ap = collections.Counter(x[0]['ap'] for x in v)
        clientes.append(dict(codigo=c, nombre=nom.get(c, c), nivel=nivel, veces=len({x[0]['dia'] for x in v}),
                             aparatos=', '.join(f"…{a[-3:]} ({n})" for a, n in ap.most_common()),
                             primera=str(min(x[0]['dia'] for x in v)), ultima=str(max(x[0]['dia'] for x in v)),
                             medio=round(sum(x[1]['imp'] for x in v) / len(v) / 100, 2)))
    for x in clientes: print(f"  {x['nivel']:8} {x['codigo']:12} {x['nombre'][:30]:30} {x['veces']:3} veces · {x['aparatos']} · última {x['ultima']}")
    # semana
    lun = D(arg('--semana')) if arg('--semana') else dt.date.today() - dt.timedelta(dt.date.today().weekday() + 7)
    lun -= dt.timedelta(lun.weekday()); dom = lun + dt.timedelta(6)
    filas = []
    for i, L in enumerate(liqs):
        if not lun <= L['dia'] <= dom: continue
        g, niv = ident.get(i, ([], 'sin identificar'))
        suma = sum(p['imp'] for p in g)
        filas.append(dict(dia=L['dia'], abono=L['abono'], ap=L['ap'], imp=L['imp'] / 100, nivel=niv,
                          clientes=' + '.join(f"{nom.get(p['cli'], p['cli'])} ({p['cli']})" for p in g),
                          docs=' · '.join(d for p in g for d in p['docs']), dif=round((L['imp'] - suma) / 100, 2) if g else None))
    print(f"\nSemana {lun:%d/%m} a {dom:%d/%m}: {len(filas)} cobros")
    for f in filas: print(f"  {f['dia']:%d/%m} …{f['ap'][-3:]} {f['imp']:8.2f} € {f['nivel']:15} {f['clientes']} | {f['docs']}")
    if arg('--excel'): excel(arg('--excel'), lun, dom, filas, clientes, len(liqs), len(ident), pI)
    if '--guardar' in sys.argv: guardar(liqs, ident, nom, seg_ti)

TITO = ''.join(f" insert into albaran_pagos (serie, numero, cliente_codigo, medio, fecha, importe, fuente, nota)"
               f" select serie, numero, cliente_codigo, 'datafono', fecha, total, 'tito', '{n}' from golden_albaranes"
               f" where upper(cliente_codigo) = '{c}' and total > 0 and fecha >= '{DESDE}' on conflict (serie, numero) do nothing;" for c, n in TARJETA_TITO.items())

def guardar(liqs, ident, nom, seg_ti=()):
    """albaran_pagos (fuente «banco»): albaranes de cobros «seguros» (un solo reparto posible con clientes de datáfono). Se rehace entero cada vez; el banco manda sobre lo
    que se haya contestado. Lo que cuadra de varias maneras no se apunta.
    dudas: cobros de las 2 últimas semanas sin dueño claro, menos los días que Golden aún no tiene (va un día por detrás)."""
    e = lambda v: "'" + str(v).replace("'", "''") + "'"
    # Tito, 09/12/2026 («Sí. Para todos en general»): también los de varios clientes de datáfono si solo cuadran de UNA manera
    # (28 cobros así contra 0 en el placebo de otras semanas).
    uno = {i: g for i, (g, niv) in ident.items() if niv == 'seguro'}
    veces_alb = collections.Counter((s, n) for g in uno.values() for p in g for s, n, t in p.get('refs', []))
    # un albarán que sale en dos cobros (suelto y dentro de su factura) es dudoso: no se apunta
    filas = [f"({e(s)},{e(n)},{e(p['cli'])},'datafono','{liqs[i]['dia']}',{t},{e(liqs[i]['ap'][-3:])},'banco')"
             for i, g in uno.items() for p in g for s, n, t in p.get('refs', []) if veces_alb[(s, n)] == 1]
    ti = [f"({e(a['serie'])},{e(a['numero'])},{e(m['codigo'])},'transferencia','{m['fecha']}',{a['total']},'banco','Cuadra por importe con la transferencia del {D(m['fecha']):%d/%m}')"
          for m, al in seg_ti for a in al]
    ti_sql = (" insert into albaran_pagos (serie, numero, cliente_codigo, medio, fecha, importe, fuente, nota) values " + ','.join(ti) +
              " on conflict (serie, numero) do nothing;") if ti else ''
    q("begin; delete from albaran_pagos where fuente = 'banco'; " + TRANSF +
      "insert into albaran_pagos (serie, numero, cliente_codigo, medio, fecha, importe, fuente) select serie, numero, cliente_codigo, 'transferencia', fecha, total, 'banco' from t"
      " where not exists (select 1 from clientes c where upper(c.codigo) = upper(t.cliente_codigo) and c.sin_iva)"
      " on conflict (serie, numero) do update set medio = excluded.medio, fecha = excluded.fecha, importe = excluded.importe, cliente_codigo = excluded.cliente_codigo,"
      " aparato = null, fuente = 'banco', duda_id = null, nota = null;" + ti_sql + (" insert into albaran_pagos (serie, numero, cliente_codigo, medio, fecha, importe, aparato, fuente) values " + ','.join(filas) +
      " on conflict (serie, numero) do update set medio = excluded.medio, fecha = excluded.fecha, importe = excluded.importe, aparato = excluded.aparato,"
      " cliente_codigo = excluded.cliente_codigo, fuente = 'banco', duda_id = null, nota = null" if filas else '') + ";" + CONFIRMADOS + TITO + " commit;")
    # tpv_cobros: todos los cobros del datáfono con su cliente, para el informe de Jorge (se rehace entero)
    tc, visto = [], set()
    for i, L in enumerate(liqs):
        if (L['ap'], L['dia']) in visto: continue  # shortcut: un 2.º apunte igual del mismo aparato y día se salta (hoy no hay ninguno)
        visto.add((L['ap'], L['dia']))
        g = ident.get(i, ([], ''))[0]; niv = 'seguro' if i in uno else 'posible' if i in ident else 'sin identificar'
        cl = ' + '.join(f"{nom.get(p['cli'], p['cli'])} ({p['cli']})" for p in g); docs = ' · '.join(d for p in g for d in p['docs'])
        dif = round((L['imp'] - sum(p['imp'] for p in g)) / 100, 2) if g else 'null'
        tc.append(f"({e(L['ap'])},'{L['dia']}','{L['abono']}',{L['imp'] / 100},'{niv}',{e(cl) if cl else 'null'},{e(docs) if docs else 'null'},{dif})")
    if tc: q("begin; delete from tpv_cobros; insert into tpv_cobros (aparato, dia, abono, importe, nivel, clientes, documentos, diferencia) values " + ','.join(tc) + "; commit;")
    ult = D(q("select max(fecha) f from golden_albaranes")[0]['f'])
    # --todo: pregunta todo el año (Tito, 09/12/2026: «quiero los cobros de todo el año»); sin él, las 2 últimas semanas
    desde = DESDE if '--todo' in sys.argv else max(L['dia'] for L in liqs) - dt.timedelta(13)
    habituales = collections.Counter(p['cli'] for g in uno.values() for p in g)
    ops = json.dumps([{'v': c, 't': f"{nom.get(c, c)} ({c})"} for c, _ in habituales.most_common(15)] + [{'v': 'otro', 't': 'Otro cliente o varios (escríbelo en la nota)'}], ensure_ascii=False)
    dud, pregunta = [], []
    for i, L in enumerate(liqs):
        if i in uno or L['dia'] < desde or L['dia'] >= ult: continue
        # Solo lo que Carmen puede saber (Tito, 9/12/2026: «intenta reducir»): lo de las últimas 5 semanas y, de antes, lo que tiene
        # propuesta (contesta «sí»). El resto se vuelve a cruzar cuando diga cómo paga cada cliente (preguntas «cliente_pago»).
        if L['dia'] < max(x['dia'] for x in liqs) - dt.timedelta(34) and i not in ident: continue
        pregunta.append(L)
        euros = f"{L['imp'] / 100:.2f}".replace('.', ','); dia, abono, ap = L['dia'], L['abono'], L['ap'][-3:]
        titulo = f'Cobro con datáfono del {dia:%d/%m}: {euros} €'
        prop = ' + '.join(f"{nom.get(p['cli'], p['cli'])} ({', '.join(d.split()[0] for d in p['docs'])})" for p in ident[i][0]) if i in ident else ''
        detalle = (f'Entró en el banco el {abono:%d/%m} (datáfono …{ap}). Puede ser de un cliente o de varios. ¿De quién es?'
                   + (f' Por los importes podría ser: {prop}. Si es así, elige «Otro cliente o varios» y escribe «sí».' if prop else ' Si son varios, escribe los nombres en la nota.'))
        datos = json.dumps({'aparato': L['ap'], 'dia': str(dia), 'importe': L['imp'] / 100, 'propuesta': prop, 'peso': L['imp'] / 100}, ensure_ascii=False)
        dud.append(f"({e('tpv:' + L['ap'] + ':' + str(dia))},'datafono',(select id from perfiles where nombre = 'Carmen Segura' limit 1),{e(titulo)},{e(detalle)},{e(ops)}::jsonb,{e(datos)}::jsonb)")
    # Tito, 9/12/2026: «Vamos a quitar lo de las preguntas a Carmen en la app… las haré yo de manera interna»: sin dudas salvo con --dudas
    if '--dudas' not in sys.argv: dud, pregunta = [], []
    if dud:
        q("insert into dudas (clave, tipo, para, titulo, detalle, opciones, datos) values " + ','.join(dud) + " on conflict (clave) do nothing")
    # Fuera las que ya no hacen falta (identificadas o que no se preguntan), si Carmen no ha empezado a contestarlas
    claves = ','.join(e('tpv:' + L['ap'] + ':' + str(L['dia'])) for L in pregunta) or "''"
    q(f"delete from dudas where tipo = 'datafono' and respuesta is null and nota is null and clave not in ({claves})")
    print('albaran_pagos (banco):', q("select medio, count(*) n from albaran_pagos where fuente = 'banco' group by 1"),
          '· dudas de datáfono:', q("select count(*) n from dudas where tipo = 'datafono'")[0]['n'])

def excel(ruta, lun, dom, filas, clientes, nliq, nid, pI):
    import openpyxl
    from openpyxl.styles import Font, PatternFill, Alignment
    wb = openpyxl.Workbook(); ws = wb.active; ws.title = 'Cobros con datáfono'
    neg = Font(bold=True); col = {'seguro': 'D9EAD3', 'probable': 'FFF2CC', 'sin identificar': 'F4CCCC'}
    ws.append([f'Cobros con datáfono · semana del {lun:%d/%m/%Y} al {dom:%d/%m/%Y} (por día de la venta)']); ws['A1'].font = Font(bold=True, size=13)
    ws.append(['El banco da una suma por datáfono y día; entra al día siguiente. Golden puede tener el albarán un día antes o después. '
               '«Seguro»: solo un reparto posible con clientes que pagan con datáfono. «Probable»: con un cliente más. «Sin identificar»: no cuadra con ningún albarán al céntimo.'])
    ws.append([])
    ws.append(['Día de venta', 'Entra en el banco', 'Datáfono', 'Importe €', 'Cómo de seguro', 'Clientes', 'Albaranes / facturas', 'Diferencia €'])
    for c in ws[4]: c.font = neg
    for f in filas:
        ws.append([f['dia'], f['abono'], '…' + f['ap'][-3:], f['imp'], f['nivel'], f['clientes'], f['docs'], f['dif']])
        for c in ws[ws.max_row]: c.fill = PatternFill('solid', fgColor=col[f['nivel']])
        ws.cell(ws.max_row, 1).number_format = ws.cell(ws.max_row, 2).number_format = 'DD/MM/YYYY'
        ws.cell(ws.max_row, 4).number_format = '#,##0.00'
    ws.append([]); ws.append(['Total semana', '', '', sum(f['imp'] for f in filas)]); ws.cell(ws.max_row, 1).font = neg
    ws.cell(ws.max_row, 4).number_format = '#,##0.00'; ws.cell(ws.max_row, 4).font = neg
    for k, w in zip('ABCDEFGH', (12, 14, 10, 11, 15, 45, 60, 11)): ws.column_dimensions[k].width = w
    for r in ws.iter_rows(min_row=5):
        for c in r: c.alignment = Alignment(wrap_text=True, vertical='top')
    w2 = wb.create_sheet('Clientes que pagan con datáfono')
    w2.append([f'Clientes que pagan con datáfono (todo 2026: {nid} de {nliq} cobros identificados al céntimo; por casualidad saldrían unos {pI:.0f})'])
    w2['A1'].font = Font(bold=True, size=13)
    w2.append(['Código', 'Cliente', 'Cómo de seguro', 'Veces', 'Datáfonos (veces)', 'Primera', 'Última', 'Importe medio €'])
    for c in w2[2]: c.font = neg
    for x in clientes:
        if x['nivel'] == 'una vez': continue
        w2.append([x['codigo'], x['nombre'], x['nivel'], x['veces'], x['aparatos'], D(x['primera']), D(x['ultima']), x['medio']])
        for c in w2[w2.max_row]: c.fill = PatternFill('solid', fgColor=col[x['nivel']])
        w2.cell(w2.max_row, 6).number_format = w2.cell(w2.max_row, 7).number_format = 'DD/MM/YYYY'
    for k, w in zip('ABCDEFGH', (12, 34, 14, 7, 30, 12, 12, 14)): w2.column_dimensions[k].width = w
    wb.save(ruta); print('Excel:', ruta)

if __name__ == '__main__':
    main()
