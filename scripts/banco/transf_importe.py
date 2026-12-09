# Transferencias de clientes que no dicen qué factura pagan (Tito, 09/12/2026: «haz el 1»): se buscan las facturas o los albaranes de
# ESE cliente que suman justo el importe (±2 céntimos). Si solo hay una forma de cuadrarlo, se apunta «pagado por transferencia» (banco).
# Si hay varias, se le pregunta a Carmen con las opciones (duda tipo 'transferencia'). Lo usa tpv-clientes.py --guardar.
import itertools, datetime as dt
D = dt.date.fromisoformat
cent = lambda x: int(round(float(x) * 100))
TOL = 2
MAXN = 4          # facturas o albaranes como mucho en una transferencia
VENT_FAC = 150    # días hacia atrás para facturas
VENT_ALB = 60     # días hacia atrás para albaranes sueltos (pagos antes de facturar)

def cargar(q, transf_sql):
    """transf_sql: el CTE de tpv-clientes (t = albaranes ya pagados por transferencia con factura exacta)."""
    movs = q(transf_sql + "select b.id, b.fecha, b.importe, b.concepto, c.codigo from banco_movimientos b join clientes c on c.id = b.cliente_id "
             "where b.tipo = 'entrada' and b.quien_tipo = 'cliente' and b.concepto !~ 'ON [0-9]{9} [0-9]{4}' and b.importe > 0 "
             "and not c.sin_iva and b.id not in (select id from m) order by b.fecha")
    cods = sorted({m['codigo'] for m in movs})
    if not cods: return movs, [], []
    lista = ','.join("'" + c.replace("'", "''") + "'" for c in cods)
    # una factura cuyos albaranes ya están todos pagados no tiene albaranes en «albs» y se descarta sola en buscar()
    facs = q(f"select serie, numero, upper(codigo) cli, total, fecha_factura fecha from golden_tesoreria x where tipo = 'C' and total > 0 "
             f"and estado <> 'AN' and upper(codigo) in ({lista.upper()})")
    albs = q(f"select serie, numero, upper(cliente_codigo) cli, total, fecha, factura from golden_albaranes a where total > 0 and upper(cliente_codigo) in ({lista.upper()}) "
             "and not exists (select 1 from albaran_pagos p where p.serie = a.serie and p.numero = a.numero and p.fuente = 'carmen')")   # lo del banco se rehace en cada vuelta: si no, cada 2.ª vuelta se perdían

    return movs, facs, albs

def fac_txt(f):   # P + 20612 -> P/20.612 (como lo guarda golden_albaranes.factura)
    n = int(f['numero']); return f"{f['serie']}/{n:,}".replace(',', '.')

def buscar(movs, facs, albs):
    """-> (seguros: [(mov, [albaranes])], dudosos: [(mov, [opciones])]). Cada opción = ('fac'|'alb', piezas, albaranes)."""
    por_fac = {}
    for a in albs:
        if a['factura']: por_fac.setdefault(a['factura'], []).append(a)
    res = []
    for m in movs:
        cli, f0, imp = m['codigo'].upper(), D(m['fecha']), cent(m['importe'])
        fc = [f for f in facs if f['cli'] == cli and f0 - dt.timedelta(VENT_FAC) <= D(f['fecha']) <= f0 + dt.timedelta(3)]
        ac = [a for a in albs if a['cli'] == cli and f0 - dt.timedelta(VENT_ALB) <= D(a['fecha']) <= f0 + dt.timedelta(1)]
        ops = []
        for pool, tipo in ((fc, 'fac'), (ac, 'alb')):
            if len(pool) > 40: pool = sorted(pool, key=lambda x: x['fecha'])[-40:]   # shortcut: solo las 40 más recientes; si hay más, se pierde algo
            for n in range(1, MAXN + 1):
                for c in itertools.combinations(pool, n):
                    if abs(sum(cent(x['total']) for x in c) - imp) <= TOL:
                        al = [a for x in c for a in (por_fac.get(fac_txt(x), []) if tipo == 'fac' else [x])]
                        if al: ops.append((tipo, c, al))
                        if len(ops) > 6: break
                if len(ops) > 6: break
        # una factura entera y sus mismos albaranes sueltos son la misma respuesta
        uni = {}
        for o in ops: uni.setdefault(frozenset((a['serie'], a['numero']) for a in o[2]), o)
        res.append((m, list(uni.values())))
    # un albarán solo puede ir en una transferencia: si dos transferencias «seguras» lo usan, las dos pasan a dudosas
    uso = {}
    for m, ops in res:
        if len(ops) == 1:
            for a in ops[0][2]: uso[(a['serie'], a['numero'])] = uso.get((a['serie'], a['numero']), 0) + 1
    seguros, dudosos = [], []
    for m, ops in res:
        # solo es seguro si cuadra con UNA factura o UN albarán: juntando varios salen casi las mismas con importes cambiados (placebo 09/12/2026)
        if len(ops) == 1 and len(ops[0][1]) == 1 and all(uso[(a['serie'], a['numero'])] == 1 for a in ops[0][2]): seguros.append((m, ops[0][2]))
        else:   # a Carmen solo se le proponen opciones de una pieza; las de varias son casi siempre casualidad
            uno = [o for o in ops if len(o[1]) == 1]
            if uno: dudosos.append((m, uno[:6]))
    return seguros, dudosos

def txt_op(o):
    tipo, piezas, al = o
    if tipo == 'fac': return 'Factura ' + ' + '.join(f"{fac_txt(f)} ({float(f['total']):.2f} €)".replace('.', ',', 1) for f in piezas)
    return 'Albarán ' + ' + '.join(f"{a['serie']}/{a['numero']} del {D(a['fecha']):%d/%m} ({float(a['total']):.2f} €)".replace('.', ',', 1) for a in piezas)

if __name__ == '__main__':   # prueba: python3 -I scripts/banco/transf_importe.py  (solo lee)
    import sys, os
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'esquema'))
    from api import q
    import importlib.util as u
    s = u.spec_from_file_location('tpv', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tpv-clientes.py')); tpv = u.module_from_spec(s); s.loader.exec_module(tpv)
    assert fac_txt({'serie': 'P', 'numero': '20612'}) == 'P/20.612' and fac_txt({'serie': 'F1', 'numero': '940'}) == 'F1/940'
    movs, facs, albs = cargar(q, tpv.TRANSF)
    seg, dud = buscar(movs, facs, albs)
    print(f"{len(movs)} transferencias sin factura exacta · seguras {len(seg)} ({sum(float(m['importe']) for m, _ in seg):.2f} €, {sum(len(a) for _, a in seg)} albaranes) · dudosas {len(dud)} · sin nada {len(movs) - len(seg) - len(dud)}")
    for m, al in seg[:8]: print('  ✔', m['fecha'], m['codigo'], m['importe'], [a['serie'] + '/' + a['numero'] for a in al])
    for m, ops in dud[:5]: print('  ?', m['fecha'], m['codigo'], m['importe'], [txt_op(o) for o in ops])
