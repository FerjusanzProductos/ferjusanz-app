"""Recorta piezas de nuestras fotos con su forma para hacer.mjs. Contornos a mano en puntos de la foto: (x - ox) * k."""
import cv2, numpy as np
R = '/home/user/ferjusanz-app/web/'; N = R + 'fotos/2026/'; W = R + 'public/wp-content/uploads/'; SAL = '/home/user/ferjusanz-app/marca/navidad/piezas/'
elip = lambda x, y, a, b, g=0: [tuple(p) for p in cv2.ellipse2Poly((x, y), (a, b), g, 0, 360, 10)[:-1]]
k = 1000 / 640
# nombre: foto, k, ox, oy, contorno, {giro, tapar: pegatinas (x, y, rx, ry), malla, luz}
P = {
 'mango': (N+'11/novedad-2026-11-19-mangos.jpg', 1/4, -240, 0, [(708,400),(724,362),(768,330),(828,313),(890,328),(940,363),(983,422),(1008,482),(1018,540),(1005,585),(965,588),(900,575),(830,560),(775,535),(742,490),(714,440)], {'giro': 15, 'tapar': [(822,347,48,28)], 'luz': 1.05}),
 'aguacate': (W+'2022/12/Las-frutas-tambien-son-para-el-invierno.png', 835/1400, 0, 0, [(992,232),(1003,262),(1003,320),(985,370),(945,430),(895,478),(845,495),(800,482),(768,440),(760,395),(775,345),(812,300),(870,262),(935,236)], {'giro': 28}),
 'seta': (N+'11/novedad-2026-11-21-setas-de-ostra.jpg', 1000/900, 2, 906, [(590,1310),(610,1275),(660,1245),(710,1245),(735,1265),(765,1262),(795,1290),(795,1335),(785,1370),(775,1395),(800,1410),(833,1450),(828,1476),(802,1484),(770,1450),(735,1435),(700,1450),(650,1462),(605,1440),(582,1395),(574,1370),(582,1335)], {'giro': -40}),
 'boletus': (N+'11/novedad-2026-11-21-boletus.jpg', 1000/900, 906, 2, [(1470,300),(1490,267),(1540,260),(1600,264),(1660,282),(1693,320),(1690,362),(1660,393),(1612,400),(1606,440),(1606,490),(1590,518),(1550,526),(1515,513),(1506,480),(1516,455),(1523,400),(1515,370),(1478,340)], {'luz': 1.12}),
 'champi': (W+'2021/03/champinones-beneficios-salud.jpg', 1/1.5, 906, 1056, [(920,1370),(927,1320),(952,1275),(1000,1242),(1060,1222),(1130,1222),(1190,1242),(1233,1280),(1251,1330),(1244,1385),(1246,1440),(1224,1478),(1180,1503),(1140,1508),(1100,1533),(1060,1548),(1010,1543),(962,1508),(932,1450)], {'luz': 1.15}),
 'ajo': (W+'2022/04/El-ajo-mucho-mas-que-un-alimento.jpg', 835/964, 966, 1238, [(1260,1520),(1272,1487),(1310,1467),(1350,1452),(1385,1437),(1393,1415),(1410,1425),(1417,1455),(1453,1476),(1480,1510),(1482,1560),(1476,1598),(1450,1627),(1400,1640),(1352,1633),(1327,1600),(1292,1584),(1267,1555)], {'giro': 12, 'luz': 1.08}),
 'limon': (N+'11/novedad-2026-11-24-limon-v3.jpg', 1.04, 966, 0, [(1397,830),(1412,777),(1456,752),(1500,738),(1580,726),(1630,747),(1655,773),(1680,781),(1684,800),(1660,814),(1654,850),(1630,888),(1580,917),(1520,927),(1460,916),(1417,883)], {'giro': 25, 'malla': 9, 'luz': 1.1}),
 'clementina': (N+'12/novedad-2026-12-06-clementina-clemenules.jpg', 1.04, 2, 967, elip(403, 1712, 88, 83), {'luz': 1.3}),
 'coliflor': (N+'11/novedad-2026-11-17-coliflor-v2.jpg', k, 0, 0, [(297,330),(302,292),(332,262),(380,250),(440,252),(480,272),(503,302),(503,345),(490,373),(450,393),(400,423),(367,441),(333,418),(303,380)], {}),
 'platano': (N+'11/novedad-2026-11-24-platano-listo-para-el-comedor-escolar.jpg', k, 640, 640, [(720,930),(717,882),(742,852),(800,835),(860,837),(903,862),(920,890),(923,930),(960,952),(983,985),(988,1030),(973,1068),(950,1083),(925,1078),(880,1073),(820,1078),(770,1098),(710,1136),(692,1132),(692,1110),(718,1087),(692,1089),(684,1070),(692,1045),(705,1000),(715,960)], {'luz': 1.35}),
 'tomate': (N+'12/novedad-2026-12-07-tomate-maduro-en-caja.jpg', k, 1280, 0, elip(1725, 466, 147, 136, 10), {'tapar': [(1719,535,40,54)], 'luz': 1.05}),
 'alcachofa': (N+'11/novedad-2026-11-17-alcachofas-v2.jpg', k, 0, 640, [(167,790),(172,730),(192,692),(225,663),(255,655),(295,670),(323,702),(343,750),(343,800),(328,838),(300,856),(260,860),(212,848),(182,823)], {'luz': 1.1}),
 'huevo': (N+'11/huevos-gallina-caja.jpg', 1400/950, 957, 1008+142.5-10, None, {}),
}
def suave(p, n=2):
    p = np.array(p, float)
    for _ in range(n):
        q = np.roll(p, -1, 0); p = np.stack([.75*p+.25*q, .25*p+.75*q], 1).reshape(-1, 2)
    return p
