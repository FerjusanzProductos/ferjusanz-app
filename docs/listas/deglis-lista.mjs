// Lista de precios para Deglis (Bar Only One, Las Musas), 4/12/2026. Cliente nuevo de hostelería; ahora compra a una frutería.
// 4/12 (2.ª versión): más productos, género para cortar y picar, ajo pelado 4,60, naranja de zumo 0,95 y en amarillo las ofertas.
// Tito: margen de cliente nuevo de hostelería = compra + 0,35 € (cajas + 0,35 por kilo, es decir, la lista «Hostelería» − 0,05),
// salvo lo que ya le dijo él: patata agria 0,66 · limón 1,45 · naranja de zumo 1,00 · tomate ~1,40 · huevos 2,40 (caja 36) · patata pelada todos los cortes 1,50.
// Nunca más caro que la oferta de la semana de la web (web/ofertas.json).
// Uso: NODE_USE_ENV_PROXY=1 node docs/listas/deglis-lista.mjs  → PDF y JPG en docs/listas/
import fs from 'fs'; import { createRequire } from 'module';
const { chromium } = createRequire('/home/user/ferjusanz-app/')('playwright');
const r = await fetch('https://api.supabase.com/v1/projects/hvydnjaswdexttogsyen/database/query', {
  method: 'POST', headers: { Authorization: 'Bearer proxy-injected', 'Content-Type': 'application/json' },
  body: JSON.stringify({ query: "select i.nombre,i.precio::float,i.unidad,i.coste::float,i.precio_fijo,i.nota from listas_precios_items i join listas_precios l on l.id=i.lista_id where l.nombre='Hostelería' order by i.orden" }) });
