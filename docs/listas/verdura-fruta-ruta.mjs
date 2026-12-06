// 6/12: la misma lista, sin nombre, para los fijos de la ruta de Dani que solo cogen patata y cebolla. Uso: node docs/listas/verdura-fruta-ruta.mjs
// Antes: lista de verdura y fruta para La Niñata (cliente NIÑATA; ya nos compra patata, cebolla, ajo pelado y huevos), 5/12/2026.
// Tito: lo de su libreta (pimiento rojo y verde, también de segunda, tomate ensalada, calabacín, cherry, cebolla morada) y algo más
// (piña, puerro, lechugas, cebolleta, fruta); garbanzo + 0,20 €.
// 6/12: lo del papel + 0,40 y lo demás + 0,60 (Tito: «0,60 más»); pimiento rojo para asar 2,20; sin repetidos (fuera tomate grande y gordo y banana); huevos a 2,40; sin patata ni cebolla.
// Nunca más caro que la oferta de la semana de la web (web/ofertas.json). (ver uso arriba)
import fs from 'fs'; import { createRequire } from 'module';
const { chromium } = createRequire('/home/user/ferjusanz-app/')('playwright');
const web = Object.fromEntries(JSON.parse(fs.readFileSync(new URL('../../web/ofertas.json', import.meta.url))).items.map(([n, p]) => [n, p]));
// [nombre, última compra (fecha), unidad, margen, nombre en la web]
const L = [
  ['Pimientos'],
  ['Pimiento rojo especial para asar', 1.40, 'kg', 0.80], // Tito 6/12: a 2,20            // Herederos C. Gómez 4/12
  ['Pimiento verde especial para asar', 2.00, 'kg', 0.10], // Tito 6/12: a 2,10           // Herederos C. Gómez 4/12
  ['Pimiento verde italiano', 1.40, 'kg', 0.40],                     // Madremía 2/12
  ['Pimiento rojo para cortar y picar (de segunda)', 1.10, 'kg', 0.40], // 27/11
  ['Pimiento verde para cortar y picar (de segunda)', 0.80, 'kg', 0.40], // 26/11
  ['Tomates · precio por kilo llevando la caja entera, de entre 5 y 7 kg'], // Tito 6/12: en todos los tomates
  ['Tomate ensalada', 1.00, 'kg', 0.40], // Tito 6/12                       // Madremía 26/11; Tito 6/12: a 1,40
  ['Tomate pera', 0.80, 'kg', 0.60, 'Tomate pera'],            // 26/11
  ['Tomate rama', 0.90, 'kg'],                                 // Pataleta 2/12
  ['Tomate cherry pera', 3.00, 'kg', 0.40],                    // Hnos. Fernández López 27/11 (el más barato)
  ['Tomate cherry pera (bandeja de 250 g)', 0.75, 'bandeja', 0.40], // 3,00 €/kg × 0,25 + 0,40 por bandeja (Tito 6/12)
  ['Tomate rosa', 2.75, 'kg', 0.50],                           // Green Selec 1/12; Tito 6/12: + 0,50
  ['Tomate raf', 1.90, 'kg', 0.50],                            // Madremía 26/11; Tito 6/12: + 0,50                          // 28/11
  ['Verduras'],
  ['Calabacín', 1.35, 'kg', 0.20, 'Calabacín'],                // 3/12; Tito 6/12: a 1,55
  ['Berenjena', 0.80, 'kg', 0.60, 'Berenjena'],                // Madremía 2/12
  ['Cebolla morada', 1.20, 'kg', 0.40],                              // Ibérica Patatas 2/12
  ['Puerro', 1.30, 'kg'],                                      // 3/12
  ['Zanahoria', 0.58, 'kg', 0.37],  // Tito 6/12: a 0,95                                   // Madremía 2/12
  ['Pepino', 1.20, 'kg'],                                      // Madremía 2/12
  ['Calabaza', 0.60, 'kg'],                                    // Pataleta 12/11
  ['Repollo', 0.70, 'kg', 0.40],                               // 2/12; Tito 6/12: + 0,40
  ['Champiñón (caja de 2,5 kg aprox.)', 7.00, 'caja', 1.50],   // 2,80/kg 2/12; + 0,60 por kilo
  ['Lechugas y hierbas'],
  ['Lechuga iceberg', 0.43, 'pieza', 0.60, 'Lechuga iceberg'], // caja de 10 a 4,25 el 4/12
  ['Lechuga romana (bandeja de 2)', 1.45, 'bandeja', 0.60, 'Lechuga en bandeja'], // 4/12
  ['Cogollos (bandeja de 3)', 1.00, 'bandeja'],                // 4/12
  ['Mézclum (bolsa de 500 g)', 1.90, 'bolsa'],                 // Perichán 2/12
  ['Cebolleta', 2.20, 'manojo'],                               // coste de la lista Hostelería
  ['Legumbres'],
  ['Garbanzo castellano (saco de 10 kg)', 1.60, 'kg', 0.20],   // 4/12; Tito: + 0,20
  ['Fruta'],
  ['Limón nuevo', 0.95, 'kg', 0.45, 'Limón nuevo'],            // Pataleta 2/12; Tito 6/12: solo + 0,45 (fuera de la lista de los que ya cogen limón)
  ['Mandarina', 0.70, 'kg'],                                   // Pataleta 1/12
  ['Piña', 1.20, 'kg'],                                        // Hnos. Fernández López 1/12
  ['Manzana Golden', 0.70, 'kg', 0.80],  // Tito 6/12: + 0,20 más                              // Heredia 2/12
  ['Pera conferencia', 1.15, 'kg', 0.80],  // Tito 6/12: + 0,20 más                            // Nadador 1/12
  ['Banana', 1.10, 'kg', 0.80],                                // Pataleta 2/12; Tito 6/12: bananas (no plátanos) + 0,20 más
  ['Kiwi', 1.80, 'kg'],                                        // Pataleta 28/11
];
const filas = L.map(([n, c, u, m = 0.60, w]) => {
  if (!u) return { sec: n };
  let precio = Math.round((c + m) * 20) / 20; // a 5 céntimos
  if (Math.abs(precio - (c + m)) > 0.025) throw new Error('redondeo ' + n);
  if (w && web[w] != null && web[w] < precio) precio = web[w];
  console.assert(precio >= c + 0.10 || u === 'docena', 'por debajo de compra + 0,10: ' + n);
  return { n, precio, u, of: !!(w && web[w] != null) || (u === 'kg' && precio <= 1.20) };
});
const ZUMO = 0.90; // Tito 6/12: naranja de zumo 1.ª cal. 5-6 (compra 0,50, Madremía 2/12) a 0,90, destacada arriba
const HUE = 2.35, CAJA = +(HUE * 15).toFixed(2); // Tito 6/12: huevos L a 2,35 para los de la ruta de Dani, destacados arriba
console.assert(CAJA === 35.25, 'caja de huevos');
const e = n => Number(n).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
// Dos listas: la general y la de los que ya cogen limón (en Golden, REMI), sin la línea del limón (siguen con su precio).
for (const [sufijo, sinLimon] of [['', false], ['_ya_cogen_limon', true]]) {
const tabla = filas.filter(f => !(sinLimon && f.n === 'Limón nuevo')).map(f => f.sec ? `<tr class=sec><td colspan=3>${f.sec}</td></tr>` :
  `<tr${f.of ? ' class=of' : ''}><td>${f.n}</td><td class=p>${e(f.precio)}</td><td class=u>/ ${f.u}</td></tr>`).join('');
const html = `<!doctype html><meta charset=utf-8><style>@page{size:A4;margin:10mm 0}*{box-sizing:border-box}body{margin:0;font:13.5px/1.4 Arial,sans-serif}
.li{width:210mm;padding:2mm 13mm 6mm;color:#000}.lg{color:#2e6b30;font-weight:bold;font-size:36px}.lm{color:#888}
h1{font-size:22px;margin:4mm 0 0}table{width:100%;border-collapse:collapse;margin-top:2mm}.ley{margin:3mm 0 0;font-weight:bold}.ley span{display:inline-block;width:5mm;height:3.5mm;background:#fff3a8;border:1px solid #d9c650;vertical-align:-1px}
td{padding:1mm 3mm;border-bottom:1px solid #e6e6e6}td.p{text-align:right;white-space:nowrap;width:28mm;font-weight:bold}td.u{width:26mm;white-space:nowrap;color:#555}tr{page-break-inside:avoid}
tr.of td{}.hue{display:flex;flex-wrap:wrap;align-items:baseline;gap:1mm 7mm;background:#fff3a8;border:2px solid #e0a800;border-radius:3mm;padding:3mm 5mm;margin:4mm 0 1mm}.hue b{font-size:19px;color:#2e6b30}.hue span{font-size:19px;font-weight:bold}.hue small{width:100%;font-size:13px;color:#444}tr.of td{background:#fff3a8}tr.sec td{background:#2e6b30;color:#fff;font-weight:bold;border:0}.pi{margin-top:5mm;font-size:12.5px}.pi b{color:#2e6b30;font-size:14px}</style>
<div class=li><div class=lg>FERJUSANZ</div><div class=lm>Patatas, frutas, verduras, huevos, setas, champiñones y legumbres · Mercamadrid</div>
<h1>Lista de precios de verdura y fruta</h1><div class=lm>Semana del 5 de diciembre de 2026 · Precios por unidad indicada. Precios según mercado.</div>
<div class=hue><b>Huevos tamaño L</b><span>${e(HUE)} / docena</span><span>Caja de 15 docenas: ${e(CAJA)}</span><small>Precio llevando la caja de 15 docenas. Muy buenos, con la yema de color amarillo anaranjado.</small></div>
<div class=hue><b>Naranja de zumo de 1.ª, calibre 5-6</b><span>${e(ZUMO)} / kg</span><small>Precio llevando la caja entera, que suele ser de 10 kg y algunas veces de 15 kg.</small></div>
<p class=ley><span></span> En amarillo, lo que está en oferta o mejor de precio esta semana.</p><table>${tabla}</table>
<p class=pi><b>Si no ve algún producto, pregúntenos y se lo buscamos · Ofertas de la semana en www.ferjusanz-frutas-verduras.es</b><br>
Fernando Sanz · 609 567 354 (llamada o WhatsApp) · www.ferjusanz-frutas-verduras.es</p></div>`;
const base = new URL('.', import.meta.url).pathname + 'Ferjusanz_Precios_verdura_y_fruta' + sufijo;
const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });
await pg.setContent(html);
await pg.pdf({ path: base + '.pdf', format: 'A4', printBackground: true });
await pg.screenshot({ path: base + '.jpg', type: 'jpeg', quality: 88, fullPage: true });
await b.close();
}
filas.filter(f => !f.sec).forEach(f => console.log(f.n, f.precio));