def pieza(im, a, nombre, giro=0, lado=420):
    ys, xs = np.where(a > 8); im, a = [z[max(ys.min()-4,0):ys.max()+5, max(xs.min()-4,0):xs.max()+5] for z in (im, a)]
    e = lado / max(a.shape); h, w = int(a.shape[0]*e), int(a.shape[1]*e); D = int(np.hypot(h, w)) + 8
    M = cv2.getRotationMatrix2D((w/2, h/2), giro, 1); M[:, 2] += [D/2-w/2, D/2-h/2]
    # El color de fuera se rellena con el del borde para que al girar no quede cerco.
    im = cv2.resize(im, (w, h), interpolation=cv2.INTER_LANCZOS4); a = cv2.resize(a, (w, h), interpolation=cv2.INTER_CUBIC)
    if e > 1.3: im = cv2.addWeighted(im, 1.6, cv2.GaussianBlur(im, (0, 0), 3), -.6, 0)
    im = cv2.warpAffine(im, M, (D, D), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); a = cv2.warpAffine(a, M, (D, D))
    ys, xs = np.where(a > 8); o = np.dstack([im, a])[ys.min():ys.max()+1, xs.min():xs.max()+1]
    cv2.imwrite(SAL + nombre + '.png', o)
for n, (foto, s, ox, oy, pts, o) in P.items():
    im = cv2.imread(foto); assert im is not None, foto
    if n == 'huevo':  # solo se ve media cáscara: se estira la parte lisa y se le da forma de huevo
        g = cv2.resize(im[415:560, 430:607], (330, 420), interpolation=cv2.INTER_CUBIC); a = np.zeros((420, 330), np.uint8)
        t = np.linspace(0, 2*np.pi, 200); y = 210 - 206*np.cos(t); x = 165 + 160*np.sin(t)*(1 - .16*np.cos(t))
        cv2.fillPoly(a, [np.stack([x, y], 1).astype(int)], 255, cv2.LINE_AA); pieza(g, a, n); continue
    for x, y, rx, ry in o.get('tapar', []):
        m = np.zeros(im.shape[:2], np.uint8); cv2.ellipse(m, (int((x-ox)*s), int((y-oy)*s)), (int(rx*s), int(ry*s)), 0, 0, 360, 255, -1); im = cv2.inpaint(im, m, 5, cv2.INPAINT_TELEA)
    if 'malla' in o: im = cv2.medianBlur(im, o['malla'])
    if 'luz' in o: im = np.clip(im * o['luz'], 0, 255).astype(np.uint8)
    a = np.zeros(im.shape[:2], np.uint8); q = (suave(pts) - [ox, oy]) * s
    cv2.fillPoly(a, [np.round(q*16).astype(int)], 255, cv2.LINE_AA, 4); pieza(im, cv2.GaussianBlur(a, (0, 0), .7), n, o.get('giro', 0))

# Vehículos y huevera: el fondo lo quitó @imgly/background-removal-node (modelo «medium»); aquí se tapan matrículas y la dirección antigua de la C.B.
import os
S = os.environ.get('SIN_FONDO')  # carpeta con v1..v4.png; sin ella se dejan los .webp ya hechos
if S:
    for i, n in enumerate(['furgoneta', 'camion', 'furgoneta-amarilla', 'huevera'], 1):
        im = cv2.imread(f'{S}/v{i}.png', cv2.IMREAD_UNCHANGED); c = im[..., :3].copy()
        if n == 'furgoneta-amarilla': c[280:328, 88:188] = cv2.GaussianBlur(c, (0, 0), 14)[280:328, 88:188]
        if n == 'camion':
            c[578:616, 942:1002] = cv2.GaussianBlur(c, (0, 0), 10)[578:616, 942:1002]
            m = np.zeros(c.shape[:2], np.uint8); m[483:548, 688:832] = 255; c = cv2.inpaint(c, m, 5, cv2.INPAINT_TELEA)
        a = im[..., 3]; a[a < 40] = 0; ys, xs = np.where(a > 60)
        cv2.imwrite(SAL + n + '.webp', np.dstack([c, a])[ys.min():ys.max()+1, xs.min():xs.max()+1], [cv2.IMWRITE_WEBP_QUALITY, 90])
