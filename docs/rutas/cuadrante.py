# Cuadrante de rutas de la semana con todos los clientes de Golden (13 semanas) y los colegios de Miguel del Peral.
# Uso: python3 -I docs/rutas/cuadrante.py <todos.json> <coords.json>  → docs/rutas/cuadrante.html
import json, sys, math, collections
todos = json.load(open(sys.argv[1])); coords = {r['codigo']: (float(r['lat']), float(r['lng'])) for r in json.load(open(sys.argv[2])) if r['lat']}
PLAZA = (40.372, -3.655)
DIAS = {1: 'Lunes', 2: 'Martes', 3: 'Miércoles', 4: 'Jueves', 5: 'Viernes', 6: 'Sábado'}
SEMANAS = {1: 12, 2: 12, 3: 13, 4: 13, 5: 12, 6: 12}
NOMBRES = {'RIO': 'Cervecería Río 1 y 2', 'BOOKS': 'Café Books and Vibes', 'HENULE': 'Henule', 'UNIGEMU': 'Unigemu', 'JAZ': 'Taberna Jazmín'}
# Colegios de Miguel: (nombre, zona, lat, lng, día, furgoneta)
COLEGIOS = [
 ('Amós Acero', 'Puente de Vallecas', 40.384, -3.655, 1, 'Cristian'), ('Loyola de Palacio', 'Villa de Vallecas', 40.366, -3.606, 1, 'Cristian'),
 ('Francisco de Luis', 'Moratalaz', 40.405, -3.640, 1, 'Cristian'), ('Conde Romanones', 'Ciudad Lineal', 40.433, -3.640, 1, 'Cristian'),
 ('Calderón de la Barca', 'Barajas', 40.473, -3.580, 1, 'Cristian'), ('Trilema El Pilar', 'Barrio del Pilar', 40.465, -3.712, 1, 'Dani'),
 ('Tolosa Latour', 'Entrevías', 40.380, -3.670, 3, 'Dani'), ('San Roque', 'Villaverde', 40.340, -3.690, 3, 'Dani'),
 ('República de Venezuela', 'Usera', 40.385, -3.705, 3, 'Dani'), ('Pinar de San José', 'Carabanchel', 40.365, -3.745, 3, 'Dani'),
 ('Emilia Pardo Bazán', 'Centro', 40.408, -3.710, 3, 'Cristian'), ('Reina Victoria', 'Salamanca', 40.432, -3.677, 3, 'Cristian'),
 ('Jaime Vera', 'Tetuán', 40.455, -3.703, 3, 'Cristian'),
 ('Fray Junípero Serra', 'Valderribas', 40.395, -3.635, 4, 'Dani'), ('Winston Churchill', 'Vicálvaro', 40.400, -3.610, 4, 'Dani'),
 ('Valle-Inclán', 'San Blas', 40.425, -3.615, 4, 'Dani')]
PADRE = set('FIGAL C.REGGIO PARADA CHATO TERTULIA VUVUZELA MESONCAN HOCAN MAGULLO LALI EXISTE BRASAS SIEMPRE HORNO COSAMA ARAVA KUBALA TRUCO HORMIGA SEMI LEON DEFI SUEÑOS LEROY CAJAZMIN JAZ'.split())  # el Jazmín lo suele hacer el padre (si no, Cristian)
CRISTIAN = set('HANDYMAN CONDE TOPE PIPPO CLARA CAFETIN CARPANES CARAMBOLA REGGIO E.REGGIO BARR SANA NIL RIO VICENS SOL LUNA CHICO SUCRE PICARO ENCANTO RODRIGO CAJIMENEZ HORAS'.split())
DANI = {'ANGELES'}  # Restaurante Los Ángeles (Tito, 29/12/2026)
DANI_CP = {'28043', '28033', '28049', '28029', '28034', '28035', '28037', '28022'}
SOLO_DIA = {'SANA': 4, 'NIL': 4, 'RODRIGO': 4}  # El Sanabrés y Pizza Nil, los jueves (otro día solo si el jueves es festivo)
FUERA = {'ANUJA'}  # ya no se visita (Tito, 29/12/2026)
TEMPRANO = {'FIGAL', 'C.REGGIO', 'HANDYMAN', 'TOPE', 'CONDE'}  # antes de las 9:30 (Prada de 9:00 a 9:30)
TARDE = {'ANUJA': 10, 'ARROZ': 11, 'L-EVROPE': 11, 'REMI': 9.5}