const H = await r.json();
if (!Array.isArray(H) || H.length < 50) throw new Error('Lista Hostelería no leída: ' + JSON.stringify(H).slice(0, 200));
const h = Object.fromEntries(H.map(x => [x.nombre, x]));
const KG = n => +(n.match(/caja de ([\d,]+) kg/)?.[1]?.replace(',', '.') ?? (n === 'Melón piel de sapo' ? 4 : 0));
const nuevo = n => { const x = h[n]; if (!x) throw new Error('falta ' + n); return x.precio_fijo ? x.precio : +(x.precio - 0.05 * (KG(n) || 1)).toFixed(2); };
const web = Object.fromEntries(JSON.parse(fs.readFileSync(new URL('../../web/ofertas.json', import.meta.url))).items.map(([n, p]) => [n, p]));
// [nombre en la lista, precio (número = de Tito; null = cálculo), unidad, nombre en la web, nombre en «Hostelería"]
const L = [
  ['Patatas y cebollas'],
  ['Patata agria', 0.66, 'kg', null, 'Patata agria'],
  ['Patata nueva especial freír', null, 'kg', null, 'Patata nueva esp. freír'],
  ['Patata pelada (todos los cortes)', 1.50, 'kg'],
  ['Cebolla gorda', null, 'kg', 'Cebolla', 'Cebolla gorda calibre 2-3'],
  ['Cebolla morada', null, 'kg', null, 'Cebolla morada'],
  ['Ajos extra', null, 'kg', null, 'Ajos extra'], ['Ajo pelado', 4.60, 'kg'], // Tito 4/12: ajo pelado a 4,60
  ['Tomates'],
  ['Tomate ensalada', 1.40, 'kg', 'Tomate ensalada'], ['Tomate ensalada grande y gordo', null, 'kg', 'Tomate ensalada grande y gordo'],
  ['Tomate pera', 1.40, 'kg', 'Tomate pera'], ['Tomate pera gordo', null, 'kg', 'Tomate pera gordo'],
  ['Tomate cherry pera', 3.35, 'kg'], // compra 3,00 + 0,35
  ['Tomate rama', null, 'kg', null, 'Tomate rama'], ['Tomate rosa', null, 'kg', null, 'Tomate rosa'],
  ['Tomate raf (caja de 7,35 kg aprox.)', null, 'caja', null, 'Tomate raf (caja de 7,35 kg aprox.)'],
  ['Verduras'],
  ['Pimiento rojo especial para asar', null, 'kg', null, 'Pimiento rojo 1ª especial para asar'],
  ['Pimiento verde especial para asar', 2.15, 'kg'], // compra 1,80 + 0,35
  ['Pimiento rojo para cortar y picar (de segunda)', 1.45, 'kg'], ['Pimiento verde para cortar y picar (de segunda)', 1.35, 'kg'], // compra 1,10 y 1,00 + 0,35
  ['Pimiento verde italiano', null, 'kg', null, 'Pimiento verde italiano'],
  ['Pimiento de Padrón', null, 'kg', 'Pimiento de Padrón', 'Pimiento Padrón gallego'],
  ['Calabacín', null, 'kg', 'Calabacín', 'Calabacín'], ['Berenjena', null, 'kg', 'Berenjena', 'Berenjena'], ['Berenjena grande y gorda', null, 'kg', 'Berenjena grande y gorda'],
  ['Zanahoria', null, 'kg', null, 'Zanahoria'], ['Pepino', null, 'kg', null, 'Pepino'], ['Puerro', null, 'kg', null, 'Puerro'],
  ['Calabaza', null, 'kg', null, 'Calabaza'], ['Repollo', null, 'kg', null, 'Repollo'], ['Coliflor', null, 'pieza', null, 'Coliflor'],
  ['Apio', null, 'kg', null, 'Apio'], ['Acelgas', null, 'manojo', null, 'Acelgas'],
  ['Champiñón (caja de 2,5 kg aprox.)', null, 'caja', null, 'Champiñón (caja de 2,5 kg aprox.)'],
  ['Seta de primera', null, 'kg', 'Seta de primera'], ['Alcachofa', 4.55, 'kg'], ['Yuca', 2.75, 'kg'], // compra 4,20 y 2,40 + 0,35
  ['Jengibre', null, 'kg', null, 'Jengibre'],
  ['Lechugas y hierbas'],
  ['Lechuga iceberg', null, 'pieza', 'Lechuga iceberg', 'Lechuga iceberg gorda'],
  ['Lechuga romana (bandeja de 2)', null, 'bandeja', 'Lechuga en bandeja', 'Lechuga romana (x2)'],
  ['Cogollos (bandeja de 3)', null, 'bandeja', null, 'Cogollo'], ['Mézclum (bolsa de 500 g)', null, 'bolsa', null, 'Lechuga mézclum 500 g'],
  ['Rúcula', null, 'bandeja', null, 'Lechuga rúcula'], ['Cebolleta', null, 'manojo', null, 'Cebolleta'],
  ['Cebollino', null, 'manojo', null, 'Cebollino'], ['Cilantro', null, 'manojo', null, 'Cilantro'],
  ['Fruta'],
  ['Limón nuevo', 1.45, 'kg', 'Limón nuevo'], ['Naranja de zumo', 0.95, 'kg', 'Naranja de zumo'], ['Naranja de mesa', null, 'kg', 'Naranja de mesa'],
  ['Mandarina', null, 'kg', null, 'Mandarinas'], ['Clementina', null, 'kg', 'Clementinas'],
  ['Limas (caja de 4,3 kg aprox.)', null, 'caja', null, 'Limas (caja de 4,3 kg aprox.)'],
  ['Manzana Golden', null, 'kg', null, 'Manzana Golden nueva cal. 24'], ['Pera conferencia', null, 'kg', null, 'Pera conferencia cal. 24'],
  ['Plátano canario', null, 'kg', null, 'Plátano canario'], ['Plátano macho', null, 'kg', null, 'Plátano macho'], ['Banana', null, 'kg', null, 'Bananas / plátanos'],
  ['Kiwi', null, 'kg', null, 'Kiwi'], ['Piña', null, 'kg', null, 'Piña extra'], ['Melón piel de sapo', null, 'pieza', null, 'Melón piel de sapo'],
  ['Aguacate Hass (caja de 4 kg aprox.)', null, 'caja', null, 'Aguacate Hass maduro (extra) (caja de 4 kg aprox.)'],
  ['Otros'],
  ['Huevos L', 2.40, 'docena', 'Huevos'],
];
const filas = L.map(([n, p, u, w, k]) => {
  if (!u) return { sec: n };
  let precio = p ?? (k ? nuevo(k) : web[w]);
  if (w && web[w] != null && web[w] < precio) precio = web[w];
  if (k && h[k].coste && !h[k].precio_fijo) console.assert(precio >= h[k].coste + 0.10 || p || precio === web[w], 'por debajo de compra + 0,10: ' + n);
  console.assert(precio > 0, 'sin precio: ' + n);
  return { n, precio, u, of: !!(w && web[w] != null) || (u === 'kg' && precio <= 1.20) }; // amarillo: oferta de la web o cerca de 1 €
});
const hue = filas.find(f => f.n === 'Huevos L').precio, cajaHuevos = +(hue * 15).toFixed(2);
console.assert(hue !== 2.40 || cajaHuevos === 36, 'caja de huevos');
const e = n => Number(n).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const tabla = filas.map(f => f.sec ? `<tr class=sec><td colspan=3>${f.sec}</td></tr>` :
  `<tr${f.of ? ' class=of' : ''}><td>${f.n}</td><td class=p>${e(f.precio)}</td><td class=u>/ ${f.u}</td></tr>`).join('')
  + `<tr><td>Huevos L (caja de 15 docenas)</td><td class=p>${e(cajaHuevos)}</td><td class=u>/ caja</td></tr>`
  + `<tr><td>Perejil</td><td class=p>de regalo</td><td class=u>con el pedido</td></tr>`;
