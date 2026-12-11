// Catálogo + precios para Restaurante Trujillo (Berrocal, Villaverde; y Los Metales, Arganzuela). Uso: NODE_USE_ENV_PROXY=1 node docs/hosteleria/trujillo.mjs <carpeta de salida>
// Tito 11/12/2026: última compra + 0,20 €/kg (cajas: + 0,20 por kilo que traen; manojo/pieza/bandeja: + 0,20 la unidad).
// Fijos de Tito: agria 0,65 · patata normal 0,60 · pelada 1,45 · huevos 2,25 la docena. Fuera: compras de hace más de un mes y repetidos.
import fs from 'fs'; import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/ferjusanz-app/')('playwright');
const D = process.argv[2] || '.', W = 'https://www.ferjusanz-frutas-verduras.es', F = '/home/user/ferjusanz-app/web/fotos/2026/';
const sql = async q => { const r = await fetch('https://api.supabase.com/v1/projects/hvydnjaswdexttogsyen/database/query', { method: 'POST',
  headers: { Authorization: 'Bearer proxy-injected', 'Content-Type': 'application/json' }, body: JSON.stringify({ query: q }) });
  if (!r.ok) throw new Error('Supabase ' + r.status); return r.json(); };
const items = await sql(`select nombre, unidad, coste::float c, compra_fecha::text f,
  (select max(peso_estimado_kg) from formatos_producto x where x.producto_id = i.producto_id and x.formato = 'caja')::float kg
  from listas_precios_items i where lista_id = 'ba521bf5-2711-4ec3-baa1-df7936e9a3d3' and coste is not null and auto_aviso is null
  and compra_fecha > current_date - 30 order by nombre`);
