// Folleto con precios para la Residencia San José (Chinchón). Uso: node docs/clientes/residencia-san-jose/folleto.mjs
// Precios: Tito y su padre, 30/12/2026. Cantidades: las que dijo Tito y las de la tarjeta «primer pedido» de Irene González (29/12/2026).
import fs from 'fs'; import { createRequire } from 'module'; const R = '/home/user/ferjusanz-app/';
const { chromium } = createRequire(R)('playwright'); const D = R + 'docs/clientes/residencia-san-jose/', W = 'https://www.ferjusanz-frutas-verduras.es';
// [producto, cantidad que se ve, precio, unidad, cantidad mínima, máxima]
const fruta = [['Mandarina', '14 kg', 1.90, 'kg', 14], ['Naranja de mesa', '12 kg', 1.20, 'kg', 12], ['Plátano', '18 kg', 1.90, 'kg', 18], ['Banana', '18 kg (1 caja)', 1.60, 'kg', 18],
  ['Manzana Golden, calibre 24', '20 kg', 1.65, 'kg', 20], ['Pera Conferencia, calibre 24', '14 kg', 1.95, 'kg', 14], ['Sandía', 'según necesite', 1.20, 'kg'], ['Fresas', 'cuando haya oferta', 7.00, 'kg']];
const verdura = [['Patata', '75 kg', 0.76, 'kg', 75], ['Tomate', '10 kg', 2.00, 'kg', 10], ['Zanahoria', '10 kg', 1.00, 'kg', 10], ['Cebolla gorda', '2 kg', 0.75, 'kg', 2], ['Pimiento verde', '4 kg', 2.90, 'kg', 4],
  ['Pepino', 'de 2 a 5 kg', 1.65, 'kg', 2, 5], ['Lechuga iceberg', '7 piezas', 1.10, 'pieza', 7], ['Repollo', '6 piezas', 1.20, 'kg'], ['Ajos', '1 kg', 3.90, 'kg', 1], ['Huevos', 'según necesite', 2.30, 'docena']];
const e = n => n.toFixed(2).replace('.', ',') + ' €', suma = k => [...fruta, ...verdura].reduce((s, f) => s + (f[4] ? f[2] * (f[k] ?? f[4]) : 0), 0);
const min = suma(4), max = suma(5); console.assert(e(min) === '279,30 €' && e(max) === '284,25 €', 'total', min, max);
const b64 = (f, t = 'image/jpeg') => `data:${t};base64,` + fs.readFileSync(R + f).toString('base64'), foto = f => b64('web/fotos/2026/' + f + '.jpg');
const fotos = [['12/novedad-2026-12-06-clementina-clemenules', 'Mandarina'], ['11/novedad-2026-11-17-naranja-mesa-v2', 'Naranja de mesa'], ['11/novedad-2026-11-24-platano-listo-para-el-comedor-escolar', 'Plátano'], ['11/novedad-2026-11-17-manzana-golden-v2', 'Manzana Golden'],
  ['11/novedad-2026-11-17-pera-conferencia-v2', 'Pera Conferencia'], ['11/novedad-2026-11-17-fresas-v2', 'Fresas'], ['12/novedad-2026-12-11-patata-agria-en-saco', 'Patata'], ['12/novedad-2026-12-07-tomate-maduro-en-caja', 'Tomate'],
  ['11/novedad-2026-11-26-pimiento-verde-italiano', 'Pimiento verde'], ['11/novedad-2026-11-21-repollo', 'Repollo'], ['11/huevos-ferjusanz', 'Huevos'], ['11/novedad-2026-11-26-nuestro-camion-refrigerado', 'Nuestro camión refrigerado']];