const html = `<!doctype html><meta charset=utf-8><style>@page{size:A4;margin:10mm 0}*{box-sizing:border-box}body{margin:0;font:13px/1.35 Arial,sans-serif}
.li{width:210mm;padding:2mm 13mm 6mm;color:#000}.lg{color:#2e6b30;font-weight:bold;font-size:36px}.lm{color:#888}
h1{font-size:22px;margin:4mm 0 0}table{width:100%;border-collapse:collapse;margin-top:2mm}.ley{margin:3mm 0 0;font-weight:bold}.ley span{display:inline-block;width:5mm;height:3.5mm;background:#fff3a8;border:1px solid #d9c650;vertical-align:-1px}td{padding:.85mm 3mm;border-bottom:1px solid #e6e6e6}
td.p{text-align:right;white-space:nowrap;width:28mm;font-weight:bold}td.u{width:26mm;white-space:nowrap;color:#555}tr{page-break-inside:avoid}
tr.of td{background:#fff3a8}tr.sec td{background:#2e6b30;color:#fff;font-weight:bold;border:0}.pi{margin-top:5mm;font-size:12.5px}.pi b{color:#2e6b30;font-size:14px}</style>
<div class=li><div class=lg>FERJUSANZ</div><div class=lm>Patatas, frutas, verduras, huevos, setas, champiñones y legumbres · Mercamadrid</div>
<h1>Lista de precios · Bar Only One (Las Musas)</h1><div class=lm>Hostelería · semana del 4 de diciembre de 2026 · Precios por unidad indicada, IVA 4 % no incluido. Precios según mercado.</div>
<p class=ley><span></span> En amarillo, lo que está en oferta o mejor de precio esta semana.</p><table>${tabla}</table>
<p class=pi><b>Sin compromiso y sin pedido mínimo · Si no ve algún producto, pregúntenos y se lo buscamos · Ofertas de la semana en www.ferjusanz-frutas-verduras.es</b><br>
Fernando Sanz · 609 567 354 (llamada o WhatsApp) · www.ferjusanz-frutas-verduras.es</p></div>`;
const D = new URL('.', import.meta.url).pathname, base = D + 'Ferjusanz_Lista_precios_Only_One';
const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });
await pg.setContent(html);
await pg.pdf({ path: base + '.pdf', format: 'A4', printBackground: true });
await pg.screenshot({ path: base + '.jpg', type: 'jpeg', quality: 88, fullPage: true });
await b.close();
fs.writeFileSync('/tmp/claude-0/s/192219098941/scratchpad/deglis.html', html);
console.log(filas.filter(f => !f.sec).length + 2, 'productos'); filas.filter(f => !f.sec).forEach(f => console.log(f.n, f.precio));
