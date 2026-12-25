// Felicitación de Navidad (25/12/2026). Uso, desde la raíz: node marca/navidad/hacer.mjs
// Árbol hecho con piezas de las fotos reales de género (recortadas con recortar.py), género al pie (genero.py) y, detrás, nuestros vehículos y a quién servimos. Con --video saca además el vídeo.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const aqui = fileURLToPath(new URL('.', import.meta.url)), raiz = aqui + '../../';
const b64 = (p, t) => `data:${t};base64,${readFileSync(raiz + p).toString('base64')}`;
const f = (n, ruta = 'web/public/fuentes/' + n) => b64(ruta, 'font/woff2');
const logo = b64('marca/logo/logo-principal-fondo-oscuro.png', 'image/png');
// Fotos reales de Novedades, todas de 1000 x 1000.
const fotos = Object.fromEntries(Object.entries({ naranja: '11/novedad-2026-11-17-naranja-zumo-v2', manzana: '11/novedad-2026-11-17-manzana-golden-v2', tomate: '12/novedad-2026-12-01-tomate-de-buey',
  cebolla: '11/novedad-2026-11-17-cebolla-morada-v2', champi: '11/novedad-2026-11-17-champinon-grande-v2' }).map(([k, v]) => [k, b64('web/fotos/2026/' + v + '.jpg', 'image/jpeg')]));

// Piezas enteras de cada foto: [foto, centro x, centro y, radio, giro]. Una fila por piso del árbol; un texto = pieza recortada con su forma.
// Piezas recortadas con su forma: ancho y centro (x, y) en diámetros.
const pieza = (n, ext = 'png') => b64(`marca/navidad/piezas/${n}.${ext}`, 'image/' + ext);
const RECORTES = Object.fromEntries(Object.entries({ patata: [1.3, .65, .45], cebolla: [1, .5, .88], clementina: [1.02, .51, .5], limon: [1.12, .56, .5], tomate: [1.06, .53, .5], aguacate: [.86, .43, .66],
  huevo: [.8, .4, .53], ajo: [1.1, .55, .55], mango: [1.12, .56, .5], alcachofa: [.98, .49, .56], champi: [1.06, .53, .52], coliflor: [1.12, .56, .5], boletus: [.98, .49, .58], platano: [1.2, .6, .6], seta: [1.02, .51, .6] })
  .map(([k, v]) => [k, [pieza(k), ...v]]));
const M = ['manzana', 308, 773, 100], N = ['naranja', 282, 785, 101], CM = ['cebolla', 214, 810, 186];
const FILAS = [
  ['clementina'],
  ['tomate', 'limon'],
  ['aguacate', 'cebolla', M],
  ['mango', 'ajo', N, 'alcachofa'],
  ['limon', 'tomate', 'champi', 'huevo', 'clementina'],
  ['coliflor', N, 'aguacate', CM, 'limon', 'patata'],
  ['tomate', 'platano', 'alcachofa', 'mango', 'ajo', 'boletus', 'seta'],
  ['tomate', 'patata', 'clementina', 'cebolla', M, 'champi', CM, 'platano'],
];
const azar = s => () => (s = s * 16807 % 2147483647) / 2147483647;

// Rama de abeto: un tallo con agujas a los dos lados.
const rama = (x, y, ang, l, az) => {
  const c = Math.cos(ang), s = Math.sin(ang); let r = '';
  for (let t = .08; t < 1; t += .045) for (const lado of [-1, 1]) {
    const b = ang + lado * (.75 + az() * .25), n = l * .34 * (1.1 - t * .75);
    r += `<path d="M${(x + c * l * t).toFixed(1)} ${(y + s * l * t).toFixed(1)}l${(Math.cos(b) * n).toFixed(1)} ${(Math.sin(b) * n).toFixed(1)}" stroke="${['#1d5a2a', '#2f7d32', '#4c9a48'][Math.floor(az() * 3)]}"/>`;
  }
  return r + `<path d="M${x} ${y}l${c * l} ${s * l}" stroke="#4a3a22"/>`;
};

