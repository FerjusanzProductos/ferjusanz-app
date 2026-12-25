"""Género del suelo para hacer.mjs, de nuestras fotos: caja y bolsa de patata pelada (sin marca de otros), cartón de huevos y sacos de legumbre."""
import cv2, io, numpy as np
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont
R = '/home/user/ferjusanz-app/'; F = R + 'web/fotos/'; SAL = R + 'marca/navidad/piezas/'
b = io.BytesIO(); t = TTFont(R + 'public/pres/barlow-condensed-latin-700-normal.woff2'); t.flavor = None; t.save(b)
letra = lambda n: ImageFont.truetype(io.BytesIO(b.getvalue()), n)
def zoom(foto, x, y, w, h): return cv2.resize(cv2.imread(foto)[y:y+h, x:x+w], (1040, round(1040*h/w)), interpolation=cv2.INTER_CUBIC)
def rotulo(im, txt, quad, color, w=600, h=300, fondo=None, pt=140, alfa=1.):
    """Escribe txt dentro del cuadrilátero de la foto, con su perspectiva."""
    c = Image.new('RGBA', (w, h), fondo or (0, 0, 0, 0)); ImageDraw.Draw(c).multiline_text((w/2, h/2), txt, font=letra(pt), fill=color+(255,), anchor='mm', align='center', spacing=0)
    M = cv2.getPerspectiveTransform(np.float32([[0, 0], [w, 0], [w, h], [0, h]]), np.float32(quad))
    c = cv2.warpPerspective(cv2.cvtColor(np.array(c), cv2.COLOR_RGBA2BGRA), M, im.shape[1::-1], flags=cv2.INTER_AREA)
    a = c[..., 3:]/255.*alfa; return (im*(1-a) + c[..., :3]*a).astype(np.uint8)
def suave(p):
    p = np.array(p, float)
    q = np.roll(p, -1, 0); return np.stack([.8*p+.2*q, .2*p+.8*q], 1).reshape(-1, 2)
def guarda(im, a, n, giro=0, ancho=760):
    h, w = a.shape; D = int(np.hypot(h, w)); M = cv2.getRotationMatrix2D((w/2, h/2), giro, 1); M[:, 2] += [D/2-w/2, D/2-h/2]
    im = cv2.warpAffine(im, M, (D, D), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); a = cv2.warpAffine(a, M, (D, D))
    ys, xs = np.where(a > 8); o = np.dstack([im, a])[ys.min():ys.max()+1, xs.min():xs.max()+1]
    o = cv2.resize(o, (ancho, round(ancho*o.shape[0]/o.shape[1])), interpolation=cv2.INTER_AREA); cv2.imwrite(SAL+n+'.webp', o, [cv2.IMWRITE_WEBP_QUALITY, 90]); print(n, o.shape)
def masc(im, pts, k=1.039, liso=True):
    a = np.zeros(im.shape[:2], np.uint8); cv2.fillPoly(a, [np.round((suave(pts) if liso else np.array(pts))*k*16).astype(int)], 255, cv2.LINE_AA, 4); return cv2.GaussianBlur(a, (0, 0), 1)
luz = lambda im, g, s=1.: np.clip(((im-(m := im.mean(2, keepdims=True)))*s+m)*g, 0, 255).astype(np.uint8)
q = lambda p: [(x*1.039, y*1.039) for x, y in p]

