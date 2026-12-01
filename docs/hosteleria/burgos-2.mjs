// Bar Burgos (Emilio) · versión 2 — Tito, 01/12/2026: «actualízalo, similar a lo de Mala Flama, siempre tirando por lo más bajo
// respecto a lo que tenía, relacionado con la web, JPG y folleto, y PDF para enviar; él compraba en Mercamadrid».
// Uso: node docs/hosteleria/burgos-2.mjs <carpeta de salida>
//   → Ferjusanz-Burgos-folleto.jpg (ahorro, colores de la web), Ferjusanz_Lista_precios_Bar_Burgos-1/-2.jpg (formato Mala Flama)
//     y Ferjusanz-Burgos-2.pdf (las 3 hojas juntas), más sql-lista.json para dejar la lista en la app.
// Precio de cada producto = el MÁS BAJO entre la lista de Burgos (26/11), la de Mala Flama (28/11) y la de Diana (30/11).
import fs from 'fs'; import { execSync } from 'child_process'; import { createRequire } from 'module';
const { chromium } = createRequire('/home/user/ferjusanz-app/')('playwright');
const D = process.argv[2] || '.', F = '/home/user/ferjusanz-app/web/fotos/', W = 'https://www.ferjusanz-frutas-verduras.es', TEL = '609 567 354';
const e = n => n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const e0 = n => Math.round(n).toLocaleString('es-ES', { useGrouping: 'always' }) + ' €';

