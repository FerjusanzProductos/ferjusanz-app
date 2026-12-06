// 6/12 (final): una lista y un texto para CADA cliente fijo de la ruta de Dani, quitando lo que ya nos compra (Golden, 9 meses). Salida en docs/listas/ruta-dani/.
// Antes: la misma lista, sin nombre, para los fijos de la ruta de Dani que solo cogen patata y cebolla. Uso: node docs/listas/verdura-fruta-ruta.mjs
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
// Clientes fijos de la ruta de Dani que solo cogen patata y cebolla (Tito 6/12): código Golden → nombre del bar
const CLI = { 'NIÑATA': 'La Niñata', COSAN: 'Restaurante Santa Cruz', CATA: 'Cafetería Talgo', REMI: 'Restaurante Miguel Ángel',
  MIGUEL: 'Restaurante Casa Miguel', ORGAZ: 'Restaurante Orgaz', LUSO2: 'Restaurante Luso Ponte', BPARIS: 'Bar París',
  ANGELES: 'Restaurante Los Ángeles', MECU: 'Mesón del Curro', RESE: 'Restaurante Senna', BAGA: 'Bar La Gamba',
  HEOT: 'El Zamorano', CECA: 'Hostal Campos', PVP: 'Bar La Torre', ELTEOLI: 'Restaurante El Término', COLONIA: 'La Colonia',
  LANCHAS: 'Bar Lanchas', RETU: 'Restaurante Retuerta', UCLES: 'Bar Uclés', BAAND: 'Bar Andorra', DEFINES: 'Bar Delfines', VEGAS: 'Mesón Las Vegas' }; // VEGAS añadido 6/12 (Duarte no: ya tiene su lista del 26/11)
// Lo que ya compra (descripción de Golden) → qué se quita de su lista
const MAPA = [[/huevo/i, ['HUEVOS']], [/naranja/i, ['ZUMO']], [/lim[oó]n/i, ['Limón nuevo']], [/pi[ñn]a/i, ['Piña']],
  [/champi/i, ['Champiñón (caja de 2,5 kg aprox.)']], [/pimiento italiano/i, ['Pimiento verde italiano']],
  [/pimiento rojo/i, ['Pimiento rojo especial para asar', 'Pimiento rojo para cortar y picar (de segunda)']],
  [/pimiento verde/i, ['Pimiento verde especial para asar', 'Pimiento verde para cortar y picar (de segunda)']],
  [/tomate (ensalada|rambo)/i, ['Tomate ensalada']], [/tomate pera/i, ['Tomate pera']], [/tomate rama/i, ['Tomate rama']],
  [/cherr/i, ['Tomate cherry pera', 'Tomate cherry pera (bandeja de 250 g)']], [/tomate rosa/i, ['Tomate rosa']], [/raf/i, ['Tomate raf']],
  [/calabac/i, ['Calabacín']], [/berenjena/i, ['Berenjena']], [/morada/i, ['Cebolla morada']], [/puerro/i, ['Puerro']],
  [/zanahoria/i, ['Zanahoria']], [/pepino/i, ['Pepino']], [/calabaza/i, ['Calabaza']], [/repollo/i, ['Repollo']],
  [/iceberg/i, ['Lechuga iceberg']], [/romana|lechuga bandeja/i, ['Lechuga romana (bandeja de 2)']], [/cogollo/i, ['Cogollos (bandeja de 3)']],
  [/m[eé]zcl/i, ['Mézclum (bolsa de 500 g)']], [/cebolleta/i, ['Cebolleta']], [/garbanzo/i, ['Garbanzo castellano (saco de 10 kg)']],
  [/mandarina|clementina/i, ['Mandarina']], [/manzana/i, ['Manzana Golden']], [/pera conf/i, ['Pera conferencia']],
  [/banana|pl[aá]tano/i, ['Banana']], [/kiwi/i, ['Kiwi']]];