# Caja blanca: se borra la marca del fabricante rellenando con el blanco de alrededor y se escribe qué lleva.
im = zoom(F+'catalogo/51-patata-pelada-y-cortada-por-cajas.jpg', 420, 10, 520, 460)
for zona, umbral in (([(362, 292), (900, 300), (890, 560), (840, 730), (360, 735)], 100), ([(88, 372), (150, 340), (330, 380), (290, 640), (240, 735), (62, 690)], 150)):
    m = np.zeros(im.shape[:2], np.uint8); cv2.fillPoly(m, [np.int32(q(zona))], 1)
    osc = cv2.dilate(((im.max(2) < umbral) | (im.max(2)*1. < cv2.GaussianBlur(im.max(2).astype(float), (0, 0), 25)-6)).astype(np.uint8), np.ones((13, 13))) & m
    ok = (1-osc).astype(np.float32)[..., None]
    rell = cv2.GaussianBlur(im*ok, (0, 0), 22) / np.maximum(cv2.GaussianBlur(ok, (0, 0), 22), 1e-3)[..., None]
    s = cv2.GaussianBlur(osc.astype(np.float32), (0, 0), 2)[..., None]; im = (im*(1-s) + rell*s).astype(np.uint8)
cv2.fillPoly(im, [np.int32(q([(200, 62), (258, 58), (228, 216), (176, 206)]))], (48, 32, 186), cv2.LINE_AA)
f = np.zeros(im.shape[:2], np.float32); cv2.fillPoly(f, [np.int32(q([(375, 45), (978, 212), (800, 778), (250, 820)]))], 1.); im = np.clip(im*(1.1+.32*cv2.GaussianBlur(f, (0, 0), 2)[..., None]), 0, 252).astype(np.uint8)
im = rotulo(im, 'PATATA\nPELADA', q([(385, 185), (935, 290), (862, 590), (322, 540)]), (32, 32, 36), 600, 400, pt=205)
guarda(im, masc(im, [(116, 46), (205, 40), (376, 46), (470, 74), (700, 137), (976, 212), (930, 400), (812, 760), (796, 776), (520, 800), (250, 818), (110, 744), (50, 694), (75, 400), (98, 200)], liso=False), 'caja-patata', 10)

# Bolsa de patata en bastón: la etiqueta va justo donde estaba la del fabricante (ya difuminada en la foto).
im = luz(zoom(F+'2026/11/novedad-2026-11-28-patata-pelada-en-baston-v2.jpg', 165, 290, 720, 640), 1.1, 1.1)
im = rotulo(im, 'PATATA\nPELADA', q([(352, 128), (712, 112), (722, 392), (362, 408)]), (42, 20, 8), 600, 460, (255, 246, 224, 255), 220)
guarda(im, masc(im, [(72, 122), (110, 110), (150, 92), (260, 86), (330, 95), (440, 82), (560, 77), (640, 58), (750, 48), (818, 62), (850, 130), (890, 162), (914, 230), (932, 300), (937, 480), (937, 600), (932, 688), (850, 718), (700, 743), (600, 763), (450, 770), (300, 788), (200, 812), (147, 808), (140, 770), (110, 740), (86, 640), (72, 560), (76, 400), (66, 250)]), 'bolsa-patata', 4)

im = zoom(F+'2026/11/huevos-ferjusanz.jpg', 0, 0, 900, 675)
guarda(luz(im, 1.12), masc(im, [(232, 120), (290, 108), (400, 120), (620, 144), (860, 164), (914, 172), (924, 300), (924, 500), (920, 680), (918, 722), (800, 690), (700, 672), (560, 650), (400, 622), (200, 596), (46, 578), (52, 556), (80, 500), (118, 380), (148, 280), (188, 180)]), 'carton-huevos', 6, 900)