// [sección, producto, unidad, [Burgos, Mala Flama, Diana] (null = no estaba), nota]
const P = [
  ['Patatas y cebollas', 'Patata especial freír', 'kg', [0.52, 0.60, null]], ['', 'Patata agria', 'kg', [null, 0.65, 0.66]],
  ['', 'Patata pelada', 'kg', [null, 1.30, 1.40]], ['', 'Patata pelada corte casero', 'kg', [null, 1.40, 1.50]], ['', 'Patata pelada bastón', 'kg', [null, 1.40, 1.50]],
  ['', 'Cebolla gorda', 'kg', [0.55, 0.70, 0.65]], ['', 'Cebolla morada', 'kg', [null, 1.60, 1.60]], ['', 'Cebolleta', 'manojo', [null, 2.50, 2.50]],
  ['Tomates', 'Tomate ensalada', 'kg', [null, 1.40, 1.40]], ['', 'Tomate pera', 'kg', [1.25, 1.20, 1.15]], ['', 'Tomate en rama', 'kg', [1.70, 1.70, 1.90]],
  ['', 'Tomate RAF', 'kg', [2.00, null, null]], ['', 'Tomate rosa', 'kg', [null, 3.90, 4.00]], ['', 'Tomate cherry pera', 'kg', [null, null, 3.40]],
  ['Verduras', 'Pimiento rojo extra para asar', 'kg', [2.15, 2.25, 2.35]], ['', 'Pimiento verde extra para asar', 'kg', [null, null, 2.20]],
  ['', 'Pimiento rojo para cortar', 'kg', [1.35, 1.90, 1.50]], ['', 'Pimiento verde para cortar', 'kg', [1.25, null, 1.40]],
  ['', 'Pimiento verde italiano', 'kg', [2.05, 1.95, null]], ['', 'Pimiento de Padrón', 'kg', [1.75, 2.20, 1.90]],
  ['', 'Berenjena', 'kg', [null, 1.00, 1.00]], ['', 'Calabacín', 'kg', [null, 1.50, 1.60]], ['', 'Calabaza', 'kg', [null, 1.00, 1.00]],
  ['', 'Zanahoria', 'kg', [0.80, 0.90, 0.90]], ['', 'Puerro', 'kg', [null, 1.50, 1.60]], ['', 'Repollo', 'kg', [null, 1.00, 1.15]],
  ['', 'Apio', 'kg', [null, 1.05, 1.15]], ['', 'Pepino', 'kg', [null, 1.55, 1.65]], ['', 'Acelgas', 'manojo', [null, 1.30, 1.30]],
  ['', 'Champiñón (gordo)', 'kg', [null, 3.10, 3.20]], ['', 'Seta de primera', 'kg', [null, 4.55, 4.60]], ['', 'Alcachofa', 'kg', [null, 4.60, 4.60]],
  ['', 'Jengibre', 'kg', [null, 3.00, 2.90]], ['', 'Yuca', 'kg', [null, 2.70, 2.80]], ['', 'Ajo extra', 'kg', [null, 3.20, 3.30]],
  ['', 'Ajo pelado de primera', 'kg', [null, 4.50, 3.70]],
  ['Lechugas y hierbas', 'Lechuga iceberg', 'pieza', [0.95, 0.95, 0.95]], ['', 'Cogollo (bandeja de 3)', 'bandeja', [null, 1.40, 1.40]],
  ['', 'Lechuga romana (bandeja de 2)', 'bandeja', [null, 1.75, 1.75]], ['', 'Rúcula', 'bandeja', [null, 1.75, 1.75]],
  ['', 'Mézclum 500 g', 'bolsa', [null, 2.40, 2.40]], ['', 'Cilantro', 'manojo', [null, 1.50, 1.50]], ['', 'Cebollino', 'manojo', [null, 1.80, 1.80]],
  ['', 'Perejil', 'manojo', [null, 0, 0], 'De regalo'],
  ['Fruta', 'Limón nuevo', 'kg', [null, 1.40, 1.40]], ['', 'Limas (caja de 4,3 kg aprox.)', 'caja', [null, 17.29, 17.29]],
  ['', 'Naranja de zumo', 'kg', [0.90, 1.00, 1.10]], ['', 'Clementina', 'kg', [null, null, 1.90]],
  ['', 'Manzana Golden calibre 24', 'kg', [null, 1.00, 1.10], null, 'Ideal para postre'], ['', 'Pera conferencia calibre 24', 'kg', [null, 2.45, 2.55]],
  ['', 'Bananas', 'kg', [null, 1.40, 1.50]], ['', 'Plátano macho', 'kg', [null, 2.30, 2.40]], ['', 'Piña', 'kg', [null, 1.80, 1.90]],
  ['', 'Melón Brasil', 'kg', [null, 1.80, 1.90]], ['', 'Aguacate Hass (caja de 4 kg aprox.)', 'caja', [null, 19.20, 19.20]],
  ['Otros', 'Huevos L', 'docena', [null, 2.35, 2.35]],
].map(([s, n, u, v, txt, sub]) => ({ s, n, u, p: Math.min(...v.filter(x => x != null)), antes: v[0], txt, sub }));
const pr = n => P.find(x => x.n === n).p;
// self-check: nunca más caro que lo que ya tenía Emilio, y siempre el mínimo de las tres listas
console.assert(P.every(x => x.antes == null || x.p <= x.antes), 'Burgos nunca sube');
console.assert(pr('Tomate pera') === 1.15 && pr('Pimiento verde italiano') === 1.95 && pr('Patata especial freír') === 0.52, 'mínimos');

// ---- Ahorro de no ir él a Mercamadrid (mismos supuestos de la hoja del 26/11, a la vista) ----
const SAC = 8, KG = SAC * 25, PAT = pr('Patata especial freír');
const S = { viajes: 2, km: 36, eurKm: 0.26, horas: 1.5, eurHora: 15, patataAlli: 0.58 };
const coche = S.viajes * S.km * S.eurKm, tiempo = S.viajes * S.horas * S.eurHora, patAlli = KG * S.patataAlli, patNos = KG * PAT;
const sem = patAlli + coche + tiempo - patNos, mes = sem * 52 / 12;
console.assert(sem > 0, 'ahorro');
const bajan = P.filter(x => x.antes != null && x.p < x.antes);

const tmp = fs.mkdtempSync('/tmp/claude-0/burgos2-');
const img = (f, l = 640) => { const o = `${tmp}/${f.replace(/\W/g, '_')}.jpg`;
  execSync(`python3 -c "from PIL import Image;i=Image.open('${F}${f}').convert('RGB');i.thumbnail((${l},${l}));i.save('${o}',quality=82)"`);
  return 'data:image/jpeg;base64,' + fs.readFileSync(o).toString('base64'); };
