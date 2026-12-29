// Ahorro (cada semana / cada dos semanas) + días de entrega, en un solo PDF para Miguel. Antes: ahorro-frecuencia.py y dias-pdf.mjs
import fs from 'fs'; import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const D = '/home/user/ferjusanz-app/docs/colegios/jcmadrid/';
const c = JSON.parse(fs.readFileSync(D + 'cifras-frecuencia.json', 'utf8'));
const e = n => n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' }) + ' €';
const img = 'data:image/png;base64,' + fs.readFileSync(D + 'grafica-frecuencia.png').toString('base64');
const ent = fs.readFileSync(D + 'entregas-colegios.html', 'utf8');
const css = ent.match(/<style>([\s\S]*?)<\/style>/)[1], cuerpo = ent.split('</style>')[1];
const fila = (k, v) => `<tr><td>${k}</td><td>${v.pedidos}</td><td>${e(v.ahora)}</td><td>${e(v.nos)}</td><td><b>${e(v.ahorro)}</b></td></tr>`;
const html = `<!doctype html><meta charset=utf-8><style>${css}
.pag{break-after:page}.t2 td,.t2 th{padding:6px 8px;border-bottom:1px solid #e3e3e3;text-align:right}.t2 td:first-child,.t2 th:first-child{text-align:left}.t2 th{color:#1f5f2e;font-size:13px}
.t2 td:last-child{color:#1f5f2e}.precios{display:flex;gap:10px;margin:8px 0 4px}.precios div{flex:1;background:#f4f8f4;border-radius:8px;padding:8px 10px;font-size:13px}.precios b{display:block;font-size:17px;color:#1f5f2e}</style>
<div class=pag><h1>Lo que se ahorra con Ferjusanz</h1><p class=sub>Propuesta para Miguel del Peral · 13 colegios · mismas cantidades que pide ahora</p>
<div class=precios><div>Mandarina<b>desde 1,60 €/kg</b></div><div>Plátano<b>1,40 €/kg</b></div><div>Naranja<b>1,25 €/kg</b></div><div>Manzana golden cal. 24<b>1,30 €/kg</b></div><div>Pera conferencia cal. 24<b>1,85 €/kg</b></div></div>
<p>Cada pedido de los 13 colegios le cuesta ahora <b>${e(c.pedido_ahora)}</b>; con nosotros, <b>${e(c.pedido_nos)}</b>. Se ahorra <b>${e(c.ahorro_pedido)} en cada pedido</b>, pida cada semana o cada dos.</p>
<p class=nota style="margin-top:6px"><b>Sobre la mandarina:</b> hay muchos tipos y calidades. La vendemos desde <b>1,60 €/kg</b>. Las cuentas de esta hoja están hechas a 1,85 €/kg, por quedarnos cortos; con mandarina a 1,60 €/kg el ahorro sube a <b>${e(c.ahorro_pedido_160)} por pedido</b> (${e(c.escenarios['Cada semana'].ahorro_160)} hasta junio si pide cada semana, ${e(c.escenarios['Cada dos semanas'].ahorro_160)} si pide cada dos).</p>
<img src="${img}" style="width:100%;margin:6px 0">
<table class=t2><tr><th>Si pide…</th><th>Pedidos hasta junio</th><th>Ahora</th><th>Con Ferjusanz</th><th>Ahorro</th></tr>${Object.entries(c.escenarios).map(([k, v]) => fila(k, v)).join('')}</table>
<div class=nota>Desde la semana del 11 de enero hasta final de curso (${c.semanas} semanas). Sin pedido mínimo y sin cobrar el reparto. Si prefiere recibir la fruta cada semana, le llega más fresca y no le cuesta más.</div></div>
${cuerpo}`;
fs.writeFileSync(D + 'propuesta-completa.html', html);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 830, height: 1100 } });
await p.setContent(html); await p.pdf({ path: D + 'Ferjusanz-propuesta-colegios-completa.pdf', format: 'A4', printBackground: true });
await b.close(); console.log('ok');
