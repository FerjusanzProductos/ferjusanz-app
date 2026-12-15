// Catálogo con fotos + tarifa general de hostelería para Cafetería Jiménez (C/ Jazmín), cliente nuevo, 15/12/2026.
// Precios: lista «Hostelería» de la app (jimenez-tarifa.json, sacada de listas_precios_items), sin tocar. Uso: node docs/hosteleria/jimenez.mjs
import fs from 'fs'; import { createRequire } from 'module';
const { chromium } = createRequire('/home/user/ferjusanz-app/')('playwright');
const dir = new URL('.', import.meta.url).pathname, fotos = '/home/user/ferjusanz-app/web/fotos/catalogo/';
const fuera = new Set(['Pimiento de padrón', 'Naranjas de zumo 1ª cal-5-6', 'Manzana caja 7 kg', 'Pimiento rojo extra', 'Zumo naranja litro']); // repetidos
const L = JSON.parse(fs.readFileSync(dir + 'jimenez-tarifa.json')).filter(i => !fuera.has(i.nombre));
const grupos = [
  ['Patatas', /patata/i], ['Huevos y champiñón', /huevo|champi/i],
  ['Tomates', /tomate/i],
  ['Fruta', /banana|pl[aá]tano|kiwi|lim[oa]|manzana|mel[oó]n|mandarina|naranja|pera|piña|sand[ií]a|aguacate/i],
  ['Lechugas y ensalada', /lechuga|cogollo|r[uú]cula/i],
  ['Verdura y hortaliza', /./]];
const por = grupos.map(([g, re]) => [g, []]);
for (const i of L) por[grupos.findIndex(([, re]) => re.test(i.nombre))][1].push(i);
const e = n => +n === 0 ? 'de regalo' : (+n).toFixed(2).replace('.', ',') + ' €';
const tabla = por.filter(([, x]) => x.length).map(([g, x]) => `<tr><th colspan=3>${g}</th></tr>` + x.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).map(i =>
  `<tr><td>${i.nombre}${i.nota && !i.nombre.includes('caja') ? ` <span class=n>(${i.nota})</span>` : ''}</td><td class=p>${e(i.precio)}</td><td class=u>${+i.precio === 0 ? 'con el pedido' : '/ ' + i.unidad}</td></tr>`).join('')).join('');
const F = [['01-patata-en-saco', 'Patata en saco'], ['51-patata-pelada-y-cortada-por-cajas', 'Patata pelada y cortada'], ['21-repollo', 'Repollo'], ['12-tomate-de-temporada', 'Tomate'],
  ['08-huevos', 'Huevos'], ['23-champinon-blanco-y-portobello', 'Champiñón'], ['28-naranja-de-zumo-calibre-5-6', 'Naranja de zumo'], ['36-aguacate-hass', 'Aguacate Hass'],
  ['53-pimiento-rojo', 'Pimiento rojo'], ['15-calabacin', 'Calabacín'], ['03-cebolla-morada', 'Cebolla morada'], ['30-manzana-golden-calibre-26', 'Manzana Golden'],
  ['25-setas-de-ostra', 'Setas'], ['22-alubia-blanca-y-alubia-pinta', 'Legumbres'], ['42-furgonetas-refrigeradas', 'Reparto refrigerado']];
const img = f => 'data:image/jpeg;base64,' + fs.readFileSync(fotos + f + '.jpg').toString('base64');
const fichas = F.map(([f, t]) => `<figure><img src="${img(f)}"><figcaption>${t}</figcaption></figure>`).join('');
const css = `@page{size:A4;margin:11mm}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font:11px Arial,sans-serif;color:#222;margin:0}h1{font-size:22px;margin:0;color:#7a1f1f}h2{font-size:15px;color:#7a1f1f;margin:10px 0 6px}
.s{color:#555;margin:3px 0 8px}.g{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}figure{margin:0}img{width:100%;height:128px;object-fit:cover;border-radius:6px}
figcaption{text-align:center;font-size:12px;font-weight:bold;margin-top:2px}.b{background:#fdf2e9;border-left:4px solid #e8742b;padding:7px 10px;margin:10px 0;font-size:11.5px;line-height:1.5}
.c{column-count:2;column-gap:22px}table{width:100%;border-collapse:collapse}td{padding:2.4px 4px;border-bottom:1px solid #eee}th{text-align:left;background:#7a1f1f;color:#fff;padding:3px 5px;font-size:11px;break-after:avoid}
tr{break-inside:avoid}.p{text-align:right;font-weight:bold;white-space:nowrap}.u{color:#666;white-space:nowrap}.n{color:#888;font-size:9.5px}.pg{break-before:page}
.f{margin-top:10px;font-size:10.5px;color:#333;border-top:2px solid #e8742b;padding-top:6px;line-height:1.5}`;
const pie = `<div class=f>Fernando Sanz · Ferjusanz · móvil 609 567 354 · WhatsApp pedidos 609 100 690<br>Catálogo completo con fotos: www.ferjusanz-frutas-verduras.es/productos/</div>`;
const html = `<!doctype html><meta charset=utf-8><style>${css}</style>
<h1>FERJUSANZ · Catálogo para Cafetería Jiménez</h1><div class=s>Patatas, frutas, verduras, huevos, setas, champiñones y legumbres · Mayorista en Mercamadrid</div>
<h2>Nuestro género</h2><div class=g>${fichas}</div>
<div class=b>Elegido cada mañana en Mercamadrid · Reparto en furgoneta refrigerada · <b>Sin pedido mínimo</b> · También patata pelada y cortada, setas, legumbres y cuarta gama: pídanos precio de lo que no vea en la lista.</div>${pie}
<div class=pg><h1>Lista de precios · Hostelería</h1><div class=s>Semana del 15/12/2026 · € por la unidad indicada, IVA aparte · Precios orientativos: en cada pedido, el precio del día según mercado</div>
<div class=c><table>${tabla}</table></div>${pie}</div>`;
fs.writeFileSync(dir + 'jimenez.html', html);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 800, height: 1100 } });
await p.setContent(html); await p.pdf({ path: dir + 'Ferjusanz-Cafeteria-Jimenez.pdf', format: 'A4', margin: { top: '11mm', bottom: '11mm', left: '11mm', right: '11mm' } });
await p.screenshot({ path: dir + 'Ferjusanz-Cafeteria-Jimenez.jpg', fullPage: true, type: 'jpeg', quality: 85 }); await b.close();
console.log(L.length, 'productos');