const FOTO = [['Patata especial freír', 'catalogo/01-patata-en-saco.jpg'], ['Tomate RAF', '2026/11/novedad-2026-11-17-tomate-raf-v2.jpg'],
  ['Tomate en rama', '2026/11/novedad-2026-11-26-tomate-en-rama.jpg'], ['Pimiento rojo extra para asar', '2026/11/novedad-2026-11-26-pimiento-rojo-grande-v2.jpg'],
  ['Pimiento verde italiano', '2026/11/novedad-2026-11-26-pimiento-verde-italiano.jpg'], ['Naranja de zumo', '2026/11/novedad-2026-11-17-naranja-zumo-v2.jpg']];
const camion = img('2026/11/novedad-2026-11-26-nuestro-camion-refrigerado.jpg', 900);

// ---------- Hoja 1: folleto, con los colores de la web (azul noche y naranja) ----------
const C = { papel: '#070b1a', papel2: '#0f1630', linea: '#26304f', tinta: '#eef1f8', tinta2: '#a9b2ca', nar: '#ff8a3d', sol: '#ffd36b' };
const barra = (n, v, max, col) => `<div class=br><span>${n}</span><i style="width:${(v / max * 78).toFixed(1)}%;background:${col}"></i><b>${e0(v)}</b></div>`;
const tu = patAlli + coche + tiempo;
const folleto = `<div class='h fo'>
<div class=hero style="background-image:linear-gradient(180deg,rgba(7,11,26,.35),${C.papel} 96%),url(${camion})">
<div class=logo>FERJUSANZ</div><div class=lema>Mercamadrid · más de seis décadas · reparto en camión refrigerado</div>
<h1>Emilio, deja de madrugar<br>para ir a Mercamadrid.</h1>
<p class=sub>Bar Burgos · Hortaleza · Te lo llevamos al bar, al precio más bajo que te hemos dado.</p></div>
<div class=pg2>
<div class=kp>${[[e0(sem), 'a la semana'], [e0(mes), 'al mes'], [e0(sem * 52), 'al año'], [`${String(S.viajes * S.horas).replace('.', ',')} h`, 'libres cada semana']].map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('')}</div>
<h2>Una semana con tus ${SAC} sacos de patata</h2>
${barra('Vas tú', tu, tu, `linear-gradient(90deg,${C.tinta2} ${patAlli / tu * 100}%,#6b7593 ${patAlli / tu * 100}% ${(patAlli + coche) / tu * 100}%,#c45a3a 0)`)}
${barra('Con Ferjusanz', patNos, tu, `linear-gradient(90deg,${C.nar},${C.sol})`)}
<p class=ley>Vas tú: patata a ${e(S.patataAlli)}/kg por sacos sueltos + ${S.viajes * S.km} km de coche + ${String(S.viajes * S.horas).replace('.', ',')} h tuyas. Con nosotros: patata especial freír a ${e(PAT)}/kg en la puerta.</p>
<h2>Tus precios de esta semana</h2>
<div class=fot>${FOTO.map(([n, f]) => `<div><img src="${img(f)}"><span>${n}</span><b>${e(pr(n))} <small>/ ${P.find(x => x.n === n).u}</small></b></div>`).join('')}</div>
<div class=baja><b>Te bajamos:</b> ${bajan.map(x => `${x.n.toLowerCase()} de ${e(x.antes)} a <b>${e(x.p)}</b>`).join(' · ')}. Y la lista completa, con ${P.length} productos, en las hojas siguientes.</div>
<div class=web><div><b>Ofertas y novedades cada semana en la web</b><br><span>${W.replace('https://', '')}</span></div><div class=tel>WhatsApp<br><b>${TEL}</b></div></div>
<p class=fi>Fernando Sanz · FERJUSANZ PRODUCTOS HORTOFRUTÍCOLAS S.L. · Sin pedido mínimo · Precios + 4 % de IVA, sujetos a mercado. Cuenta por lo bajo: ${S.viajes} viajes a la semana, ${S.km} km ida y vuelta por la M-40 a ${e(S.eurKm)}/km y tu hora a ${e0(S.eurHora)}.</p>
</div></div>`;

// ---------- Hojas 2-3: lista igual que la de Mala Flama ----------
let filas = '', sec = '';
for (const x of P) { if (x.s) sec = x.s, filas += `<tr class=sec><td colspan=3>${sec}</td></tr>`;
  filas += `<tr><td>${x.n}${x.sub ? ` <small>· ${x.sub}</small>` : ''}</td><td class=p>${x.txt || e(x.p)}</td><td class=u>/ ${x.u}</td></tr>`;
  if (x.n === 'Tomate cherry pera') filas += `<tr><td colspan=3 class=nt>Tenemos muchas más variedades de tomate: dime cuál buscas y te doy precio.</td></tr>`; }
const lista = `<div class=li><div class=lg>FERJUSANZ</div><div class=lm>Productos Hortofrutícolas · Mercamadrid · 3.ª generación</div>
<h1>Lista de precios · Bar Burgos</h1><div class=lm>Hostelería · diciembre 2026 · Precios por unidad indicada, IVA 4 % no incluido. Precios sujetos a mercado.</div>
<table>${filas}</table>
<p class=pi><b>Sin pedido mínimo · Te lo llevamos al bar, en Hortaleza, sin que tengas que ir a Mercamadrid</b><br>
Fernando Sanz · ${TEL} (llamada o WhatsApp) · ferjusanzfacturas@gmail.com · www.ferjusanz-frutas-verduras.es</p></div>`;

const css = `@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;font:13px/1.4 Arial,sans-serif}
.h{width:210mm;height:297mm;overflow:hidden;position:relative;page-break-after:always}
.fo{background:${C.papel};color:${C.tinta}}.hero{height:78mm;background-size:cover;background-position:center 60%;padding:9mm 13mm 0}
.logo{font-weight:bold;font-size:26px;letter-spacing:2px}.lema{color:${C.tinta2};font-size:12px}
.fo h1{font-size:34px;line-height:1.1;margin:13mm 0 2mm;letter-spacing:-.5px}.sub{color:${C.sol};font-size:15px;margin:0;font-weight:bold}
.pg2{padding:3mm 13mm}.kp{display:flex;gap:3mm}.kp div{flex:1;background:${C.papel2};border:1px solid ${C.linea};border-radius:4mm;padding:3mm;text-align:center}
.kp b{display:block;font-size:26px;color:${C.nar}}.kp span{color:${C.tinta2};font-size:12px}
.fo h2{font-size:17px;margin:5mm 0 2mm;color:${C.tinta}}.br{display:flex;align-items:center;gap:3mm;margin:2mm 0}.br span{flex:none;width:30mm;text-align:right;font-weight:bold}
.br i{height:9mm;border-radius:2mm;display:block}.br b{white-space:nowrap;font-size:18px;color:${C.sol}}.ley{color:${C.tinta2};font-size:11.5px;margin:1mm 0}
.fot{display:grid;grid-template-columns:repeat(3,1fr);gap:3mm}.fot div{background:${C.papel2};border:1px solid ${C.linea};border-radius:4mm;overflow:hidden}
.fot img{width:100%;height:25mm;object-fit:cover;display:block}.fot span{display:block;padding:1.5mm 3mm 0;font-size:12.5px}.fot b{display:block;padding:0 3mm 2mm;color:${C.nar};font-size:16px}.fot small{color:${C.tinta2};font-size:11px}
.baja{margin-top:4mm;background:${C.papel2};border-left:4px solid ${C.nar};border-radius:2mm;padding:3mm 4mm;font-size:12.5px}.baja b{color:${C.sol}}
.web{display:flex;justify-content:space-between;align-items:center;margin-top:4mm;background:linear-gradient(90deg,${C.nar},${C.sol});color:#1c0a02;border-radius:5mm;padding:4mm 6mm;font-size:14px}
.web span{font-size:18px;font-weight:bold}.tel{text-align:right}.tel b{font-size:20px}.fi{color:${C.tinta2};font-size:10.5px;margin-top:3mm}
.li{width:210mm;padding:14mm 13mm 10mm;color:#000;font-size:13.5px}.lg{color:#2e6b30;font-weight:bold;font-size:38px}.lm{color:#888;font-size:13.5px}
.li h1{font-size:23px;margin:6mm 0 0}table{width:100%;border-collapse:collapse;margin-top:5mm}td{padding:1.05mm 3mm;border-bottom:1px solid #e6e6e6}
td.p{text-align:right;white-space:nowrap;width:28mm}td.u{width:26mm;white-space:nowrap}small{color:#888}tr{page-break-inside:avoid}
tr.sec td{background:#2e6b30;color:#fff;font-weight:bold;border:0}td.nt{font-style:italic;color:#555;font-size:12px}
.pi{margin-top:6mm;font-size:13px}.pi b{color:#2e6b30;font-size:15px}`;

const b = await chromium.launch(); const p = await b.newPage({ deviceScaleFactor: 2 });
await p.setViewportSize({ width: 794, height: 1123 });
await p.setContent(`<!doctype html><meta charset=utf-8><style>${css}</style>${folleto}`);
await p.locator('.h').screenshot({ path: `${D}/Ferjusanz-Burgos-folleto.jpg`, type: 'jpeg', quality: 88 });
const pdfFolleto = await p.pdf({ format: 'A4', printBackground: true });
await p.setContent(`<!doctype html><meta charset=utf-8><style>${css}@page{margin:12mm 0}.li{padding-top:2mm}</style>${lista}`);
const pdfLista = await p.pdf({ format: 'A4', printBackground: true });
fs.writeFileSync(`${tmp}/a.pdf`, pdfFolleto); fs.writeFileSync(`${tmp}/b.pdf`, pdfLista);
await b.close();
execSync(`python3 -c "
from pypdf import PdfWriter
w=PdfWriter()
for f in ['${tmp}/a.pdf','${tmp}/b.pdf']: w.append(f)
w.write('${D}/Ferjusanz-Burgos-2.pdf')"`);
execSync(`pdftoppm -r 150 -jpeg -jpegopt quality=88 ${tmp}/b.pdf ${D}/Ferjusanz_Lista_precios_Bar_Burgos`);
console.log({ productos: P.length, bajan: bajan.map(x => `${x.n} ${x.antes}→${x.p}`), sem: +sem.toFixed(2), mes: +mes.toFixed(2) });

// ---------- La lista «Bar Burgos (Emilio)» de la app, puesta al día ----------
const L = s => "'" + String(s).replace(/'/g, "''") + "'", LISTA = 'Bar Burgos (Emilio)';
const items = P.map((x, i) => `(${L(x.n + (x.sub ? ' · ' + x.sub : ''))},${x.p},${L(x.u)},${x.txt ? L(x.txt) : 'null'},${i + 1})`).join(',');
fs.writeFileSync(`${D}/sql-lista.json`, JSON.stringify({ query: `update listas_precios set titulo='Lista de precios · Bar Burgos', subtitulo='Hostelería · diciembre 2026', pie='Precios por kg salvo indicación. IVA 4 % no incluido. Precios sujetos a mercado.' where nombre=${L(LISTA)};
delete from listas_precios_items where lista_id=(select id from listas_precios where nombre=${L(LISTA)});
insert into listas_precios_items (lista_id, nombre, precio, unidad, nota, orden, precio_fijo)
  select (select id from listas_precios where nombre=${L(LISTA)}), v.n, v.p, v.u, v.t, v.o, true from (values ${items}) v(n,p,u,t,o);
select count(*) from listas_precios_items i join listas_precios l on l.id=i.lista_id where l.nombre=${L(LISTA)};` }));
