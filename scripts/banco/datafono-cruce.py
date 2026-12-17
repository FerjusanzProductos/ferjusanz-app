# Cruza las liquidaciones del datáfono (banco) con lo que Golden tiene pendiente (Tito, 06/12/2026: «te tienes que fiar de lo que salga
# reflejado ahí… si el TPV te sale un cobro con la cantidad del albarán, esa tendrá que ser así… se le puede haber pasado a Carmen»).
# Manda el datáfono, no Golden ni lo que digan los trabajadores. Cualquier aparato puede cobrar a cualquier cliente.
# El banco da UNA suma por aparato y día de venta («ON <aparato> <DDMM> · FACTURAC.COMERCIOS», abonada al día siguiente).
# Pruebas que se aceptan (de más a menos fuerte):
#   EXACTO  la liquidación de un aparato ese día = la deuda (sola, o + los albaranes de ese cliente de ese día), al céntimo.
#   SOBRA   la liquidación = albaranes de ese día + la deuda, y SIN la deuda no cuadra con ningún grupo de albaranes del día.
# Cada tipo se calibra con un «placebo» (los mismos cobros contra los albaranes de otra semana): si el placebo da casi tantos
# aciertos como lo real, son casualidades. Solo LEE, salvo --guardar: deja los SEGUROS para que Carmen los compruebe con el ticket
# (datafono_comprobar; NO los da por cobrados: Tito, 17/12/2026, «que sea tarea de Carmen»). Uso: python3 -I scripts/banco/datafono-cruce.py [--guardar] [--json salida.json]
import json, re, sys, os, itertools, collections, datetime as dt
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'esquema'))
from api import q

D = dt.date.fromisoformat
eur = lambda x: round(float(x), 2)
cent = lambda x: int(round(float(x) * 100))
TOL = int(os.environ.get('TOL', '10'))  # céntimos de margen por si se teclea mal en el datáfono (p. ej. TOL=10)
VENT = int(os.environ.get('VENT', '1'))  # días de holgura: Golden a veces pone el albarán un día antes o después del cobro (Tito, 6/12/2026)
GRUPO = 4 if VENT == 0 else 3  # tamaño máximo de los grupos de albaranes que se prueban (con 3 días juntos, 4 tarda demasiado)
# Clientes que NUNCA pagan con datáfono (Tito, 17/12/2026: la Figal «nunca pagan datáfono»; salió una casualidad de sumas)
NUNCA_DATAFONO = {'FIGAL'}
cerca = lambda a, bs: any(abs(a - b) <= TOL for b in bs)

def cargar():
    tpv = q("select fecha, importe, concepto from banco_movimientos where importe > 0 and concepto ~ 'ON [0-9]{9} [0-9]{4}'")
    alb = q("select serie, numero, fecha, cliente_codigo, total, forma_pago, facturado, factura from golden_albaranes where fecha >= '2025-11-01'")
    tes = q("select serie, numero, codigo, nombre, total, estado, fecha_factura, fecha_cobro_pago, forma_pago from golden_tesoreria where tipo = 'C'")
    conf = q("select serie, numero from golden_cobros_confirmados union select serie, numero from datafono_comprobar")  # ya propuestos (sí o no): no repetir
    return tpv, alb, tes, conf

def liquidaciones(tpv):
    out = []
    for x in tpv:
        m = re.search(r'ON (\d{9}) (\d{2})(\d{2})', x['concepto'])
        ab = D(x['fecha']); d, mo = int(m.group(2)), int(m.group(3))
        y = ab.year - (1 if mo > ab.month else 0)
        try: dia = dt.date(y, mo, d)
        except ValueError: continue
        out.append(dict(aparato=m.group(1), dia=dia, imp=cent(x['importe']), abono=ab))
    return out

def sumas(xs, maxn):  # céntimos alcanzables con grupos de hasta maxn albaranes -> True
    s = set()
    for n in range(1, maxn + 1):
        for c in itertools.combinations(xs, n): s.add(sum(c))
    return s

def deudas(alb, tes, conf):
    """Lo que Golden da por no cobrado: facturas PEN (no confirmadas) y albaranes sin facturar a crédito."""
    hecho = {(c['serie'], c['numero']) for c in conf}
    por_fac = collections.defaultdict(list)
    for a in alb:
        if a['factura']: por_fac[a['factura'].replace('.', '')].append(a)
    out = []
    for t in tes:
        if t['estado'] != 'PEN' or (t['serie'], t['numero']) in hecho: continue
        out.append(dict(tipo='factura', id=f"{t['serie']}/{t['numero']}", cli=t['codigo'], nombre=t['nombre'], imp=cent(t['total']),
                        fecha=D(t['fecha_factura']), albs=por_fac.get(f"{t['serie']}/{t['numero']}", [])))
    for a in alb:
        if not a['facturado'] and (a['serie'], a['numero']) not in hecho:
            out.append(dict(tipo='albaran', id=f"{a['serie']}/{a['numero']}", cli=a['cliente_codigo'], nombre=a['cliente_codigo'],
                            imp=cent(a['total']), fecha=D(a['fecha']), albs=[a], forma=a['forma_pago']))
    return out

def hay(imp, sums):  # ¿algún grupo cuadra con imp (± TOL)?
    return any(x in sums for x in range(imp - TOL, imp + TOL + 1))

