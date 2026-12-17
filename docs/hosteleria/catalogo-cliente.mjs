// Catálogo con fotos + lista de precios de hostelería para clientes nuevos (la de Cafetería Jiménez, 15/12/2026).
// Uso: node docs/hosteleria/catalogo-cliente.mjs "Nombre del cliente" archivo  → Ferjusanz-<archivo>.pdf / -hoja-N.jpg
// Precios: lista «Hostelería» de la app (jimenez-tarifa.json, sacada de listas_precios_items), sin tocar. Uso: node docs/hosteleria/jimenez.mjs
import fs from 'fs'; import { createRequire } from 'module';
const { chromium } = createRequire('/home/user/ferjusanz-app/')('playwright');
const [cliente = 'Cafetería Jiménez', slug = 'Cafeteria-Jimenez'] = process.argv.slice(2);
const dir = new URL('.', import.meta.url).pathname, fotos = '/home/user/ferjusanz-app/web/fotos/catalogo/';
const fuera = new Set(['Pimiento de padrón', 'Naranjas de zumo 1ª cal-5-6', 'Manzana caja 7 kg', 'Pimiento rojo extra', 'Zumo naranja litro']); // repetidos
// Tito 15/12: precios fijos para ellos; el resto, última compra + 0,40 €/kg (en cajas y piezas, 0,40 por kg que llevan).
const fijos = { 'Patata agria': 0.68, 'Huevos (tamaño L)': 2.35, 'Naranjas de zumo': 0.95, 'Ajo pelado': 4.50, 'Lechuga mézclum 500 g': 2.45, 'Limones': 1.55,
  'Cebolla gorda calibre 2-3': 0.75, 'Cebolla nueva': 0.75, 'Perejil': 0,
  'Patata nueva esp. freír': 0.65, 'Berenjena': 1.60, 'Calabacín': 1.40, 'Zanahoria': 0.95,
  'Tomate ensalada': 1.80 }; // la ref. de la lista era del 2/12; última compra en Golden 10/12: 1,40 (E. Sánchez, 59 kg)
// Precios solo para ese cliente: argumentos «Nombre en la lista=precio» después del archivo.
let notaTomate = ''; const extras = []; // «+Nombre=precio=unidad» añade una fila (en amarillo); «pelada=2,55/2,45/2,35» cambia la patata pelada por tres calidades // «tomate=texto»: aviso en la cabecera de Tomates
for (const a of process.argv.slice(4)) { const [n, p] = a.split('='); if (n === 'tomate') notaTomate = p;
  else if (n === 'pelada' && !p.includes('/')) extras.push(['Patata pelada (todos los cortes)', p, 'kg']);
  else if (n.startsWith('-')) fuera.add(n.slice(1));
  else if (n === 'pelada') p.split('/').forEach((x, k) => extras.push([`Patata pelada, ${['calidad extra', 'calidad media-alta', 'calidad media'][k]} (todos los cortes)`, x, 'kg']));
  else if (n.startsWith('+')) { const [, pr, u] = a.split('='); extras.push([n.slice(1), pr, u]); }
  else fijos[n] = +p.replace(',', '.'); }
