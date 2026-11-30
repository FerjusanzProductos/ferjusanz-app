// Lista de legumbres y arroz para universidades (Tito, 30/11/2026). Solo €/kg: no se sabe cuánto trae cada saco.
// Precio = coste de la lista del proveedor (foto 30/11; lo escrito a mano manda) + 0,25 €/kg en legumbre y + 0,15 €/kg en arroz.
// Excepciones de Tito: lenteja castellana + 0,20 (para no pasar a Makro) y alubia pinta a 2,10 (Makro está a 2,07; a coste).
// Uso: node docs/universidades/legumbres.mjs <carpeta de salida>  → Ferjusanz-Complutense-legumbres-arroz.pdf / .jpg
import { execSync } from 'child_process'; import { createRequire } from 'module';
const { chromium } = createRequire('/home/user/ferjusanz-app/')('playwright');
const D = process.argv[2] || '.', W = 'https://www.ferjusanz-frutas-verduras.es';
const e = n => n.toFixed(2).replace('.', ',') + ' €';
const r2 = n => Math.round(n * 100) / 100;
const leg = [ // [producto, coste €/kg, margen]
  ['Alubia blanca de riñón', 2.00], ['Alubia pinta', 2.10, 0], ['Alubia morada', 2.30], ['Alubia canela', 2.50],
  ['Alubia carilla', 2.00], ['Alubia planchada', 3.50], ['Alubia de Tolosa', 5.40], ['Alubia caparrón', 4.40],
  ['Alubia arrocina', 1.70], ['Alubia verdina', 12.00], ['Fabada', 9.80], ['Judión', 6.00], ['Judión mediano', 3.20],
  ['Frijol negro', 2.00], ['Garbanzo castellano', 1.60], ['Garbanzo pedrosillano', 1.30], ['Garbanzo gordo', 2.60],
  ['Lenteja castellana', 1.50, 0.20], ['Lenteja pardina', 1.80], ['Lenteja verdina (Estón)', 1.30], ['Lenteja roja', 1.60], ['Lenteja caviar', 2.00],
].map(([n, c, m = 0.25]) => [n, r2(c + m), c]);
const arroz = [['Arroz extra', 1.50], ['Arroz largo', 1.50], ['Arroz integral', 1.70], ['Arroz vaporizado', 1.35], ['Arroz basmati', 2.40]]
  .map(([n, c]) => [n, r2(c + 0.15), c]);
console.assert([...leg, ...arroz].every(([, p, c]) => p >= c), 'nunca por debajo de la compra');
console.assert(leg.find(l => l[0] === 'Garbanzo castellano')[1] === 1.85 && arroz[0][1] === 1.65, 'cuentas');

const filas = l => l.map(([n, p]) => `<tr><td>${n}</td><td class=p>${e(p)}</td></tr>`).join('');
const cab = '<tr><th></th><th>€ / kg</th></tr>';
const html = `<!doctype html><meta charset=utf-8><style>
@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;font:13px/1.4 Arial,sans-serif;color:#2a2320}a{color:inherit;text-decoration:none}
.top{background:#7a1f1f;color:#fff;padding:8mm 13mm 6mm}.top h1{margin:0;font-size:30px;letter-spacing:1px}.top p{margin:3px 0 0;color:#f6dcc8;font-size:12px}
.para{margin-top:4mm;font-size:17px;color:#f39a5c;font-weight:bold}.pg{padding:4mm 13mm}
h2{font-size:17px;color:#7a1f1f;margin:4mm 0 1.5mm;border-bottom:2px solid #e8742b;padding-bottom:1mm}
.c{display:flex;gap:8mm;align-items:flex-start}.c>div{flex:1}table{width:100%;border-collapse:collapse}
td,th{padding:1.1mm 2mm;border-bottom:1px solid #eee}th{font-size:11px;color:#777;text-align:right;font-weight:normal}
td.p{text-align:right;font-weight:bold;white-space:nowrap;color:#7a1f1f}td.s{text-align:right;white-space:nowrap;color:#555}
.nota{font-size:11px;color:#666}.pie{margin-top:3mm;padding-top:2.5mm;border-top:2px solid #e8742b;font-size:11px;color:#555}</style>
<div class=top><h1>FERJUSANZ</h1><p>Patatas, frutas, verduras, huevos, setas, champiñones y legumbres · Mercamadrid</p>
<div class=para>Para Juanjo · Informática y Documentación · Universidad Complutense</div></div>
<div class=pg>
<p>Hola, Juanjo:</p><p>Aquí tienes los precios de legumbres y arroz. Os lo llevamos junto con la fruta y la verdura, en el mismo reparto.</p>
<div class=c><div><h2>Legumbres</h2><table>${cab}${filas(leg.slice(0, 14))}</table></div>
<div><h2>Legumbres</h2><table>${cab}${filas(leg.slice(14))}</table>
<h2>Arroz</h2><table>${cab}${filas(arroz)}</table></div></div>
<p class=nota>Precios + IVA (4 %). Semana del 30/11/2026. Si necesitáis otra variedad, pedídnosla.</p>
<div class=pie><b>Fernando Sanz</b> · FERJUSANZ PRODUCTOS HORTOFRUTÍCOLAS S.L. · Móvil 609 567 354 · WhatsApp pedidos 609 100 690 · <a href="${W}">www.ferjusanz-frutas-verduras.es</a></div>
</div>`;
const b = await chromium.launch(); const p = await b.newPage({ deviceScaleFactor: 2 });
await p.setContent(html); await p.pdf({ path: `${D}/Ferjusanz-Complutense-legumbres-arroz.pdf`, format: 'A4', printBackground: true });
await p.setViewportSize({ width: 794, height: 1123 }); await p.screenshot({ path: `${D}/Ferjusanz-Complutense-legumbres-arroz.png`, fullPage: true });
const texto = await p.evaluate(() => document.body.innerText); await b.close();
execSync(`python3 -c "from PIL import Image;Image.open('${D}/Ferjusanz-Complutense-legumbres-arroz.png').convert('RGB').save('${D}/Ferjusanz-Complutense-legumbres-arroz.jpg',quality=90)"`);
execSync(`rm '${D}/Ferjusanz-Complutense-legumbres-arroz.png'`);
console.log(texto);