def buscar(liqs, por_dia, items, desplaza=0):
    """Pruebas de cobro con datáfono. desplaza != 0 = placebo: los albaranes se toman de otro día.
    SEGURO: el cliente tuvo reparto ese día y la liquidación = su deuda (+ sus albaranes del día), y con los demás albaranes
    de ese día (grupos de hasta 4) NO se llega a esa cantidad. DUDOSO: igual pero sin reparto suyo ese día."""
    hall, cache = [], {}
    for L in liqs:
        dd = L['dia'] + dt.timedelta(desplaza)
        dia_albs = [a for k in range(-VENT, VENT + 1) for a in por_dia.get(dd + dt.timedelta(k), [])]
        if dd not in cache: cache[dd] = sumas([cent(a['total']) for a in dia_albs], GRUPO)
        for it in items:
            if it['imp'] <= 0 or it['cli'] in NUNCA_DATAFONO: continue
            propios = [b for b in dia_albs if b['cliente_codigo'] == it['cli']]
            p = sum(cent(b['total']) for b in propios)
            deuda_dia = [a for a in it['albs'] if abs((D(a['fecha']) + dt.timedelta(desplaza) - dd).days) <= VENT]
            if deuda_dia and (it['tipo'] == 'factura' or it.get('forma') == '11'):  # 1) cobrado al entregar
                if not cerca(L['imp'], [p] + [cent(a['total']) for a in deuda_dia]): continue
                kc = (dd, it['cli'])
                if kc not in cache: cache[kc] = sumas([cent(b['total']) for b in dia_albs if b['cliente_codigo'] != it['cli']], GRUPO)
                alt = hay(L['imp'], cache[kc])
                hall.append(dict(L=L, it=it, prueba='al entregar', clase='DUDOSO' if alt else 'SEGURO'))
                continue
            if not (it['fecha'] - dt.timedelta(VENT) <= L['dia'] <= it['fecha'] + dt.timedelta(150)) or deuda_dia: continue
            if cerca(L['imp'], (it['imp'], it['imp'] + p)):  # 2) deuda pagada después (sola o con su pedido del día)
                alt = hay(L['imp'], cache[dd])
                if alt: continue  # se explica sin la deuda: no vale
                hall.append(dict(L=L, it=it, prueba='con su pedido del día' if propios else 'sola', clase='SEGURO' if propios else 'DUDOSO'))
    return hall

def main():
    tpv, alb, tes, conf = cargar()
    liqs = liquidaciones(tpv)
    por_dia = collections.defaultdict(list)
    for a in alb: por_dia[D(a['fecha'])].append(a)
    items = deudas(alb, tes, conf)
    real = buscar(liqs, por_dia, items)
    placebo = collections.Counter()
    for k in (-21, -14, -7, 7, 14, 21):
        placebo.update(h['clase'] for h in buscar(liqs, por_dia, items, k))
    cuenta = collections.Counter(h['clase'] for h in real)
    print(f"{len(liqs)} liquidaciones del datáfono ({min(l['dia'] for l in liqs)} a {max(l['dia'] for l in liqs)}), {len(items)} deudas en Golden, margen {TOL} céntimos")
    print('por casualidad saldrían (placebo):', {k: round(v / 6, 1) for k, v in placebo.items()}, '· salen:', dict(cuenta))
    for h in sorted(real, key=lambda h: (h['clase'] != 'SEGURO', h['it']['cli'], h['L']['dia'])):
        L, it = h['L'], h['it']
        print(f"{h['clase']:7} {it['cli']:12} {it['id']:10} {it['fecha']} {it['imp']/100:9.2f} € | {h['prueba']}"
              f" | datáfono {L['aparato']} día {L['dia']:%d/%m} {L['imp']/100:.2f} € (dif. {(L['imp']-it['imp'])/100:+.2f} sin su pedido)")
    if '--guardar' in sys.argv:
        for h in real:
            if h['clase'] != 'SEGURO': continue
            L, it = h['L'], h['it']; serie, num = it['id'].split('/')
            nota = (f"Datáfono {L['aparato']} del {L['dia']:%d/%m/%Y}: cobró {L['imp']/100:.2f} € ({h['prueba']}); "
                    f"{it['tipo']} {it['id']} de {it['imp']/100:.2f} € que Golden tenía sin cobrar (datafono-cruce)").replace("'", "''")
            r = q(f"insert into datafono_comprobar (serie, numero, codigo, fecha, aparato, liquidacion, importe, nota) select '{serie}', '{num}', "
                  f"'{it['cli']}', '{L['dia']}', '{L['aparato']}', {L['imp']/100}, {it['imp']/100}, '{nota}' where not exists (select 1 from "
                  f"golden_cobros_confirmados where serie = '{serie}' and numero = '{num}') on conflict do nothing returning numero")
            print('para que Carmen lo compruebe:' if r else 'ya estaba propuesto:', it['cli'], it['id'])
    if '--json' in sys.argv:
        json.dump([dict(clase=h['clase'], cli=h['it']['cli'], id=h['it']['id'], tipo=h['it']['tipo'], imp=h['it']['imp'] / 100,
                        prueba=h['prueba'], aparato=h['L']['aparato'], dia=str(h['L']['dia']), liq=h['L']['imp'] / 100)
                   for h in real], open(sys.argv[sys.argv.index('--json') + 1], 'w'), ensure_ascii=False, indent=1)

if __name__ == '__main__':
    main()
