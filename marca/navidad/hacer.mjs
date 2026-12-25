// Felicitación de Navidad (25/12/2026). Uso, desde la raíz: node marca/navidad/hacer.mjs
// Árbol hecho con piezas de las fotos reales de género (recortadas con recortar.py), regalos de patata pelada y nuestros vehículos detrás. Mismo cielo, letras y logo que marca/disenos/.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const aqui = fileURLToPath(new URL('.', import.meta.url)), raiz = aqui + '../../';
const b64 = (p, t) => `data:${t};base64,${readFileSync(raiz + p).toString('base64')}`;
const f = n => b64('web/public/fuentes/' + n, 'font/woff2');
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
const FILAS = [
  ['clementina'],
  ['limon', 'tomate'],
  [['manzana', 308, 773, 100, 0], 'cebolla', 'aguacate'],
  ['huevo', ['naranja', 282, 785, 101, 0], 'ajo', 'mango'],
  ['tomate', 'alcachofa', 'champi', 'limon', 'coliflor'],
  ['seta', 'clementina', 'patata', ['cebolla', 214, 810, 186, 0], 'platano', 'boletus'],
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

const arbol = d => {
  const n = FILAS.length, paso = d * .87, y0 = d * 1.05, W = n * d, alto = y0 + paso * (n - 1) + d, az = azar(11);
  const cx = (i, j) => W / 2 + (j - (i + 1) / 2 + .5) * d, cy = i => y0 + i * paso + d / 2;
  const bolas = FILAS.flatMap((fila, i) => fila.map((pieza, j) => {
    if (typeof pieza === 'string') { const [src, w, px, py] = RECORTES[pieza]; return `<img src="${src}" style="position:absolute;z-index:1;width:${d * w}px;left:${cx(i, j) - d * px}px;top:${cy(i) - d * py}px;filter:drop-shadow(0 ${d * .04}px ${d * .06}px rgb(4 6 15/.75))">`; }
    const [k, x, y, r, giro] = pieza;
    const e = d / (2 * r);
    return `<i style="left:${cx(i, j) - d / 2}px;top:${cy(i) - d / 2}px;width:${d}px;height:${d}px;transform:rotate(${giro}deg) scale(.97);background:radial-gradient(circle at 50% 42%,transparent 58%,rgb(4 6 15/.5) 72%),url(${fotos[k]}) ${-(x - r) * e}px ${-(y - r) * e}px/${1000 * e}px"></i>`;
  })).join('');
  let ramas = '', luces = '';
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) for (const a of [.35, .5, .65]) ramas += rama(cx(i, j), cy(i), Math.PI * a, d * .78, az);
    for (const [j, l] of [[0, -1], [i, 1]]) for (const a of [-.12, .06, .22]) ramas += rama(cx(i, j), cy(i), l > 0 ? Math.PI * a : Math.PI * (1 - a), d * (.86 + az() * .12), az);
  }
  // Una luz en cada hueco entre tres piezas y en la punta de cada piso.
  const luz = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r * 3.4}" fill="url(#halo)"/><circle cx="${x}" cy="${y}" r="${r}" fill="#fff3c4"/>`;
  for (let i = 0; i < n - 1; i++) for (let j = 0; j <= i; j++) luces += luz(cx(i, j), cy(i) + d * .585, d * .042);
  for (let i = 1; i < n; i++) for (let j = 1; j < i; j++) luces += luz(cx(i, j), cy(i) - d * .585, d * .042);
  for (let i = 0; i < n; i++) for (const l of [-1, 1]) luces += luz(W / 2 + l * ((i + 1) / 2 * d + d * .16), cy(i) + d * .2, d * .05);
  const sx = W / 2, sy = d * .56, R = d * .5;
  const puntas = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? R * .43 : R, a = Math.PI * (i / 5 - .5); return `${sx + r * Math.cos(a)},${sy + r * Math.sin(a)}`; }).join(' ');
  // Cada punta en dos tonos, como una estrella tallada.
  const facetas = Array.from({ length: 5 }, (_, i) => { const a = Math.PI * (i * .4 - .5), b = a + Math.PI / 5; return `<polygon points="${sx},${sy} ${sx + R * Math.cos(a)},${sy + R * Math.sin(a)} ${sx + R * .43 * Math.cos(b)},${sy + R * .43 * Math.sin(b)}" fill="#d9862f" opacity=".5"/>`; }).join('');
  const rayo = (l, g, a) => `<ellipse cx="${sx}" cy="${sy}" rx="${l}" ry="${g}" fill="url(#rayo)" transform="rotate(${a} ${sx} ${sy})"/>`;
  const defs = `<defs><linearGradient id="o" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff6d0"/><stop offset=".55" stop-color="#ffd36b"/><stop offset="1" stop-color="#ffab45"/></linearGradient>
    <radialGradient id="halo"><stop stop-color="#ffd36b" stop-opacity=".85"/><stop offset=".35" stop-color="#ff9d3d" stop-opacity=".35"/><stop offset="1" stop-color="#ff8a3d" stop-opacity="0"/></radialGradient>
    <radialGradient id="rayo"><stop stop-color="#fff0b8" stop-opacity=".9"/><stop offset="1" stop-color="#ffd36b" stop-opacity="0"/></radialGradient></defs>`;
  const svg = c => `<svg style="position:absolute;inset:0;width:100%;height:100%;overflow:visible" fill="none" stroke-linecap="round" viewBox="0 0 ${W} ${alto}">${c}</svg>`;
  return `<div class="arbol" style="width:${W}px;height:${alto}px">
    ${svg(`${defs}<circle cx="${sx}" cy="${alto * .55}" r="${alto * .72}" fill="url(#halo)" opacity=".34"/><g stroke-width="${d * .02}">${ramas}</g>`)}
    ${bolas}${svg(luces + `<circle cx="${sx}" cy="${sy}" r="${d * 1.5}" fill="url(#halo)" opacity=".8"/>${rayo(d * 1.5, d * .035, 0)}${rayo(d * .72, d * .035, 90)}${rayo(d * .8, d * .025, 45)}${rayo(d * .8, d * .025, -45)}<polygon points="${puntas}" fill="url(#o)"/>${facetas}`)}</div>`;
};
// Regalo: caja con ventana por la que se ve el género. Medidas en px; [foto, x, y, escala] dice qué trozo asoma.
const vista = Object.fromEntries(Object.entries({ baston: 'fotos/catalogo/48-patata-pelada-en-baston-al-vacio', rodajas: 'fotos/2026/12/novedad-2026-12-11-patata-pelada-en-rodajas-y-en-baston', legumbres: 'public/wp-content/uploads/2019/10/venta-de-legumbres-en-madrid' }).map(([k, v]) => [k, b64('web/' + v + '.jpg', 'image/jpeg')]));
const regalo = (x, base, w, h, [foto, fx, fy, e], [c1, c2], lazo, cartel) => {
  const g = w * .1, t = h * .24;
  const bucle = l => `<path d="M0 0C${l * w * .1} ${-h * .5} ${l * w * .42} ${-h * .42} ${l * w * .34} ${-h * .12}C${l * w * .3} ${h * .04} ${l * w * .1} ${h * .02} 0 0Z" fill="url(#l${lazo.slice(1)})" stroke="rgb(0 0 0/.25)"/><path d="M0 0L${l * w * .25} ${h * .2}L${l * w * .15} ${h * .22}Z" fill="${lazo}"/>`;
  return `<div style="position:absolute;z-index:3;left:${x}px;top:${base - h}px;width:${w}px;height:${h}px;filter:drop-shadow(0 ${h * .05}px ${h * .09}px rgb(2 4 12/.8))">
    <div style="position:absolute;inset:0;border-radius:${w * .02}px;background:linear-gradient(90deg,${c2},${c1} 30%,${c2})"></div>
    <div style="position:absolute;left:${w * .06}px;right:${w * .06}px;top:${t}px;bottom:${w * .06}px;border-radius:${w * .03}px;background:linear-gradient(115deg,rgb(255 255 255/.16),transparent 30%),linear-gradient(rgb(255 176 40/.22),rgb(255 150 20/.3)),url(${vista[foto]}) ${-fx * e * w}px ${-fy * e * w}px/${e * w * 1000}px;box-shadow:inset 0 0 ${w * .05}px rgb(40 15 0/.7)"></div>
    <div style="position:absolute;left:${w / 2 - g / 2}px;width:${g}px;top:0;bottom:0;background:linear-gradient(90deg,#0003,${lazo} 25%,#fff8 50%,${lazo} 75%,#0003)"></div>
    <div style="position:absolute;left:${-w * .035}px;right:${-w * .035}px;top:0;height:${t}px;border-radius:${w * .02}px;background:linear-gradient(90deg,#0003,${lazo},#0003) 50% 0/${g}px 100% no-repeat,linear-gradient(#fff3,transparent 40%,#0004),linear-gradient(90deg,${c2},${c1} 35%,${c2})"></div>
    <svg style="position:absolute;left:50%;top:0;overflow:visible" width="1" height="1"><defs><linearGradient id="l${lazo.slice(1)}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".95"/><stop offset=".35" stop-color="${lazo}"/><stop offset="1" stop-color="${lazo}"/></linearGradient></defs>${bucle(-1)}${bucle(1)}<ellipse rx="${w * .055}" ry="${h * .08}" fill="${lazo}" stroke="rgb(0 0 0/.3)"/></svg>
    ${cartel ? `<b style="position:absolute;left:50%;bottom:${h * .07}px;transform:translateX(-50%) rotate(-3deg);white-space:nowrap;font:700 ${cartel[1]}px/1 BC;color:#2a1408;background:#fff3d6;padding:.22em .5em;border-radius:.2em;box-shadow:0 2px 6px #0007">${cartel[0]}</b>` : ''}</div>`;
};
// Escena entera: colina nevada con los vehículos detrás, árbol y regalos delante. m = medio ancho libre a cada lado; v = ancho de los vehículos.
const escena = (d, m, v) => {
  const n = FILAS.length, W = n * d, alto = d * 1.05 + d * .87 * (n - 1) + d, base = alto + d * 1.42, suelo = d * 3.75, c = W / 2;
  const coche = (x, ancho, archivo, pie, luz, faros) => `<img src="${pieza(archivo, 'webp')}" style="position:absolute;left:${x}px;bottom:${base - pie}px;width:${ancho}px;filter:${luz} drop-shadow(0 ${ancho * .02}px ${ancho * .03}px rgb(3 8 25/.9))">` +
    `<svg style="position:absolute;left:${x}px;top:${pie}px;overflow:visible" width="1" height="1">${faros.map(([fx, fy, r]) => `<circle cx="${fx * ancho}" cy="${-fy * ancho}" r="${r * ancho}" fill="url(#halo)"/><circle cx="${fx * ancho}" cy="${-fy * ancho}" r="${r * ancho * .12}" fill="#fffbe6"/>`).join('')}</svg>`;
  const L = 1600, colina = (y, a, col, id) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${col[0]}"/><stop offset=".12" stop-color="${col[0]}" stop-opacity=".82"/><stop offset=".45" stop-color="${col[1]}" stop-opacity=".85"/><stop offset=".7" stop-color="${col[1]}" stop-opacity=".4"/><stop offset="1" stop-color="${col[1]}" stop-opacity="0"/></linearGradient><path d="M${c - L} ${y + a}C${c - L * .5} ${y - a * 1.4} ${c - L * .2} ${y - a} ${c} ${y}S${c + L * .5} ${y - a * 1.6} ${c + L} ${y + a}V${base + d * .5}H${c - L}Z" fill="url(#${id})"/>`;
  return `<div style="position:relative;flex:none;width:${W}px;height:${base}px">
    <svg style="position:absolute;inset:0;overflow:visible" width="${W}" height="${base}">${colina(suelo - v * .62, d * .3, ['#5d74ad', '#1c2a57'], 'c1')}</svg>
    ${coche(c + m - v * .5, v * .5, 'furgoneta-amarilla', suelo - v * .5, 'brightness(.95)', [[.09, .3, .13], [.4, .27, .16]])}
    <svg style="position:absolute;inset:0;overflow:visible" width="${W}" height="${base}">${colina(suelo - d * .5, d * .26, ['#c9d6f5', '#33447c'], 'c2')}</svg>
    ${coche(c - m, v * 1.12, 'camion', suelo, 'brightness(1.3) contrast(1.05)', [[.835, .125, .13], [.985, .14, .07]])}
    ${coche(c + m - v * .88, v * .88, 'furgoneta', suelo + d * .42, 'brightness(1.05)', [[.07, .4, .13], [.62, .34, .17]])}
    ${arbol(d)}
    ${regalo(c - d * 3.2, base, d * 1.62, d * .98, ['rodajas', 30, 640, .0024], ['#c8202b', '#7c0f1c'], '#ffd36b')}
    ${regalo(c + d * 1.12, base - d * .06, d * 1, d * .8, ['legumbres', 330, 60, .0021], ['#1f8a4c', '#0d4a2a'], '#ffd36b')}
    <img src="${pieza('huevera', 'webp')}" style="position:absolute;z-index:3;left:${c + d * 1.72}px;top:${base - d * 1.02}px;width:${d * 1.75}px;filter:drop-shadow(0 ${d * .05}px ${d * .08}px rgb(2 4 12/.8))">
    ${regalo(c - d * 1.32, base + d * .1, d * 2.3, d * 1.28, ['baston', 330, 130, .0013], ['#ff8a3d', '#c2411a'], '#e0242f', ['Patatas peladas', d * .22])}</div>`;
};
// Copos por delante, pocos y suaves.
const nieve = (w, h) => { const az = azar(41);
  return `<svg class="cubre" style="z-index:5" viewBox="0 0 ${w} ${h}">${Array.from({ length: 60 }, () => `<circle cx="${(az() * w).toFixed(0)}" cy="${(az() * h * .52).toFixed(0)}" r="${(1.5 + az() * 4).toFixed(1)}" fill="#fff" opacity="${(.25 + az() * .5).toFixed(2)}"/>`).join('')}</svg>`; };
// Estrellas del cielo: siempre las mismas (azar con semilla), solo en la parte alta.
const estrellas = (w, h) => { const az = azar(7);
  return `<svg class="cubre" viewBox="0 0 ${w} ${h}">${Array.from({ length: 90 }, () => `<circle cx="${(az() * w).toFixed(0)}" cy="${(az() * h * .72).toFixed(0)}" r="${(.8 + az() * 2).toFixed(1)}" fill="#fff" opacity="${(.2 + az() * .5).toFixed(2)}"/>`).join('')}</svg>`; };
// Luces desenfocadas del fondo, solo a los lados para no estorbar al texto.
const bokeh = (w, h) => { const az = azar(23);
  return `<svg class="cubre" viewBox="0 0 ${w} ${h}">${Array.from({ length: 26 }, (_, i) => { const x = i % 2 ? w * (1 - az() * .12) : w * az() * .12, r = 12 + az() * 38; return `<circle cx="${x.toFixed(0)}" cy="${(h * (.3 + az() * .68)).toFixed(0)}" r="${r.toFixed(0)}" fill="${['#ffd36b', '#ff8a3d', '#f0452b'][i % 3]}" opacity="${(.07 + az() * .14).toFixed(2)}"/>`; }).join('')}</svg>`; };

const html = (w, h, cuerpo, marco = true) => `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Feliz Navidad · Ferjusanz</title><style>
@font-face{font-family:BC;font-weight:700;src:url(${f('barlow-condensed-latin-700-normal.woff2')})}
@font-face{font-family:B;font-weight:500;src:url(${f('barlow-latin-500-normal.woff2')})}
@page{size:${w}px ${h}px;margin:0}
*{box-sizing:border-box;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{width:${w}px;height:${h}px;overflow:hidden;position:relative;color:#eef1f8;font:500 38px/1.35 B;text-align:center;
 background:radial-gradient(120% 60% at 50% 108%,rgb(255 138 61/.6),rgb(240 69 43/.2) 42%,transparent 68%),linear-gradient(#04060f,#0f1630 70%,#2a1830)}
.cubre{position:absolute;inset:0;width:100%;height:100%}
.col{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center}
.arbol{position:relative;flex:none}.arbol i{position:absolute;border-radius:50%}
.marco{position:absolute;z-index:4;inset:26px;border:3px solid #d9a441;border-radius:26px}.marco::after{content:"";position:absolute;inset:8px;border:1px solid rgb(246 221 154/.55);border-radius:17px}
h1{font:700 1em/.92 BC}h1 span{color:#ff8a3d;background:linear-gradient(90deg,#ffd36b,#ff8a3d 55%,#f0452b);-webkit-background-clip:text;-webkit-text-fill-color:transparent}
.ano{font:700 1em/1 BC;color:#ffd36b}
</style></head><body>${estrellas(w, h)}${bokeh(w, h)}<div class="col">${cuerpo}</div>${marco ? '<div class="marco"></div>' : ''}${nieve(w, h)}</body></html>`;

const texto = (t, a) => `<h1 style="font-size:${t}px">Feliz <span>Navidad</span></h1>
  <p class="ano" style="font-size:${t * .43}px;margin-top:${t * .1}px">y un buen 2027</p>
  <p style="margin-top:${a}px">Gracias por contar con nosotros un año más.<br>De parte de toda la familia Ferjusanz.</p>`;
const estado = html(1080, 1920, `<img src="${logo}" style="width:470px;margin-top:120px">${escena(130, 488, 400)}<div style="margin-top:62px">${texto(180, 30)}</div>`);
// Instagram tapa unos 250 px arriba (nombre) y 340 abajo (responder): todo va entre medias y sin marco.
const historia = html(1080, 1920, `<img src="${logo}" style="width:400px;margin-top:252px">${escena(99, 495, 400)}<div style="margin-top:44px">${texto(150, 18)}</div>`, false);
const chat = html(1080, 1350, `<img src="${logo}" style="width:380px;margin-top:52px">${escena(92, 488, 400)}<div style="margin-top:40px">${texto(146, 16)}</div>`);
const web = html(1600, 900, `<div style="margin-top:44px">${escena(100, 740, 440)}</div>`, false);

const nav = await chromium.launch();
const sacar = async (doc, w, h, nombre, pdf, arriba = 40, abajo = 40) => {
  const p = await nav.newPage({ viewport: { width: w, height: h } });
  await p.setContent(doc, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  const fuera = await p.evaluate(([arriba, abajo]) => [...document.querySelectorAll('.col :not(svg *)')].filter(e => { const r = e.getBoundingClientRect(); return r.left < 40 || r.right > innerWidth - 40 || r.top < arriba || r.bottom > innerHeight - abajo; }).length, [arriba, abajo]);
  if (fuera) throw new Error(`${nombre}: ${fuera} elementos se salen o rozan el borde`);
  await p.screenshot({ path: aqui + nombre + '.jpg', type: 'jpeg', quality: 92 });
  if (pdf) { // el PDF lleva la imagen al doble de tamaño: con el texto degradado, algunos visores pintan un recuadro
    const g = await nav.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await g.setContent(doc, { waitUntil: 'load' });
    const im = (await g.screenshot({ type: 'jpeg', quality: 92 })).toString('base64');
    await g.setContent(`<html lang="es"><title>Feliz Navidad · Ferjusanz</title><style>@page{size:${w}px ${h}px;margin:0}body{margin:0}html{background:#6b3a35}img{display:block;width:${w}px;height:${h - 1}px}</style><img alt="Feliz Navidad y un buen 2027, de parte de toda la familia Ferjusanz" src="data:image/jpeg;base64,${im}">`, { waitUntil: 'load' });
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
await nav.close();