const kgCaja = [[/portobello/i, 2.2], [/seta de ostra/i, 3.3], [/aguacate/i, 4], [/champi/i, 2.5], [/limas/i, 4.3], [/^manzana \(caja/i, 7], [/raf/i, 7.35], [/yuca/i, 18], [/piel de sapo/i, 4]];
const precio = i => {
  if (i.nombre in fijos) return fijos[i.nombre];
  const c = +i.coste, r = i.compra_ref == null ? null : +i.compra_ref, k = kgCaja.find(([re]) => re.test(i.nombre));
  if (k) return c + 0.40 * k[1];
  return (r && r / c >= 0.85 && r / c <= 1.15 ? r : c) + 0.40; // ref. con otra unidad (caja, kg en manojo): se usa el coste de la lista
};
const pelada = extras.some(([n]) => n.startsWith('Patata pelada'));
const L = JSON.parse(fs.readFileSync(dir + 'jimenez-tarifa.json')).filter(i => !fuera.has(i.nombre) && !(pelada && /^patatas? pelada/i.test(i.nombre))).map(i => ({ ...i, antes: +i.precio, precio: Math.round(precio(i) * 100) / 100 }));
for (const [n, p, u] of extras) L.push({ nombre: n, precio: +p.replace(',', '.'), antes: +p.replace(',', '.'), unidad: u, coste: 0, nota: '', extra: true });
for (const i of L) if (Math.abs(i.antes - i.precio) > 0.004) console.log(i.nombre, i.antes, '→', i.precio);
console.assert(L.every(i => i.extra || i.nombre === 'Perejil' || i.precio > +i.coste || i.nombre.startsWith('Cebolla')), 'algo por debajo de compra');
const grupos = [
  ['Patatas', /patata/i], ['Huevos, setas y champiñón', /huevo|champi|seta|portob/i],
  ['Tomates', /tomate/i],
  ['Fruta', /banana|pl[aá]tano|kiwi|lim[oa]|manzana|mel[oó]n|mandarina|naranja|pera|piña|sand[ií]a|aguacate/i],
  ['Lechugas y ensalada', /lechuga|cogollo|r[uú]cula/i],
  ['Verdura y hortaliza', /./]];
const por = grupos.map(([g, re]) => [g, []]);
for (const i of L) por[grupos.findIndex(([, re]) => re.test(i.nombre))][1].push(i);
// En amarillo, lo que mejor está de precio esta semana (criterio de Claude, 15/12/2026).
const buenosBase = ['Patata agria', 'Cebolla gorda calibre 2-3', 'Cebolla nueva', 'Naranjas de zumo', 'Zanahoria', 'Repollo', 'Calabaza', 'Huevos (tamaño L)', 'Bananas / plátanos', 'Calabacín', 'Lechuga iceberg gorda'];
const buenos = new Set([...buenosBase, ...extras.map(([n]) => n)]);
const e = n => +n === 0 ? 'de regalo' : (+n).toFixed(2).replace('.', ',') + ' €';
// Formatos de venta conocidos (Tito: «a lo que sale en kg, docena, caja»): saco de patata 25 kg y naranja de zumo en caja de unos 10 kg (Maribel 6/12), iceberg caja de 10 piezas (nota de la lista).
const formato = i => /huevo/i.test(i.nombre) ? `Cartón de 30 huevos: ${e(i.precio * 2.5)} · Caja de 15 docenas (6 cartones): ${e(i.precio * 15)}`
  : i.nombre === 'Patata agria' ? `Saco de 25 kg: ${e(i.precio * 25)}` : i.nombre === 'Naranjas de zumo' ? `Caja de unos 10 kg: ${e(i.precio * 10)}`
  : i.nombre.startsWith('Patata pelada') ? 'Brava, bastón, tortilla, panadera, ensaladilla o entera'
  : i.nombre === 'Lechuga iceberg gorda' ? `Caja de 10 piezas: ${e(i.precio * 10)}` : '';
const porUnidad = u => ({ kg: 'el kilo', docena: 'la docena', pieza: 'la pieza', manojo: 'el manojo', bandeja: 'la bandeja', bolsa: 'la bolsa', caja: 'la caja' })[u] || u;
const tabla = por.filter(([, x]) => x.length).map(([g, x]) => `<tr><th colspan=3>${g}</th></tr>` + (g === 'Tomates' && notaTomate ? `<tr><td colspan=3 style="background:#fdf2e9;color:#7a1f1f;font-size:10.5px">${notaTomate}</td></tr>` : '') + x.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).map(i =>
  `<tr${buenos.has(i.nombre) ? ' class=y' : ''}><td>${i.nombre.replace(' (tamaño L)', '')}${i.nota && !i.nombre.includes('caja') && !/huevo/i.test(i.nombre) ? ` <span class=n>(${i.nota})</span>` : ''}${(k => k ? `<br><span style="font-size:10px;color:#7a1f1f">Sale a ${e(i.precio / k[1])} el kilo (${/piel de sapo/i.test(i.nombre) ? 'pieza' : 'caja'} de unos ${String(k[1]).replace('.', ',')} kg)</span>` : '')(kgCaja.find(([re]) => re.test(i.nombre)))}${(['Patata agria', 'Naranjas de zumo', 'Lechuga iceberg gorda'].includes(i.nombre) || i.nombre.startsWith('Patata pelada')) ? `<br><span style="font-size:10px;color:#7a1f1f">${formato(i)}</span>` : ''}${/huevo/i.test(i.nombre) ? `<br><span style="font-size:10px;color:#7a1f1f">Cartón de 30 huevos (2,5 docenas): ${e(i.precio * 2.5)} · Caja de 15 docenas (6 cartones de 30): ${e(i.precio * 15)}</span>` : ''}</td><td class=p>${e(i.precio)}</td><td class=u>${+i.precio === 0 ? 'con el pedido' : '/ ' + i.unidad}</td></tr>`).join('')).join('');
