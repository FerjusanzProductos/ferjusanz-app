// Propuesta de fruta para las meriendas de los colegios de Miguel del Peral (Tito, 29/12/2026).
// Saca propuesta.html (para el revisor) y Ferjusanz-propuesta-fruta-colegios.pdf. Nada inventado; sin nombrar el mercado.
import fs from 'fs'; import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const D = '/home/user/ferjusanz-app/docs/colegios/jcmadrid/', W = '/home/user/ferjusanz-app/web/fotos/2026/';
const img = f => 'data:image/' + (f.endsWith('png') ? 'png' : 'jpeg') + ';base64,' + fs.readFileSync(f).toString('base64');
const foto = (f, pie) => `<figure class=f><img src="${img(W + f)}"><figcaption>${pie}</figcaption></figure>`;

const C = 13, S = 22;
const fr = [ // [fruta, kg por colegio y semana, paga ahora, precio Ferjusanz]
  ['Mandarina', 6.085, 2.15, 1.85], ['Plátano', 6.592, 1.55, 1.40], ['Naranja', 12, 1.45, 1.25]];
const e = n => n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const ahora = fr.reduce((s, [, kg, a]) => s + kg * a * C, 0), fj = fr.reduce((s, [, kg, , p]) => s + kg * p * C, 0);
console.assert(Math.round(ahora) === 529 && Math.round(fj) === 461, 'cuentas');

const css = `@page{size:A4;margin:12mm}body{font:11.5px/1.45 Arial,sans-serif;color:#222;margin:0}
h1{font-size:24px;color:#1f5f2e;margin:0}h2{font-size:15px;color:#1f5f2e;margin:14px 0 6px;border-bottom:2px solid #e8742b;padding-bottom:3px}
.sub{color:#555;margin:2px 0 10px}table{border-collapse:collapse;width:100%}th,td{padding:5px 7px;border-bottom:1px solid #e6e0d8;text-align:left}
th{background:#f4efe8;font-size:11px}td.n,th.n{text-align:right}.tot td{font-weight:bold;background:#eef6ee}
.fotos{display:flex;gap:8px}.f{margin:0;flex:1}.f img{width:100%;height:120px;object-fit:cover;border-radius:7px}.f figcaption{font-size:9.5px;color:#666;text-align:center}
.caja{background:#fdf1e7;border-radius:8px;padding:8px 12px}ul{margin:4px 0;padding-left:18px}li{margin:2px 0}
.grafica{display:block;margin:0 auto;width:72%;border:1px solid #eee;border-radius:8px}.temp td:first-child{font-weight:bold;width:95px;color:#1f5f2e}
.firma{margin-top:12px;padding:10px 14px;background:#1f5f2e;color:#fff;border-radius:8px;font-size:12.5px}.firma b{font-size:15px}
.salto{page-break-before:always}.nota{font-size:9px;color:#777}`;