// Todo lo que se mueve en el vídeo lleva data-e="modo,segundo": cae, izq, der, sube, crece. En las imágenes sale ya colocado.
const e = (modo, s) => `class="an" data-e="${modo},${s.toFixed(2)}"`;
const abs = (x, y, w, mas = '') => `position:absolute;left:${x}px;top:${y}px;width:${w}px;${mas}`;
const svg = (c, mas = '') => `<svg style="position:absolute;left:0;top:0;overflow:visible;${mas}" width="1" height="1">${c}</svg>`;
const DEFS = `<defs><linearGradient id="oro" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff6d0"/><stop offset=".55" stop-color="#ffd36b"/><stop offset="1" stop-color="#ffab45"/></linearGradient>
  <radialGradient id="halo"><stop stop-color="#ffd36b" stop-opacity=".85"/><stop offset=".35" stop-color="#ff9d3d" stop-opacity=".35"/><stop offset="1" stop-color="#ff8a3d" stop-opacity="0"/></radialGradient>
  <radialGradient id="rayo"><stop stop-color="#fff0b8" stop-opacity=".95"/><stop offset="1" stop-color="#ffd36b" stop-opacity="0"/></radialGradient>
  <linearGradient id="nieve1" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#b9c8f0"/><stop offset="1" stop-color="#5268ab"/></linearGradient>
  <linearGradient id="nieve2" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#e4ecff"/><stop offset="1" stop-color="#7f95d2"/></linearGradient>
  <linearGradient id="nieve3" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fbfdff"/><stop offset=".7" stop-color="#c3d1f5"/><stop offset="1" stop-color="#eef3ff"/></linearGradient></defs>`;

// Árbol: pisos muy juntos, los de abajo por delante. d = paso entre piezas; (c, y) = punta de la estrella.
const arbol = (c, y, d) => {
  const n = FILAS.length, az = azar(11), t = d * 1.24, cx = (i, j) => c + (j - i / 2) * d, cy = i => y + d * 1.42 + i * d * .8;
  let ramas = '', bolas = '', luces = '';
  const luz = (x, y, r, s) => `<g ${e('crece', s)}><circle cx="${x}" cy="${y}" r="${r * 3.6}" fill="url(#halo)"/><circle cx="${x}" cy="${y}" r="${r}" fill="#fff6d2"/></g>`;
  for (let i = 0; i < n; i++) {
    for (const [j, l] of [[0, -1], [i, 1]]) for (const a of [-.16, .02, .2, .36]) ramas += rama(cx(i, j), cy(i), l > 0 ? Math.PI * a : Math.PI * (1 - a), d * (.98 + az() * .16), az);
    if (i === n - 1) for (let j = 0; j <= i; j++) for (const a of [.35, .5, .65]) ramas += rama(cx(i, j), cy(i), Math.PI * a, d * .95, az);
    FILAS[i].forEach((p, j) => {
      const giro = (az() - .5) * 22, k = .95 + az() * .1, s = 1.1 + (n - 1 - i) * .36 + az() * .3, X = cx(i, j), Y = cy(i) + (az() - .5) * d * .08, w = t * k;
      const som = `filter:drop-shadow(0 ${d * .05}px ${d * .07}px rgb(6 8 24/.7));rotate:${giro.toFixed(1)}deg`;
      if (typeof p === 'string') { const [src, a, px, py] = RECORTES[p]; bolas += `<img ${e('cae', s)} src="${src}" style="${abs(X - w * .9 * px, Y - w * .9 * py, w * .9 * a, som)}">`; }
      else { const [f, x0, y0, r] = p, q = w * .9, z = q / (2 * r); bolas += `<i ${e('cae', s)} style="${abs(X - q / 2, Y - q / 2, q, `height:${q}px;border-radius:50%;${som};background:radial-gradient(circle at 38% 28%,rgb(255 255 255/.22),transparent 34%),radial-gradient(circle at 46% 40%,transparent 52%,rgb(10 6 20/.55) 74%),url(${fotos[f]}) ${-(x0 - r) * z}px ${-(y0 - r) * z}px/${1000 * z}px`)}"></i>`; }
    });
    for (const l of [-1, 1]) luces += luz(c + l * ((i + 1) / 2 * d + d * .3), cy(i) + d * .22, d * .055, 4.6 + i * .1);
  }
  const sy = y + d * .62, R = d * .66, pt = (r, a) => `${c + r * Math.cos(a)},${sy + r * Math.sin(a)}`;
  const puntas = Array.from({ length: 10 }, (_, i) => pt(i % 2 ? R * .43 : R, Math.PI * (i / 5 - .5))).join(' ');
  const facetas = Array.from({ length: 5 }, (_, i) => { const a = Math.PI * (i * .4 - .5); return `<polygon points="${c},${sy} ${pt(R, a)} ${pt(R * .43, a + Math.PI / 5)}" fill="#d9862f" opacity=".5"/>`; }).join('');
  const rayo = (l, g, a) => `<ellipse cx="${c}" cy="${sy}" rx="${l}" ry="${g}" fill="url(#rayo)" transform="rotate(${a} ${c} ${sy})"/>`;
  return svg(`<ellipse cx="${c}" cy="${y + d * 4}" rx="${d * 6}" ry="${d * 5}" fill="url(#halo)" opacity=".55"/><g fill="none" stroke-linecap="round" stroke-width="${d * .022}" ${e('sube', .5)}>${ramas}</g>`) + bolas + svg(luces +
    `<g ${e('crece', 4.4)}><circle cx="${c}" cy="${sy}" r="${d * 2.1}" fill="url(#halo)"/>${rayo(d * 2.3, d * .045, 0)}${rayo(d * 1.1, d * .045, 90)}${rayo(d * 1.1, d * .03, 45)}${rayo(d * 1.1, d * .03, -45)}<polygon points="${puntas}" fill="url(#oro)" stroke="#fff3c4" stroke-width="${d * .02}" stroke-linejoin="round"/>${facetas}</g>`);
};