const F = [['01-patata-en-saco', 'Patata en saco'], ['02-patata-pelada-corte-baston-grueso', 'Patata pelada y cortada'], ['21-repollo', 'Repollo'], ['12-tomate-de-temporada', 'Tomate'],
  ['08-huevos', 'Huevos'], ['23-champinon-blanco-y-portobello', 'Champiñón'], ['28-naranja-de-zumo-calibre-5-6', 'Naranja de zumo'], ['36-aguacate-hass', 'Aguacate Hass'],
  ['53-pimiento-rojo', 'Pimiento rojo'], ['15-calabacin', 'Calabacín'], ['03-cebolla-morada', 'Cebolla morada'], ['30-manzana-golden-calibre-26', 'Manzana Golden'],
  ['25-setas-de-ostra', 'Setas'], ['22-alubia-blanca-y-alubia-pinta', 'Legumbres'], ['42-furgonetas-refrigeradas', 'Reparto refrigerado']];
const S = [['23-champinon-blanco-y-portobello', 'Champiñón blanco y portobello'], ['24-champinon-grande-y-gordo', 'Champiñón grande para rellenar'], ['25-setas-de-ostra', 'Setas de ostra en caja'],
  ['46-setas-de-ostra-de-cuenca', 'Setas de ostra de Cuenca (bandeja)'], ['26-niscalos', 'Níscalos (temporada)'], ['27-boletus', 'Boletus (temporada)'],
  ['08-huevos', 'Huevos morenos'], ['47-aguacates-recien-llegados', 'Aguacates'], ['48-patata-pelada-en-baston-al-vacio', 'Patata pelada en bastón']];
