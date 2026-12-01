// Lista de precios de Diana (IFEMA) en PDF, sacada de la lista «Diana (IFEMA)» de la base real (mismo formato que la del 30/11).
// Uso: NODE_USE_ENV_PROXY=1 node docs/listas/diana-lista.mjs  → docs/listas/Ferjusanz_Lista_precios_Diana.pdf
import { createRequire } from 'module';
const { chromium } = createRequire('/home/user/ferjusanz-app/')('playwright');
const r = await fetch('https://api.supabase.com/v1/projects/hvydnjaswdexttogsyen/database/query', {
  method: 'POST', headers: { Authorization: 'Bearer proxy-injected', 'Content-Type': 'application/json' },
  body: JSON.stringify({ query: "select i.nombre,i.precio,i.unidad,i.nota from listas_precios_items i join listas_precios l on l.id=i.lista_id where l.nombre='Diana (IFEMA)' order by i.orden" }) });
const P = await r.json();
if (!Array.isArray(P) || P.length < 50) throw new Error('Lista de Diana no leída: ' + JSON.stringify(P).slice(0, 200));
// Primer producto de cada apartado
const SEC = { 'Patata agria': 'Patatas y cebollas', 'Tomate pera': 'Tomates', 'Pimiento verde especial extra para asar': 'Verduras',
  'Lechuga iceberg': 'Lechugas y hierbas', 'Limón nuevo': 'Fruta', 'Huevos L': 'Otros' };
console.assert(Object.keys(SEC).every(n => P.some(x => x.nombre === n)), 'apartados');
const e = n => Number(n).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const filas = P.map(x => (SEC[x.nombre] ? `<tr class=sec><td colspan=3>${SEC[x.nombre]}</td></tr>` : '') +
  `<tr><td>${x.nombre}</td><td class=p>${x.nota || e(x.precio)}</td><td class=u>/ ${x.unidad}</td></tr>`).join('');
const html = `<!doctype html><meta charset=utf-8><style>@page{size:A4;margin:12mm 0}*{box-sizing:border-box}body{margin:0;font:13.5px/1.4 Arial,sans-serif}
.li{width:210mm;padding:2mm 13mm 10mm;color:#000}.lg{color:#2e6b30;font-weight:bold;font-size:38px}.lm{color:#888}
h1{font-size:23px;margin:6mm 0 0}table{width:100%;border-collapse:collapse;margin-top:5mm}td{padding:1.05mm 3mm;border-bottom:1px solid #e6e6e6}
td.p{text-align:right;white-space:nowrap;width:28mm}td.u{width:26mm;white-space:nowrap}tr{page-break-inside:avoid}
tr.sec td{background:#2e6b30;color:#fff;font-weight:bold;border:0}.pi{margin-top:6mm;font-size:13px}.pi b{color:#2e6b30;font-size:15px}</style>
<div class=li><div class=lg>FERJUSANZ</div><div class=lm>Productos Hortofrutícolas · Mercamadrid · 3.ª generación</div>
<h1>Lista de precios · Diana</h1><div class=lm>Hostelería · diciembre 2026 · Precios por unidad indicada, IVA 4 % no incluido. Precios sujetos a mercado.</div>
<table>${filas}</table>
<p class=pi><b>Sin pedido mínimo · Si no ve algún producto, pregúntenos y se lo buscamos · Ofertas de la semana en www.ferjusanz-frutas-verduras.es</b><br>
Fernando Sanz · 609 567 354 (llamada o WhatsApp) · ferjusanzfacturas@gmail.com · www.ferjusanz-frutas-verduras.es</p></div>`;
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 794, height: 1123 } });
await p.setContent(html);
await p.pdf({ path: new URL('Ferjusanz_Lista_precios_Diana.pdf', import.meta.url).pathname, format: 'A4', printBackground: true });
await b.close();
console.log(P.length, 'productos');
