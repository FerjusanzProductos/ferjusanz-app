# Recordatorio semanal a Tito: sacar el cuaderno 43 del banco y subirlo a la app (Tito, 09/12/2026: «Quiero que me recuerdes cada semana
# automáticamente por correo. App notificación y por claude lo del cuaderno 43 y como se hace»). Lo lanza la tarea «Cuaderno 43 del banco
# (lunes)». Mira hasta qué día está cargado el banco y manda el aviso SOLO a Tito (notificación de la app + su correo) con aviso-oficina.
# Uso: python3 -I scripts/banco/recordar-c43.py [--probar]   (--probar: solo enseña el texto, no manda nada)
import sys, os, json, subprocess, datetime as dt
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'esquema'))
from api import q

TITO = 'dd57089e-662e-48cc-b888-cf52ea1eeea2'
CUENTAS = {'0200164501': 'la de la S.L. (…4501)', '0200081450': 'la de la C.B. (…1450)'}
hoy = dt.date.today()
ult = {r['cuenta']: dt.date.fromisoformat(r['f']) for r in q("select cuenta, max(fecha)::text f from banco_movimientos group by 1")}
tpv = q("select max(fecha)::text f from banco_movimientos where concepto ~ 'ON [0-9]{9} [0-9]{4}'")[0]['f']
lineas = [f"· {n}: cargado hasta el {ult[c]:%d/%m}" + (" ✔" if (hoy - ult[c]).days <= 3 else f" (faltan {(hoy - ult[c]).days} días)") for c, n in CUENTAS.items() if c in ult]
texto = ("Toca sacar el cuaderno 43 del banco y subirlo a la app. Con él salen los cobros del datáfono de la semana para Jorge.\n\n"
         "Cómo está ahora:\n" + "\n".join(lineas) + (f"\n· Último cobro del datáfono: {dt.date.fromisoformat(tpv):%d/%m}" if tpv else "") + "\n\n"
         "Cómo se hace:\n"
         "1. En CaixaBankNow, en la cuenta, pide los movimientos de la última semana en formato «Norma 43» (cuaderno 43). "
         "El fichero no llega al momento: puede tardar un rato (el del año entero tardó unas 2 horas).\n"
         "2. Cuando llegue, en la app: Más › Facturas y análisis › 🏦 Banco › «📥 Subir fichero del banco» y elige ese fichero. Si ya estaba subido, no se repite nada.\n"
         "3. Ya está. Claude cruza esa noche los cobros con los albaranes, le pregunta a Carmen los que no sabe y el informe sale en "
         "📤 Informes para Jorge › «💳 Cobros con datáfono de la semana» (Excel y envío a Jorge).\n\n"
         "Haz las dos cuentas (S.L. y C.B.).")
if '--probar' in sys.argv: print(texto); sys.exit()
sec = q("select valor from jarvis_ajustes where clave = 'cron_secreto'")[0]['valor']
r = subprocess.run(['curl', '-sS', '-X', 'POST', 'https://hvydnjaswdexttogsyen.supabase.co/functions/v1/aviso-oficina', '-H', 'x-jarvis-cron: ' + sec,
                    '-H', 'Content-Type: application/json', '--data', json.dumps({'titulo': '🏦 Toca el cuaderno 43 del banco', 'texto': texto, 'ir': 'banco', 'para': TITO, 'correo': True}, ensure_ascii=False)],
                   capture_output=True, text=True)
print(r.stdout or r.stderr)
