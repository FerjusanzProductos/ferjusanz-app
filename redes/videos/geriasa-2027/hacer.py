"""Monta el vídeo de Geriasa. Uso: python3 -I hacer.py <carpeta con las tomas .wav y palabras.json> [ancho alto]
Lee guion.json (lo que se lee en pantalla), mide cada toma, junta la voz con la música en voz.m4a y escribe index.html."""
import json, sys, wave, subprocess, os, html
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); TOMAS = sys.argv[1]
W, H = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (1920, 1080)
V = H > W; R = 48000
PAL = json.load(open(TOMAS + '/palabras.json')) if os.path.exists(TOMAS + '/palabras.json') else {}   # segundo en que empieza cada palabra (voz grabada)
guion = json.load(open(AQUI + '/guion.json'))
lee = lambda t: t.replace('guasap', 'WhatsApp').replace('dos mil veintisiete', '2027').replace('pe de efe', 'PDF')

# ---- tiempos: cada toma, un respiro entre frases y otro mayor entre escenas ----
def leer(k):
    w = wave.open(f'{TOMAS}/{k}.wav'); assert w.getframerate() == R and w.getnchannels() == 1, k
    a = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(float) / 32768
    fuerte = np.where(np.abs(a) > .012)[0]; ini = max(0, fuerte[0] - R // 20); a = a[ini:fuerte[-1] + R * 3 // 20]; PAL[k] = [x - ini / R for x in PAL[k]] if k in PAL else None   # sin silencios sobrantes
    return a * (.11 / np.sqrt(np.mean(a[np.abs(a) > .02] ** 2)))
t, T, voz, ant = .9, {}, [], None
for k, txt in guion:
    a = leer(k); t += 0 if ant is None else (.35 if k[:2] == ant else .85); ant = k[:2]
    T[k] = (t, t + len(a) / R); voz.append((t, a)); t += len(a) / R
DUR = round(t + 3.2, 2)
palabra = lambda k, n: T[k][0] + PAL[k][n]
esc = {}
for k in T: esc.setdefault(k[:2], [T[k][0], 0]); esc[k[:2]][1] = T[k][1]
E = {}; ks = list(esc)
for i, k in enumerate(ks): E[k] = (0 if i == 0 else round(esc[k][0] - .5, 2), round(esc[ks[i + 1]][0] - .5, 2) if i + 1 < len(ks) else DUR)

# ---- voz + cama de música propia (acordes suaves hechos aquí, sin derechos de nadie) ----
N = int(DUR * R); v = np.zeros(N); m = np.zeros(N)
for s, a in voz: i = int(s * R); v[i:i + len(a)] += a[:N - i]
def nota(ini, f, vol, d=3.6):
    x = np.arange(int(d * R)) / R; y = vol * sum(p * np.sin(2 * np.pi * f * n * x) * np.exp(-x * q) for n, p, q in ((1, 1, 1.1), (2, .3, 2), (3, .08, 3.4))) * np.minimum(1, x * 60)
    i = int(ini * R); y = y[:max(0, N - i)]; m[i:i + len(y)] += y
AC = [(130.81, 196., 261.63, 329.63), (110., 164.81, 261.63, 329.63), (87.31, 174.61, 220., 349.23), (98., 196., 246.94, 293.66)]; b = .72; n = 0
while n * b < DUR - 2:
    ac = AC[(n // 8) % 4]; nota(n * b, ac[(0, 2, 1, 3, 2, 3, 1, 2)[n % 8]] * (2 if n % 8 else 1), .5 if n % 8 == 0 else .28); n += 1
ac = np.cumsum(np.pad((np.abs(v) > .01).astype(float), (R // 4 + 1, R // 4))); habla = (ac[R // 2:] - ac[:-(R // 2)])[:N] / (R // 2)
m *= (.055 - .033 * np.minimum(1, habla * 3)) / .5 * np.minimum(1, (N - np.arange(N)) / (R * 2.5))
mez = v + m; mez *= min(1, .95 / np.abs(mez).max())
tmp = f'{AQUI}/_voz.wav'
with wave.open(tmp, 'wb') as w: w.setparams((1, 2, R, 0, 'NONE', '')); w.writeframes((mez * 32767).astype('<i2').tobytes())
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af', 'loudnorm=I=-16:TP=-1.5', '-ar', '44100', '-c:a', 'aac', '-b:a', '128k', AQUI + '/voz.m4a'], check=True); os.remove(tmp)

# ---- subtítulos: trozos cortos, repartidos según lo largo que es cada uno ----
def trozos(s, maxi=52 if V else 66):
    """Parte en trozos de largo parecido, mejor si cortan tras un signo de puntuación."""
    if len(s) <= maxi: return [s]
    ps = s.split(); lon = lambda x: len(' '.join(x))
    i = min(range(1, len(ps)), key=lambda i: abs(lon(ps[:i]) - len(s) / 2) - (14 if ps[i - 1][-1] in '.,:' else 0))
    return trozos(' '.join(ps[:i]), maxi) + trozos(' '.join(ps[i:]), maxi)
subs = []
for k, txt in guion:
    a, z = T[k]; ps = trozos(lee(txt)); tot = sum(map(len, ps)); c = a
    assert not PAL.get(k) or len(PAL[k]) == len(txt.split()), (k, len(PAL[k]), len(txt.split()))
    n = 0
    for i, p in enumerate(ps):
        n += len(p.split()); f = (palabra(k, n) if n < len(txt.split()) else z) if PAL.get(k) else c + (z - a) * len(p) / tot; subs.append((round(c, 2), round(f + (.25 if i == len(ps) - 1 else 0), 2), p)); c = f

# ---- medidas ----
PW = 520 if V else 432; PH = 1060 if V else 900; k = PW / 824
PX = (W - PW) // 2 if V else 1260; PY = 450 if V else 72
JS = []; SEC = []
def movil(id, fotos, y0=0):
    capas = ''.join(f'<img id="{id}-{i}" src="img/{f}.jpg" alt="" style="top:{-y0 * k:.0f}px{";opacity:0" if i else ""}">' for i, f in enumerate(fotos))
    return f'<div class="movil" id="{id}">{capas}</div><div class="ejemplo" id="{id}-ej">Datos y precios de ejemplo</div>'
def escena(k_, cuerpo, clase='', foto=None):
    a, z = E[k_]; i = int(k_)
    SEC.append(f'<section id="s{i}" class="clip {clase}" data-start="{a}" data-duration="{round(z - a, 2)}" data-track-index="0">{cuerpo}</section>')
def entra(sel, t_, extra='y:50'): JS.append(f'tl.from("{sel}",{{opacity:0,{extra},duration:.55,ease:"power3.out"}},{t_:.2f});')
def texto(i, titulo, sub): return f'<div class="txt"><h2 id="h{i}">{titulo}</h2><p id="p{i}">{sub}</p></div>'
def base(i, k_): a = E[k_][0]; entra(f'#h{i}', a + .15); entra(f'#p{i}', a + .4); return a
def sube(id, i, y, t_, d=1.6): JS.append(f'tl.to("#{id}-{i}",{{y:{-y * k:.0f},duration:{d},ease:"power2.inOut"}},{t_:.2f});')
def entra_movil(id, a): JS.append(f'tl.from("#{id}",{{y:{H},duration:.8,ease:"power3.out"}},{a + .1:.2f});'); entra(f'#{id}-ej', a + .8, 'y:14')

# 1 · saludo
escena('01', f'<div class="camion"><img id="cam" src="img/camion.jpg" alt=""></div><div class="portada"><img id="l1" src="img/logo-oscuro.png" alt="Ferjusanz"><h1 id="h1">Para el equipo<br>de Geriasa</h1><p id="p1">Cómo queremos trabajar con vosotros en 2027</p></div>', 'oscura')
JS.append(f'tl.fromTo("#cam",{{scale:1}},{{scale:1.05,duration:{E["01"][1]},ease:"none"}},0);')
entra('#l1', .2, 'y:-30'); entra('#h1', .5); entra('#p1', T['01b'][0])
# 2 · pedir
escena('02', texto(2, 'Pedís como os venga mejor', 'Hasta la tarde anterior.') + '<div class="chat" id="chat"><div class="chat-cab">Ferjusanz</div><div class="globo" id="g1">Os paso el pedido:<table class="xls"><tr><th>Producto</th><th>Kg</th></tr><tr><td>Patata agria</td><td>50</td></tr><tr><td>Cebolla</td><td>25</td></tr><tr><td>Zanahoria</td><td>10</td></tr><tr><td>Calabacín</td><td>8</td></tr><tr><td>Manzana golden</td><td>18</td></tr><tr><td>Clementina</td><td>20</td></tr></table></div><div class="globo mio" id="g2">¡Recibido, gracias!</div></div><ul class="vias"><li id="v1">Vuestro Excel</li><li id="v2">Correo</li><li id="v3">WhatsApp</li><li id="v4">Teléfono</li></ul>')
a = base(2, '02'); JS.append(f'tl.from("#chat",{{y:{H},duration:.8,ease:"power3.out"}},{a + .1:.2f});'); entra('#g1', a + .9, 'scale:.9'); entra('#g2', a + 3, 'scale:.9')
d = T['02a'][1] - T['02a'][0]
for i, n in ((1, 6), (2, 8), (3, 10), (4, 13)): entra(f'#v{i}', palabra('02a', n) - .1, 'y:30')
# 3 · apuntado
escena('03', texto(3, 'Vuestro pedido, línea a línea', 'Producto, cantidad y día de entrega.') + movil('m3', ['entrante']) + '<i class="toque" id="toque"></i><div class="nota" id="n3">✔ Lo revisa una persona</div>')
a = base(3, '03'); entra_movil('m3', a); entra('#n3', T['03b'][0], 'scale:.85')
JS.append(f'tl.fromTo("#toque",{{opacity:0,scale:1.8}},{{opacity:1,scale:1,duration:.45,ease:"power3.out"}},{T["03b"][0] + .3:.2f}).to("#toque",{{opacity:0,duration:.4}},{T["03b"][0] + 1.5:.2f});')
# 4 · pesar
escena('04', texto(4, 'Todo pasa por la báscula', 'Cada producto se pesa y se apunta.') + '<img class="bascula" id="b4" src="img/bascula.jpg" alt="">' + movil('m4', ['pesar0', 'pesar3', 'pesar6', 'pesar10']))
a = base(4, '04'); entra('#b4', a + .3); entra_movil('m4', a + .5); paso = (E['04'][1] - a - 1.2) / 3.4
for i in (1, 2, 3): JS.append(f'tl.to("#m4-{i}",{{opacity:1,duration:.2}},{a + .9 + paso * (i - 1):.2f});')
# 5 · los kilos
escena('05', '<img class="fondo" id="man" src="img/mandarinas.jpg" alt=""><div class="velo"></div><div id="a5"><h2 class="grande" id="h5">Lo que falló</h2><p class="fallo" id="f5a">Nos pedisteis unos kilos en vuestro Excel y os dejamos de más.</p><p class="fallo si" id="f5b">Eso no debe ser así.</p></div><div id="b5"><h2 class="grande">Solo facturamos<br>lo que pedís</h2><div class="kilos"><div class="kilo" id="k1"><span>Pedís</span><b>20 kg</b></div><div class="kilo" id="k2"><span>Si llegan</span><b><i id="cifra">20,0</i> kg</b></div><div class="kilo" id="k3"><span>Os facturamos</span><b>20 kg</b></div></div><p class="pie" id="p5">Es un ejemplo. Si va algo de más, corre de nuestra cuenta.</p></div>', 'oscura')
a = E['05'][0]; JS.append(f'tl.fromTo("#man",{{scale:1.1}},{{scale:1,duration:{E["05"][1] - a:.2f},ease:"none"}},{a});')
entra('#h5', a + .2); entra('#f5a', palabra('05a', 4)); entra('#f5b', palabra('05a', 18))
s = T['05b'][0]; JS.append(f'tl.to("#a5",{{opacity:0,duration:.35}},{s - .3:.2f}).fromTo("#b5",{{opacity:0,y:40}},{{opacity:1,y:0,duration:.5,ease:"power3.out"}},{s:.2f});')
z = T['05c'][0]; entra('#k1', s + .5); entra('#k3', s + 1.3); entra('#k2', z + .1); entra('#p5', z + 2)
JS.append(f'const kg={{v:20}};tl.to(kg,{{v:20.4,duration:1.2,ease:"power2.out",onUpdate:()=>{{document.getElementById("cifra").textContent=kg.v.toFixed(1).replace(".",",");}}}},{z + .7:.2f});')
JS.append(f'tl.to("#k2",{{backgroundColor:"#f28a1e",color:"#1b120a",duration:.4}},{z + .9:.2f});')
# 11 · quiénes somos (va detrás de la solución)
juntos = ['Comprometidos con nuestros clientes', 'Si vosotros crecéis, nosotros también', 'Interlocutor directo: 609 567 354', 'Ofertas y recomendaciones cada semana']
escena('11', '<img class="furgo" id="fu" src="img/furgoneta.jpg" alt=""><h2 class="grande arriba" id="h11">Trabajamos juntos</h2><p class="fam" id="p11">Empresa familiar · Madrid y Segovia</p><ul class="lista jun">' + ''.join(f'<li id="j{i}">{x}</li>' for i, x in enumerate(juntos)) + '</ul>')
a = E['11'][0]; entra('#fu', a + .1, 'x:80' if not V else 'y:-60'); entra('#h11', a + .3); entra('#p11', a + .8)
for i, (k_, n) in enumerate((('11a', 18), ('11a', 22), ('11b', 3), ('11b', 6))): entra(f'#j{i}', palabra(k_, n), 'x:-40')
# 6 · albarán
escena('06', texto(6, 'El albarán, claro', 'Kilos, precios e IVA.') + movil('m6', ['albaran_papel']) + '<div class="nota" id="n6">Si lo queréis, os lo mandamos por adelantado</div>')
a = base(6, '06'); entra_movil('m6', a); entra('#n6', T['06b'][0] + .3, 'scale:.85')
# 7 · estado de cuenta
escena('07', texto(7, 'Vuestra cuenta, siempre a mano', 'Una página privada, solo para vosotros.') + movil('m7', ['portal']) + '<ul class="lista"><li id="c1" class="verde">Lo que está pagado</li><li id="c2" class="rojo">Lo que está pendiente</li><li id="c3">Cada factura, con sus albaranes</li></ul>')
a = base(7, '07'); entra_movil('m7', a); s, z = T['07b']; d = z - s
for i, n in ((1, 3), (2, 6), (3, 11)): entra(f'#c{i}', palabra('07b', n), 'x:-40')
sube('m7', 0, 1180, s + d * .2, 1.5); sube('m7', 0, 1900, s + d * .75, 1.8)
# 8 · factura
escena('08', texto(8, 'La factura, también desde la aplicación', 'La abrís y la descargáis en PDF.') + '<img class="hojapdf" id="hp" src="img/factura-pdf.jpg" alt="">' + movil('m8', ['factura']))
a = base(8, '08'); entra_movil('m8', a); sube('m8', 0, 1700, a + 1.6, 2.6)
JS.append(f'tl.from("#hp",{{x:{0 if V else 420},y:{300 if V else 0},opacity:0,rotation:0,duration:.8,ease:"power3.out"}},{palabra("08a", 16):.2f});')
# 9 · calidad: el vídeo de la patata va suelto (HyperFrames no lo quiere dentro de una escena); empieza donde toca para que se abra al decir «género elegido»
escena('09', '<h2 class="grande arriba" id="h9">La misma calidad,<br>el mismo servicio</h2><ul class="lista jun cal"><li id="f0">Género elegido con cuidado</li><li id="f1">Camiones y furgonetas refrigerados</li><li id="f2">De lunes a sábado</li></ul>')
a, fin = E['09']; s, z = T['09a']; entra('#h9', a + .15); LP = 12.1
for i, n in enumerate((10, 15, 21)): entra(f'#f{i}', palabra('09a', n), 'x:-40')
ms = round(max(0, min(7.1 - (palabra('09a', 10) - a), LP - (fin - a))), 2); vd = round(min(fin - a, LP - ms), 2)
PATATA = f'<div id="vp"><video id="patata" class="clip" muted playsinline src="img/patata-corte.mp4" data-start="{a}" data-duration="{vd}" data-media-start="{ms}" data-track-index="4"></video></div>'
JS.append(f'tl.fromTo("#vp",{{x:{0 if V else 90},y:{90 if V else 0},opacity:0}},{{x:0,y:0,opacity:1,duration:.6,ease:"power3.out"}},{a + .1:.2f});')
print('patata', ms, vd, 'escena', round(fin - a, 2))
# 10 · feliz año
escena('10', f'<div class="sol" id="sol"></div><div class="fin"><h1 id="h10">Feliz 2027</h1><p id="p10">A todo el equipo de Geriasa y a vuestros residentes</p><div class="firma" id="fi"><img src="img/logo-oscuro.png" alt="Ferjusanz"><p>Fernando Sanz · 609 567 354<br>Pedidos y WhatsApp 609 100 690<br><b>www.ferjusanz-frutas-verduras.es</b></p></div></div>', 'noche')
a = E['10'][0]; JS.append(f'tl.fromTo("#sol",{{y:{H * .55:.0f}}},{{y:0,duration:{palabra("10a", 11) - a + .6:.2f},ease:"power2.out"}},{a});')
entra('#h10', palabra('10a', 11) - .1, 'scale:.8'); entra('#p10', palabra('10a', 11) + .7); entra('#fi', a + .5, 'y:20')

SUB = ''.join(f'<div class="clip sub" id="u{i}" data-start="{a}" data-duration="{max(.3, round(z - a, 2))}" data-track-index="{2 + i % 2}"><span>{html.escape(p)}</span></div>' for i, (a, z, p) in enumerate(subs))
css = f'''
@font-face{{font-family:"Barlow Condensed";font-weight:700;src:url(img/barlow-condensed-latin-700-normal.woff2) format("woff2")}}
@font-face{{font-family:"Barlow";font-weight:500;src:url(img/barlow-latin-500-normal.woff2) format("woff2")}}
*{{margin:0;padding:0;box-sizing:border-box}}
html,body{{width:{W}px;height:{H}px;overflow:hidden;background:#f5f2ec}}
#root{{position:relative;width:100%;height:100%;font-family:"Barlow",sans-serif;font-weight:500;color:#12291c;background:#f5f2ec}}
.clip{{position:absolute;inset:0;overflow:hidden}}
h1,h2{{font-family:"Barlow Condensed",sans-serif;font-weight:700;line-height:.98;text-wrap:balance}}
.oscura,.noche{{background:#0c2417;color:#fbfaf7}}
.camion{{position:absolute;top:0;{"left:0" if V else "right:0"};width:1080px;height:1080px;overflow:hidden}} .camion img{{width:100%;height:100%;display:block}}
.fondo{{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}}
.velo{{position:absolute;inset:0;background:{"linear-gradient(180deg,rgba(8,26,16,.72),rgba(8,26,16,.88))" if V else "linear-gradient(90deg,rgba(8,26,16,.93) 25%,rgba(8,26,16,.62))"}}}
.portada{{position:absolute;left:{80 if V else 70}px;{"right:80px" if V else "width:730px"};top:{1120 if V else 200}px}}
.portada img{{width:{560 if V else 460}px;margin-bottom:{30 if V else 60}px}}
.portada h1{{font-size:124px}} .portada p{{font-size:{48 if V else 50}px;margin-top:{22 if V else 34}px}}
.txt{{position:absolute;left:{70 if V else 120}px;top:{110 if V else 190}px;width:{940 if V else 980}px{";text-align:center" if V else ""}}}
.txt h2{{font-size:{100 if V else 118}px;color:#0f5132}} .txt p{{font-size:{44 if V else 46}px;margin-top:{18 if V else 28}px}}
.movil{{position:absolute;left:{PX}px;top:{PY}px;width:{PW}px;height:{PH}px;border:12px solid #14201a;border-radius:54px;overflow:hidden;background:#fff;box-shadow:0 30px 70px rgba(18,41,28,.28)}}
.movil img{{position:absolute;left:0;width:100%}}
.ejemplo{{position:absolute;left:{PX}px;width:{PW}px;top:{PY + PH + 14}px;text-align:center;font-size:{28 if V else 26}px;color:#4c5a51}}
.bascula{{position:absolute;top:{PY}px;height:{PH}px;object-fit:cover;object-position:50% 30%;border-radius:34px;{"left:50px;width:450px" if V else "left:770px;width:440px"};box-shadow:0 30px 70px rgba(18,41,28,.28)}}
{"#m4,#m4-ej{left:510px}" if V else "#s4 .txt{width:610px}"}
#b5{{opacity:0}} #a5,#b5{{position:absolute;inset:0}}
.fallo{{position:absolute;left:{70 if V else 120}px;{"right:70px;text-align:center" if V else "width:1150px"};top:{560 if V else 330}px;font-size:{66 if V else 62}px;line-height:1.25;text-wrap:balance}}
.si{{top:{900 if V else 560}px;color:#ffb23e;font-size:{80 if V else 76}px}}
.xls{{border-collapse:collapse;width:100%;margin-top:14px;font-size:{32 if V else 27}px}} .xls th{{background:#0f5132;color:#fff;text-align:left}} .xls th,.xls td{{border:2px solid #b9c7bd;padding:7px 14px}} .xls td+td,.xls th+th{{text-align:right}}
.furgo{{position:absolute;object-fit:cover;object-position:50% 72%;{"left:60px;top:430px;width:960px;height:560px" if V else "left:1180px;top:72px;width:620px;height:900px"};border-radius:34px;box-shadow:0 30px 70px rgba(18,41,28,.28)}}
.fam{{position:absolute;left:{70 if V else 120}px;right:70px;top:{300 if V else 215}px;font-size:{48 if V else 46}px{";text-align:center" if V else ""}}}
.lista.jun{{{"left:60px;right:60px;top:1050px" if V else "top:335px;width:980px"}}} .jun li{{font-size:{44 if V else 46}px;padding:{24 if V else 22}px 34px;border-left:10px solid #f28a1e}}
#vp{{position:absolute;{"left:210px;top:420px;width:660px;height:800px" if V else "left:1180px;top:72px;width:620px;height:900px"}}} #patata{{width:100%;height:100%;object-fit:cover;object-position:50% 60%;border-radius:34px}}
.lista.jun.cal{{top:{1262 if V else 390}px}}
.toque{{position:absolute;left:{PX + PW // 2 - 48}px;top:{PY + 12 + 1149 * (PW - 24) / 824 - 48:.0f}px;width:96px;height:96px;border-radius:50%;background:rgba(242,138,30,.35);border:6px solid #f28a1e;opacity:0}}
.chat{{position:absolute;left:{PX}px;top:{PY}px;width:{PW}px;height:{PH}px;border:12px solid #14201a;border-radius:54px;overflow:hidden;background:#e9e2d6;box-shadow:0 30px 70px rgba(18,41,28,.28)}}
.chat-cab{{background:#0f5132;color:#fff;font-size:34px;padding:34px 34px 22px}}
.globo{{background:#fff;color:#14201a;border-radius:6px 22px 22px 22px;margin:26px 36px 0 20px;padding:20px 24px;font-size:{34 if V else 29}px;line-height:1.38}}
.mio{{background:#d6f5cf;border-radius:22px 6px 22px 22px;margin:22px 20px 0 {120 if V else 90}px}}
ul{{list-style:none}}
.vias{{position:absolute;{"left:70px;right:70px;top:1545px;justify-content:center" if V else "left:120px;top:590px"};display:flex;gap:22px}}
.vias li{{font-size:{36 if V else 42}px;background:#0f5132;color:#fff;border-radius:16px;padding:20px {22 if V else 30}px;white-space:nowrap}}
.nota{{position:absolute;{"left:60px;right:60px;top:1572px;text-align:center" if V else "left:120px;top:580px;max-width:900px"};background:#f28a1e;color:#1b120a;border-radius:18px;padding:{"18px 20px" if V else "26px 38px"};font-size:{42 if V else 46}px;line-height:1.2}}
.lista{{position:absolute;{"left:120px;right:120px;top:1255px" if V else "left:120px;top:570px;width:820px"}}}
.lista li{{background:#fff;border-radius:16px;padding:{18 if V else 20}px 32px;margin-bottom:14px;font-size:{40 if V else 42}px;box-shadow:0 8px 24px rgba(18,41,28,.14);color:#12291c}}
.lista .verde{{background:#d9f2df;color:#0f5132}} .lista .rojo{{background:#fde3e1;color:#941b1b}}
.hojapdf{{position:absolute;{"left:60px;top:960px;width:430px;z-index:3" if V else "left:850px;top:430px;width:375px"};border-radius:8px;box-shadow:0 20px 60px rgba(18,41,28,.34);transform:rotate(-3deg)}}
.grande{{position:absolute;left:{70 if V else 120}px;right:70px;top:{230 if V else 120}px;font-size:{128 if V else 132}px{";text-align:center" if V else ""}}}
.arriba{{top:{150 if V else 80}px;font-size:{116 if V else 112}px;color:#0f5132}}
.kilos{{position:absolute;left:{140 if V else 120}px;right:{140 if V else 120}px;top:{590 if V else 455}px;display:flex;flex-direction:{"column" if V else "row"};gap:{28 if V else 36}px}}
.kilo{{flex:1;background:#fbfaf7;color:#12291c;border-radius:24px;padding:{26 if V else 34}px 40px}}
.kilo span{{display:block;font-size:42px}} .kilo b{{font-family:"Barlow Condensed";font-size:{140 if V else 150}px;line-height:1;white-space:nowrap}} .kilo i{{font-style:normal}}
.pie,.fin p,.portada p{{text-wrap:balance}}
.pie{{position:absolute;left:{90 if V else 120}px;right:90px;top:{1480 if V else 800}px;font-size:{40 if V else 38}px{";text-align:center" if V else ""}}}
.sol{{position:absolute;left:50%;top:{820 if V else 500}px;width:{1500 if V else 1500}px;height:1500px;margin-left:-750px;border-radius:50%;background:radial-gradient(circle at 50% 35%,#ffb23e,#f28a1e 45%,#d9571b 75%)}}
.fin{{position:absolute;inset:0;text-align:center}} .fin h1{{position:absolute;left:0;right:0;top:{330 if V else 95}px;font-size:{230 if V else 230}px}}
#p10{{position:absolute;left:90px;right:90px;top:{590 if V else 345}px;font-size:{50 if V else 48}px}}
.firma{{position:absolute;left:0;right:0;top:{1100 if V else 575}px}} .firma img{{width:{480 if V else 380}px;background:#0c2417;border-radius:22px;padding:26px 32px}} .firma p{{font-size:{44 if V else 38}px;line-height:1.35;margin-top:{22 if V else 14}px;color:#1b120a}} .firma b{{font-weight:500}}
.sub{{pointer-events:none}} .sub span{{position:absolute;{f"left:60px;right:60px;top:1690px;text-align:center" if V else "left:120px;bottom:52px;max-width:1060px"};font-size:{46 if V else 40}px;line-height:1.25}}
.sub span{{{"text-wrap:balance;" if V else ""}background:rgba(12,36,23,.92);color:#fff;border-radius:14px;padding:14px 26px}}
'''
open(AQUI + '/index.html', 'w').write(f'''<!doctype html>
<html lang="es" data-resolution="{"portrait" if V else "landscape"}"><head><meta charset="UTF-8"><meta name="viewport" content="width={W}, height={H}">
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script><style>{css}</style></head><body>
<div id="root" data-composition-id="main" data-start="0" data-duration="{DUR}" data-width="{W}" data-height="{H}">
{chr(10).join(SEC)}
{PATATA}
{SUB}
<audio id="voz" src="voz.m4a" data-start="0" data-duration="{DUR}" data-track-index="1"></audio></div>
<script>window.__timelines=window.__timelines||{{}};const tl=gsap.timeline({{paused:true}});
{chr(10).join(JS)}
window.__timelines["main"]=tl;tl.seek(0);</script></body></html>''')
print(f'{W}x{H} · {DUR} s · escenas', E)
