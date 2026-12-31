// Dossier (PDF) y resumen (JPG) para Habituals, 31/12/2026. Uso: node docs/hosteleria/habituals/hacer.mjs
// Condiciones dichas por Tito el 31/12/2026: sin cobrar reparto, primeros pedidos al contado y luego semanal, género malo se repone o se abona.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const aqui = fileURLToPath(new URL('.', import.meta.url)), raiz = aqui + '../../../';
const b64 = (p, t) => `data:${t};base64,${readFileSync(raiz + p).toString('base64')}`;
const foto = (n) => b64('web/fotos/2026/' + n + '.jpg', 'image/jpeg');
const f = (n) => b64('web/public/fuentes/' + n, 'font/woff2');
const logo = b64('marca/logo/logo-principal-fondo-oscuro.png', 'image/png');
const WEB = 'https://www.ferjusanz-frutas-verduras.es';

const preguntas = [
  ['Zonas de reparto', 'Madrid y Segovia, en camiones y furgonetas refrigerados.'],
  ['Días de reparto', 'De lunes a sábado. Las semanas con festivos puede cambiar algún día y os avisamos.'],
  ['Hora límite para pedir', 'Hasta la tarde anterior a la entrega.'],
  ['Pedido mínimo', 'No hay. Pedís lo que necesitáis.'],
  ['Coste de envío', 'No cobramos el reparto.'],
  ['Cambios de precio', 'La fruta y la verdura se mueven con el mercado. Si cambia el precio de algo, os lo decimos antes de servirlo.'],
  ['Producto en mal estado', 'Nos mandáis una foto el mismo día. Os llevamos otro en el siguiente reparto o no os lo cobramos.'],
  ['Forma y plazo de pago', 'Los primeros pedidos, al contado. Después, si os viene mejor, pasamos a pago semanal.'],
];
const carta = [
  ['Aguacate', 'Avo Energy', '12/novedad-2026-12-11-aguacate-verde-y-aguacate-maduro'],
  ['Tomate cherry', 'Pesto Power', '11/novedad-2026-11-21-tomate-cherry-de-colores'],
  ['Champiñón', 'Pesto Power', '12/novedad-2026-12-25-champinon-blanco-cerrado'],
  ['Calabaza', 'Crema de calabaza', '11/novedad-2026-11-21-calabaza'],
  ['Calabacín', 'Crema de calabacín y espinacas', '11/novedad-2026-11-17-calabacin-v2'],
  ['Piña', 'Green Detox', '12/novedad-2026-12-25-pina-de-costa-rica'],
  ['Limón', 'Green Detox y Jamu Turmeric', '11/novedad-2026-11-24-limon-v3'],
  ['Fresas', 'Glow & Go', '11/novedad-2026-11-17-fresas-v2'],
  ['Arándanos', 'Glow & Go', '12/novedad-2026-12-29-arandanos-a-granel-y-en-tarrina'],
];
const pasos = [
  ['Nos contáis qué usáis', 'Por WhatsApp o por correo. Vale una lista, una foto de un albarán o vuestro último pedido.'],
  ['Os preparo vuestro listado', 'Con precio, formato y calibre de cada producto, y con alternativas si algo está caro esa semana.'],
  ['Primer pedido', 'Lo hacéis hasta la tarde anterior y os lo llevamos.'],
];
const necesito = ['Los productos que más gastáis y cuánto a la semana', 'Lo que gastáis más o menos al mes en fruta y verdura', 'Dirección de entrega, y si hay más de una cocina', 'Días y horas en que os viene bien recibir', 'Punto del aguacate y calibre de la fruta', 'Si el catering se pide aparte'];