// Género al pie. [archivo, alto/ancho, x del borde izquierdo, base, ancho] en unidades u; de atrás a delante.
const SUELO = [['saco-patatas', 0.936667, -3.85, -.42, 1.95], ['saco-legumbres', 0.792222, 1.62, -.1, 2.2], ['caja-huevos', 0.666667, -2.75, .1, 2.35], ['bolsa-patata', 0.875556, -.5, .14, 2.15]];
const genero = (c, base, u) => SUELO.map(([n, al, x, y, w], i) => `<div ${e(x < -1 ? 'izq' : 'der', 3.4 + i * .28)} style="${abs(c + x * u, base + (y - w * al) * u, w * u, `height:${w * al * u}px`)}"><i style="${abs(-w * .04 * u, (w * al - .17) * u, w * 1.08 * u, `height:${.32 * u}px;border-radius:50%;background:radial-gradient(closest-side,rgb(22 30 78/.85),transparent)`)}"></i><img src="${pieza(n, 'webp')}" style="${abs(0, 0, w * u, `filter:drop-shadow(0 ${u * .02}px ${u * .05}px rgb(12 16 50/.55))`)}"></div>`).join('');

// A quién servimos: colegio, restaurante, residencia y catering, dibujados. (x, y) = esquina de abajo a la izquierda; medidas en a = ancho/100.
const edificio = (tipo, x, y, ancho) => {
  const a = ancho / 100, r = (x, y, w, h, f, o = '') => `<rect x="${x}" y="${-y - h}" width="${w}" height="${h}" fill="${f}" ${o}/>`;
  const ven = (x, y, w = 9, h = 11) => r(x - 1, y - 1, w + 2, h + 2, '#2b2440') + r(x, y, w, h, '#ffd980') + r(x + w / 2 - .5, y, 1, h, '#8a5a2c') + r(x, y + h / 2 - .5, w, 1, '#8a5a2c') + r(x - 2, y - 3, w + 4, 2.2, '#f4f8ff');
  const letrero = (t, y, f = '#7c1622') => r(50 - t.length * 3.55 - 3, y, t.length * 7.1 + 6, 14, f, 'rx="2" stroke="#ffd980" stroke-width=".8"') + `<text x="50" y="${-y - 3}" text-anchor="middle" font-family="BC" font-size="12" letter-spacing=".8" fill="#fff3cf">${t}</text>`;
  const nieve = (p, g = 5) => `<path d="${p}" fill="none" stroke="#f7faff" stroke-width="${g}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const puerta = (x, w = 12, h = 17) => r(x, 0, w, h, '#4a2417') + r(x + 2, 3, w - 4, h - 6, '#ffc963', 'opacity=".75"');
  const D = {
    colegio: r(4, 0, 92, 46, '#b5563f') + r(34, 0, 32, 60, '#c96a4e') + `<path d="M30 -60L50 -76L70 -60Z" fill="#8c3b2c"/>` + nieve('M30 -61L50 -77L70 -61') + nieve('M4 -47H31M69 -47H96') + `<circle cx="50" cy="-65" r="4.2" fill="#fff6dc" stroke="#4a2417"/><path d="M50 -65V-68M50 -65H52" stroke="#4a2417"/>` + `<path d="M50 -77V-93" stroke="#d8deee" stroke-width="1.2"/><path d="M50 -93h13v3h-13z" fill="#d3202c"/><path d="M50 -90h13v3h-13z" fill="#ffc93c"/><path d="M50 -87h13v3h-13z" fill="#d3202c"/>` + ven(8, 8) + ven(21, 8) + ven(70, 8) + ven(83, 8) + ven(8, 29) + ven(21, 29) + ven(70, 29) + ven(83, 29) + puerta(43, 14, 20) + letrero('COLEGIO', 33, '#24407a'),
    restaurante: r(6, 0, 88, 48, '#e8c793') + `<path d="M0 -48L18 -70H82L100 -48Z" fill="#8a3a26"/>` + r(72, 58, 9, 22, '#a4573d') + nieve('M71 -81H82', 4) + nieve('M1 -48L18 -70H70M83 -70L99 -48', 5) + `<path d="M77 -86C70 -94 86 -98 78 -108S86 -118 82 -126" fill="none" stroke="#e8edff" stroke-width="4" stroke-linecap="round" opacity=".35"/>` + ven(12, 7, 22, 15) + ven(66, 7, 22, 15) + puerta(43, 14, 21) + Array.from({ length: 11 }, (_, i) => `<path d="M${6 + i * 8} -32h8l1 9q-5 4 -10 0z" fill="${i % 2 ? '#fff' : '#d3202c'}"/>`).join('') + letrero('RESTAURANTE', 33),
    residencia: r(6, 0, 88, 72, '#d9b7a0') + r(38, 0, 24, 78, '#eed4c0') + nieve('M5 -73H36M64 -73H95') + nieve('M37 -79H63') + [12, 25, 66, 79].map(x => [8, 29, 50].map(y => ven(x, y) + `<path d="M${x - 2} ${-y + 2}h13" stroke="#3b3354" stroke-width="1.6"/>`).join('')).join('') + `<path d="M50 -62c-7 -5 -5 -11 0 -7c5 -4 7 2 0 7z" fill="#d3202c"/>` + puerta(42, 16, 20) + letrero('RESIDENCIA', 34, '#2f6b45'),
    catering: r(2, 0, 96, 44, '#5f77ad') + r(2, 38, 96, 6, '#41568a') + nieve('M2 -46H98', 6) + r(8, 0, 34, 27, '#dfe7f8') + [6, 12, 18].map(y => `<path d="M8 ${-y}h34" stroke="#9fb0d4"/>`).join('') + ven(72, 9, 16, 13) + puerta(50, 13, 22) + `<path d="M36 -52a14 13 0 0 1 28 0z" fill="#ffe3a0" stroke="#8a5a2c"/><circle cx="50" cy="-67" r="2.4" fill="#ffe3a0" stroke="#8a5a2c"/><path d="M32 -51H68" stroke="#ffe3a0" stroke-width="3" stroke-linecap="round"/>` + letrero('CATERING', 28, '#b4501c'),
  };
  return `<g transform="translate(${x} ${y})"><g ${e('sube', .35)}><g transform="scale(${a})"><ellipse cx="50" cy="-18" rx="72" ry="42" fill="url(#halo)" opacity=".55"/>${D[tipo]}</g></g></g>`;
};
const abeto = (x, y, h) => `<g transform="translate(${x} ${y}) scale(${h / 100})"><path d="M0 -100L22 -58H12L30 -28H16L36 0H-36L-16 -28H-30L-12 -58H-22Z" fill="#1c4a44"/><path d="M0 -100L22 -58Q8 -66 0 -60T-22 -58ZM-12 -58Q0 -48 12 -58L30 -28Q12 -38 0 -31T-30 -28Z" fill="#eef4ff" opacity=".85"/></g>`;

// Fondo: atardecer, montañas, casas, vehículos y nieve. o = medidas de cada formato.
const ALTOS = { camion: 0.585799, furgoneta: 0.872072, 'furgoneta-amarilla': 0.617284 };
const paisaje = ({ w, h, y, d, base, v, u, ancha = true }) => {
  const c = w / 2, s = y + d * 4.75, casas = s - v * (ancha ? .57 : .8), az = azar(9);
  const pico = (x, alto, an, id, col) => { const t = casas + 30, p = (a, b) => `${(x + a * an).toFixed(0)} ${(t - b * alto).toFixed(0)}`;
    return `<path d="M${p(-1, 0)}L${p(-.45, .52)}L${p(-.3, .5)}L${p(0, 1)}L${p(.22, .66)}L${p(.36, .7)}L${p(1, 0)}Z" fill="${col}"/><path d="M${p(-.3, .5)}L${p(0, 1)}L${p(.22, .66)}L${p(.36, .7)}L${p(.52, .52)}L${p(.34, .5)}L${p(.24, .42)}L${p(.1, .56)}L${p(-.02, .4)}L${p(-.12, .55)}L${p(-.22, .44)}Z" fill="#f3f6ff"/><path d="M${p(0, 1)}L${p(.22, .66)}L${p(.36, .7)}L${p(1, 0)}L${p(.18, 0)}L${p(.08, .5)}Z" fill="#141c4e" opacity=".34"/>`; };
  const m = w * .5 - 44, an = Math.min(v * .54, (m - d * 1.55) / 2.02), der = w - 44;
  const loma = (yy, k, id) => `<path d="M-40 ${yy + k}C${w * .2} ${yy - k * 1.3} ${w * .38} ${yy - k * .4} ${c} ${yy}S${w * .84} ${yy - k * 1.3} ${w + 40} ${yy + k}V${s + v * .5}H-40Z" fill="url(#${id})"/>`;
  const coche = (x, ancho, n, pie, luz, faros, lado, seg) => `<div ${e(lado, seg)} style="${abs(x, pie - ancho * ALTOS[n], ancho, `height:${ancho * ALTOS[n]}px`)}"><i style="${abs(ancho * .03, ancho * (ALTOS[n] - .06), ancho * .94, `height:${ancho * .1}px;border-radius:50%;background:radial-gradient(closest-side,rgb(18 24 70/.8),transparent)`)}"></i><img src="${pieza(n, 'webp')}" style="${abs(0, 0, ancho, 'filter:' + luz)}">${svg(faros.map(([fx, fy, r]) => { const X = fx * ancho, Y = (ALTOS[n] - fy) * ancho; return `<circle cx="${X}" cy="${Y}" r="${r * ancho}" fill="url(#halo)"/><circle cx="${X}" cy="${Y}" r="${r * ancho * .12}" fill="#fffbe6"/>`; }).join(''))}</div>`;
  return svg(DEFS + [[.33, .74, .34, '#6c6cb4'], [.7, .8, .36, '#6c6cb4'], [.08, .86, .38, '#525aa6'], [.95, .9, .4, '#525aa6'], [.5, .5, .4, '#454c97']].map(([x, k, q, col], i) => pico(w * x, v * k * .8, Math.max(w * q, v * .9), 'm' + i, col)).join('') + loma(casas, v * .05, 'nieve1') +
      [[.02, 60], [.985, 66], [.07, 44]].map(([x, k]) => abeto(w * x, casas + 14, k * v / 300)).join('') +
      edificio('colegio', 44, casas + v * .04, an) + edificio('restaurante', 44 + an * 1.04, casas + v * .06, an) + edificio('catering', der - an * 2.04, casas + v * .06, an) + edificio('residencia', der - an, casas + v * .04, an) + loma(casas + v * .14, v * .06, 'nieve2')) +
    coche(der - v * (ancha ? 1.14 : .52), v * .5, 'furgoneta-amarilla', casas + v * (ancha ? .36 : .3), 'brightness(1.12)', [[.09, .3, .13], [.4, .27, .16]], 'der', .9) +
    coche(44, v, 'camion', s, 'brightness(1.5) contrast(1.02)', [[.835, .125, .12], [.985, .14, .07]], 'izq', .6) + coche(der - v * .74, v * .74, 'furgoneta', s + v * (ancha ? .12 : .24), 'brightness(1.25)', [[.07, .4, .12], [.62, .34, .16]], 'der', .6) +
    svg(`<path d="M-40 ${s + v * .22}C${w * .22} ${s + v * .06} ${w * .7} ${s + v * .4} ${w + 40} ${s + v * .3}V${base + u * .42}C${w * .8} ${base + u * .72} ${w * .62} ${base + u * .3} ${c} ${base + u * .5}S${w * .16} ${base + u * .74} -40 ${base + u * .4}Z" fill="url(#nieve3)"/>`, `filter:drop-shadow(0 8px 14px rgb(40 0 10/.55))`);
};
const copos = (w, h, base, y) => { const az = azar(41); // sin copos encima del logo ni del lema
  return svg(Array.from({ length: 130 }, () => [az() * w, az() * base, 1.5 + az() * 4.5, .3 + az() * .55]).map(([x, cy, r, o]) => Math.abs(x - w / 2) < w * .3 && cy < y ? '' : `<circle class="copo" cx="${x.toFixed(0)}" cy="${cy.toFixed(0)}" r="${r.toFixed(1)}" fill="#fff" opacity="${o.toFixed(2)}"/>`).join('')); };
// Estrellas del cielo: siempre las mismas (azar con semilla), solo en la parte alta.
const estrellas = (w, h) => { const az = azar(7);
  return `<svg class="cubre" viewBox="0 0 ${w} ${h}">${Array.from({ length: 90 }, () => `<circle cx="${(az() * w).toFixed(0)}" cy="${(az() * h * .72).toFixed(0)}" r="${(.8 + az() * 2).toFixed(1)}" fill="#fff" opacity="${(.2 + az() * .5).toFixed(2)}"/>`).join('')}</svg>`; };
const guion = f(null, 'marca/navidad/fuente/kaushan-script-latin-400-normal.woff2');
// Un formato: y = punta de la estrella, d = paso del árbol, base = suelo, v = ancho del camión, u = medida del género.
const pagina = o => { const { w, h, y, d, base, u, marco, logoW, logoY, lema, titulo, tY } = o, c = w / 2, alto = base + u * .5;
  const linea = (yy, tam, letra, s, t, mas = '') => `<p class="an" data-e="crece,${s}" style="${abs(0, yy, w, `font:${letra === 'BC' ? 700 : letra === 'K' ? 400 : 500} ${tam}px/1.15 ${letra};text-align:center;${mas}`)}"><span class="t">${t}</span></p>`;
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Feliz Navidad · Ferjusanz</title><style>
@font-face{font-family:BC;font-weight:700;src:url(${f('barlow-condensed-latin-700-normal.woff2')})}
@font-face{font-family:B;font-weight:500;src:url(${f('barlow-latin-500-normal.woff2')})}
@font-face{font-family:K;src:url(${guion})}
*{box-sizing:border-box;margin:0}
body{width:${w}px;height:${h}px;overflow:hidden;position:relative;color:#fff;
 background:linear-gradient(#070c2c,#18236a ${y - 40}px,#5a4a9c ${y + d * 1.6}px,#f08a63 ${y + d * 3.1}px,#ffc98a ${y + d * 3.6}px,#8d1524 ${alto - 40}px,#7d101f ${alto + (h - alto) * .4}px,#43060f)}
.cubre{position:absolute;inset:0;width:100%;height:100%}.an{transform-box:fill-box;transform-origin:50% 60%}
.oro{background:linear-gradient(#fff8dc,#ffe08a 38%,#f3ae3d 62%,#ffe9a8);-webkit-background-clip:text;-webkit-text-fill-color:transparent;padding:0 .2em;filter:drop-shadow(0 4px 5px rgb(40 0 6/.6))}
.marco{position:absolute;inset:22px;border:3px solid #e8b954;border-radius:26px}
</style></head><body>${estrellas(w, y + d * 2)}${paisaje(o)}${copos(w, h, base, y)}${arbol(c, y, d)}${genero(c, base, u)}
${logoW ? `<img class="t" src="${logo}" style="${abs(c - logoW / 2, logoY, logoW)}">` : ''}
${lema ? linea(lema[0], lema[1], 'BC', -1, 'Este árbol se come', 'text-shadow:0 3px 14px rgb(4 6 30/.8);letter-spacing:.5px') : ''}
${titulo ? linea(tY, titulo, 'K', 5.6, '<b class="oro" style="font-weight:400">Feliz Navidad</b>', 'line-height:1.25') + linea(tY + titulo * 1.27, titulo * .36, 'BC', 6.2, 'y un buen 2027', 'color:#ffe3a0') + linea(tY + titulo * 1.76, Math.max(titulo * .2, 31), 'B', 6.7, 'Gracias por contar con nosotros un año más.<br>De parte de toda la familia Ferjusanz.', 'line-height:1.36') : ''}
${marco ? '<div class="marco"></div>' : ''}</body></html>`; };

