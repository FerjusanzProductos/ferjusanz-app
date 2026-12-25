"""Género del suelo para hacer.mjs: caja de madera con huevos, bolsa de patata pelada y sacos de legumbres, sin letreros.
Huevos, madera y patata, de fotos nuestras. Los sacos, de Pexels (foto 4916235, licencia gratuita, uso comercial y retoque permitidos)."""
import cv2, numpy as np
R = '/home/user/ferjusanz-app/'; F = R+'marca/navidad/fuente/'; SAL = R+'marca/navidad/piezas/'
az = np.random.default_rng(5)
def suave(p): p = np.array(p, float); q = np.roll(p, -1, 0); return np.stack([.8*p+.2*q, .2*p+.8*q], 1).reshape(-1, 2)
def masc(im, pts, borde=1.):
    a = np.zeros(im.shape[:2], np.uint8); cv2.fillPoly(a, [np.round(suave(pts)*16).astype(int)], 255, cv2.LINE_AA, 4); return cv2.GaussianBlur(a, (0, 0), borde)
def guarda(rgba, n, ancho=900):
    ys, xs = np.where(rgba[..., 3] > 8); o = rgba[ys.min():ys.max()+1, xs.min():xs.max()+1]
    o = cv2.resize(o, (ancho, round(ancho*o.shape[0]/o.shape[1])), interpolation=cv2.INTER_AREA); cv2.imwrite(SAL+n+'.webp', o, [cv2.IMWRITE_WEBP_QUALITY, 90]); print(n, o.shape[:2])
def tapa(im, zona, dx, dy=0):
    """Tapa una zona con lo que hay al lado (dx, dy), fundiendo el borde."""
    a = np.zeros(im.shape[:2], np.float32); cv2.fillPoly(a, [np.int32(zona)], 1.); a = cv2.GaussianBlur(a, (0, 0), 2.5)[..., None]
    return (im*(1-a) + np.roll(im, (-dy, -dx), (0, 1))*a).astype(np.uint8)
def calido(im, g=1.): return np.clip(im*np.array([.86, .98, 1.06])*g, 0, 255).astype(np.uint8)

s = cv2.imread(F+'saco-1.jpg')
s = tapa(s, [(558, 325), (612, 325), (594, 518), (556, 518)], -78, 6); s = tapa(s, [(566, 190), (612, 190), (612, 336), (562, 336)], -48)
guarda(np.dstack([calido(s, 1.05), masc(s, [(46, 758), (120, 640), (205, 520), (212, 445), (235, 418), (300, 402), (340, 384), (385, 352), (440, 330), (500, 322), (520, 262), (590, 242), (660, 252), (712, 278), (736, 330), (746, 440), (780, 500), (830, 570), (856, 640), (826, 690), (762, 752), (690, 806), (590, 856), (470, 876), (330, 866), (200, 836), (90, 792)])]), 'saco-legumbres')
# Bolsa de patata en bastón: donde iba la etiqueta (ya difuminada en la foto) se pone patata de la misma bolsa.
b = cv2.imread(R+'web/fotos/2026/11/novedad-2026-11-28-patata-pelada-en-baston-v2.jpg')[290:930, 165:885]; b = cv2.resize(b, (1040, 924), interpolation=cv2.INTER_CUBIC)
w, h = 420, 300; x, y = 385, 425; trozo = b[y:y+h, x:x+w][:, ::-1]
m = np.zeros((h, w), np.uint8); cv2.fillPoly(m, [np.int32(suave([(8, 40), (60, 6), (380, 8), (412, 60), (408, 250), (350, 292), (60, 290), (10, 240)]))], 255)
b = cv2.seamlessClone(trozo, b, m, (560, 272), cv2.NORMAL_CLONE)
k = 1.039; c = [(72, 122), (110, 110), (150, 92), (260, 86), (330, 95), (440, 82), (560, 77), (640, 58), (750, 48), (818, 62), (850, 130), (890, 162), (914, 230), (932, 300), (937, 480), (937, 600), (932, 688), (850, 718), (700, 743), (600, 763), (450, 770), (300, 788), (200, 812), (147, 808), (140, 770), (110, 740), (86, 640), (72, 560), (76, 400), (66, 250)]
guarda(np.dstack([np.clip(b*1.1, 0, 255).astype(np.uint8), masc(b, np.array(c)*k)]), 'bolsa-patata')

# Caja de madera con paja y huevos a montones.
W, H = 1300, 1100; L = np.zeros((H, W, 4), np.float32)
def pon(im, a): L[..., :3] = L[..., :3]*(1-a[..., None]) + im*a[..., None]; L[..., 3] = L[..., 3]*(1-a) + 255*a
def poli(p, col, g=1.):
    a = np.zeros((H, W), np.uint8); cv2.fillPoly(a, [np.int32(np.array(p)*16)], 255, cv2.LINE_AA, 4); pon(np.full((H, W, 3), col, np.float32) if not isinstance(col, np.ndarray) else col, a/255.*g)
def paja(n, x0, x1, y, ang, largo):
    global L
    U = np.ascontiguousarray(np.clip(L, 0, 255).astype(np.uint8))
    for _ in range(n):
        x, a, l = az.uniform(x0, x1), az.normal(ang, .6), az.uniform(.4, 1)*largo; y1 = y+az.normal(0, 14); t = np.linspace(0, 1, 14); cur = az.normal(0, .5)
        p = np.stack([x+np.cos(a+cur*t)*l*t, y1+np.sin(a+cur*t)*l*t], 1); col = np.array([92, 184, 232])*az.uniform(.6, 1.08); g = int(az.integers(2, 5))
        for d, cc in ((2.5, col*.4), (0, col)): cv2.polylines(U, [np.int32((p+[d, d])*16)], False, (*[float(min(255, v)) for v in cc], 255.), g, cv2.LINE_AA, 4)
    L = U.astype(np.float32)