const css = `<meta charset="utf-8"><style>
@font-face{font-family:BC;font-weight:700;src:url(${f('barlow-condensed-latin-700-normal.woff2')})}
@font-face{font-family:B;font-weight:400;src:url(${f('barlow-latin-400-normal.woff2')})}
@font-face{font-family:B;font-weight:600;src:url(${f('barlow-latin-600-normal.woff2')})}
@page{size:210mm 297mm;margin:0}
*{box-sizing:border-box;margin:0;padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:B,sans-serif;color:#1b2420;font-size:11.5pt;line-height:1.42}
h1,h2,h3,.bc{font-family:BC,sans-serif;font-weight:700;line-height:1.05}
.p{width:210mm;height:297mm;position:relative;overflow:hidden;page-break-after:always;background:#fbf8f1;padding:17mm 17mm 20mm}
h2{font-size:31pt;color:#12402c}.lead{font-size:12.5pt;color:#4a564f;margin-top:2.5mm;max-width:160mm}
.pie{position:absolute;left:17mm;right:17mm;bottom:9mm;border-top:.3mm solid #cfd6cb;padding-top:2.5mm;font-size:9pt;color:#4a564f;display:flex;justify-content:space-between}
a{color:#12402c;font-weight:600}
.foto{background-size:cover;background-repeat:no-repeat;background-position:center}
.nar{background:#f28c1e;border-radius:3mm;padding:6.5mm 7mm;color:#1e1204}
</style>`;
const pie = `<div class="pie"><b>Fernando Sanz · 609 567 354</b><span>ferjusanzfacturas@gmail.com</span><a href="${WEB}/">www.ferjusanz-frutas-verduras.es</a></div>`;
const doc = `<!doctype html><html lang="es"><head><title>Ferjusanz para Habituals</title>${css}</head><body>
<div class="p" style="background:#0e2a1e;color:#fff">
  <div class="foto" style="position:absolute;inset:0 0 118mm;border-bottom:2mm solid #0e2a1e;background-origin:border-box;background-image:linear-gradient(rgb(14 42 30/.55),transparent 28%,transparent 66%,#0e2a1e 94%),url(${foto('11/novedad-2026-11-21-tomate-cherry-de-colores')})"></div>
  <img src="${logo}" style="position:absolute;top:13mm;left:17mm;height:19mm;filter:drop-shadow(0 0 3mm rgb(0 0 0/.7))">
  <div style="position:absolute;left:17mm;right:17mm;top:177mm">
    <h1 style="font-size:50pt">Fruta y verdura<br><span style="color:#f9a63f">para Habituals</span></h1>
    <p style="font-size:14.5pt;margin-top:6mm;color:#d9e4dc;max-width:150mm">Cómo trabajamos, qué os podemos llevar y quién os va a atender.</p>
  </div>
  <div style="position:absolute;left:17mm;right:17mm;bottom:17mm;border-top:.4mm solid #f28c1e;padding-top:5mm;display:flex;justify-content:space-between;align-items:end">
    <div><p class="bc" style="font-size:20pt">Fernando Sanz · 609 567 354</p><p style="color:#d9e4dc">Vuestro interlocutor directo</p></div>
    <p style="text-align:right;color:#d9e4dc;font-size:10.5pt">Empresa familiar de Madrid<br>Tercera generación, más de 60 años en el sector</p>
  </div>
</div>
<div class="p">
  <h2>Lo que nos preguntabais</h2>
  <p class="lead">Respuestas cortas, para que podáis comparar.</p>
  <div style="margin-top:7mm">${preguntas.map(([q, r]) => `<div style="display:grid;grid-template-columns:56mm 1fr;gap:6mm;padding:3.9mm 0;border-top:.3mm solid #cfd6cb"><h3 style="font-size:15pt;color:#12402c">${q}</h3><p>${r}</p></div>`).join('')}</div>
  <div class="nar" style="margin-top:6mm;display:grid;grid-template-columns:1fr 1fr;gap:8mm">
    <div><h3 style="font-size:16pt">Pagáis los kilos que pedís</h3><p style="margin-top:1.5mm">Si pedís 6 kilos y al pesar sale algo más, os cobramos 6.</p></div>
    <div><h3 style="font-size:16pt">Pedís como os venga bien</h3><p style="margin-top:1.5mm">Por WhatsApp, por teléfono o por correo.</p></div>
  </div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:5mm;margin-top:6mm">${['11/novedad-2026-11-15-nuestras-furgonetas-listas-a-primera-hor', '11/furgoneta-acueducto-segovia'].map((x) => `<div class="foto" style="height:44mm;border-radius:3mm;background-image:url(${foto(x)})"></div>`).join('')}</div>
  ${pie}
</div>
<div class="p">
  <h2>Hemos mirado vuestra carta</h2>
  <p class="lead">Las fotos son de género nuestro. Debajo va el plato o el smoothie vuestro donde lo hemos visto.</p>
  <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4.5mm;margin-top:6mm">${carta.map(([n, d, x]) => `<div style="background:#fff;border-radius:2.5mm;overflow:hidden"><div class="foto" style="height:41mm;background-image:url(${foto(x)})"></div><div style="padding:2.4mm 3.5mm 3mm"><h3 style="font-size:14.5pt;color:#12402c">${n}</h3><p style="font-size:9.8pt;color:#4a564f;line-height:1.25">${d}</p></div></div>`).join('')}</div>
  <p style="margin-top:5.5mm"><b>También tenemos</b> plátano, kiwi, manzana, frambuesa, mora, espinaca baby, brotes, boniato, zanahoria, apio, cebolla, jengibre, cilantro, perejil, garbanzos y huevos. En total, más de 200 productos.</p>
  <p style="margin-top:2.5mm">Para verlos: <a href="${WEB}/productos/">productos</a> · <a href="${WEB}/novedades/">fotos del día a día</a> · <a href="${WEB}/blog/aguacate-para-restaurantes-madrid/">guía del aguacate para hostelería</a></p>
  ${pie}
</div>
<div class="p">
  <h2>Habláis siempre conmigo</h2>
  <div style="display:grid;grid-template-columns:1fr 62mm;gap:8mm;margin-top:5mm">
    <div><p>Soy Fernando Sanz y voy a ser vuestro interlocutor directo. Para un pedido, una duda o un problema me llamáis a mí, al 609 567 354.</p>
    <p style="margin-top:3mm">Cada semana os diré qué género viene mejor, qué está bien de precio y qué ofertas tenemos. Si algo que usáis se pone caro, os lo aviso y os propongo otra cosa que os sirva para el mismo plato.</p>
    <p style="margin-top:3mm">Queremos trabajar con vosotros muchos años. Si a vosotros os salen bien las cuentas y vuestros clientes comen bien, a nosotros también nos va bien.</p></div>
    <div class="foto" style="border-radius:3mm;background-image:url(${foto('11/novedad-2026-11-26-nuestro-camion-refrigerado')})"></div>
  </div>
  <h2 style="font-size:23pt;margin-top:10mm">Cómo empezamos</h2>
  <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:5mm;margin-top:4mm">${pasos.map(([t, d], i) => `<div style="background:#fff;border-radius:2.5mm;padding:4.5mm"><p class="bc" style="font-size:24pt;color:#d9730a">${i + 1}</p><h3 style="font-size:14.5pt;color:#12402c;margin-top:1mm">${t}</h3><p style="font-size:10.3pt;margin-top:1.5mm;line-height:1.35">${d}</p></div>`).join('')}</div>
  <div class="nar" style="margin-top:9mm"><h3 style="font-size:19pt">Para haceros el listado necesito</h3>
    <ul style="margin:3mm 0 0 5mm;columns:2;column-gap:10mm">${necesito.map((x) => `<li style="break-inside:avoid;margin-bottom:1.6mm">${x}</li>`).join('')}</ul></div>
  ${pie}
</div></body></html>`;