def furgoneta(r, d):
    c, cp = r['cod'], r['cp'] or ''
    if d == 6: return 'Dani'  # el sábado solo trabaja Dani (no suele haber más de 7 pedidos)
    if c == 'LEON' and d in (2, 5): return 'Dani'  # martes y viernes el padre sube a Segovia; Dani ya está por el este
    if c == 'BARR' and d == 3: return 'Padre'  # miércoles: el padre ya está por el norte; Cristian va lleno
    if d == 4 and cp in ('28043', '28033') and c not in PADRE: return 'Cristian'  # jueves: Dani con los colegios, Hortaleza a Cristian
    if d == 6: return 'Dani'  # el sábado solo trabaja Dani; no suele haber más de 7 pedidos
    if c in PADRE or (d == 1 and c in ('TININ', 'COLONIA')): return 'Padre'
    if c in CRISTIAN: return 'Cristian'
    if c in DANI: return 'Dani'
    if cp in DANI_CP: return 'Dani'
    if cp in ('28032', '28052'): return 'Cristian' if d == 1 else 'Dani'  # Vicálvaro y Valdebernardo: el lunes con los colegios de Cristian
    if cp in ('28017', '28027'): return 'Dani'  # Pueblo Nuevo y Ciudad Lineal, al lado de San Blas
    if cp in ('28042', '28830') and d != 1: return 'Dani'  # Barajas y San Fernando (el lunes, Cristian con el colegio de Barajas)
    if d == 3 and cp in ('28016', '28036'): return 'Dani'  # miércoles: Cristian va lleno con el centro
    return 'Cristian'

def km(a, b): return math.hypot((a[0] - b[0]) * 111, (a[1] - b[1]) * 85) * 1.35
def ordenar(paradas):
    # vecino más cercano; primero los de antes de las 9:30, los de abrir tarde al final
    grupos = [[p for p in paradas if p['temprano']], [p for p in paradas if not p['temprano'] and not p['tarde']], [p for p in paradas if p['tarde']]]
    pos, t, out = PLAZA, 7.5, []
    for g in grupos:
        g = g[:]
        while g:
            p = min(g, key=lambda q: km(pos, q['xy']) if q['xy'] else 99); g.remove(p)
            if p['cl'] in ('b', 'c'):  # piden poco: va en su sitio de la ruta, pero no cuenta en la hora
                p['hora'] = 'si pide'; out.append(p); continue
            dist = km(pos, p['xy']) if p['xy'] else 4
            t += dist / (45 if dist > 25 else 22) + 0.03
            if p['tarde']: t = max(t, p['tarde'])
            m = int(round((t % 1) * 60)); p['hora'] = f"{int(t) + m // 60}:{m % 60:02d}"; out.append(p)
            t += 8 / 60
            if p['xy']: pos = p['xy']
    return out, t

def chip(v, sem):
    f = v / sem
    return ('casi siempre', 'v') if f >= .7 else ('a menudo', 'a') if f >= .35 else ('a veces', 'b') if v >= 2 else ('alguna vez', 'c')

# los de un solo día: se juntan todas sus semanas en ese día
for cod, dia in SOLO_DIA.items():
    filas = [r for r in todos if r['cod'] == cod]
    if filas:
        todos = [r for r in todos if r['cod'] != cod] + [dict(filas[0], d=dia, veces=min(sum(r['veces'] for r in filas), SEMANAS[dia]))]
cp_xy = collections.defaultdict(list)
for r in todos:
    if r['cod'] in coords and r['cp']: cp_xy[r['cp']].append(coords[r['cod']])
plan = {}
for d in DIAS:
    vans = {'Padre': [], 'Cristian': [], 'Dani': []}
    for r in todos:
        if r['d'] != d or r['cod'] in FUERA: continue
        xy = coords.get(r['cod']) or (cp_xy[r['cp']][0] if r['cp'] and cp_xy.get(r['cp']) else None)
        et, cl = chip(r['veces'], SEMANAS[d])
        vans[furgoneta(r, d)].append({'n': r['n'] or NOMBRES.get(r['cod'], r['cod']), 'zona': (r['loc'] or '').title() if (r['loc'] or '').upper() not in ('MADRID', '') else (r['cp'] or ''),
            'xy': xy, 'temprano': r['cod'] in TEMPRANO, 'tarde': TARDE.get(r['cod']), 'veces': r['veces'], 'et': et, 'cl': cl, 'col': False})
    for n, z, la, lo, dd, v in COLEGIOS:
        if dd == d: vans[v].append({'n': n, 'zona': z, 'xy': (la, lo), 'temprano': False, 'tarde': None, 'veces': 0, 'et': 'colegio de Miguel', 'cl': 'k', 'col': True})
    plan[d] = {v: ordenar(p) for v, p in vans.items() if p}

def hh(t):
    m = int(round((t % 1) * 60)); return f"{int(t) + m // 60}:{m % 60:02d}"