def pon_pieza(img, cx, cy, an, giro, g, corte=None):
    """Pieza suelta con su sombra y su brillo, para amontonar. corte = hasta dónde se ve (el borde de delante la tapa)."""
    h, w = img.shape[:2]; e = an/w; M = cv2.getRotationMatrix2D((w/2, h/2), giro, e); M[:, 2] += [cx-w/2, cy-h/2]
    o = cv2.warpAffine(img, M, (W, H), flags=cv2.INTER_AREA); a = o[..., 3]/255.; c = 1. if corte is None else corte
    som = cv2.GaussianBlur(np.roll(a, (12, 6), (0, 1)), (0, 0), 13); pon(np.full((H, W, 3), (8, 14, 24), np.float32), som*.62*(L[..., 3]/255.)*c)
    Y, X = np.mgrid[0:H, 0:W]; r = np.hypot((X-cx+an*.16)/an, (Y-cy+an*.26)/(an*1.2))
    luz = np.clip(1.42-r*1.15, .42, 1.4)*g; br = np.exp(-(((X-cx+an*.17)/(an*.11))**2+((Y-cy+an*.3)/(an*.15))**2))*(70 if corte is None else 20)
    pon(np.clip(o[..., :3]/np.maximum(a, .02)[..., None]*luz[..., None]+br[..., None], 0, 255), a*c)
huevo = cv2.imread(SAL+'huevo.png', -1).astype(np.float32); mad = cv2.imread(F+'caja-madera.jpg'); q = np.float32([(201, 60), (586, 322), (556, 672), (201, 412)])
frente = cv2.warpPerspective(mad, cv2.getPerspectiveTransform(q, np.float32([(150, 640), (1150, 640), (1150, 980), (150, 980)])), (W, H), flags=cv2.INTER_CUBIC).astype(np.float32)*np.array([.66, .92, 1.14])*1.1
poli([(215, 470), (1085, 470), (1150, 660), (150, 660)], (22, 38, 56)); poli([(215, 446), (1085, 446), (1085, 500), (215, 500)], (92, 142, 178))
paja(150, 210, 1050, 510, -.6, 130); paja(90, 250, 1090, 500, -2.4, 120)
for fila in ([(400, 440), (560, 400), (735, 405), (895, 445)], [(290, 530), (450, 505), (640, 470), (815, 510), (985, 535)], [(245, 625), (385, 600), (540, 590), (715, 580), (870, 600), (1045, 620)]):
    for x, y in fila: pon_pieza(huevo, x+az.normal(0, 5), y+az.normal(0, 5), az.uniform(158, 176), az.uniform(-62, 62), az.uniform(.86, 1.14))
paja(260, 150, 1090, 668, -.5, 80); paja(260, 210, 1150, 668, -2.6, 80)
luz = np.interp(np.arange(H), [640, 670, 980], [1.12, 1., .7])[:, None, None]; poli([(150, 652), (1150, 652), (1150, 980), (150, 980)], frente*luz)
for x in (150, 1106): poli([(x, 640), (x+44, 640), (x+44, 980), (x, 980)], frente*luz*1.1)
poli([(150, 652), (1150, 652), (1150, 664), (150, 664)], (190, 226, 246), .75)
for x, a in ((330, .9), (700, 1.4), (930, 2.1)): paja(26, x-50, x+50, 648, a, 85)
guarda(np.clip(L, 0, 255).astype(np.uint8), 'caja-huevos')

# Saco de arpillera con patatas nuestras: se amontonan dentro de la boca y el borde de delante las tapa.
s = cv2.imread(F+'saco-2.jpg')
s = tapa(s, [(330, 150), (392, 150), (480, 380), (474, 408), (440, 404)], 66, 14)
H, W = s.shape[:2]; L = np.dstack([calido(s, 1.05), masc(s, [(40, 842), (92, 810), (130, 730), (180, 640), (222, 580), (190, 540), (165, 460), (160, 390), (190, 300), (200, 250), (250, 228), (390, 212), (500, 196), (545, 168), (640, 176), (745, 182), (776, 220), (790, 275), (824, 300), (832, 400), (838, 500), (850, 580), (846, 690), (800, 750), (720, 800), (600, 842), (440, 862), (250, 866), (110, 862)])]).astype(np.float32)

boca = masc(s, [(230, 10), (250, 270), (318, 330), (350, 440), (400, 502), (480, 538), (590, 514), (660, 455), (696, 368), (790, 270), (810, 10)], 2)/255.
patata = cv2.imread(SAL+'patata.png', -1).astype(np.float32)
for x, y, g, l in ((430, 262, 20, .9), (620, 262, -25, .95), (525, 200, 8, 1.), (400, 370, -40, 1.), (530, 310, 25, 1.1), (655, 365, 50, .95), (455, 455, 12, 1.1), (590, 450, -18, 1.04)): pon_pieza(patata, x, y, 232, g, l, boca)
guarda(np.clip(L, 0, 255).astype(np.uint8), 'saco-patatas')
