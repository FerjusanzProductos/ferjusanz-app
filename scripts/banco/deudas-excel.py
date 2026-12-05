# Deudas de clientes (Golden) cruzadas con el banco → Excel con colores.
# Uso: guardar pen.json (golden_tesoreria C/PEN), pen_resto.json, co.json (cobradas con fecha) y cli.json (clientes) y el Excel del banco en in/deudas.xlsx; luego python3 -I deudas-excel.py <salida.xlsx>
import re, json, datetime as dt, statistics as st, collections, calendar, subprocess, sys
from openpyxl import Workbook
from openpyxl.styles import PatternFill, Font, Alignment, Border, Side

pen = json.load(open('pen.json')); co = json.load(open('co.json'))
cli = {c['codigo'].upper(): c for c in json.load(open('cli.json'))}
MES = ['', 'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
eur = lambda v: f"{v:,.2f} €".replace(',', 'X').replace('.', ',').replace('X', '.')
D = lambda s: dt.date.fromisoformat(s)
fin_mes = lambda d: d.day == calendar.monthrange(d.year, d.month)[1]

# Cobros que el banco confirma (salida de scripts/banco/cruce-cobros.py): transferencias = seguro; TPV (ON 3692…) = a comprobar
cruce = subprocess.run(['python3', '-I', '/home/user/ferjusanz-app/scripts/banco/cruce-cobros.py', 'in/deudas.xlsx', 'pen_resto.json'], capture_output=True, text=True).stdout
banco = {}
for l in cruce.splitlines():
    if '| banco:' not in l: continue
    p = [x.strip() for x in l.split('|')]
    concepto_fecha = p[4].replace('banco: ', '')
    for f in p[2].split(', '):
        banco[(p[0].upper(), f.split()[0])] = (concepto_fecha[-10:], not concepto_fecha.startswith('ON '))

# Cuándo suele pagar: lo apuntado en su ficha manda; si no, sus pagos anteriores en Golden
hist = collections.defaultdict(lambda: {'mes': [], 'dia': [], 'suelto': []})
for x in co:
    ff, fc = D(x['fecha_factura']), D(x['fecha_cobro_pago'])
    if fc < ff: continue
    h = hist[x['codigo'].upper()]
    if x['serie'] == 'P' and fin_mes(ff): h['mes'].append((fc - ff).days); h['dia'].append(fc.day)
    else: h['suelto'].append((fc - ff).days)
NOMF = {'contado': 'Al contado', 'semanal': 'Cada semana', 'quincenal': 'Cada 15 días', 'mensual': 'Al mes'}
def cuando(k):
    c = cli.get(k, {}); h = hist.get(k)
    if c.get('pago_frecuencia'):
        nota = c.get('pago_nota') or ''; m = re.search(r'suele pagar (hacia el día \d+ (?:del mes siguiente|a los \d+ meses))', nota)
        extra = '' if nota.startswith('Del historial') else ' · ' + nota.split(' Si no,')[0]
        if m: return 'Al mes: ' + m.group(1) + extra
        t = NOMF[c['pago_frecuencia']] + (f": hacia el día {c['pago_dia']} del mes siguiente" if c['pago_frecuencia'] == 'mensual' and c.get('pago_dia') else '')
        return t + (f" ({nota})" if nota else '')
    if not h: return 'No hay pagos suyos anteriores en Golden'
    if len(h['mes']) >= len(h['suelto']):
        n, dia = round(st.median(h['mes'])), round(st.median(h['dia']))
        return (f"Al mes: suele pagar hacia el día {dia} del mes siguiente" if n <= 45 else f"Al mes, pero tarda: suele pagar unos {n} días después de la factura") + f" ({len(h['mes'])} pagos)"
    n = round(st.median(h['suelto']))
    return ('Al contado (en el día)' if n <= 1 else f"Suele pagar unos {n} días después del albarán") + f" ({len(h['suelto'])} pagos)"

hoy = dt.date(2026, 12, 5)
filas = {}
for x in pen:
    k = x['codigo'].upper()
    r = round(float(x['total']) - sum(float(p.get('importe') or 0) for p in (x['observacion_partes'] or [])), 2)
    if r <= 0.009: continue
    c = cli.get(k, {})
    f = filas.setdefault(k, {'n': c.get('nombre_comercial') or (x['nombre'] or k).strip(), 'ant': [], 'oct': [], 'nov': [], 'sue': [], 'pag': [], 'tpv': []})
    ff = D(x['fecha_factura']); num = f"{x['serie']}/{x['numero']}"
    b = banco.get((k, num))
    if b and b[1]: f['pag'].append(f"{MES[ff.month] if x['serie']=='P' and fin_mes(ff) else 'albarán del ' + ff.strftime('%d/%m')} {eur(r)} (transferencia del {b[0][:5]})"); continue
    if b: f['tpv'].append(f"¿{eur(r)} con tarjeta el {b[0][:5]}? Comprobar")
    if x['serie'] == 'P' and fin_mes(ff):
        (f['oct'] if (ff.year, ff.month) == (2026, 10) else f['nov'] if (ff.year, ff.month) == (2026, 11) else f['ant']).append((ff, r))
    else: f['sue'].append((ff, r))

def txt_mes(l):
    g = collections.defaultdict(list); [g[(d.year, d.month)].append(v) for d, v in l]
    return '\n'.join(f"{MES[m]}{'' if y == 2026 else ' ' + str(y)}: {eur(sum(vs))}" + (f" ({len(vs)} facturas)" if len(vs) > 1 else '') for (y, m), vs in sorted(g.items()))
def txt_sue(l):
    if not l: return ''
    ds = sorted({d for d, _ in l}); fs = [d.strftime('%d/%m') + ('' if d.year == 2026 else '/' + str(d.year)[2:]) for d in ds]
    return f"Albaranes sueltos del día {', '.join(fs[:-1]) + ' y ' + fs[-1] if len(fs) > 1 else fs[0]}: {eur(sum(v for _, v in l))}"

COLS = [('Cliente', 'FFFFFF', 30), ('Debe en total', 'FFFFFF', 14), ('Cuándo suele pagar', 'FFFF00', 34),
        ('Debe meses anteriores', 'F4B6B6', 22), ('Debe octubre', 'FFD8A8', 18), ('Debe noviembre', 'BDD7EE', 18),
        ('Debe albaranes sueltos', 'D9C3E9', 30), ('Ya pagado según el banco', 'C6EFCE', 30)]
wb = Workbook(); ws = wb.active; ws.title = 'Deudas'
ws['A1'] = f"Deudas de clientes a {hoy:%d/%m/%Y} · Golden (cargado el 04/12) cruzado con el banco hasta el 05/12"; ws['A1'].font = Font(bold=True, size=13)
fino = Side(style='thin', color='999999'); borde = Border(left=fino, right=fino, top=fino, bottom=fino)
for i, (t, col, w) in enumerate(COLS, 1):
    c = ws.cell(3, i, t); c.font = Font(bold=True); c.fill = PatternFill('solid', fgColor=col if col != 'FFFFFF' else 'D9D9D9')
    c.alignment = Alignment(wrap_text=True, vertical='center'); c.border = borde
    ws.column_dimensions[chr(64 + i)].width = w
rows = []
for k, f in filas.items():
    tot = round(sum(v for g in ('ant', 'oct', 'nov', 'sue') for _, v in f[g]), 2)
    if tot <= 0.009 and not f['pag']: continue
    rows.append((tot, k, f))
rows.sort(key=lambda r: -r[0]); fila = 4; gran = 0
for tot, k, f in rows:
    gran += tot
    vals = [f['n'], tot if tot > 0.009 else 'Nada (ya pagó)', cuando(k), txt_mes(f['ant']), txt_mes(f['oct']), txt_mes(f['nov']), txt_sue(f['sue']), '\n'.join(f['pag'] + f['tpv'])]
    for i, v in enumerate(vals, 1):
        c = ws.cell(fila, i, v); c.alignment = Alignment(wrap_text=True, vertical='top'); c.border = borde
        if i == 2 and isinstance(v, float): c.number_format = '#,##0.00 "€"'; c.font = Font(bold=True)
        if i >= 3 and v: c.fill = PatternFill('solid', fgColor=COLS[i - 1][1])
        if i == 3: c.fill = PatternFill('solid', fgColor='FFFF00')
    fila += 1
ws.cell(fila, 1, 'TOTAL').font = Font(bold=True); c = ws.cell(fila, 2, round(gran, 2)); c.number_format = '#,##0.00 "€"'; c.font = Font(bold=True)
ws.freeze_panes = 'B4'
wb.save(sys.argv[1]); print(len(rows), 'clientes', round(gran, 2))
