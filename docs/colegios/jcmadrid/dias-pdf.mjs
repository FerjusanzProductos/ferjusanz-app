// Calendario de entregas para Miguel (sin nombres de repartidores) → PDF y JPG
import fs from 'fs'; import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const D = '/home/user/ferjusanz-app/docs/colegios/jcmadrid/';
const dias = [
  ['Lunes', '7:30 – 13:00', ['Amós Acero', 'Francisco de Luis', 'Loyola de Palacio', 'Conde Romanones', 'Calderón de la Barca', 'Trilema El Pilar']],
  ['Miércoles', '7:30 – 13:00', ['Tolosa Latour', 'San Roque', 'Jaime Vera', 'Reina Victoria', 'Emilia Pardo Bazán']],
  ['Jueves', '7:45 – 13:00', ['Fray Junípero Serra', 'Winston Churchill', 'Valle-Inclán', 'República de Venezuela', 'Pinar de San José']]];
const zona = {"Amós Acero": "Puente de Vallecas", "Francisco de Luis": "Moratalaz", "Loyola de Palacio": "Villa de Vallecas", "Conde Romanones": "Ciudad Lineal", "Calderón de la Barca": "Barajas", "Trilema El Pilar": "Barrio del Pilar", "Tolosa Latour": "Entrevías", "San Roque": "Villaverde", "Jaime Vera": "Tetuán", "Reina Victoria": "Salamanca", "Emilia Pardo Bazán": "Centro", "Fray Junípero Serra": "Valderribas", "Winston Churchill": "Vicálvaro", "Valle-Inclán": "San Blas", "República de Venezuela": "Usera", "Pinar de San José": "Carabanchel"};
const otras = [['Amós Acero, Francisco de Luis, Conde Romanones', 'martes o viernes'], ['Fray Junípero Serra, Winston Churchill, Valle-Inclán', 'martes o viernes'],
  ['Trilema El Pilar', 'viernes'], ['Tolosa Latour', 'lunes'], ['San Roque, República de Venezuela, Pinar de San José', 'miércoles o jueves'], ['Jaime Vera', 'jueves']];
console.assert(dias.every(d => d[2].every(c => zona[c])), 'zona de cada colegio');
console.assert(dias.reduce((s, d) => s + d[2].length, 0) === 16, '16 colegios');
const html = `<!doctype html><meta charset=utf-8><style>
body{font:15px/1.45 Arial,sans-serif;color:#222;margin:0;padding:28px 34px;width:760px}
h1{color:#1f5f2e;font-size:25px;margin:0}.sub{color:#555;margin:4px 0 18px}
.dias{display:flex;gap:12px}.dia{flex:1;border:1px solid #d6e6d8;border-radius:10px;overflow:hidden}
.dia h2{margin:0;background:#1f5f2e;color:#fff;font-size:18px;padding:8px 12px;display:flex;justify-content:space-between;align-items:baseline}
.dia h2 small{font-size:13px;font-weight:normal;opacity:.9}.dia .l{padding:8px 12px}.dia p{margin:0;padding:5px 0;border-bottom:1px solid #eee}.dia p:last-child{border:0}.z{color:#888;font-size:12px}
h3{color:#1f5f2e;margin:20px 0 6px;font-size:16px}table{border-collapse:collapse;width:100%}td{padding:5px 8px;border-bottom:1px solid #eee}td:last-child{white-space:nowrap;font-weight:bold;color:#1f5f2e}
.nota{background:#f4f8f4;border-radius:10px;padding:10px 14px;margin-top:16px}.firma{margin-top:16px;border-top:3px solid #1f5f2e;padding-top:10px;color:#333}
</style>
<h1>Entregas de fruta en los colegios</h1><p class=sub>Propuesta de Ferjusanz para Miguel del Peral · cada colegio, siempre el mismo día, cada vez que haga el pedido</p>
<div class=dias>${dias.map(([d, h, c]) => `<div class=dia><h2>${d}<small>${h}</small></h2><div class=l>${c.map(x => `<p>${x} <span class=z>${zona[x]}</span></p>`).join('')}</div></div>`).join('')}</div>
<h3>Si a algún colegio le viene mejor otro día</h3><table>${otras.map(([c, d]) => `<tr><td>${c}</td><td>${d}</td></tr>`).join('')}</table>
<div class=nota><b>Para cerrarlo nos falta saber:</b> a qué hora abren por la mañana, con quién dejamos la fruta en cada colegio y cuáles son los tres que están en reformas. Empezamos la semana del 11 de enero. Sin pedido mínimo y sin cobrar el reparto.</div>
<div class=firma><b>Fernando Sanz</b> · Ferjusanz · 609 567 354 · ferjusanzfacturas@gmail.com<br><small>Empresa familiar de Madrid, tercera generación, más de 60 años en el sector.</small></div>`;
fs.writeFileSync(D + 'entregas-colegios.html', html);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 830, height: 900 }, deviceScaleFactor: 2 });
await p.setContent(html); await p.pdf({ path: D + 'Ferjusanz-entregas-colegios.pdf', format: 'A4', printBackground: true, pageRanges: '1' });
await p.screenshot({ path: D + 'Ferjusanz-entregas-colegios.jpg', fullPage: true, type: 'jpeg', quality: 90 }); await b.close(); console.log('ok');
