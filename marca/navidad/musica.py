"""Estribillo de «Jingle Bells» (1857, sin derechos) con campanillas hechas aquí. Uso: python3 -I musica.py salida.wav"""
import sys, wave, numpy as np
R = 44100; N = R*23//2; out = np.zeros(N); q = .3; t0 = .3
nota = dict(C=523.25, D=587.33, E=659.25, F=698.46, G=783.99); az = np.random.default_rng(3)
def pon(t, s): i = int(t*R); s = s[:max(0, N-i)]; out[i:i+len(s)] += s
def campana(f, v, d=1.3): t = np.arange(int(d*R))/R; return v*sum(a*np.sin(2*np.pi*f*m*t)*np.exp(-t*k) for m, a, k in ((1, 1, 3.2), (2, .5, 4.5), (3, .22, 7), (4.2, .16, 11)))*np.minimum(1, t*400)
melodia = 'E1 E1 E2 E1 E1 E2 E1 G1 C1.5 D.5 E4 F1 F1 F1.5 F.5 F1 E1 E1 E.5 E.5 G1 G1 F1 D1 C4'.split()
b = 0
for n in melodia: pon(t0+b*q, campana(nota[n[0]], .3)); pon(t0+b*q, campana(nota[n[0]]*2, .07)); b += float(n[1:])
for i, ac in enumerate(['CEG', 'CEG', 'CEG', 'CEG', 'FAC', 'CEG', 'GBD', 'CEG']):
    fr = dict(C=261.63, E=329.63, G=392., F=349.23, A=440., B=493.88, D=293.66)
    for k in (0, 2): pon(t0+(i*4+k)*q, sum(campana(fr[x]/(2 if k == 0 and x == ac[0] else 1), .07) for x in ac))
for k in range(b.__int__()):  # cascabeles
    t = np.arange(int(.12*R))/R; r = np.diff(az.normal(size=len(t)+1)); pon(t0+k*q, r*np.exp(-t*38)*(.055 if k % 2 == 0 else .03))
out *= np.minimum(1, (N-np.arange(N))/(R*.8)); out *= .8/np.abs(out).max()
with wave.open(sys.argv[1], 'wb') as w: w.setparams((1, 2, R, 0, 'NONE', '')); w.writeframes((out*32767).astype('<i2').tobytes())
print('tiempos', b, 'fin', t0+b*q)