const fuera = /^(Ajo pelado 1ª|Naranja zumo|Limón extra|Patata|Patatas|Huevos|Manzana \(caja|Melón piel)/;
const precio = i => +(i.c + (i.unidad === 'caja' ? 0.20 * i.kg : 0.20)).toFixed(2);
const lista = items.filter(i => !fuera.test(i.nombre) && (i.unidad !== 'caja' || i.kg)).map(i => [i.nombre.replace('Naranja calibre 5', 'Naranja de mesa (calibre 5)'), precio(i), i.unidad]);
console.assert(lista.length > 30 && lista.every(([, p]) => p > 0.2), 'lista de precios');
const fijos = [['Patata agria', 0.65, 'kg'], ['Patata normal', 0.60, 'kg'], ['Patata pelada (bastón, rodajas…)', 1.45, 'kg'], ['Huevos', 2.25, 'docena']];
const e = n => n.toFixed(2).replace('.', ',') + ' €';
const img = f => 'data:image/jpeg;base64,' + fs.readFileSync(F + f + '.jpg').toString('base64');
const peru = [['11/novedad-2026-11-17-cebolla-morada-v2', 'Cebolla morada'], ['11/novedad-2026-11-24-limon-v3', 'Limón y lima'],
  ['12/novedad-2026-12-11-aguacate-verde-y-aguacate-maduro', 'Aguacate a punto'], ['11/novedad-2026-11-26-pimiento-rojo-grande-v2', 'Pimiento rojo']];
const fotos = [['12/novedad-2026-12-11-patata-agria-en-saco', 'Patata agria', 'En saco'], ['12/novedad-2026-12-11-patata-pelada-en-rodajas-y-en-baston', 'Patata pelada', 'Bastón y rodajas'],
  ['11/huevos-ferjusanz', 'Huevos', 'Morenos, tamaño L'], ['12/novedad-2026-12-07-tomate-maduro-en-caja', 'Tomate', 'Maduro, en caja'],
  ['12/novedad-2026-12-11-setas-shiitake', 'Setas shiitake', 'Y setas de ostra'], ['11/novedad-2026-11-17-champinon-grande-v2', 'Champiñón', 'Gordo, para rellenar'],
  ['11/novedad-2026-11-26-pimiento-verde-italiano', 'Pimiento italiano', 'Para freír'], ['11/novedad-2026-11-17-alcachofas-v2', 'Alcachofas', 'De temporada'],
  ['12/novedad-2026-12-06-clementina-clemenules', 'Clementina', 'Clemenules'], ['11/novedad-2026-11-26-brocoli-v2', 'Brócoli', 'Fresco del día'],
  ['11/novedad-2026-11-21-alubia-blanca-y-alubia-pinta', 'Legumbres', 'Alubia blanca y pinta'], ['11/novedad-2026-11-26-nuestro-camion-refrigerado', 'Nuestro camión', 'Reparto refrigerado']];
const card = ([f, t, s]) => `<div class=c><img src="${img(f)}"><b>${t}</b>${s ? `<span>${s}</span>` : ''}</div>`;
const pie = `<div class=pie><b>Fernando Sanz</b> · FERJUSANZ PRODUCTOS HORTOFRUTÍCOLAS S.L. · Móvil 609 567 354 · Pedidos por WhatsApp 609 100 690 · <a href="${W}">www.ferjusanz-frutas-verduras.es</a></div>`;
const html = `<!doctype html><meta charset=utf-8><style>
@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;font:13px/1.45 Arial,sans-serif;color:#2a2320}a{color:inherit;text-decoration:none}
.hoja{height:297mm;overflow:hidden;position:relative;break-after:page}.pg{padding:6mm 13mm}p{margin:2mm 0}
.top{background:#7a1f1f;color:#fff;padding:11mm 13mm 8mm}.top h1{margin:0;font-size:34px;letter-spacing:2px}.top p{margin:2px 0 0;color:#f6dcc8}
.para{margin-top:5mm;font-size:18px;color:#f39a5c;font-weight:bold}
h2{font-size:18px;color:#7a1f1f;margin:5mm 0 2mm;border-bottom:2px solid #e8742b;padding-bottom:1mm}
.datos{display:grid;grid-template-columns:repeat(3,1fr);gap:3mm;margin:4mm 0}.datos div{background:#fff6ee;border:1.5px solid #e8742b;border-radius:3mm;padding:3mm;text-align:center}
.datos b{display:block;font-size:20px;color:#7a1f1f}.g{display:grid;grid-template-columns:repeat(4,1fr);gap:3mm}
.c{border:1px solid #eadfd6;border-radius:2.5mm;overflow:hidden}.c img{width:100%;aspect-ratio:1;object-fit:cover;display:block}.c b{display:block;padding:1.2mm 2mm 0;font-size:12px}.c span{display:block;padding:0 2mm 1.5mm;color:#777;font-size:10.5px}
.fij{display:grid;grid-template-columns:1fr 1fr;gap:2.5mm;margin:2mm 0}.fij div{background:#fff6ee;border:2px solid #e8742b;border-radius:3mm;padding:2.5mm 4mm}.fij b{font-size:15px;color:#7a1f1f}.fij span{float:right;font-size:19px;font-weight:bold;color:#7a1f1f}
.cols{column-count:2;column-gap:7mm}table{width:100%;border-collapse:collapse}td{padding:.7mm 2mm;border-bottom:1px solid #eee;font-size:12px}td.p{text-align:right;font-weight:bold;white-space:nowrap;color:#7a1f1f}
.btn{display:inline-block;background:#e8742b;color:#fff;font-weight:bold;padding:2.5mm 5mm;border-radius:20px;margin:2mm 2mm 0 0}.nota{font-size:11px;color:#666}
.pie{position:absolute;bottom:8mm;left:13mm;right:13mm;padding-top:2.5mm;border-top:2px solid #e8742b;font-size:11px;color:#555}</style>
<div class=hoja><div class=top><h1>FERJUSANZ</h1><p>Patatas, frutas, verduras, huevos, setas, champiñones y legumbres · Madrid</p>
<div class=para>Para Restaurante Trujillo · Berrocal y Los Metales · diciembre de 2026</div></div><div class=pg>
<p>Hola:</p>
<p>Soy Fernando Sanz, de Ferjusanz. Somos una empresa familiar de frutas y verduras para hostelería, como vosotros una familia, y repartimos en Madrid y alrededores. Os dejo nuestro catálogo con fotos de nuestro propio género y una lista de precios pensada para vuestras dos casas.</p>
<div class=datos><div><b>+60 años</b>de experiencia en el sector</div><div><b>3.ª generación</b>empresa familiar</div><div><b>Cada mañana</b>género elegido en Mercamadrid</div></div>
<h2>Para vuestra cocina peruana</h2>
<p>Cebolla morada, limón, lima, aguacate, cilantro, plátano macho, pimientos… y la patata, que en vuestra cocina pesa mucho. Trabajamos con distintas variedades y os llevamos la que mejor responda en cada momento.</p>
<div class=g>${peru.map(card).join('')}</div>
<h2>Cómo trabajamos</h2>
<p>· Género de agricultores de confianza, elegido cada mañana en Mercamadrid.<br>· Reparto con camiones y furgonetas refrigerados.<br>· Sin pedido mínimo.<br>· Pedidos por WhatsApp, cómodo para quien esté en cocina.</p>
${pie}</div></div>
<div class=hoja><div class=pg style="padding-top:10mm"><h2 style="margin-top:0">Nuestro género</h2><div class=g>${fotos.map(card).join('')}</div>
<p class=nota>Todas las fotos son de nuestro género. Más en <a href="${W}/novedades/">www.ferjusanz-frutas-verduras.es/novedades</a></p>
<a class=btn href="${W}/novedades/">Ver novedades</a><a class=btn href="${W}/proveedor-de-frutas-y-verduras-para-hosteleria-madrid/">Hostelería</a><a class=btn href="https://wa.me/34609100690">Pedidos por WhatsApp</a>
${pie}</div></div>
<div class=hoja><div class=pg style="padding-top:10mm"><h2 style="margin-top:0">Vuestros precios</h2>
<div class=fij>${fijos.map(([n, p, u]) => `<div><b>${n}</b><span>${e(p)}<small style="font-size:12px;font-weight:normal"> / ${u}</small></span></div>`).join('')}</div>
<p style="margin:1mm 0 2mm">Saco de patata agria de 25 kg: <b>${e(0.65 * 25)}</b> · patata normal: <b>${e(0.60 * 25)}</b></p>
<div class=cols><table>${lista.map(([n, p, u]) => `<tr><td>${n}</td><td class=p>${e(p)} / ${u}</td></tr>`).join('')}</table></div>
<p class=nota>Precios de esta semana, IVA aparte. La fruta y la verdura cambian con el mercado: en cada pedido, el precio del día. Si necesitáis algo que no está (yuca, jengibre, setas, legumbres…), pedidnos precio.</p>
${pie}</div></div>`;
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 1.6 });
await p.setContent(html); await p.pdf({ path: `${D}/Ferjusanz-Trujillo-catalogo.pdf`, format: 'A4', printBackground: true });
const hojas = await p.$$('.hoja'); for (let k = 0; k < hojas.length; k++) await hojas[k].screenshot({ path: `${D}/Ferjusanz-Trujillo-${k + 1}.jpg`, type: 'jpeg', quality: 85 });
await b.close(); console.log(lista.length + ' productos');