# Sacos de arpillera: tejido y pliegues hechos aquí; la legumbre es foto.
def saco(granos, e, texto, nombre, semilla):
    az = np.random.default_rng(semilla); W, H = 720, 860; Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
    def ruido(sx, sy): z = cv2.GaussianBlur(az.normal(size=(H, W)).astype(np.float32), (0, 0), sigmaX=sx, sigmaY=sy); return z/z.std()
    onda = ruido(30, 70)*5; P = 8.
    ux, uy = X+onda+ruido(3, 14)*.8, Y+ruido(70, 30)*5+ruido(14, 3)*.8
    hx, hy = np.abs(np.sin(np.pi*ux/P)), np.abs(np.sin(np.pi*uy/P)); par = ((ux//P + uy//P) % 2)
    tela = np.where(par > 0, hx*.75+hy*.25, hy*.75+hx*.25)*.55+.5 + ruido(2, 9)*.035+ruido(9, 2)*.035
    r = lambda y: np.interp(y, [190, 260, 420, 600, 740, 800, 835], [232, 250, 292, 318, 312, 285, 215]) + 6*np.sin(y/37.+semilla)
    d = (X-360)/r(Y); cuerpo = ((np.abs(d) < 1) & (Y > 205) & (Y < 835 - 26*(np.abs(d)**3) + 5*np.sin(X/40.))).astype(np.float32)
    som = np.sqrt(np.clip(1-(d*.94)**2, 0, 1))*.75+.32 + .10*ruido(16, 110) + .06*ruido(60, 26)*(Y > 560)
    som *= np.interp(Y, [230, 300, 700, 835], [.62, 1, .95, .55])*(1-.22*np.clip(d, -.2, 1))
    base = np.array([96, 148, 190], np.float32); out = base*(tela*som)[..., None]
    if texto:  # estarcido sobre la tela
        c = Image.new('L', (W, H), 0); ImageDraw.Draw(c).text((352, 520), texto, font=letra(min(175, int(1230/len(texto)))), fill=255, anchor='mm'); c = np.array(c)/255.
        c = cv2.remap(c.astype(np.float32), (X+onda).astype(np.float32), (Y-26*(d**2)+onda*.6).astype(np.float32), cv2.INTER_LINEAR)*np.clip(.95+.1*ruido(2, 2), 0, 1); out = out*(1-c[..., None]*.8) + np.array([20, 40, 24])*c[..., None]*.8*som[..., None]
    elipse = lambda cy, rx, ry: ((X-360)/rx)**2 + ((Y-cy)/ry)**2
    borde = elipse(205, 252, 82); boca = elipse(196, 208, 54)
    rollo = np.clip(1-np.abs((np.sqrt(borde)+np.sqrt(boca)*.83)/2-.92)/.24, 0, 1); lz = np.sqrt(rollo)*.8+.35
    a = np.maximum(cuerpo, (borde < 1)); m = (borde < 1)[..., None]
    out = np.where(m, base*1.12*(tela*lz*(1-.2*(X-360)/252)*(1+.08*ruido(26, 10)))[..., None], out)
    g = cv2.resize(granos, None, fx=e, fy=e, interpolation=cv2.INTER_CUBIC); g = np.hstack([g, g[:, ::-1], g]); g = np.vstack([g, g[::-1], g, g[::-1]])[:260, 40:500]
    monte = np.where(Y < 200, ((X-360)/212)**2+((Y-200)/118)**2, ((X-360)/212)**2+((Y-200)/56)**2) + .05*ruido(9, 9)*(Y < 200)
    capa = np.zeros((H, W, 3), np.float32); capa[70:70+g.shape[0], 130:590] = g
    lm = np.sqrt(np.clip(1.06-monte, 0, 1))*.65+.5; mm = cv2.GaussianBlur((monte < 1).astype(np.float32), (0, 0), 1.2)[..., None]
    out = out*(1-mm) + capa*1.12*lm[..., None]*mm; a = np.maximum(a, mm[..., 0])
    guarda(np.clip(out, 0, 255).astype(np.uint8), (cv2.GaussianBlur(a.astype(np.float32), (0, 0), 1.2)*255).astype(np.uint8), nombre, 0, 560)
al = cv2.imread(F+'2026/11/novedad-2026-11-21-alubia-blanca-y-alubia-pinta.jpg')[250:410, 290:480]; saco(luz(al*np.array([.86, .97, 1.04]), 1.35), 1.5, 'LEGUMBRES', 'saco-alubias', 3)
ga = cv2.imread(R+'web/public/wp-content/uploads/2019/10/venta-de-legumbres-en-madrid.jpg')[300:415, 540:712]; saco(ga, 1.35, 'GARBANZOS', 'saco-garbanzos', 8)