const html = `<!doctype html><meta charset=utf-8><style>${css}</style>
<h1>Fruta para las meriendas de sus colegios</h1>
<p class=sub>Propuesta para Miguel del Peral · Ferjusanz Productos Hortofrutícolas · 29/12/2026</p>
<div class=fotos>${foto('12/novedad-2026-12-25-mandarinas-en-caja.jpg', 'Mandarinas')}${foto('11/novedad-2026-11-24-platano-listo-para-el-comedor-escolar.jpg', 'Plátano')}${foto('11/novedad-2026-11-17-naranja-mesa-v2.jpg', 'Naranja de mesa')}</div>
<h2>Precios</h2>
<table><tr><th>Fruta</th><th class=n>Precio</th></tr>
<tr><td>Mandarina</td><td class=n>1,85 €/kg</td></tr><tr><td>Plátano</td><td class=n>1,40 €/kg</td></tr>
<tr><td>Naranja</td><td class=n>1,25 €/kg</td></tr><tr><td>Manzana golden calibre 24</td><td class=n>1,30 €/kg</td></tr>
<tr><td>Pera conferencia calibre 24</td><td class=n>1,85 €/kg</td></tr>
<tr><td>Fruta de temporada (ver página 2)</td><td class=n>según la semana</td></tr></table>
<h2>Lo que se ahorra con sus mismas cantidades (13 colegios)</h2>
<table><tr><th>Fruta</th><th class=n>kg por colegio y semana</th><th class=n>Ahora</th><th class=n>Con Ferjusanz</th></tr>
${fr.map(([n, kg, a, p]) => `<tr><td>${n}</td><td class=n>${kg.toLocaleString('es-ES')}</td><td class=n>${e(kg * a * C)}</td><td class=n>${e(kg * p * C)}</td></tr>`).join('')}
<tr class=tot><td>Total a la semana</td><td></td><td class=n>${e(ahora)}</td><td class=n>${e(fj)}</td></tr></table>
<p><b>Unos ${Math.round(ahora - fj)} € menos cada semana y unos ${'1.490'} € hasta final de curso.</b></p>
<img class=grafica src="${img(D + 'grafica-ahorro.png')}">
<p class=nota>Cuentas con el pedido semanal que nos pasó y unas ${S} semanas de clase. 13 colegios, porque 3 están en reformas.</p>

<div class=salto></div>
<h2>Fruta de temporada</h2>
<p>Además de estas frutas, tenemos un artículo de <b>fruta de temporada</b>: lo que esté mejor en cada época, para que los niños vayan probando de todo. Esto es lo que suele haber:</p>
<table class=temp>
<tr><td>Enero y febrero</td><td>Mandarina, naranja, manzana, pera y kiwi.</td></tr>
<tr><td>Marzo y abril</td><td>Naranja, manzana, pera y las primeras fresas.</td></tr>
<tr><td>Mayo</td><td>Fresa, níspero y las primeras cerezas y albaricoques.</td></tr>
<tr><td>Junio</td><td>Cereza, albaricoque, melocotón, paraguayo, nectarina, sandía y melón.</td></tr>
<tr><td>Todo el año</td><td>Plátano.</td></tr></table>
<div class=fotos style="margin-top:8px">${foto('11/novedad-2026-11-17-manzana-golden-v2.jpg', 'Manzana golden')}${foto('11/novedad-2026-11-17-pera-conferencia-v2.jpg', 'Pera conferencia')}${foto('11/novedad-2026-11-17-fresas-v2.jpg', 'Fresas')}</div>
<h2>Cómo lo haríamos</h2>
<div class=caja><ul>
<li><b>Una caja por colegio</b>, con su nombre y su albarán, con la fruta de la semana.</li>
<li><b>Sin pedido mínimo y sin cobrar el reparto.</b> Se lo llevamos a cada colegio.</li>
<li>Entrega por la mañana, antes de la una y media.</li>
<li><b>Calibre 24</b> en manzana y pera: tamaño bueno para niños.</li>
<li>Una factura al mes con los albaranes de todos los colegios.</li>
<li>Empezamos la semana del 11 de enero.</li></ul></div>
<h2>Recomendaciones</h2>
<p>El plátano lo llevamos algo verde, para que esté en su punto el último día de fruta de la semana. La mandarina y la naranja aguantan mejor en un sitio fresco, y el plátano, fuera de la nevera. Para no repetir, se puede ir alternando la naranja con manzana o pera.</p>
<div class=firma><b>Fernando Sanz</b> · su persona de contacto para todo<br>609 567 354 · ferjusanzfacturas@gmail.com · www.ferjusanz-frutas-verduras.es<br>
Ferjusanz Productos Hortofrutícolas · empresa familiar de Madrid, tercera generación, más de 60 años en el sector</div>`;

fs.writeFileSync(D + 'propuesta.html', html);
const b = await chromium.launch(); const p = await b.newPage(); await p.setContent(html, { waitUntil: 'load' });
await p.pdf({ path: D + 'Ferjusanz-propuesta-fruta-colegios.pdf', format: 'A4', printBackground: true });
await p.setViewportSize({ width: 800, height: 1100 }); await p.screenshot({ path: '/tmp/claude-0/s/222162082774/scratchpad/miguel/vista.png', fullPage: true });
await b.close(); console.log('ok', e(ahora), e(fj));
