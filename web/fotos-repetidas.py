# Busca fotos repetidas en la web aunque estén recortadas, reescaladas o con otro nombre (28/11/2026:
# «Limones en malla» era la foto del «Limón» del 24/11). Compara novedades y portadas de guías.
#   python3 -I web/fotos-repetidas.py               → lista todas las parejas repetidas
#   python3 -I web/fotos-repetidas.py nueva.jpg      → sale con código 1 si la foto ya está en la web
#   python3 -I web/fotos-repetidas.py --json         → todas las parejas (lo usa fotos-juntas.cjs: repetir vale, juntas no)
# Método: puntos ORB + homografía; si al superponerlas los píxeles casi coinciden (corr ≥ 0,95), es la misma foto.
import json, os, sys, cv2, numpy as np
W = os.path.dirname(os.path.abspath(__file__))
def ruta(u):
    for b in (W, W + '/public'):
        if os.path.isfile(b + u): return b + u
def cargar(p):
    im = cv2.imread(p, cv2.IMREAD_GRAYSCALE); s = 800 / max(im.shape); return cv2.resize(im, None, fx=s, fy=s)
orb = cv2.ORB_create(2000)
def puntos(p):
    im = cargar(p); return im, *orb.detectAndCompute(im, None)
def misma(a, b):
    (A, k1, d1), (B, k2, d2) = a, b
    if d1 is None or d2 is None: return False
    m = [x for x, y in (z for z in cv2.BFMatcher(cv2.NORM_HAMMING).knnMatch(d1, d2, k=2) if len(z) == 2) if x.distance < .75 * y.distance]
    if len(m) < 40: return False
    H, inl = cv2.findHomography(np.float32([k1[x.queryIdx].pt for x in m]), np.float32([k2[x.trainIdx].pt for x in m]), cv2.RANSAC, 4)
    if H is None or inl.sum() < 40: return False
    T = cv2.warpPerspective(A, H, B.shape[::-1]); M = cv2.erode(cv2.warpPerspective(np.ones_like(A), H, B.shape[::-1]), np.ones((15, 15))) > 0
    return M.mean() > .2 and np.corrcoef(T[M].astype(float), B[M].astype(float))[0, 1] >= .95
fotos = {}
for n in json.load(open(W + '/novedades.json')): fotos.setdefault(n['foto'], []).append('novedad %s «%s»' % (n['fecha'], n['titulo']))
for p in json.load(open(W + '/paginas.json')):
    if p.get('ogImage'): fotos.setdefault(p['ogImage'], []).append('portada ' + p['path'])
if sys.argv[1:] == ['--json']:  # fotos-juntas mira todas las fotos, también las de fondo con otro nombre (29/11: cabecera de Inicio = portada de guía)
    for b in (W, W + '/public'):
        for d, _, fs in os.walk(b + '/fotos'):
            for x in fs:
                if x.lower().endswith(('.jpg', '.jpeg', '.png', '.webp')): fotos.setdefault((d + '/' + x)[len(b):], [])
P = {f: puntos(ruta(f)) for f in fotos if ruta(f)}
if sys.argv[1:] == ['--json']:  # todas las parejas gemelas, para fotos-juntas.cjs
    ks = list(P)
    print(json.dumps([[a, b] for i, a in enumerate(ks) for b in ks[i + 1:] if misma(P[a], P[b])] + [[f, f] for f in fotos]))
    sys.exit(0)
if len(sys.argv) > 1:
    nueva = puntos(sys.argv[1]); iguales = [f for f in P if misma(nueva, P[f])]
    for f in iguales: print('Ya está en la web:', f, fotos[f])
    sys.exit(1 if iguales else 0)
tipos = lambda f: {u.split()[0] for u in fotos[f]}
ks = list(P)
for i in range(len(ks)):
    for j in range(i + 1, len(ks)):
        # Una novedad usada como portada de una guía es lo normal; avisa de dos novedades o dos portadas iguales.
        if tipos(ks[i]) & tipos(ks[j]) and misma(P[ks[i]], P[ks[j]]): print('MISMA FOTO:', ks[i], fotos[ks[i]], '=', ks[j], fotos[ks[j]])
for f, u in fotos.items():
    if len([x for x in u if x.startswith('portada')]) > 1 or len([x for x in u if x.startswith('novedad')]) > 1: print('MISMO ARCHIVO:', f, u)
