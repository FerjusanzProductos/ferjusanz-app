// Albarán para mandar por WhatsApp mientras no se usa la app de verdad (Tito, 12/12/2026: «un albarán para enviárselo… lo mismo con otros clientes que llevo hoy… todo eso registrado»).
// Uso: NODE_USE_ENV_PROXY=1 node scripts/albaran-whatsapp.mjs docs/albaranes-whatsapp/<fecha>-<CLIENTE>.json
// Rellena solo lo que falte en cada línea y vuelve a guardar el JSON (registro), más el PDF y el JPG para el cliente:
//  - lote: el de la compra de ese día o del anterior (tabla lotes; «lote_de» para tomarlo de otro código, p. ej. tomate comprado como 91).
//  - precio: «precio» puesto a mano > compra + «margen» > último precio de Golden a ese cliente > lo que vendemos en Golden (mediana 30 días) > compra + 0,40. Nunca por debajo de compra + 0,15.
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const q = async sql => { const r = await fetch('https://api.supabase.com/v1/projects/hvydnjaswdexttogsyen/database/query', {
  method: 'POST', headers: { Authorization: 'Bearer proxy-injected', 'Content-Type': 'application/json' }, body: JSON.stringify({ query: sql }) });
  if (!r.ok) throw new Error('Supabase ' + r.status + ': ' + (await r.text()).slice(0, 200)); return r.json(); };