// Resumen para WhatsApp: 1080 x 1350
const [zona, dias, hora, min, envio, precio, mal, pago] = preguntas;
const res = [['Reparto', 'Madrid y Segovia, de lunes a sábado, en vehículos refrigerados'], ['Pedidos', 'Hasta la tarde anterior, sin pedido mínimo'], ['Envío', 'No cobramos el reparto'], ['Precios', 'Si cambia alguno, os lo decimos antes de servirlo'], ['Si algo llega mal', 'Foto el mismo día: os llevamos otro o no os lo cobramos'], ['Pago', 'Primeros pedidos al contado; después, semanal si os viene mejor']];
const jpg = `<!doctype html><html lang="es"><head>${css}</head><body><div style="width:1080px;height:1350px;background:#0e2a1e;color:#fff;position:relative;overflow:hidden">
  <div style="display:grid;grid-template-columns:repeat(4,1fr);height:300px">${[0, 1, 7, 8].map((i) => `<div class="foto" style="background-image:url(${foto(carta[i][2])})"></div>`).join('')}</div>
  <div style="padding:38px 60px 0"><div style="display:flex;justify-content:space-between;align-items:center"><h1 style="font-size:80px">Cómo trabajamos</h1><img src="${logo}" style="height:104px"></div>
  <div style="margin-top:22px">${res.map(([q, r]) => `<div style="display:grid;grid-template-columns:260px 1fr;gap:24px;padding:22px 0;border-top:2px solid #2c4f3f;align-items:baseline"><h3 style="font-size:39px;color:#f9a63f">${q}</h3><p style="font-size:32px;line-height:1.25">${r}</p></div>`).join('')}</div></div>
  <div style="position:absolute;left:0;right:0;bottom:0;background:#f28c1e;color:#1e1204;padding:28px 60px;display:flex;justify-content:space-between;align-items:center"><div><p class="bc" style="font-size:52px">Fernando Sanz · 609 567 354</p><p style="font-size:27px;margin-top:4px">Vuestro interlocutor directo, por WhatsApp o por teléfono</p></div></div>
</div></body></html>`;

const nav = await chromium.launch();
const p = await nav.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 2 });
await p.setContent(jpg, { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: aqui + 'Ferjusanz-Habituals-resumen.jpg', type: 'jpeg', quality: 86 });
await p.setContent(doc, { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready);
const mal2 = await p.evaluate(() => [...document.querySelectorAll('.p')].filter((x) => { const t = x.querySelector('.pie')?.getBoundingClientRect().top; return t && [...x.children].some((c) => !c.classList.contains('pie') && c.getBoundingClientRect().bottom > t); }).length);
console.assert(mal2 === 0, 'texto encima del pie en ' + mal2 + ' páginas');
await p.pdf({ path: aqui + 'Ferjusanz-Habituals.pdf', preferCSSPageSize: true, printBackground: true });
await nav.close();
if (process.argv[2]) writeFileSync(process.argv[2], (doc + jpg).replace(/<style>[\s\S]*?<\/style>/g, '').replace(/url\(data:[^)]*\)|data:[^"]*/g, ''));
