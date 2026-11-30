// Lista de precios personal para Mis Sueños Mágicos (Raquel), precios que dio Tito el 30/11/2026
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const filas = [['Patatas nuevas',0.57,'kg'],['Zanahoria',0.80,'kg'],['Calabacín',1.40,'kg'],['Calabaza',0.80,'kg'],['Puerro',1.60,'kg'],
 ['Cebolla gorda calibre 2-3',0.57,'kg'],['Ajo extra',3.10,'kg'],['Ajo pelado',3.50,'kg'],['Tomate pera',1.20,'kg'],['Limones',1.20,'kg'],['Nabos',1.90,'kg'],
 ['Pimiento verde',1.70,'kg'],['Pimiento rojo',2.20,'kg'],['Repollo',0.95,'kg'],['Naranja de zumo',0.85,'kg'],['Manzana Golden calibre 20',1.80,'kg'],
 ['Pera Conferencia calibre 20',1.90,'kg'],['Banana',1.30,'kg'],['Clementina',1.25,'kg'],['Apio',1.40,'manojo'],['Coliflor',0.53,'pieza']];
console.assert(filas.length === 21 && filas.every(f => f[1] > 0));
const e = n => n.toFixed(2).replace('.', ',') + ' €';
const tr = filas.map(([n, p, u]) => `<tr><td>${n}</td><td class=p>${e(p)}</td><td class=u>/ ${u}</td></tr>`).join('');
const css = `body{font:12px Arial,sans-serif;color:#222;margin:0}h1{font-size:20px;margin:0;color:#7a1f1f}.s{color:#555;margin:2px 0 12px}
table{width:100%;border-collapse:collapse}td{padding:4px 6px;border-bottom:1px solid #eee}.p{text-align:right;font-weight:bold;white-space:nowrap}.u{color:#666;white-space:nowrap}
.f{margin-top:12px;font-size:10px;color:#444;border-top:2px solid #e8742b;padding-top:6px}`;
const pie = `<div class=f><b>Fernando Sanz</b> · móvil 609 567 354 · WhatsApp pedidos 609 100 690 · Tel. 91 763 21 86 · www.ferjusanz-frutas-verduras.es · Mercamadrid · Reparto refrigerado, sin pedido mínimo</div>`;
const b = await chromium.launch(); const p = await b.newPage();
await p.setContent(`<!doctype html><meta charset=utf-8><style>${css}</style><h1>FERJUSANZ · Precios para Mis Sueños Mágicos</h1><div class=s>Para Raquel · 30/11/2026 · € por unidad indicada, IVA aparte · según mercado (en cada pedido, el precio del día)</div><table>${tr}</table>${pie}`);
await p.pdf({ path: 'Ferjusanz-mis-suenos-magicos.pdf', format: 'A4', margin: { top: '14mm', bottom: '14mm', left: '16mm', right: '16mm' } });
await b.close();