const img = f => 'data:image/jpeg;base64,' + fs.readFileSync(fotos + f + '.jpg').toString('base64');
const ficha = A => A.map(([f, t]) => `<figure><img src="${img(f)}"><figcaption>${t}</figcaption></figure>`).join('');
const fichas = F.map(([f, t]) => `<figure><img src="${img(f)}"><figcaption>${t}</figcaption></figure>`).join('');
const css = `@page{size:A4;margin:11mm}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font:11px Arial,sans-serif;color:#222;margin:0}h1{font-size:22px;margin:0;color:#7a1f1f}h2{font-size:15px;color:#7a1f1f;margin:10px 0 6px}
.s{color:#555;margin:3px 0 8px}.g{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}figure{margin:0}img{width:100%;height:128px;object-fit:cover;border-radius:6px}
figcaption{text-align:center;font-size:12px;font-weight:bold;margin-top:2px}.b{background:#fdf2e9;border-left:4px solid #e8742b;padding:7px 10px;margin:10px 0;font-size:11.5px;line-height:1.5}
.c{column-count:2;column-gap:22px}table{width:100%;border-collapse:collapse}td{padding:2.4px 4px;border-bottom:1px solid #eee}th{text-align:left;background:#7a1f1f;color:#fff;padding:3px 5px;font-size:11px;break-after:avoid}
tr{break-inside:avoid}.p{text-align:right;font-weight:bold;white-space:nowrap}.u{color:#666;white-space:nowrap}.n{color:#888;font-size:9.5px}.pg{break-before:page}.y td{background:#fff3a3}h3{font-size:13px;color:#7a1f1f;margin:12px 0 5px}
.f{margin-top:10px;font-size:10.5px;color:#333;border-top:2px solid #e8742b;padding-top:6px;line-height:1.5}`;
const pie = `<div class=f>Fernando Sanz · Ferjusanz · móvil 609 567 354 · WhatsApp pedidos 609 100 690<br>Ferjusanz Productos Hortofrutícolas S.L. · NIF B87446670 · Cuenta para pagos: ES63 2100 2441 8802 0016 4501<br>Catálogo completo con fotos en nuestra web: <a href="https://www.ferjusanz-frutas-verduras.es/productos/" style="color:#7a1f1f;font-size:12px">www.ferjusanz-frutas-verduras.es/productos/</a></div>`;
const html = `<!doctype html><meta charset=utf-8><style>${css}</style>
<h1>FERJUSANZ · Catálogo para ${cliente}</h1><div class=s>Patatas, frutas, verduras, huevos, setas, champiñones y legumbres · Mayorista en Mercamadrid</div>
<h2>Nuestro género</h2><div class=g>${fichas}</div>
<div class=b>Elegido cada mañana en Mercamadrid · Reparto en furgoneta refrigerada · <b>Sin pedido mínimo</b><br>
Pedidos por WhatsApp (609 100 690) o por llamada (609 567 354) el día anterior a cuando lo necesiten.<br>
Ofertas de la semana en nuestra web, pulse aquí: <a href="https://www.ferjusanz-frutas-verduras.es/lista-de-ofertas/" style="color:#7a1f1f">www.ferjusanz-frutas-verduras.es/lista-de-ofertas/</a></div></div>${pie}
<div class=pg><h1>Setas, champiñones y huevos</h1><div class=s>Setas y champiñón se venden por caja; en la lista va también lo que sale el kilo. Huevos morenos en cartones de 30.</div><div class=g>${ficha(S)}</div>
${(t => t ? `<table style="margin:8px 0">${t}</table>` : '')(L.filter(i => /champi|seta|portob/i.test(i.nombre)).map(i => `<tr><td>${i.nombre}${(k => k ? ` <span style="color:#7a1f1f;font-size:10px">· sale a ${e(i.precio / k[1])} el kilo</span>` : '')(kgCaja.find(([re]) => re.test(i.nombre)))}</td><td class=p>${e(i.precio)}</td><td class=u>/ ${i.unidad}</td></tr>`).join(''))}
<div class=b>Níscalos y boletus de temporada: pídanos el precio del día.<br>Lo que no vea en el catálogo, pregúntenos: también legumbres, patata pelada y cortada y cuarta gama.<br>Cada semana le recomendamos productos y ofertas: <a href="https://www.ferjusanz-frutas-verduras.es/lista-de-ofertas/" style="color:#7a1f1f">www.ferjusanz-frutas-verduras.es/lista-de-ofertas/</a></div>${pie}</div>
<div class=pg><h1>Lista de precios · Hostelería</h1><div class=s>Precios para ${cliente} · semana del 15/12/2026 · € por la unidad indicada · Precio al kilo salvo que se indique otra unidad · Precios orientativos: en cada pedido, el precio del día según mercado · Cada semana le recomendamos productos y ofertas · <span style="background:#fff3a3;padding:0 4px">En amarillo: lo que mejor está de precio esta semana</span></div>
<div class=c><table>${tabla}</table></div>${pie}</div>`;
fs.writeFileSync(dir + `catalogo-${slug}.html`, html);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 800, height: 1100 } });
await p.setContent(html); await p.pdf({ path: dir + `Ferjusanz-${slug}.pdf`, format: 'A4', margin: { top: '11mm', bottom: '11mm', left: '11mm', right: '11mm' } });
await p.screenshot({ path: dir + `Ferjusanz-${slug}.jpg`, fullPage: true, type: 'jpeg', quality: 85 }); await b.close();
// Hoja de «Ofertas de esta semana»: lo marcado en amarillo, con foto si la hay.
const fotoOf = { ...Object.fromEntries(extras.filter(([n]) => n.startsWith('Patata pelada')).map(([n]) => [n, '02-patata-pelada-corte-baston-grueso'])), ...Object.fromEntries(extras.filter(([n]) => /pimiento rojo/i.test(n)).map(([n]) => [n, '53-pimiento-rojo'])), 'Patata agria': '01-patata-en-saco', 'Naranjas de zumo': '28-naranja-de-zumo-calibre-5-6', 'Repollo': '21-repollo', 'Calabaza': '17-calabaza', 'Huevos (tamaño L)': '08-huevos', 'Calabacín': '15-calabacin' };
const of = L.filter(i => buenos.has(i.nombre)).sort((a, b) => (fotoOf[b.nombre] ? 1 : 0) - (fotoOf[a.nombre] ? 1 : 0));
const tarjeta = i => `<div class=t>${fotoOf[i.nombre] ? `<img src="${img(fotoOf[i.nombre])}">` : ''}<div class=tn>${i.nombre.replace(' (tamaño L)', '')}</div><div class=tp>${e(i.precio)} <small>${porUnidad(i.unidad)}</small></div>${(x => x ? `<div class=tx>${x}</div>` : '')(formato(i) || (k => k ? `Sale a ${e(i.precio / k[1])} el kilo` : '')(kgCaja.find(([re]) => re.test(i.nombre))))}</div>`;
const htmlOf = `<!doctype html><meta charset=utf-8><style>${css}.o2{display:grid;grid-template-columns:repeat(${of.length > 12 ? 4 : 3},1fr);gap:9px}.t{border:2px solid #e8742b;border-radius:8px;padding:6px;background:#fff8d6;text-align:center}
.t img{height:${of.length > 12 ? 88 : 120}px}.tn{font-weight:bold;font-size:13px;margin-top:4px}.tp{font-size:20px;color:#7a1f1f;font-weight:bold}.tp small{font-size:11px;color:#666}.tx{font-size:11px;color:#7a1f1f;font-weight:bold}</style>
<h1>FERJUSANZ · Ofertas de esta semana</h1><div class=s>Para ${cliente} · del 15 al 19/12/2026 · Lo que mejor está de precio en Mercamadrid esta semana</div>
${notaTomate ? `<div class=b style="margin:0 0 8px">${notaTomate}</div>` : ''}<div class=o2>${of.map(tarjeta).join('')}</div>
<div class=b>Pedidos por WhatsApp (609 100 690) o por llamada (609 567 354) el día anterior a cuando lo necesiten · <b>Sin pedido mínimo</b><br>
El resto del género, en el catálogo y en nuestra web: <a href="https://www.ferjusanz-frutas-verduras.es/lista-de-ofertas/" style="color:#7a1f1f">www.ferjusanz-frutas-verduras.es/lista-de-ofertas/</a></div>${pie}`;
fs.writeFileSync(dir + `ofertas-${slug}.html`, htmlOf);
const b2 = await chromium.launch(); const p2 = await b2.newPage();
await p2.setContent(htmlOf); await p2.pdf({ path: dir + `Ferjusanz-${slug}-ofertas.pdf`, format: 'A4', margin: { top: '11mm', bottom: '11mm', left: '11mm', right: '11mm' } }); await b2.close();
console.log(L.length, 'productos');