css = """@page{size:A4 landscape;margin:8mm}body{font:10px/1.3 Arial,sans-serif;color:#222;margin:0;padding:6px;width:1100px}
h1{font-size:18px;color:#1f5f2e;margin:0}.sub{color:#555;margin:2px 0 6px}.ley span{display:inline-block;padding:1px 6px;border-radius:4px;margin-right:6px}
.v{background:#cdeccf}.a{background:#fff1b8}.b{background:#eef0f2}.c{background:#fff;border:1px dashed #bbb}.k{background:#fdcfae;font-weight:bold}
table.res{border-collapse:collapse;margin:6px 0 10px}table.res td,table.res th{border:1px solid #ddd;padding:3px 8px;text-align:center}table.res th{background:#1f5f2e;color:#fff}
.dia{break-before:page;margin-top:6px}.dia:first-of-type{break-before:auto}h2{font-size:15px;background:#1f5f2e;color:#fff;border-radius:6px;padding:4px 10px;margin:0 0 6px}
.cols{display:flex;gap:8px}.van{flex:1;border:1px solid #ddd;border-radius:8px;padding:5px}.van h3{margin:0 0 4px;font-size:12px;display:flex;justify-content:space-between}
.p{display:flex;gap:5px;padding:2px 4px;border-radius:4px;margin:2px 0}.p .h{width:34px;color:#555}.p .n{flex:1}.p .z{color:#666;font-size:9px}"""
h = [f"<!doctype html><meta charset=utf-8><style>{css}</style><h1>Cuadrante de rutas de la semana · con los colegios de Miguel del Peral</h1>",
     "<p class=sub>Propuesta del 29/12/2026. Clientes que han pedido cada día en Golden en las últimas 13 semanas (28/09–26/12), todos, aunque pidan poco. Preparación la misma madrugada en la plaza, salida 7:30. Horas a ojo, sin tráfico real.</p>",
     "<p class=ley><span class=v>casi siempre</span><span class=a>a menudo</span><span class=b>a veces</span><span class=c>alguna vez</span><span class=k>🏫 colegio de Miguel</span></p>",
     "<table class=res><tr><th></th>" + ''.join(f"<th>{DIAS[d]}</th>" for d in DIAS) + "</tr>"]
for v in ('Padre', 'Cristian', 'Dani'):
    h.append(f"<tr><td><b>{v}</b></td>" + ''.join(f"<td>{sum(p['cl'] in 'vak' for p in plan[d][v][0]) if v in plan[d] else '—'} fijas · fin ~{hh(plan[d][v][1]) if v in plan[d] else ''}" + (f"<br><small>{sum(p['col'] for p in plan[d][v][0])} colegios</small>" if v in plan[d] and any(p['col'] for p in plan[d][v][0]) else '') + "</td>" for d in DIAS) + "</tr>")
h.append("</table><p class=sub>Hortaleza la hacen Dani y Cristian: según cómo vaya cada uno ese día, se pasan clientes de Hortaleza del uno al otro. La Barrica la lleva Cristian y el miércoles tu padre. El Alto de León, tu padre; martes y viernes, Dani. El Sanabrés, Pizza Nil y Rodrigo, los jueves (otro día solo si es festivo). El Jazmín, tu padre (si no puede, Cristian). La Figal y el Colegio Reggio, tu padre (si un día hay mucho, Tito o Dani). El sábado solo trabaja Dani: no suele haber más de 7 pedidos; la lista son todos los que han pedido algún sábado.</p><p class=sub>En un día normal no piden todos a la vez: los de «alguna vez» y «a veces» solo van si hay pedido.</p>")
for d in DIAS:
    h.append(f"<div class=dia><h2>{DIAS[d]}</h2><div class=cols>")
    for v, (ps, fin) in plan[d].items():
        h.append(f"<div class=van><h3><span>🚐 {v}</span><span>{sum(p['cl'] in 'vak' for p in ps)} fijas + {sum(p['cl'] in 'bc' for p in ps)} si piden · fin ~{hh(fin)}</span></h3>")
        for p in ps: h.append(f"<div class='p {p['cl']}'><span class=h>{p['hora']}</span><span class=n>{'🏫 ' if p['col'] else ''}{p['n']} <span class=z>{p['zona']}</span></span></div>")
        h.append("</div>")
    h.append("</div></div>")
open('/home/user/ferjusanz-app/docs/rutas/cuadrante.html', 'w').write(''.join(h))
for d in DIAS: print(DIAS[d], {v: (sum(p['cl'] in 'vak' for p in ps), len(ps), hh(f)) for v, (ps, f) in plan[d].items()})
if '--fijas' in sys.argv:
    for d in DIAS:
        for v, (ps, f) in plan[d].items(): print(DIAS[d][:3], v, hh(f), '|', ', '.join(f"{p['hora']} {p['n'][:18]}" for p in ps if p['cl'] in 'vak'))