const codigos = Object.keys(CLI).map(c => `'${c}'`).join(',');
const r = await fetch('https://api.supabase.com/v1/projects/hvydnjaswdexttogsyen/database/query', { method: 'POST',
  headers: { Authorization: 'Bearer proxy-injected', 'Content-Type': 'application/json' },
  body: JSON.stringify({ query: `select f.cliente_codigo c, l.descripcion d, (array_agg(l.precio order by f.fecha desc))[1]::float p from golden_lineas l join golden_facturas f on f.numero=l.factura_numero where f.fecha > current_date - 270 and not coalesce(l.repetida,false) and l.cantidad>0 and f.cliente_codigo in (${codigos}) group by 1,2` }) });
const G = await r.json(); if (!Array.isArray(G) || G.length < 20) throw new Error('Golden no leído: ' + JSON.stringify(G).slice(0, 200));
const D = new URL('ruta-dani/', import.meta.url).pathname; fs.mkdirSync(D, { recursive: true });
for (const f of fs.readdirSync(D)) if (/\.(pdf|jpg|txt)$/.test(f)) fs.unlinkSync(D + f);
const SEM = 'semana del 7 al 12 de diciembre de 2026';
const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });
const resumen = [];
for (const [cod, bar] of Object.entries(CLI)) {
  const suyo = G.filter(x => x.c === cod), quita = new Set();
  for (const x of suyo) for (const [re, q] of MAPA) if (re.test(x.d)) q.forEach(k => quita.add(k));
  const hue = !quita.has('HUEVOS'), zumo = !quita.has('ZUMO');
  const mias = filas.filter(f => f.sec || !quita.has(f.n)).filter((f, i, a) => !f.sec || (a[i + 1] && !a[i + 1].sec)); // fuera apartados vacíos
  const hayTom = mias.some(f => f.n && /^Tomate/.test(f.n)), ens = mias.find(f => f.n === 'Tomate ensalada');
  const tabla = mias.map(f => f.sec ? `<tr class=sec><td colspan=3>${f.sec}</td></tr>` :
    `<tr${f.of ? ' class=of' : ''}><td>${f.n}</td><td class=p>${e(f.precio)}</td><td class=u>/ ${f.u}</td></tr>`).join('');
  const html = `<!doctype html><meta charset=utf-8><style>@page{size:A4;margin:10mm 0}*{box-sizing:border-box}body{margin:0;font:13.5px/1.4 Arial,sans-serif}
.li{width:210mm;padding:2mm 13mm 6mm;color:#000}.lg{color:#2e6b30;font-weight:bold;font-size:36px}.lm{color:#888}
h1{font-size:22px;margin:4mm 0 0}table{width:100%;border-collapse:collapse;margin-top:2mm}.ley{margin:3mm 0 0;font-weight:bold}.ley span{display:inline-block;width:5mm;height:3.5mm;background:#fff3a8;border:1px solid #d9c650;vertical-align:-1px}
td{padding:1mm 3mm;border-bottom:1px solid #e6e6e6}td.p{text-align:right;white-space:nowrap;width:28mm;font-weight:bold}td.u{width:26mm;white-space:nowrap;color:#555}tr{page-break-inside:avoid}
.hue{display:flex;flex-wrap:wrap;align-items:baseline;gap:1mm 7mm;background:#fff3a8;border:2px solid #e0a800;border-radius:3mm;padding:3mm 5mm;margin:4mm 0 1mm}.hue b{font-size:19px;color:#2e6b30}.hue span{font-size:19px;font-weight:bold}.hue small{width:100%;font-size:13px;color:#444}tr.of td{background:#fff3a8}tr.sec td{background:#2e6b30;color:#fff;font-weight:bold;border:0}.pi{margin-top:5mm;font-size:12.5px}.pi b{color:#2e6b30;font-size:14px}</style>
<div class=li><div class=lg>FERJUSANZ</div><div class=lm>Patatas, frutas, verduras, huevos, setas, champiñones y legumbres · Mercamadrid</div>
<h1>Lista de precios de verdura y fruta · ${bar}</h1><div class=lm>Precios aproximados para la ${SEM}: pueden moverse algo según mercado. Precio por la unidad indicada.</div>
${hue ? `<div class=hue><b>Huevos tamaño L</b><span>${e(HUE)} / docena</span><span>Caja de 15 docenas: ${e(CAJA)}</span><small>Precio llevando la caja de 15 docenas. Muy buenos, con la yema de color amarillo anaranjado.</small></div>` : ''}
${zumo ? `<div class=hue><b>Naranja de zumo de 1.ª, calibre 5-6</b><span>${e(ZUMO)} / kg</span><small>Precio llevando la caja entera, que suele ser de 10 kg y algunas veces de 15 kg.</small></div>` : ''}
<p class=ley><span></span> En amarillo, lo que está en oferta o mejor de precio.</p><table>${tabla}</table>
<p class=pi><b>Si no ve algún producto, pregúntenos y se lo buscamos · Ofertas de la semana en www.ferjusanz-frutas-verduras.es</b><br>
Fernando Sanz · 609 567 354 (llamada o WhatsApp) · www.ferjusanz-frutas-verduras.es</p></div>`;
  const base = D + 'Ferjusanz_Precios_' + bar.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_');
  await pg.setContent(html);
  await pg.pdf({ path: base + '.pdf', format: 'A4', printBackground: true });
  await pg.screenshot({ path: base + '.jpg', type: 'jpeg', quality: 88, fullPage: true });
  const destaca = [
    zumo && '- Naranja de zumo de 1.ª, calibre 5-6: 0,90 € el kilo con la caja entera (suele ser de 10 kg, algunas veces de 15 kg).',
    hue && '- Huevos tamaño L: 2,35 € la docena con la caja de 15 docenas (35,25 € la caja). Son muy buenos, con la yema de color amarillo anaranjado.',
    ens && '- Tomate de ensalada: 1,40 € el kilo.'].filter(Boolean);
  const notaTom = hayTom ? '\n\nEn los tomates, el precio del kilo es llevando la caja entera, de entre 5 y 7 kg.' : '';
  const txt = `Muy buenas, ¿qué tal? Espero que estéis bien y que disfrutéis del puente.

Soy Fernando Sanz, de Ferjusanz, y ahora llevo la parte comercial. Estamos intentando cuidar a los clientes de siempre, y por eso os escribo.

Como sabéis, llevamos más de 30 años vendiendo fruta, verdura, patatas y huevos, y queremos que sepáis todo lo que os podemos llevar, no solo la patata. Os paso nuestra lista de precios para la semana que viene, del 7 al 12 de diciembre. Los precios van a estar más o menos ahí.

Si lo conseguís mejor por otro lado, lo entendemos, y seguimos con la patata como siempre, sin ningún problema. ${destaca.length ? 'Pero para que lo tengáis en cuenta, hay cosas que os pueden salir muy bien:\n' + destaca.join('\n') : 'Pero lo tenéis ahí, por si algo os viene bien.'}${notaTom}

Os lo dejamos junto con la patata, en el mismo reparto. Y cada semana tenemos ofertas, así que estad al tanto.

Un saludo,
Fernando Sanz – Ferjusanz
`;
  fs.writeFileSync(base + '_texto.txt', txt);
  resumen.push({ cod, bar, compra: suyo.map(x => `${x.d} ${String(x.p).replace('.', ',')}`).join(' · '), quitado: [...quita].map(k => k === 'HUEVOS' ? 'huevos' : k === 'ZUMO' ? 'naranja de zumo' : k).join(', ') || '—', archivo: base.slice(D.length) });
}
await b.close();
// Tabla para Tito: docs/listas/ruta-dani/LEEME.md (teléfonos y días de la ficha y de los pedidos fijos).
resumen.forEach(x => console.log(x.cod, '|', x.bar, '| quitado:', x.quitado));
