// Informe «Deudas de clientes» para el padre y Carmen (Tito, 24/11/2026): cliente por cliente, facturas pendientes de Golden con sus albaranes,
// lo pagado a cuenta (nota de Golden), lo que queda, cómo paga cada uno y lo que falta por apuntar. Solo datos REALES de Golden y fichas. Solo lee.
// Uso: NODE_USE_ENV_PROXY=1 node scripts/deudas-html.mjs   → docs/deudas.html (publicarla con el Artifact)
import { writeFileSync } from 'node:fs';

const sql = async q => {
  const r = await fetch('https://api.supabase.com/v1/projects/hvydnjaswdexttogsyen/database/query', {
    method: 'POST', headers: { Authorization: 'Bearer proxy-injected', 'Content-Type': 'application/json' }, body: JSON.stringify({ query: q }) });
  if (!r.ok) throw new Error('Supabase ' + r.status + ': ' + (await r.text()).slice(0, 200));
  return r.json();
};
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const r2 = n => Math.round((Number(n) || 0) * 100) / 100;
const eur = n => r2(n).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const num = (n, d) => (Number(n) || 0).toLocaleString('es-ES', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 3 });
const fecha = f => f ? new Date(f + 'T12:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: '2-digit' }) : '—';
const numGolden = (s, n) => (s ? s + '/' : '') + String(n || '').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const dias = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
const lit = a => a.map(x => "'" + String(x).replace(/'/g, "''") + "'").join(',');

const hoyS = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
const ini = hoyS.slice(0, 8) + '01', iniPasado = (() => { const d = new Date(ini + 'T12:00:00'); d.setMonth(d.getMonth() - 1); return d.toLocaleDateString('sv-SE'); })();
const mesN = f => new Date(f + 'T12:00:00').toLocaleDateString('es-ES', { month: 'long' });
const mesActual = mesN(ini), mesPasado = mesN(iniPasado);

const [[g], pend] = await Promise.all([
  sql(`select max(fecha)::text hasta from golden_facturas where not borrador`),
  sql(`select contador, codigo, nombre, serie, numero, fecha_factura::text ff, vencimiento::text v, total, observacion, observacion_partes partes, observacion_aviso aviso
       from golden_tesoreria where tipo = 'C' and estado = 'PEN' order by fecha_factura`),
]);
const cods = [...new Set(pend.map(t => String(t.codigo || '').toUpperCase()))];
const nums = pend.map(t => numGolden(t.serie, t.numero));
const [clis, lineas, cobros, fact, bases] = await Promise.all([
  sql(`select upper(codigo) cod, nombre, nombre_comercial, forma_pago, dias_pago, telefono, email, pago_frecuencia, pago_dia, pago_nota, nif, direccion from clientes where upper(codigo) in (${lit(cods)})`),
  sql(`select factura_numero f, albaran a, orden, descripcion d, cantidad c, precio p, iva, importe i from golden_lineas where factura_numero in (${lit(nums)}) and not coalesce(repetida, false) order by orden`),
  sql(`select upper(codigo) cod, fecha_factura::text ff, fecha_cobro_pago::text fc, total from golden_tesoreria
       where tipo = 'C' and estado = 'CO' and upper(codigo) in (${lit(cods)}) and fecha_factura >= current_date - 365 order by fecha_cobro_pago desc`),
  sql(`select upper(cliente_codigo) cod, serie, fecha::text f from golden_facturas where not borrador and fecha >= current_date - 150 and upper(cliente_codigo) in (${lit(cods)})`),
  sql(`select numero, base from golden_facturas where numero in (${lit(nums)})`),
]);
const baseDe = Object.fromEntries(bases.map(b => [b.numero, Number(b.base)]));
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const nomMes = m => { const [a, n] = m.split('-'); return MESES[+n - 1] + ' ' + a; };

/* Cómo paga, deducido de Golden (misma regla que la app, Deudas › Forma de pago): facturas P de fin de mes = al mes; tickets F1 = contado/semanal/quincenal */
const tipoPago = cod => {
  const fs = fact.filter(x => x.cod === cod), P = [...new Set(fs.filter(x => x.serie === 'P').map(x => x.f))].sort(), F = [...new Set(fs.filter(x => x.serie === 'F1').map(x => x.f))].sort();
  const gap = a => { if (a.length < 2) return null; const g = a.slice(1).map((d, i) => dias(a[i], d)).sort((m, n) => m - n); return g[Math.floor(g.length / 2)]; };
  if (!P.length && !F.length) return 'Sin compras en 5 meses';
  if (P.length >= F.length) { const x = gap(P); return x == null || x > 20 ? 'Al mes (factura a fin de mes)' : x > 10 ? 'Cada 15 días' : 'Cada semana'; }
  const x = gap(F); return x == null || x <= 5 || x > 20 ? 'Al contado' : x <= 10 ? 'Cada semana' : 'Cada 15 días';
};
/* Fecha en que le toca pagar: la apuntada en su ficha (📅 Cuándo paga) o supuesta (al mes = día 7 del mes siguiente). Misma regla que la app. */
const sumaD = (f, n) => { const d = new Date(f + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv-SE'); };
const prevista = (ff, frec, dia) => { if (frec === 'contado') return ff; if (frec === 'quincenal') return sumaD(ff, 15);
  if (frec === 'semanal') { if (!(dia >= 1 && dia <= 7)) return sumaD(ff, 7); let f = ff; do f = sumaD(f, 1); while (((new Date(f + 'T12:00:00').getDay() + 6) % 7) + 1 !== dia); return f; }
  const d = new Date(ff + 'T12:00:00'), fin = new Date(d.getFullYear(), d.getMonth() + 2, 0).getDate(); d.setDate(1); d.setMonth(d.getMonth() + 1); d.setDate(Math.min(dia || 7, fin)); return d.toLocaleDateString('sv-SE'); };
const FREC = { contado: 'Al contado', semanal: 'Cada semana', quincenal: 'Cada 15 días', mensual: 'Al mes' }, DSEM = ['', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const pagadoNota = t => r2((Array.isArray(t.partes) ? t.partes : []).reduce((a, p) => a + Number(p.importe || 0), 0));
const albPagados = t => new Set((Array.isArray(t.partes) ? t.partes : []).flatMap(p => p.albaranes || []));

const C = {};
for (const t of pend) {
  const cod = String(t.codigo || '').toUpperCase(), cl = clis.find(c => c.cod === cod) || {};
  const x = C[cod] || (C[cod] = { cod, nom: cl.nombre_comercial || (t.nombre || '').trim(), fiscal: (t.nombre || '').trim(), cl, fs: [], queda: 0, total: 0, antigua: 0, pasado: 0, actual: 0 });
  const pag = pagadoNota(t), queda = Math.max(0, r2(Number(t.total) - pag)); if (queda <= 0.009) continue;
  const ff = t.ff || t.v, num = numGolden(t.serie, t.numero), pagados = albPagados(t);
  const grupos = {}; for (const l of lineas.filter(l => l.f === num)) (grupos[l.a] = grupos[l.a] || { a: l.a, t: 0, prods: [] }).prods.push(l);
  for (const g of Object.values(grupos)) g.t = g.prods.reduce((s, l) => s + Number(l.i || 0), 0);
  const albs = Object.values(grupos).map(l => { const n = (String(l.a).match(/\/\s*(\d+)\s+de/) || [])[1]; return { txt: l.a ? String(l.a).replace(/^Alb\.\s*/, 'Albarán ') : 'Ticket (venta sin albarán)', n, t: r2(l.t), pagado: n && pagados.has(n), prods: l.prods }; }).sort((a, b) => a.txt.localeCompare(b.txt));
  x.fs.push({ t, num, ff, pag, queda, albs, edad: dias(ff, hoyS) }); x.queda += queda; x.total += Number(t.total);
  if (ff >= ini) x.actual += queda; else if (ff >= iniPasado) x.pasado += queda; else x.antigua += queda;
}
const lista = Object.values(C).filter(x => x.fs.length).sort((a, b) => b.queda - a.queda);
for (const x of lista) {
  const cs = cobros.filter(c => c.cod === x.cod && c.fc), ds = cs.map(c => dias(c.ff, c.fc)).filter(d => d >= 0).sort((a, b) => a - b);
  x.pago = tipoPago(x.cod); x.nCobros = cs.length; x.ultCobro = cs[0] ? cs[0].fc : null; x.medDias = ds.length ? ds[Math.floor(ds.length / 2)] : null;
  const frec = x.cl.pago_frecuencia || (/Al mes/.test(x.pago) ? 'mensual' : /semana/.test(x.pago) ? 'semanal' : /15/.test(x.pago) ? 'quincenal' : /contado/.test(x.pago) ? 'contado' : 'mensual');
  // Cada factura con su mes y el día en que le tocaba pagar (Tito, 2/12/2026: «que se puedan pinchar todos los meses… ponme la factura»)
  // Los que pagan a 2 o más meses llevan en la ficha «día 28» y la nota «hacia el día 5 a los 2 meses»: aquí manda la nota
  const aMeses = /d[ií]a (\d+) a los (\d+) meses/i.exec(x.cl.pago_nota || '');
  const vence = ff => { if (!aMeses) return prevista(ff, frec, x.cl.pago_frecuencia ? x.cl.pago_dia : null);
    const d = new Date(ff + 'T12:00:00'); d.setDate(1); d.setMonth(d.getMonth() + Number(aMeses[2])); d.setDate(Math.min(Number(aMeses[1]), new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return d.toLocaleDateString('sv-SE'); };
  for (const f of x.fs) { f.mes = f.ff.slice(0, 7); f.vence = vence(f.ff); f.vencida = f.vence < hoyS; }
  x.prev = x.fs.map(f => f.vence).sort()[0];
  x.vencido = r2(x.fs.filter(f => f.vencida).reduce((a, f) => a + f.queda, 0)); x.noVence = r2(x.queda - x.vencido);
  x.retraso = Math.max(0, ...x.fs.filter(f => f.vencida).map(f => dias(f.vence, hoyS)));
  x.cuando = x.cl.pago_frecuencia ? FREC[frec] + (frec === 'mensual' && x.cl.pago_dia ? ', día ' + x.cl.pago_dia + ' del mes siguiente' : frec === 'semanal' && x.cl.pago_dia ? ', los ' + DSEM[x.cl.pago_dia] : '') + (x.cl.pago_nota ? ' · ' + x.cl.pago_nota : '') : 'Sin apuntar (supuesto: ' + FREC[frec].toLowerCase() + ')';
  x.faltas = [];
  if (!x.cl.pago_frecuencia) x.faltas.push('Falta apuntar cuándo paga (ficha del cliente › «📅 Cuándo paga»).');
  if (!x.cl.telefono) x.faltas.push('Falta su teléfono en la ficha.');
  const viejasSinNota = x.fs.filter(f => f.edad > 60 && !f.pag);
  if (viejasSinNota.length) x.faltas.push(viejasSinNota.length + (viejasSinNota.length === 1 ? ' factura' : ' facturas') + ' de hace más de 2 meses sin ninguna nota de pago: ¿se cobró y no se marcó en Golden?');
  if (x.fs.some(f => f.t.aviso)) x.faltas.push('Hay una nota de Golden que no se entiende del todo (ver abajo).');
  if (!x.nCobros) x.faltas.push('No consta ningún cobro suyo en Golden en el último año.');
  // Pagó facturas más nuevas y esta sigue pendiente: lo normal es que esté cobrada y sin marcar (Tito, 25/11/2026)
  const ultFfCobrada = cs.filter(c => c.ff && c.fc > c.ff).map(c => c.ff).sort().pop(); // cobradas el mismo día = albaranes ya pagados: no cuentan como «pagó una más nueva»
  x.sospechosas = ultFfCobrada ? x.fs.filter(f => dias(f.ff, ultFfCobrada) > 20) : [];
  x.ultFfCobrada = ultFfCobrada;
  if (x.sospechosas.length) x.faltas.unshift(`Ya pagó la factura del ${fecha(ultFfCobrada)}, pero siguen pendientes ${x.sospechosas.map(f => f.num).join(', ')} (más antiguas): ¿están pagadas y sin marcar?`);
}
const sosp = lista.filter(x => x.sospechosas.length), sSosp = r2(sosp.reduce((a, x) => a + x.sospechosas.reduce((s, f) => s + f.queda, 0), 0));
const T = k => r2(lista.reduce((a, x) => a + x[k], 0));
const total = T('queda'), actual = T('actual'), pasado = T('pasado'), antigua = T('antigua'), realDeuda = r2(pasado + antigua), aCuenta = r2(pend.reduce((a, t) => a + Math.min(pagadoNota(t), Number(t.total)), 0));
const nViejas = lista.reduce((a, x) => a + x.fs.filter(f => f.edad > 60 && !f.pag).length, 0), sViejas = r2(lista.reduce((a, x) => a + x.fs.filter(f => f.edad > 60 && !f.pag).reduce((s, f) => s + f.queda, 0), 0));
const top3 = lista.slice(0, 3), sTop3 = r2(top3.reduce((a, x) => a + x.queda, 0));
const vencido = T('vencido'), noVence = T('noVence'), sinDia = lista.filter(x => !x.cl.pago_frecuencia);
const todas = lista.flatMap(x => x.fs.map(f => ({ x, f })));
const meses = [...new Set(todas.map(o => o.f.mes))].sort().reverse().map(m => { const fs = todas.filter(o => o.f.mes === m);
  return { m, nom: nomMes(m), n: fs.length, s: r2(fs.reduce((a, o) => a + o.f.queda, 0)), v: r2(fs.filter(o => o.f.vencida).reduce((a, o) => a + o.f.queda, 0)) }; });
// Datos de cada factura para verla entera y bajarla (PDF, JPG, Excel) sin salir del panel
const facturas = todas.map(({ x, f }) => ({ k: f.num, cod: x.cod, cli: x.nom, fiscal: x.fiscal, nif: x.cl.nif || '', dir: x.cl.direccion || '', tel: x.cl.telefono || '',
  num: f.num, ff: f.ff, mes: f.mes, vence: f.vence, vencida: f.vencida, retraso: f.vencida ? dias(f.vence, hoyS) : 0, total: r2(f.t.total), base: baseDe[f.num] ?? null,
  pag: f.pag, queda: f.queda, nota: f.t.observacion || '', sosp: x.sospechosas.includes(f), cuando: x.cuando,
  albs: f.albs.map(a => ({ txt: a.txt, pagado: !!a.pagado, t: a.t, l: a.prods.map(l => [l.d || '', Number(l.c) || 0, Number(l.p) || 0, Number(l.iva) || 0, Number(l.i) || 0]) })) }));

const filasXls = lista.flatMap(x => x.fs.flatMap(f => (f.albs.length ? f.albs : [{ txt: 'Ticket (venta sin albarán)', t: f.queda, pagado: false, prods: [{}] }]).flatMap(al => al.prods.map(l => ({
  Cliente: x.nom, 'Razón social': x.fiscal, Código: x.cod, Factura: f.num, Mes: nomMes(f.mes), 'Fecha factura': f.ff, 'Días': f.edad, 'Le tocaba pagar': f.vence, Vencida: f.vencida ? 'SÍ' : 'aún no', Albarán: al.txt, 'Importe albarán': al.t,
  'Estado albarán': al.pagado ? 'pagado a cuenta' : 'sin pagar', 'Total factura': r2(f.t.total), 'Pagado a cuenta (factura)': f.pag, 'Queda (factura)': f.queda,
  'Nota de Golden': f.t.observacion || '', 'Cómo paga (Golden)': x.pago, 'Cuándo paga (ficha)': x.cuando, 'Puede que esté pagada': x.sospechosas.includes(f) ? 'SÍ, revisar' : '', Producto: l.d || '', Cantidad: Number(l.c) || null, Precio: Number(l.p) || null, 'IVA %': Number(l.iva) || null, 'Importe producto': Number(l.i) || null })))));
const filasCli = lista.map(x => ({ Cliente: x.nom, Código: x.cod, 'Queda por cobrar': r2(x.queda), Vencido: x.vencido, 'Aún no vence': x.noVence, ...Object.fromEntries(meses.map(m => [m.nom, r2(x.fs.filter(f => f.mes === m.m).reduce((a, f) => a + f.queda, 0)) || null])),
  'Cómo paga (Golden)': x.pago, 'Cuándo paga (ficha)': x.cuando, 'Último cobro': x.ultCobro || '', Teléfono: x.cl.telefono || '', 'Falta apuntar': x.faltas.join(' | ') }));
const tarjeta = (cifra, txt, cls) => `<div class="t ${cls || ''}"><b>${cifra}</b><span>${txt}</span></div>`;
const filaCli = x => {
  const est = x.retraso > 30 ? 'roja' : x.vencido > 0.009 ? 'ambar' : 'gris';
  const facts = x.fs.map(f => `<div class="fra" data-mes="${f.mes}" data-q="${f.queda}">
  <div class="fra-c"><div><b>Factura ${esc(f.num)}</b> <small>del ${fecha(f.ff)} (${nomMes(f.mes)}) · hace ${f.edad} días</small><br>${f.vencida ? `<span class="chip r">Vencida: le tocaba el ${fecha(f.vence)} (hace ${dias(f.vence, hoyS)} días)</span>` : `<span class="chip v">Aún no toca: vence el ${fecha(f.vence)}</span>`}${x.sospechosas.includes(f) ? ' <span class="chip a">¿Pagada sin marcar?</span>' : ''}</div><div class="imp"><b>${eur(f.queda)}</b>${f.pag ? `<small>de ${eur(f.t.total)}</small>` : ''}</div></div>
  <div><button type="button" class="ver" data-ver="${esc(f.num)}">🧾 Ver la factura · PDF · JPG · Excel</button></div>
  ${f.pag ? `<div class="acta">Pagado a cuenta: <b>${eur(f.pag)}</b> · según la nota de Golden: «${esc(f.t.observacion)}»</div>` : ''}
  ${f.t.aviso ? `<div class="avi">⚠️ ${esc(f.t.aviso)}</div>` : ''}
  ${f.albs.length ? `<details open><summary>${f.albs.length} ${f.albs.length === 1 ? 'albarán' : 'albaranes'}</summary>${f.albs.map(a => `<details class="alb${a.pagado ? ' pg' : ''}"><summary><span>${esc(a.txt)}</span><span class="est">${a.pagado ? 'pagado a cuenta' : 'sin pagar'}</span><b class="n">${eur(a.t)}</b></summary>
<table class="ped"><thead><tr><th>Producto</th><th class="n">Cant.</th><th class="n">Precio</th><th class="n">Importe</th></tr></thead><tbody>${a.prods.map(l => `<tr><td>${esc(l.d)}</td><td class="n">${num(l.c)}</td><td class="n">${num(l.p, 2)} €</td><td class="n">${eur(l.i)}</td></tr>`).join('')}</tbody></table></details>`).join('')}</details>` : `<div class="sub">Ticket de venta directa: sin albaranes en Golden.</div>`}
</div>`).join('');
  return `<article class="cli ${est}" data-cod="${esc(x.cod)}" id="c-${esc(x.cod.replace(/[^A-Z0-9]/g, ''))}">
<header><div><h3>${esc(x.nom)}</h3><small>${esc(x.fiscal)} · código ${esc(x.cod)}</small></div><div class="imp"><b data-tot>${eur(x.queda)}</b><small data-nf>${x.fs.length} ${x.fs.length === 1 ? 'factura' : 'facturas'}</small></div></header>
<dl class="pago">
  <div><dt>Cómo paga (según Golden)</dt><dd>${esc(x.pago)}</dd></div>
  <div><dt>Ficha de la app</dt><dd>${x.cl.forma_pago === 'contado' ? 'Contado' : 'Crédito'}${x.cl.dias_pago != null ? ', ' + x.cl.dias_pago + ' días' : ', sin días de plazo'}</dd></div>
  <div><dt>Último cobro en Golden</dt><dd>${x.ultCobro ? fecha(x.ultCobro) + (x.medDias != null ? ` · suele tardar ${x.medDias} días` : '') : 'ninguno en un año'}</dd></div>
  <div><dt>Cuándo paga (ficha)</dt><dd>${esc(x.cuando)}</dd></div>
  <div><dt>Le tocaba pagar</dt><dd>${x.prev < hoyS ? `<span class="r">el ${fecha(x.prev)} (hace ${dias(x.prev, hoyS)} días)</span>` : 'el ' + fecha(x.prev)}</dd></div>
  <div><dt>Reparto por meses</dt><dd>${meses.filter(m => x.fs.some(f => f.mes === m.m)).map(m => { const s = r2(x.fs.filter(f => f.mes === m.m).reduce((a, f) => a + f.queda, 0)); return `${m.nom}: ${x.fs.some(f => f.mes === m.m && f.vencida) ? `<span class="r">${eur(s)}</span>` : eur(s)}`; }).join(' · ')}</dd></div>
  <div><dt>Vencido / aún no toca</dt><dd>${x.vencido > 0.009 ? `<span class="r">${eur(x.vencido)} vencido</span>` : 'nada vencido'}${x.noVence > 0.009 ? ' · ' + eur(x.noVence) + ' aún no' : ''}</dd></div>
</dl>
${x.faltas.length ? `<ul class="faltas">${x.faltas.map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}
${facts}
</article>`;
};

const html = `<title>Deudas de clientes</title>
<meta name="claude:viewport-fit-sides" content="cover">
<style>
/* Informe para leer en el móvil o en la mesa con Carmen: resumen arriba, motivos, preguntas y luego cliente por cliente. */
:root{--bg:#f6f6f2;--fg:#1c241d;--muted:#5c6a5e;--line:#dde2d8;--card:#fff;--acc:#24693a;--rojo:#b3261e;--rojo-cl:#fbe9e7;--ambar:#9a5b00;--ambar-cl:#fff3d6;--verde-cl:#e7f3ea;
--sans:"Inter",system-ui,-apple-system,"Segoe UI",sans-serif;--head:"Space Grotesk","Inter",system-ui,sans-serif}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#121712;--fg:#e4ebe2;--muted:#9fad9d;--line:#2b352b;--card:#1a211a;--acc:#7cc690;--rojo:#f08a7e;--rojo-cl:#3a1f1c;--ambar:#f0b44f;--ambar-cl:#3a2d12;--verde-cl:#1c2e21;color-scheme:dark}}
:root[data-theme="dark"]{--bg:#121712;--fg:#e4ebe2;--muted:#9fad9d;--line:#2b352b;--card:#1a211a;--acc:#7cc690;--rojo:#f08a7e;--rojo-cl:#3a1f1c;--ambar:#f0b44f;--ambar-cl:#3a2d12;--verde-cl:#1c2e21;color-scheme:dark}
body{background:var(--bg);color:var(--fg);font:16px/1.5 var(--sans);padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));padding-block:20px 48px}
main{max-width:760px;margin:0 auto;display:grid;gap:18px}
h1,h2,h3{font-family:var(--head);text-wrap:balance;margin:0}
h1{font-size:1.7rem}h2{font-size:1.2rem;margin-bottom:8px}h3{font-size:1.05rem}
small,.sub{color:var(--muted);font-size:.85rem}
.tarjetas{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.t{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:10px 12px}
.t b{display:block;font-size:1.35rem;font-variant-numeric:tabular-nums}.t span{font-size:.85rem;color:var(--muted)}
.t.r{background:var(--rojo-cl);border-color:transparent}.t.r b{color:var(--rojo)}.t.a{background:var(--ambar-cl);border-color:transparent}.t.a b{color:var(--ambar)}
section.bloque{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px 16px}
section.bloque ul{margin:0;padding-left:20px;display:grid;gap:6px}
.cli{background:var(--card);border:1px solid var(--line);border-left:6px solid var(--line);border-radius:12px;padding:12px 14px;display:grid;gap:10px}
.cli.roja{border-left-color:var(--rojo)}.cli.ambar{border-left-color:var(--ambar)}
.cli header,.fra-c{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}
.cli header>div:first-child,.fra-c>div:first-child{min-width:0;overflow-wrap:anywhere}
.imp{text-align:right;white-space:nowrap;display:grid}.imp b{font-size:1.15rem;font-variant-numeric:tabular-nums}
.cli header .imp b{color:var(--rojo);font-size:1.3rem}
.pago{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 14px;margin:0;font-size:.9rem}
.pago dt{color:var(--muted);font-size:.78rem;text-transform:uppercase;letter-spacing:.04em}.pago dd{margin:0}
.r{color:var(--rojo);font-weight:600}.a{color:var(--ambar);font-weight:600}
.faltas{margin:0;padding:8px 12px 8px 28px;background:var(--ambar-cl);border-radius:8px;font-size:.9rem;display:grid;gap:3px}
.fra{border-top:1px solid var(--line);padding-top:8px;display:grid;gap:4px}
.acta{font-size:.88rem;background:var(--verde-cl);border-radius:6px;padding:4px 8px;overflow-wrap:anywhere}
.avi{font-size:.88rem;color:var(--ambar);font-weight:600}
details summary{cursor:pointer;color:var(--acc);font-weight:600;font-size:.9rem;min-height:28px}
table{width:100%;border-collapse:collapse;font-size:.88rem;font-variant-numeric:tabular-nums}
td{padding:4px 2px;border-top:1px solid var(--line)}td.n{text-align:right;white-space:nowrap}tr.pg td{color:var(--muted)}tr.pg td:nth-child(2){color:var(--acc)}
.indice{display:flex;flex-wrap:wrap;gap:6px}.indice button{all:unset;cursor:pointer;background:var(--card);border:1px solid var(--line);border-radius:999px;padding:4px 10px;font-size:.85rem}
.indice button:focus-visible,details summary:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.bajar{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.bajar button{font:600 .95rem var(--sans);background:var(--acc);color:#fff;border:0;border-radius:999px;padding:8px 14px;min-height:40px;cursor:pointer}
.bajar button:disabled{opacity:.5}.bajar button:focus-visible{outline:2px solid var(--fg);outline-offset:2px}
table.cuando th{text-align:left;font-size:.78rem;color:var(--muted);padding:4px 2px}.hueco{color:var(--muted)}
.tabla-cuando{overflow-x:auto}.cuando td{overflow-wrap:anywhere}.cuando td{vertical-align:top}.cuando select,.cuando input{font:inherit;font-size:.9rem;padding:4px 6px;border:1px solid var(--line);border-radius:6px;background:var(--card);color:var(--fg);min-height:34px;max-width:9.5rem}
details.alb{border-top:1px solid var(--line);padding:2px 0}details.alb>summary{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:8px;align-items:center;font-weight:400;color:var(--fg);font-size:.88rem;padding:5px 0}
details.alb>summary .est{color:var(--muted);font-size:.8rem}details.alb.pg>summary .est{color:var(--acc)}details.alb.pg>summary{color:var(--muted)}
details.alb>summary::marker{content:''}details.alb>summary>span:first-child::before{content:'▸ ';color:var(--acc)}details.alb[open]>summary>span:first-child::before{content:'▾ '}table.ped{margin:2px 0 8px;background:var(--bg);border-radius:6px}table.ped th{font-size:.75rem;color:var(--muted);font-weight:600;text-align:left;padding:4px}table.ped th.n,table.ped td.n{text-align:right}table.ped td{padding:3px 4px}
.pasos{margin:0 0 8px;padding-left:22px;display:grid;gap:4px}
@media (max-width:600px){table.cuando thead{display:none}table.cuando,table.cuando tbody{display:block}
table.cuando tr{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px 8px;padding:10px 0;border-top:1px solid var(--line)}
table.cuando td{border:0;padding:0}table.cuando td:nth-child(1){font-weight:600}table.cuando td:nth-child(2){font-size:.85rem;color:var(--muted)}
table.cuando td:nth-child(5){grid-column:1/-1}.cuando select,.cuando input{width:100%;max-width:none;box-sizing:border-box}}
.meses{position:sticky;top:0;z-index:5;display:flex;gap:8px;overflow-x:auto;padding:8px 0;background:var(--bg);scrollbar-width:thin}
.meses button{flex:0 0 auto;display:grid;text-align:left;gap:1px;font:inherit;background:var(--card);color:var(--fg);border:1px solid var(--line);border-radius:12px;padding:8px 12px;cursor:pointer;min-width:118px}
.meses button b{font-family:var(--head);font-size:.95rem}.meses button span{font-variant-numeric:tabular-nums;font-weight:600}.meses button small{font-size:.75rem}
.meses button[aria-pressed=true]{background:var(--acc);border-color:var(--acc);color:#fff}.meses button[aria-pressed=true] small{color:#fff;opacity:.85}
.meses button:focus-visible,.ver:focus-visible,.fras button:focus-visible{outline:2px solid var(--fg);outline-offset:2px}
.chip{display:inline-block;font-size:.78rem;font-weight:600;border-radius:999px;padding:1px 8px;margin-top:3px}.chip.r{background:var(--rojo-cl);color:var(--rojo)}.chip.v{background:var(--verde-cl);color:var(--acc)}.chip.a{background:var(--ambar-cl);color:var(--ambar)}
.ver{font:600 .88rem var(--sans);background:none;color:var(--acc);border:1px solid var(--acc);border-radius:999px;padding:5px 12px;min-height:34px;cursor:pointer}
table.fras th{text-align:left;font-size:.78rem;color:var(--muted);padding:4px 2px}table.fras th.n{text-align:right}table.fras td{vertical-align:top}
.fras button{all:unset;cursor:pointer;color:var(--acc);font-weight:600;text-decoration:underline;text-underline-offset:2px}
.tabla-fras{overflow-x:auto}
dialog#ver{border:0;border-radius:14px;padding:0;width:min(820px,100vw - 16px);max-height:calc(100dvh - 16px);background:var(--bg);color:var(--fg)}
dialog#ver::backdrop{background:rgba(0,0,0,.5)}
.ver-barra{position:sticky;top:0;display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 12px;background:var(--bg);border-bottom:1px solid var(--line);z-index:1}
.ver-barra button{font:600 .9rem var(--sans);background:var(--acc);color:#fff;border:0;border-radius:999px;padding:8px 14px;min-height:40px;cursor:pointer}.ver-barra button.cerrar{background:var(--card);color:var(--fg);border:1px solid var(--line);margin-left:auto}
#fac{background:#fff;color:#1c241d;margin:12px;padding:22px;border-radius:8px;font-size:13px;line-height:1.4}
#fac .cab{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;border-bottom:2px solid #24693a;padding-bottom:10px}
#fac h2{font-size:1.25rem;color:#24693a;margin:0}#fac .dat{text-align:right}#fac .muted{color:#5c6a5e}
#fac .partes{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;margin:12px 0}#fac .partes div{overflow-wrap:anywhere}
#fac table{font-size:12px}#fac th{text-align:left;color:#5c6a5e;font-size:11px;border-bottom:1px solid #dde2d8;padding:4px 3px}#fac th.n,#fac td.n{text-align:right;white-space:nowrap}#fac td{border-top:1px solid #eef0ea;padding:3px}
#fac tr.alb td{background:#f1f5ef;font-weight:600;color:#24693a}#fac .tot{margin-left:auto;width:min(320px,100%);margin-top:12px}#fac .tot td{border:0;padding:2px 3px}#fac .tot tr.g td{font-weight:700;font-size:14px;border-top:2px solid #24693a}
#fac .estado{margin-top:12px;padding:8px 10px;border-radius:6px;background:#fbe9e7;color:#b3261e;font-weight:600}#fac .estado.ok{background:#e7f3ea;color:#24693a}
#fac .pie{margin-top:14px;font-size:11px;color:#5c6a5e}
@media (max-width:560px){#fac{margin:8px;padding:14px}#fac .partes{grid-template-columns:minmax(0,1fr)}}
@media (max-width:480px){.pago{grid-template-columns:minmax(0,1fr)}}
</style>
<main>
<div class="bajar" aria-label="Descargar"><button type="button" data-bajar="pdf">📄 PDF</button><button type="button" data-bajar="jpg">🖼️ JPG</button><button type="button" data-bajar="xlsx">📊 Excel</button><span id="estado" class="sub" role="status"></span></div>
<div><h1>Deudas de clientes</h1>
<p class="sub">Datos de Golden hasta el ${fecha(g.hasta)} (facturas de noviembre incluidas), sacados el ${new Date().toLocaleString('es-ES', { timeZone: 'Europe/Madrid', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}. Lo apuntado «a cuenta» en Golden ya está restado. Las descargas sacan lo que estés viendo (todo o el mes elegido).</p></div>

<nav class="meses" aria-label="Elegir mes">
<button type="button" data-mes="" aria-pressed="true"><b>Todos</b><span>${eur(total)}</span><small>${todas.length} facturas</small></button>
${meses.map(m => `<button type="button" data-mes="${m.m}" aria-pressed="false"><b>${m.nom.replace(/^./, c => c.toUpperCase())}</b><span>${eur(m.s)}</span><small>${m.n} ${m.n === 1 ? 'factura' : 'facturas'}${m.v > 0.009 ? ' · ' + (m.v >= m.s - 0.009 ? 'vencidas' : eur(m.v) + ' vencido') : ' · aún no toca'}</small></button>`).join('')}
</nav>

<div class="tarjetas" id="tarjetas">
${tarjeta(eur(total), `queda por cobrar (${lista.length} clientes, ${todas.length} facturas)`, '')}
${tarjeta(eur(vencido), 'vencido: ya pasó el día en que suele pagar', 'r')}
${tarjeta(eur(noVence), 'aún no toca pagarlo', '')}
${tarjeta(eur(sSosp), 'puede que esté pagado y sin marcar', 'a')}
</div>

<section class="bloque" id="lista-facturas"><h2 id="titulo-facturas">Todas las facturas pendientes</h2>
<p class="sub">Pulsa una factura para verla entera (con sus albaranes y productos) y bajarla en PDF, JPG o Excel. Ordenadas por lo que queda por cobrar.</p>
<div class="tabla-fras"><table class="fras"><thead><tr><th>Cliente</th><th>Factura</th><th class="n">Queda</th><th>Estado</th></tr></thead><tbody id="cuerpo-fras"></tbody></table></div></section>

<section class="bloque"><h2>Por qué se debe tanto</h2><ul>
<li><b>${eur(vencido)}</b> ya han pasado el día en que suele pagar cada cliente (según su ficha). Es lo que hay que reclamar o confirmar que está cobrado.</li>
<li><b>${eur(noVence)}</b> aún no toca: casi todo son las facturas de fin de noviembre y las de los que pagan a 2 meses.</li>
<li><b>${nViejas} facturas</b> de hace más de 2 meses (${eur(sViejas)}) no tienen ninguna nota de pago en Golden. Hay que confirmar una por una si están cobradas y sin marcar.</li>
<li>Solo 3 clientes suman <b>${eur(sTop3)}</b> (${Math.round(sTop3 / total * 100)} % de todo): ${top3.map(x => esc(x.nom) + ' ' + eur(x.queda)).join(', ')}.</li>
<li>Ya se ha restado <b>${eur(aCuenta)}</b> que la oficina tiene apuntado «a cuenta» en las notas de Golden.</li>
${sinDia.length ? `<li>${sinDia.length} ${sinDia.length === 1 ? 'cliente no tiene' : 'clientes no tienen'} apuntado cuándo paga (${sinDia.map(x => esc(x.nom)).join(', ')}): para ellos se supone «al mes, día 7».</li>` : ''}
</ul></section>

<section class="bloque" id="indice-clientes"><h2>Clientes que deben (<span id="n-clientes">${lista.length}</span>)</h2>
<p class="sub">Del que más debe al que menos. Borde rojo: lleva más de un mes de retraso. Ámbar: algo vencido. Pulsa un albarán para ver el pedido.</p>
<div class="indice">${lista.map(x => `<button type="button" data-ir="c-${esc(x.cod.replace(/[^A-Z0-9]/g, ''))}" data-cod="${esc(x.cod)}">${esc(x.nom)} · ${eur(x.queda)}</button>`).join('')}</div></section>

${lista.map(filaCli).join('\n')}
${sosp.length ? `<section class="bloque"><h2>Carmen: puede que no deban (${eur(sSosp)})</h2>
<p class="sub">Estos clientes han pagado facturas más nuevas, pero en Golden siguen pendientes otras más antiguas. Lo normal es que estén pagadas y no se marcaran. Mira cada una en el banco o en Golden y marca qué pasa. Se queda guardado en este móvil u ordenador; al terminar, pulsa «💾 Guardar lo apuntado» y manda a Tito el Excel.</p>
<div class="tabla-cuando"><table class="cuando"><thead><tr><th>Cliente</th><th>Factura pendiente</th><th>¿Qué pasa?</th><th>Fecha del cobro</th><th>Nota</th></tr></thead><tbody>
${sosp.flatMap(x => x.sospechosas.map(f => `<tr data-fra="${esc(f.num)}" data-nom="${esc(x.nom)}" data-cod2="${esc(x.cod)}" data-ff="${f.ff}" data-imp="${f.queda}" data-ult="${x.ultFfCobrada}"><td>${esc(x.nom)}<br><small>${esc(x.cl.telefono || '')}</small></td><td>${esc(f.num)} del ${fecha(f.ff)} · <b>${eur(f.queda)}</b><br><small>ya pagó la del ${fecha(x.ultFfCobrada)}${f.t.observacion ? ' · nota: ' + esc(f.t.observacion) : ''}</small></td>
<td><select aria-label="Qué pasa con ${esc(f.num)}" data-c="que"><option value="">¿Qué pasa?…</option><option>Cobrada, sin marcar en Golden</option><option>Se debe de verdad</option><option>Pagada en parte</option><option>Anulada / rectificada</option><option>No lo sé</option></select></td>
<td><input aria-label="Fecha del cobro de ${esc(f.num)}" data-c="cuando" size="10" placeholder="p. ej. 10/03"></td><td><input aria-label="Nota ${esc(f.num)}" data-c="nota" size="12" placeholder="Nota (opcional)"></td></tr>`)).join('')}
</tbody></table></div>
<div class="bajar"><button type="button" data-bajar="carmen">💾 Guardar lo apuntado</button></div></section>` : ''}

<section class="bloque"><h2>Carmen: apuntar cuándo paga cada cliente</h2>
<ol class="pasos"><li><b>Aquí mismo:</b> en cada cliente, elige cómo paga y pon el día (aproximado vale: «día 10», «sobre el 5», «los lunes»). Se queda guardado en este móvil u ordenador.</li>
<li>Al terminar, pulsa <b>«💾 Guardar lo apuntado»</b> y manda a Tito el Excel que sale.</li>
<li><b>En Golden:</b> en la ficha de cada cliente que paga al mes, rellena <b>«Día de Pago 1»</b> con el día aproximado (y «Día de Pago 2» si paga dos veces al mes). Golden ya tiene esos huecos, vacíos en todos los clientes.</li></ol>
<p class="sub">«Según Golden» es lo que se deduce de sus facturas; «suele tardar» son días entre la factura y el cobro marcado. Corrígelo si no es así.</p>
<div class="tabla-cuando"><table class="cuando"><thead><tr><th>Cliente</th><th>Según Golden</th><th>Cómo paga</th><th>Día aprox.</th><th>Nota</th></tr></thead><tbody>
${lista.map(x => `<tr data-cod="${esc(x.cod)}" data-nom="${esc(x.nom)}" data-golden="${esc(x.pago)}"><td>${esc(x.nom)}</td><td>${esc(x.pago)}${x.medDias != null ? `<br><small>suele tardar ${x.medDias} días</small>` : ''}</td>
<td><select aria-label="Cómo paga ${esc(x.nom)}" data-c="frec"><option value="">Cómo paga…</option><option>Al contado</option><option>Cada semana</option><option>Cada 15 días</option><option>Al mes</option></select></td>
<td><input aria-label="Día que paga ${esc(x.nom)}" data-c="dia" size="8" placeholder="día 10"></td><td><input aria-label="Nota ${esc(x.nom)}" data-c="nota" size="12" placeholder="Nota (opcional)"></td></tr>`).join('')}
</tbody></table></div>
<div class="bajar"><button type="button" data-bajar="carmen">💾 Guardar lo apuntado</button><span id="estado2" class="sub" role="status"></span></div></section>

<section class="bloque"><h2>Para preguntar a Carmen</h2><ul>
<li>¿Hay cobros hechos (transferencias, efectivo) que no estén marcados en Golden › Tesorería? Marcarlos el mismo día y con la fecha real.</li>
<li>De las facturas de más de 2 meses sin nota (marcadas abajo en naranja): ¿cuáles están cobradas y cuáles se deben de verdad?</li>
<li>Cuando un cliente paga una parte sin decir de qué albarán, apuntarlo en la nota como «A cuenta 300 €»: la app ya lo resta.</li>
<li>Cuándo paga cada cliente (al contado, semanal, cada 15 días o al mes y qué día): apuntarlo en su ficha › «📅 Cuándo paga». Con eso la app avisa cuándo le toca y si se ha pasado.</li>
</ul></section>


<p class="sub">Fuente: Golden (Tesorería › Cobros pendientes, facturas y albaranes) y las fichas de clientes de la app. «Cómo paga» se deduce de sus facturas de los últimos 5 meses. «Suele tardar» son días entre la factura y el cobro marcado en Golden (si se marca tarde, sale más alto).</p>
</main>
<dialog id="ver" aria-label="Factura"><div class="ver-barra"><button type="button" data-fac="pdf">📄 PDF</button><button type="button" data-fac="jpg">🖼️ JPG</button><button type="button" data-fac="xlsx">📊 Excel</button><span id="estado3" class="sub" role="status"></span><button type="button" class="cerrar" data-fac="cerrar">✕ Cerrar</button></div><div id="fac"></div></dialog>
<script id="datos" type="application/json">${JSON.stringify({ filas: filasXls, clientes: filasCli, facturas, meses, hoy: hoyS }).replace(/</g, '\\u003c')}</script>
<script src="https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js"></script>
<script>
// Descargas (Tito, 25/11/2026: «que se pueda ver en jpg, pdf y Excel»). Cada bloque se dibuja aparte y se reparte en hojas A4 (una página entera no cabe en un solo dibujo).
const est = { set textContent(v) { for (const id of ['estado', 'estado2']) document.getElementById(id).textContent = v; } }, botones = [...document.querySelectorAll('[data-bajar]')];
const D = JSON.parse(document.getElementById('datos').textContent);
let mesSel = '';
const nomMesJ = m => { const M = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'], [a, n] = m.split('-'); return M[+n - 1] + ' ' + a; };
const nombreArch = () => 'Deudas de clientes ' + (mesSel ? '(' + nomMesJ(mesSel) + ') ' : '') + new Date().toLocaleDateString('sv-SE');
let dl = null; if (window.claude && claude.use) claude.use('downloads').then(d => { dl = d; });
async function guardar(filename, data) {
  if (!dl) { // abierto como archivo suelto (WhatsApp, Chrome): descarga normal del navegador
    const f = new File([data instanceof Blob ? data : new Blob([data])], filename);
    if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: filename }); est.textContent = 'Enviado: ' + filename; return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])); a.download = filename; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    est.textContent = 'Descargado: ' + filename; return; }
  try { await dl.save({ filename, data }); est.textContent = 'Listo: ' + filename; }
  catch (e) { est.textContent = e && e.code === 'declined' ? '' : e && e.code === 'host_unavailable' ? 'Esta app no deja guardar: ábrelo en Chrome.' : 'No se pudo guardar (' + ((e && e.code) || 'error') + ').'; }
}
async function hojas() {
  const W = 794, H = 1123, M = 28, ancho = W - 2 * M, out = []; let c = null, y = 0;
  const nueva = () => { c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); out.push(c); y = M; };
  document.documentElement.dataset.theme = 'light';
  const cerrados = [...document.querySelectorAll('details:not([open])')]; cerrados.forEach(d => d.open = true);
  const bloques = [...document.querySelectorAll('main > *')].filter(el => !el.classList.contains('bajar') && !el.classList.contains('meses') && el.offsetParent !== null);
  nueva();
  for (const [i, el] of bloques.entries()) {
    est.textContent = 'Preparando… ' + Math.round(i / bloques.length * 100) + ' %';
    const img = await html2canvas(el, { scale: 2, backgroundColor: '#ffffff', windowWidth: 760 });
    const k = ancho / (img.width / 2), alto = img.height / 2 * k;
    let src = 0;
    while (src < img.height) {
      if (y + 40 > H - M) nueva();
      const cabe = (H - M - y) / k * 2, trozo = Math.min(img.height - src, cabe);
      if (trozo < img.height - src && y > M && alto < H - 2 * M) { nueva(); continue; }
      c.getContext('2d').drawImage(img, 0, src, img.width, trozo, M * 2, y * 2, ancho * 2, trozo / 2 * k * 2);
      y += trozo / 2 * k + 10; src += trozo;
    }
  }
  delete document.documentElement.dataset.theme;
  cerrados.forEach(d => d.open = false);
  return out;
}
const accion = {
  async pdf() { const hs = await hojas(); const pdf = new jspdf.jsPDF({ unit: 'px', format: [794, 1123], hotfixes: ['px_scaling'] });
    hs.forEach((h, i) => { if (i) pdf.addPage([794, 1123]); pdf.addImage(h.toDataURL('image/jpeg', .6), 'JPEG', 0, 0, 794, 1123); });
    await guardar(nombreArch() + '.pdf', pdf.output('blob')); },
  async jpg() { const hs = await hojas(); const blobs = await Promise.all(hs.map(h => new Promise(r => h.toBlob(r, 'image/jpeg', .9))));
    if (blobs.length === 1) return guardar(nombreArch() + '.jpg', blobs[0]);
    const z = new JSZip(); blobs.forEach((b, i) => z.file(nombreArch() + ' - hoja ' + String(i + 1).padStart(2, '0') + '.jpg', b));
    await guardar(nombreArch() + ' (JPG).zip', await z.generateAsync({ type: 'blob' })); },
  async xlsx() { const d = JSON.parse(document.getElementById('datos').textContent), wb = XLSX.utils.book_new();
    const hoja = (rows, nom) => { const ws = XLSX.utils.json_to_sheet(rows); ws['!cols'] = Object.keys(rows[0] || {}).map(k => ({ wch: Math.min(45, Math.max(10, k.length + 2, ...rows.map(r => String(r[k] ?? '').length))) })); ws['!autofilter'] = { ref: ws['!ref'] }; XLSX.utils.book_append_sheet(wb, ws, nom); };
    const fs = mesSel ? d.filas.filter(r => r.Mes === nomMesJ(mesSel)) : d.filas, cods = new Set(fs.map(r => r.Código));
    hoja(d.clientes.filter(c => cods.has(c.Código)), 'Clientes'); hoja(d.facturas.filter(f => !mesSel || f.mes === mesSel).map(filaFra), 'Facturas'); hoja(fs, 'Albaranes'); hoja(respuestas(), 'Cuándo paga'); if (revisiones().length) hoja(revisiones(), 'Puede que no deban');
    await guardar(nombreArch() + '.xlsx', new Blob([XLSX.write(wb, { bookType: 'xlsx', type: 'array' })])); },
};

// Meses arriba (Tito, 2/12/2026): «que se puedan pinchar todos los meses… y ponme la factura, que la pueda ver en Excel, PDF, JPG»
const eurJ = n => (Math.round((+n || 0) * 100) / 100).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const fechaJ = f => f ? new Date(f + 'T12:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: '2-digit' }) : '—';
const escJ = t => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const filaFra = f => ({ Cliente: f.cli, 'Razón social': f.fiscal, Código: f.cod, Factura: f.num, Mes: nomMesJ(f.mes), Fecha: f.ff, 'Total factura': f.total, 'Pagado a cuenta': f.pag, Queda: f.queda,
  'Le tocaba pagar': f.vence, Estado: f.vencida ? 'Vencida (' + f.retraso + ' días)' : 'Aún no toca', '¿Pagada sin marcar?': f.sosp ? 'Revisar' : '', 'Nota de Golden': f.nota });
const estadoFra = f => f.vencida ? \`<span class="chip r">Vencida hace \${f.retraso} días</span>\` : \`<span class="chip v">Vence el \${fechaJ(f.vence)}</span>\`;
function pintar() {
  const fs = D.facturas.filter(f => !mesSel || f.mes === mesSel), suma = (a, k) => a.reduce((s, f) => s + f[k], 0);
  const venc = fs.filter(f => f.vencida), sosp = fs.filter(f => f.sosp), clis = new Set(fs.map(f => f.cod));
  document.getElementById('tarjetas').innerHTML = [[eurJ(suma(fs, 'queda')), \`queda por cobrar\${mesSel ? ' de ' + nomMesJ(mesSel) : ''} (\${clis.size} clientes, \${fs.length} facturas)\`, ''],
    [eurJ(suma(venc, 'queda')), 'vencido: ya pasó el día en que suele pagar', 'r'], [eurJ(suma(fs, 'queda') - suma(venc, 'queda')), 'aún no toca pagarlo', ''],
    [eurJ(suma(sosp, 'queda')), 'puede que esté pagado y sin marcar', 'a']].map(([b, t, c]) => \`<div class="t \${c}"><b>\${b}</b><span>\${escJ(t)}</span></div>\`).join('');
  document.getElementById('titulo-facturas').textContent = mesSel ? 'Facturas de ' + nomMesJ(mesSel) + ' pendientes (' + fs.length + ')' : 'Todas las facturas pendientes (' + fs.length + ')';
  document.getElementById('cuerpo-fras').innerHTML = [...fs].sort((a, b) => b.queda - a.queda).map(f => \`<tr><td>\${escJ(f.cli)}<br><small>\${escJ(f.fiscal)}</small></td><td><button type="button" data-ver="\${escJ(f.k)}">\${escJ(f.num)}</button><br><small>\${fechaJ(f.ff)}</small></td><td class="n"><b>\${eurJ(f.queda)}</b>\${f.pag ? \`<br><small>de \${eurJ(f.total)}</small>\` : ''}</td><td>\${estadoFra(f)}\${f.sosp ? '<br><span class="chip a">¿Pagada sin marcar?</span>' : ''}</td></tr>\`).join('');
  document.querySelectorAll('article.cli').forEach(art => {
    let s = 0, n = 0; art.querySelectorAll('.fra').forEach(el => { const si = !mesSel || el.dataset.mes === mesSel; el.hidden = !si; if (si) { s += +el.dataset.q; n++; } });
    art.hidden = !n; const tot = art.querySelector('[data-tot]'), nf = art.querySelector('[data-nf]');
    if (n) { tot.textContent = eurJ(s); nf.textContent = n + (n === 1 ? ' factura' : ' facturas') + (mesSel ? ' de ' + nomMesJ(mesSel).split(' ')[0] : ''); } });
  let nc = 0; document.querySelectorAll('.indice [data-cod]').forEach(b => { const si = clis.has(b.dataset.cod); b.hidden = !si; if (si) nc++; });
  document.getElementById('n-clientes').textContent = nc;
  document.querySelectorAll('.meses button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mes === mesSel)));
}
document.querySelectorAll('.meses button').forEach(b => b.addEventListener('click', () => { mesSel = b.dataset.mes; pintar(); }));
pintar();

// Ver una factura entera y bajarla
const dlg = document.getElementById('ver'), fac = document.getElementById('fac'), est3 = document.getElementById('estado3'); let facAct = null;
function verFactura(k) {
  const f = D.facturas.find(x => x.k === k); if (!f) return; facAct = f; est3.textContent = '';
  const base = f.base != null ? f.base : null, iva = base != null ? f.total - base : null;
  fac.innerHTML = \`<div class="cab"><div><h2>FERJUSANZ PRODUCTOS HORTOFRUTÍCOLAS S.L.</h2><div class="muted">NIF B87446670 · C/ Carare, 2, 1º Izq. · 28033 Madrid<br>Tel. 91 763 21 86 · ferjusanz@hotmail.com</div></div>
<div class="dat"><b style="font-size:16px">Factura \${escJ(f.num)}</b><br>Fecha: \${fechaJ(f.ff)}<br>Le tocaba pagar: \${fechaJ(f.vence)}</div></div>
<div class="partes"><div><span class="muted">Cliente</span><br><b>\${escJ(f.fiscal)}</b><br>\${escJ(f.cli)} · código \${escJ(f.cod)}\${f.nif ? '<br>NIF ' + escJ(f.nif) : ''}\${f.dir ? '<br>' + escJ(f.dir) : ''}\${f.tel ? '<br>Tel. ' + escJ(f.tel) : ''}</div>
<div><span class="muted">Cuándo paga</span><br>\${escJ(f.cuando)}\${f.nota ? \`<br><span class="muted">Nota de Golden:</span> «\${escJ(f.nota)}»\` : ''}</div></div>
<table><thead><tr><th>Producto</th><th class="n">Cant.</th><th class="n">Precio</th><th class="n">IVA</th><th class="n">Importe</th></tr></thead><tbody>
\${f.albs.length ? f.albs.map(a => \`<tr class="alb"><td colspan="4">\${escJ(a.txt)}\${a.pagado ? ' · pagado a cuenta' : ''}</td><td class="n">\${eurJ(a.t)}</td></tr>\` + a.l.map(l => \`<tr><td>\${escJ(l[0])}</td><td class="n">\${l[1].toLocaleString('es-ES', { maximumFractionDigits: 3 })}</td><td class="n">\${l[2].toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 4 })} €</td><td class="n">\${l[3]} %</td><td class="n">\${eurJ(l[4])}</td></tr>\`).join('')).join('') : '<tr><td colspan="5" class="muted">Ticket de venta directa: Golden no guarda las líneas.</td></tr>'}
</tbody></table>
<table class="tot"><tbody>\${base != null ? \`<tr><td>Base imponible</td><td class="n">\${eurJ(base)}</td></tr><tr><td>IVA</td><td class="n">\${eurJ(iva)}</td></tr>\` : ''}<tr class="g"><td>Total factura</td><td class="n">\${eurJ(f.total)}</td></tr>
\${f.pag ? \`<tr><td>Pagado a cuenta</td><td class="n">−\${eurJ(f.pag)}</td></tr>\` : ''}<tr class="g"><td>Queda por cobrar</td><td class="n">\${eurJ(f.queda)}</td></tr></tbody></table>
<div class="estado">\${f.vencida ? \`Vencida: le tocaba pagar el \${fechaJ(f.vence)} (hace \${f.retraso} días).\` : \`Aún no toca: vence el \${fechaJ(f.vence)}.\`}\${f.sosp ? ' Ojo: ya pagó facturas más nuevas, puede que esté pagada y sin marcar en Golden.' : ''}</div>
<div class="pie">Copia hecha con los datos de Golden para revisar la deuda; no sustituye a la factura original. Los importes de cada producto llevan el IVA incluido.</div>\`;
  if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-ver]'); if (b) verFactura(b.dataset.ver); });
async function fotoFactura() { const img = await html2canvas(fac, { scale: 2, backgroundColor: '#ffffff', windowWidth: 820 }); return img; }
const nomFac = () => 'Factura ' + facAct.num.replace(/[\\/.]/g, '-') + ' ' + facAct.cli;
const guardar3 = async (n, d) => { await guardar(n, d); est3.textContent = document.getElementById('estado').textContent; est.textContent = ''; };
const accFac = {
  async pdf() { const img = await fotoFactura(), pdf = new jspdf.jsPDF({ unit: 'px', format: [794, 1123], hotfixes: ['px_scaling'] }), M = 24, w = 794 - 2 * M, k = w / img.width, altoHoja = (1123 - 2 * M) / k;
    for (let y = 0, i = 0; y < img.height; y += altoHoja, i++) { const c = document.createElement('canvas'), h = Math.min(altoHoja, img.height - y); c.width = img.width; c.height = h;
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, h); g.drawImage(img, 0, y, img.width, h, 0, 0, img.width, h);
      if (i) pdf.addPage([794, 1123]); pdf.addImage(c.toDataURL('image/jpeg', .9), 'JPEG', M, M, w, h * k); }
    await guardar3(nomFac() + '.pdf', pdf.output('blob')); },
  async jpg() { const img = await fotoFactura(); await guardar3(nomFac() + '.jpg', await new Promise(r => img.toBlob(r, 'image/jpeg', .92))); },
  async xlsx() { const f = facAct, wb = XLSX.utils.book_new();
    const filas = f.albs.flatMap(a => a.l.map(l => ({ Albarán: a.txt, 'Albarán pagado': a.pagado ? 'a cuenta' : '', Producto: l[0], Cantidad: l[1], Precio: l[2], 'IVA %': l[3], 'Importe (IVA incl.)': l[4] })));
    const ws = XLSX.utils.json_to_sheet(filas.length ? filas : [{ Producto: 'Ticket de venta directa (sin líneas en Golden)' }]);
    XLSX.utils.sheet_add_aoa(ws, [[], ['Factura', f.num], ['Cliente', f.fiscal + ' (' + f.cli + ')'], ['Fecha', f.ff], ['Base imponible', f.base], ['Total factura', f.total], ['Pagado a cuenta', f.pag], ['Queda por cobrar', f.queda], ['Le tocaba pagar', f.vence], ['Estado', f.vencida ? 'Vencida (' + f.retraso + ' días)' : 'Aún no toca'], ['Nota de Golden', f.nota]], { origin: -1 });
    ws['!cols'] = [{ wch: 30 }, { wch: 16 }, { wch: 40 }, { wch: 10 }, { wch: 10 }, { wch: 7 }, { wch: 16 }]; XLSX.utils.book_append_sheet(wb, ws, 'Factura');
    await guardar3(nomFac() + '.xlsx', new Blob([XLSX.write(wb, { bookType: 'xlsx', type: 'array' })])); },
  cerrar() { dlg.close(); },
};
dlg.querySelectorAll('[data-fac]').forEach(b => b.addEventListener('click', async () => { const bs = [...dlg.querySelectorAll('[data-fac]')]; if (b.dataset.fac !== 'cerrar') { bs.forEach(x => x.disabled = true); est3.textContent = 'Preparando…'; }
  try { await accFac[b.dataset.fac](); } catch (e) { est3.textContent = 'Error al preparar el archivo.'; console.error(e); } finally { bs.forEach(x => x.disabled = false); } }));
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
const filasCarmen = [...document.querySelectorAll('tr[data-cod]')];
const CLAVE = 'deudas-cuando-paga';
let guardado = {}; try { guardado = JSON.parse(localStorage.getItem(CLAVE) || '{}'); } catch (e) {}
filasCarmen.forEach(tr => { const g = guardado[tr.dataset.cod] || {}; tr.querySelectorAll('[data-c]').forEach(el => { el.value = g[el.dataset.c] || ''; el.addEventListener('input', () => {
  const r = guardado[tr.dataset.cod] = guardado[tr.dataset.cod] || {}; r[el.dataset.c] = el.value; try { localStorage.setItem(CLAVE, JSON.stringify(guardado)); } catch (e) {} }); }); });
const respuestas = () => filasCarmen.map(tr => { const v = c => tr.querySelector('[data-c=' + c + ']').value.trim(); return { Cliente: tr.dataset.nom, Código: tr.dataset.cod, 'Según Golden': tr.dataset.golden, 'Cómo paga (Carmen)': v('frec'), 'Día aprox.': v('dia'), Nota: v('nota') }; });
// «Puede que no deban» (Tito, 26/11/2026): Carmen marca factura por factura qué pasa; va en el mismo Excel de lo apuntado.
const filasRev = [...document.querySelectorAll('tr[data-fra]')], CLAVE2 = 'deudas-puede-que-no';
let guardado2 = {}; try { guardado2 = JSON.parse(localStorage.getItem(CLAVE2) || '{}'); } catch (e) {}
filasRev.forEach(tr => { const g = guardado2[tr.dataset.fra] || {}; tr.querySelectorAll('[data-c]').forEach(el => { el.value = g[el.dataset.c] || ''; el.addEventListener('input', () => {
  const r = guardado2[tr.dataset.fra] = guardado2[tr.dataset.fra] || {}; r[el.dataset.c] = el.value; try { localStorage.setItem(CLAVE2, JSON.stringify(guardado2)); } catch (e) {} }); }); });
const revisiones = () => filasRev.map(tr => { const v = c => tr.querySelector('[data-c=' + c + ']').value.trim(); return { Cliente: tr.dataset.nom, Código: tr.dataset.cod2, Factura: tr.dataset.fra, 'Fecha factura': tr.dataset.ff, Importe: Number(tr.dataset.imp), 'Ya pagó la del': tr.dataset.ult, 'Qué pasa (Carmen)': v('que'), 'Fecha del cobro': v('cuando'), Nota: v('nota') }; });
accion.carmen = async () => { const r = respuestas(), rv = revisiones(), n = r.filter(x => x['Cómo paga (Carmen)'] || x['Día aprox.'] || x.Nota).length + rv.filter(x => x['Qué pasa (Carmen)'] || x['Fecha del cobro'] || x.Nota).length;
  if (!n) { est.textContent = 'No hay nada apuntado todavía.'; return; }
  const wb = XLSX.utils.book_new(), ws = XLSX.utils.json_to_sheet(r); ws['!cols'] = [{ wch: 34 }, { wch: 12 }, { wch: 28 }, { wch: 18 }, { wch: 14 }, { wch: 30 }]; XLSX.utils.book_append_sheet(wb, ws, 'Cuándo paga');
  if (rv.length) { const w2 = XLSX.utils.json_to_sheet(rv); w2['!cols'] = [{ wch: 30 }, { wch: 11 }, { wch: 11 }, { wch: 12 }, { wch: 10 }, { wch: 13 }, { wch: 30 }, { wch: 14 }, { wch: 30 }]; XLSX.utils.book_append_sheet(wb, w2, 'Puede que no deban'); }
  await guardar('Lo apuntado por Carmen ' + new Date().toLocaleDateString('sv-SE') + '.xlsx', new Blob([XLSX.write(wb, { bookType: 'xlsx', type: 'array' })])); };
botones.push(...document.querySelectorAll('[data-bajar=carmen]'));
botones.forEach(b => b.addEventListener('click', async () => { botones.forEach(x => x.disabled = true); est.textContent = 'Preparando…';
  try { await accion[b.dataset.bajar](); } catch (e) { est.textContent = 'Error al preparar el archivo.'; console.error(e); } finally { botones.forEach(x => x.disabled = false); } }));
document.querySelectorAll('[data-ir]').forEach(b => b.addEventListener('click', () => { const el = document.getElementById(b.dataset.ir); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
</script>`;
writeFileSync('docs/deudas.html', html);
console.log('docs/deudas.html:', lista.length, 'clientes ·', todas.length, 'facturas ·', eur(total), '· vencido', eur(vencido), '· aún no', eur(noVence), '· a cuenta', eur(aCuenta), '·', meses.map(m => m.nom + ' ' + eur(m.s)).join(' | '));