const tabla = (t, l) => `<h2>${t}</h2><table>${l.map(([n, c, p, u]) => `<tr><td>${n}<td class=c>${c}<td class=p>${e(p)} <small>/ ${u}</small>`).join('')}</table>`;
const font = (w, f) => `@font-face{font-family:${w === 'c' ? 'BC' : 'B'};font-weight:${w === 'c' ? 700 : w};src:url(${b64('public/pres/' + f, 'font/woff2')})}`;
const pie = `<div class=pie><div><small>Su persona de contacto</small><big>Fernando Sanz</big></div><a class=tel href="tel:+34609567354">609 567 354</a><div><small>Oficina</small>91 763 21 86</div><div><small>Web</small><a href="${W}">ferjusanz-frutas-verduras.es</a></div></div>`;
const html = `<!doctype html><html lang=es><meta charset=utf-8><title>Propuesta para la Residencia San José</title><style>
${font('c', 'barlow-condensed-latin-700-normal.woff2')}${font(400, 'barlow-latin-400-normal.woff2')}${font(600, 'barlow-latin-600-normal.woff2')}
@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;font:15px/1.42 B,sans-serif;color:#2b1a14;-webkit-print-color-adjust:exact}a{color:inherit;text-decoration:none}
.hoja{width:210mm;height:297mm;position:relative;overflow:hidden;break-after:page;background:#fff}.hoja:last-child{break-after:auto}
.top{background:#4a1212;color:#fbf3e4;padding:8mm 13mm 9mm}.top img{height:21mm;margin-left:-3mm;display:block}
h1{font:700 43px/1.02 BC;margin:5mm 0 1.5mm}.top p{margin:0;color:#f0c98b;font-size:16px}.pg{padding:6mm 13mm}.pg p{margin:0 0 2.5mm}
.d{display:grid;grid-template-columns:repeat(4,1fr);gap:4mm;margin:4mm 0 5mm}.d div{border-top:3px solid #e8742b;padding-top:1.5mm;font-size:13.5px;line-height:1.25}.d big{display:block;font:700 25px/1.1 BC;color:#7a1f1f}
.g{display:grid;grid-template-columns:repeat(4,1fr);gap:3mm}.g div{font-weight:600;font-size:13px}.g img{width:100%;height:33mm;object-fit:cover;display:block;border-radius:2mm;margin-bottom:.8mm}
h2{font:700 25px/1 BC;color:#7a1f1f;margin:0 0 1mm}table{width:100%;border-collapse:collapse;margin-bottom:4.5mm}td{padding:1.15mm 0;border-bottom:1px solid #ecdccd;font-size:15.5px}
.c{width:48mm;color:#6d5348}.p{width:38mm;text-align:right;font-weight:600;font-size:17px;color:#7a1f1f;white-space:nowrap}.p small{font-weight:400;font-size:13px;color:#6d5348;display:inline-block;width:15mm;text-align:left}
.t{background:#fdf0e0;padding:3.5mm 5mm;display:flex;justify-content:space-between;align-items:center;gap:6mm;margin-bottom:3.5mm}.t big{font:700 27px/1 BC;color:#7a1f1f;white-space:nowrap}.n{font-size:13px;color:#6d5348}
.pie{position:absolute;left:0;right:0;bottom:0;background:#4a1212;color:#fbf3e4;padding:4.5mm 13mm;display:flex;justify-content:space-between;align-items:center;font-size:14.5px}.pie small{display:block;color:#f0c98b;font-size:12.5px}.pie big{font-size:17px;font-weight:600}.n big,.f big{font-size:inherit;font-weight:600}.tel{font:700 32px/1 BC}
</style>
<div class=hoja><div class=top><img src="${b64('marca/logo/logo-principal-fondo-oscuro.png', 'image/png')}" alt=Ferjusanz><h1>Propuesta para la Residencia San José</h1><p>Chinchón · A la atención de Irene González · 30 de diciembre de 2026</p></div>
<div class=pg><p>Hola, Irene:</p><p>Gracias por su interés. Le dejo los precios de lo que nos ha pedido para la cocina de la residencia, con sus cantidades. Somos una empresa familiar de Madrid que sirve a residencias, colegios y hostelería. Para cualquier cosa, hable conmigo directamente.</p><p class=f><big>Fernando Sanz</big></p>
<div class=d><div><big>Más de 60 años</big>de experiencia en el sector</div><div><big>3.ª generación</big>de la misma familia</div><div><big>Más de 200</big>productos para su cocina</div><div><big>Sin mínimo</big>de pedido y con reparto refrigerado</div></div>
<div class=g>${fotos.map(([f, n]) => `<div><img src="${foto(f)}" alt="">${n}</div>`).join('')}</div></div>${pie}</div>
<div class=hoja><div class=top style="padding-bottom:6mm"><h1 style="margin-top:0">Sus precios</h1><p>Residencia San José, Chinchón · 30 de diciembre de 2026</p></div>
<div class=pg>${tabla('Fruta', fruta)}${tabla('Verdura, patata y huevos', verdura)}
<div class=t><span>Total aproximado con estas cantidades, sin contar repollo (va al peso), sandía, fresas ni huevos</span><big>${e(min).replace(' €', '')} a ${e(max)}</big></div>
<p class=n>Precios sin IVA (4 %). Las fresas son las mejores que hay ahora; esperamos que bajen de precio en las próximas semanas y le avisaremos cuando haya oferta. ¿Necesita algo que no está en la lista? Pídamelo y le digo el precio.</p>
<p class=n>Ideas para su cocina: <a href="${W}/blog/postres-de-fruta-residencias-asada-compota-cocida/"><big>postres de fruta para residencias</big></a> y <a href="${W}/blog/fruta-para-residencias-de-mayores/"><big>fruta para residencias de mayores</big></a>, en las guías de nuestra web.</p></div>${pie}</div></html>`;
fs.writeFileSync(D + 'folleto.html', html.replace(/data:[^")]+/g, ''));
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });
await p.setContent(html); await p.evaluate(() => document.fonts.ready);
console.log(await p.$$eval('.hoja', h => h.map(x => [x.querySelector('.pg').getBoundingClientRect().bottom - x.getBoundingClientRect().top, x.querySelector('.pie').offsetTop])));
await p.pdf({ path: D + 'Ferjusanz - Propuesta Residencia San Jose.pdf', format: 'A4', printBackground: true });
let k = 0; for (const h of await p.$$('.hoja')) await h.screenshot({ path: `${D}Ferjusanz - Propuesta Residencia San Jose - ${++k}.jpg`, type: 'jpeg', quality: 88 });
await b.close();