const s = v => "'" + String(v).replace(/'/g, "''") + "'";
const r2 = n => Math.round(n * 100) / 100;
const eur = n => Number(n).toFixed(2).replace('.', ',');
const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const fich = path.resolve(process.argv[2] || ''); const A = JSON.parse(fs.readFileSync(fich, 'utf8'));
const ayer = new Date(Date.parse(A.fecha) - 864e5).toISOString().slice(0, 10);
const [cli] = await q(`select codigo,nombre,nombre_comercial,direccion,localidad,nif,recargo_equivalencia from clientes where codigo=${s(A.cliente)}`);
if (!cli) throw new Error('No existe el cliente ' + A.cliente);
if (A.razon_social) cli.nombre = A.razon_social; // si la ficha de la app no la tiene
for (const l of A.lineas) {
  const [p] = await q(`select codigo,coalesce(nombre_albaran,nombre) nombre,iva from productos where codigo=${s(l.codigo)}`);
  // Hay códigos que solo están en Golden (p. ej. 10-CA): valen si el JSON trae nombre e IVA.
  if (!p && (l.nombre == null || l.iva == null)) throw new Error('No existe el producto ' + l.codigo);
  l.nombre ??= p.nombre; l.iva ??= Number(p.iva);
  if (l.lote === undefined) {
    const [lt] = await q(`select l.codigo_lote,l.precio_compra,c.fecha,pr.nombre prov from lotes l join productos p on p.id=l.producto_id join compras c on c.id=l.compra_id left join proveedores pr on pr.id=c.proveedor_id
      where p.codigo=${s(l.lote_de || l.codigo)} and c.fecha between ${s(ayer)} and ${s(A.fecha)} order by c.fecha desc, l.precio_compra desc limit 1`);
    l.lote = lt ? lt.codigo_lote : null;
    if (lt) Object.assign(l, { compra: Number(lt.precio_compra), compra_fecha: lt.fecha, proveedor: lt.prov });
  }
  if (l.precio == null) {
    const [g] = await q(`select l.precio,a.fecha from golden_albaranes a join golden_albaran_lineas l on l.serie=a.serie and l.numero=a.numero where a.cliente_codigo=${s(A.cliente)} and l.producto_codigo=${s(l.codigo)} order by a.fecha desc limit 1`);
    // Tito, 12/12/2026: «¿por qué no pones para ganar?» → lo que vendemos ese producto en Golden (mediana de 30 días), no la lista Hostelería, que iba por debajo.
    const [h] = await q(`select percentile_cont(0.5) within group (order by l.precio) precio from golden_albaranes a join golden_albaran_lineas l on l.serie=a.serie and l.numero=a.numero where a.fecha>=${s(A.fecha)}::date-30 and l.producto_codigo=${s(l.codigo)} and l.precio>0`);
    if (l.margen != null && l.compra != null) [l.precio, l.precio_origen] = [r2(l.compra + l.margen), `compra ${l.compra} + margen ${l.margen}`];
    else if (g) [l.precio, l.precio_origen] = [Number(g.precio), 'último precio de Golden a este cliente (' + g.fecha + ')'];
    else if (h && h.precio != null) [l.precio, l.precio_origen] = [r2(Number(h.precio)), 'lo que vendemos en Golden (mediana 30 días)'];
    else if (l.compra != null) [l.precio, l.precio_origen] = [r2(l.compra + 0.4), 'compra + 0,40'];
    else throw new Error('Sin precio para ' + l.codigo + ': ponlo a mano en el JSON');
  }
  if (l.compra != null && l.precio < l.compra + 0.15) throw new Error(`${l.codigo}: precio ${l.precio} sin ganancia (compra ${l.compra})`);
  l.importe = r2(l.cantidad * l.precio);
}
const bases = {}; for (const l of A.lineas) bases[l.iva] = r2((bases[l.iva] || 0) + l.importe);
const RE = { 4: 0.5, 10: 1.4, 21: 5.2 };
const iva = Object.keys(bases).map(Number).sort((a, b) => a - b).map(t => ({ t, base: bases[t], cuota: r2(bases[t] * t / 100), re: cli.recargo_equivalencia ? r2(bases[t] * RE[t] / 100) : 0 }));
A.total = r2(iva.reduce((n, f) => n + f.base + f.cuota + f.re, 0));
fs.writeFileSync(fich, JSON.stringify(A, null, 2) + '\n');

const logo = 'data:image/png;base64,' + fs.readFileSync(path.resolve('public/pres/logo.png')).toString('base64');
const fecha = A.fecha.split('-').reverse().join('/');
const html = `<!DOCTYPE html><html lang="es"><meta charset="utf-8"><style>
body{font-family:Arial,sans-serif;color:#111;margin:0;padding:22px;width:740px;font-size:13px}
.cab{display:flex;justify-content:space-between;gap:12px;border-bottom:2px solid #111;padding-bottom:8px}
.cab img{height:46px;display:block;margin-bottom:4px}.emp div{font-size:11px}.num{text-align:right;font-size:12px}.num b{display:block;font-size:20px}
.cli{margin:10px 0;padding:8px;border:1px solid #999;border-radius:6px}
table{width:100%;border-collapse:collapse}th,td{border-bottom:1px solid #ccc;padding:5px 4px;text-align:left;vertical-align:top}th{background:#eee}.d{text-align:right;white-space:nowrap}
.tz{font-size:10px;color:#444}.tot{margin-top:10px;margin-left:auto;width:60%}.tot td{border:0;padding:2px 4px}.totiva{text-align:right;font-size:17px;margin-top:6px}
.cond{margin-top:12px;font-size:11px;color:#444}</style><body>
<div class="cab"><div class="emp"><img src="${logo}" alt="Ferjusanz"><b>FERJUSANZ PRODUCTOS HORTOFRUTÍCOLAS S.L.</b><div>Mayoristas de patatas, frutas, verduras, huevos, setas, champiñones y legumbres</div><div>Tels: 91 763 21 86 · Móviles: 609 100 690 – 616 439 157</div><div>Carare, 2 – 28033 Madrid · ferjusanz@hotmail.com</div></div>
<div class="num">ALBARÁN<b>${esc(A.numero || '')}</b>Fecha: ${fecha}</div></div>
<div class="cli"><b>${esc(cli.nombre_comercial || cli.nombre)}</b>${cli.nombre_comercial ? '<br>' + esc(cli.nombre) : ''}<br>${esc([cli.direccion, cli.localidad].filter(Boolean).join(' · '))}${A.domicilio_fiscal ? '<br>Domicilio fiscal: ' + esc(A.domicilio_fiscal) : ''}${cli.nif ? '<br>NIF: ' + esc(cli.nif) : ''}</div>
<table><thead><tr><th>Artículo</th><th class="d">Pedido</th><th class="d">Cantidad</th><th class="d">Precio</th><th class="d">Importe</th></tr></thead><tbody>
${A.lineas.map(l => `<tr><td>${esc(l.nombre)}${l.lote ? '<div class="tz">Lote: ' + esc(l.lote) + '</div>' : ''}</td><td class="d">${esc(l.pedido)}</td><td class="d"><b>${eur(l.cantidad).replace(/,00$/, '')} ${esc(l.unidad + (l.cantidad > 1 && !/^kg$|s$/.test(l.unidad) ? 's' : ''))}</b></td><td class="d">${eur(l.precio)} €</td><td class="d">${eur(l.importe)} €</td></tr>`).join('')}
</tbody></table><table class="tot"><tbody>${iva.map(f => `<tr><td>Base imponible ${f.t} %</td><td class="d">${eur(f.base)} €</td><td>IVA ${f.t} %</td><td class="d">${eur(f.cuota)} €</td></tr>` + (f.re ? `<tr><td></td><td></td><td>Rec. equiv.</td><td class="d">${eur(f.re)} €</td></tr>` : '')).join('')}</tbody></table>
<div class="totiva">TOTAL: <b>${eur(A.total)} €</b> <span style="font-size:11px">(IVA incluido)</span></div><div class="cond">PENDIENTE DE FACTURA</div></body></html>`;
const base = fich.replace(/\.json$/, '');
const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 784, height: 600 }, deviceScaleFactor: 2 });
await pg.setContent(html, { waitUntil: 'load' });
await pg.screenshot({ path: base + '.jpg', fullPage: true, type: 'jpeg', quality: 90 });
await pg.pdf({ path: base + '.pdf', format: 'A4', printBackground: true, margin: { top: '8mm', bottom: '8mm', left: '8mm', right: '8mm' } });
await b.close();
for (const l of A.lineas) console.log(`${l.codigo.padEnd(6)} ${l.nombre.padEnd(26)} ${String(l.cantidad).padStart(5)} ${l.unidad.padEnd(7)} ${eur(l.precio).padStart(6)} ${eur(l.importe).padStart(7)}  lote ${l.lote || '—'}  compra ${l.compra ?? '—'}  (${l.precio_origen || 'a mano'})`);
console.log('TOTAL', eur(A.total), '→', path.relative(process.cwd(), base) + '.pdf / .jpg');