const estado = pagina({ w: 1080, h: 1920, y: 318, d: 104, base: 1262, v: 400, u: 126, ancha: false, marco: true, logoW: 400, logoY: 74, lema: [212, 92], titulo: 168, tY: 1360 });
// Instagram tapa unos 250 px arriba (nombre) y 340 abajo (responder): el texto va entre medias y sin marco.
const historia = pagina({ w: 1080, h: 1920, y: 446, d: 82, base: 1190, v: 370, u: 122, logoW: 330, logoY: 254, lema: [362, 78], titulo: 136, tY: 1250 });
const chat = pagina({ w: 1080, h: 1350, y: 204, d: 76, base: 902, v: 350, u: 118, marco: true, logoW: 290, logoY: 44, lema: [128, 72], titulo: 128, tY: 966 });
const web = pagina({ w: 1600, h: 900, y: 26, d: 94, base: 862, v: 430, u: 128 });

const nav = await chromium.launch();
const sacar = async (doc, w, h, nombre, pdf, arriba = 40, abajo = 40) => {
  const p = await nav.newPage({ viewport: { width: w, height: h } });
  await p.setContent(doc, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  const fuera = await p.evaluate(([arriba, abajo]) => [...document.querySelectorAll('.t')].filter(e => { const r = e.getBoundingClientRect(); return r.left < 40 || r.right > innerWidth - 40 || r.top < arriba || r.bottom > innerHeight - abajo; }).length, [arriba, abajo]);
  if (fuera) throw new Error(`${nombre}: ${fuera} elementos se salen o rozan el borde`);
  await p.screenshot({ path: aqui + nombre + '.jpg', type: 'jpeg', quality: 92 });
  if (pdf) { // el PDF lleva la imagen al doble de tamaño: con el texto degradado, algunos visores pintan un recuadro
    const g = await nav.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await g.setContent(doc, { waitUntil: 'load' });
    const im = (await g.screenshot({ type: 'jpeg', quality: 92 })).toString('base64');
    await g.setContent(`<html lang="es"><title>Feliz Navidad · Ferjusanz</title><style>@page{size:${w}px ${h}px;margin:0}body{margin:0}html{background:#5a0c18}img{display:block;width:${w}px;height:${h - 1}px}</style><img alt="Feliz Navidad y un buen 2027, de parte de toda la familia Ferjusanz" src="data:image/jpeg;base64,${im}">`, { waitUntil: 'load' });
    await g.pdf({ path: aqui + pdf + '.pdf', preferCSSPageSize: true, printBackground: true });
    await g.close();
  }
  await p.close();
};
await Promise.all([
  sacar(estado, 1080, 1920, 'Ferjusanz-Feliz-Navidad-estado-WhatsApp'),
  sacar(historia, 1080, 1920, 'Ferjusanz-Feliz-Navidad-historia-Instagram', null, 250, 340),
  sacar(chat, 1080, 1350, 'Ferjusanz-Feliz-Navidad', 'Ferjusanz-Feliz-Navidad'),
  sacar(web, 1600, 900, 'navidad-2026-web'),
]);
// Vídeo para historia, estado y reel: el árbol se va montando solo. Unos 60 s en hacerse.
if (process.argv.includes('--video')) {
  const { mkdtempSync, rmSync } = await import('node:fs'), { tmpdir } = await import('node:os'), { execFileSync } = await import('node:child_process');
  const dir = mkdtempSync(tmpdir() + '/navidad-'), FPS = 30, DUR = 11.5, total = FPS * DUR, HILOS = 4;
  // Coloca cada pieza como toca en el segundo T.
  const momento = T => {
    for (const el of document.querySelectorAll('.an')) {
      const [modo, seg] = el.dataset.e.split(','), dur = { cae: .6, izq: 1, der: 1, sube: .6, crece: .5 }[modo], k = Math.min(1, Math.max(0, (T - seg) / dur));
      const sale = 1 - (1 - k) ** 3, rebote = k < 1 ? 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2 : 1, bota = k < .7 ? (k / .7) ** 2 : 1 - .05 * Math.sin((k - .7) / .3 * Math.PI);
      el.style.opacity = k === 0 ? 0 : modo === 'sube' ? k : el.tagName === 'g' && k === 1 && +seg > 4.5 ? .72 + .28 * Math.sin(T * 5 + seg * 40) : 1;
      if (modo === 'cae') el.style.translate = `0 ${(bota - 1) * 1300}px`;
      if (modo === 'izq' || modo === 'der') el.style.translate = `${(1 - sale) * (modo === 'izq' ? -900 : 900)}px 0`;
      if (modo === 'sube') el.style.translate = `0 ${(1 - sale) * 40}px`;
      if (modo === 'crece') el.style.scale = k ? rebote : .001;
    }
    document.querySelectorAll('.copo').forEach((c, i) => { c.y0 ??= +c.getAttribute('cy'); c.setAttribute('cy', (c.y0 + T * (45 + i % 5 * 14)) % 1150); c.style.translate = `${Math.sin(T * 1.3 + i) * 12}px 0`; });
  };
  await Promise.all(Array.from({ length: HILOS }, async (_, h) => {
    const p = await nav.newPage({ viewport: { width: 1080, height: 1920 } });
    await p.setContent(historia, { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready);
    for (let i = h; i < total; i += HILOS) { await p.evaluate(momento, i / FPS); await p.screenshot({ path: `${dir}/${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 93 }); }
  }));
  execFileSync('python3', ['-I', aqui + 'musica.py', dir + '/m.wav']);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', FPS, '-i', dir + '/%04d.jpg', '-i', dir + '/m.wav', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', aqui + 'Ferjusanz-Feliz-Navidad-video.mp4']);
  rmSync(dir, { recursive: true });
}
await nav.close();
