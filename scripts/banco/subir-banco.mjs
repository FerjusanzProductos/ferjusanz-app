// Sube un fichero del banco (Excel de CaixaBank o Norma 43) a «🏦 Banco» de la app, sin abrir la app (Tito, 6/12/2026).
// Lee el fichero con LAS MISMAS funciones de la app (public/index.html), así la «huella» es la misma y nunca se repite un movimiento
// aunque luego se suba el mismo fichero desde el móvil.
// Después:
//   1. Propone de quién es cada ENTRADA sin confirmar (cliente por NIF o nombre, datáfono, efectivo, cheque) y las facturas de Golden que paga.
//      Se queda «sin confirmar»: Carmen lo confirma en la app (sale en «Informes para Jorge» con nombre, NIF y CP al confirmarlo).
//   2. Si una factura que Golden da pendiente sale pagada en el banco (con el nº de factura escrito en el concepto y el importe justo), la apunta en
//      golden_cobros_confirmados: sale en la lista naranja de Carmen «marcar como cobradas en Golden».
// Uso: NODE_USE_ENV_PROXY=1 node scripts/banco/subir-banco.mjs <fichero> [real|pruebas] [--guardar]
//      Sin --guardar solo cuenta lo que haría.
//      Con «proponer» en lugar del fichero no sube nada: solo hace los pasos 2 y 3 con lo que ya hay sin confirmar
//      (p. ej. lo que Carmen o Tito subieron desde la app, que se guarda sin proponer de quién es). Lo lanza cada mañana la tarea de avisos de cobro.
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path';

const [fich, base = 'pruebas'] = process.argv.slice(2).filter(a => !a.startsWith('--'));
const GUARDAR = process.argv.includes('--guardar');
if (!fich) { console.error('Uso: node scripts/banco/subir-banco.mjs <fichero> [real|pruebas] [--guardar]'); process.exit(1); }
const REF = { real: 'hvydnjaswdexttogsyen', pruebas: 'pbeuxbwbpmlanbhhnpgy' }[base]; if (!REF) throw new Error('Base: real o pruebas');

async function sql(q) {
  for (let i = 0; i < 4; i++) {
    const r = await fetch(`https://api.supabase.com/v1/projects/${REF}/database/query`, { method: 'POST', headers: { Authorization: 'Bearer proxy-injected', 'Content-Type': 'application/json' }, body: JSON.stringify({ query: q }) });
    const t = await r.text(); if (r.ok) return JSON.parse(t);
    if (r.status < 500 && r.status !== 429) throw new Error(r.status + ' ' + t.slice(0, 400)); await new Promise(s => setTimeout(s, 2000 * (i + 1)));
  }
  throw new Error('La base no contesta');
}
const J = v => '$bq7$' + JSON.stringify(v) + '$bq7$::jsonb';

// ---------- Funciones de la app (las mismas, copiadas del index.html al vuelo) ----------
const html = fs.readFileSync(new URL('../../public/index.html', import.meta.url), 'utf8');
const trozo = nom => {
  const i = html.search(new RegExp('\\n(async )?function ' + nom + '\\(|\\nconst ' + nom + ' = ')); if (i < 0) throw new Error('No encuentro ' + nom + ' en la app');
  const s = html.slice(i + 1); if (s.startsWith('const')) { const ls = s.split('\n'); const k = ls.findIndex(l => /;\s*(\/\/.*)?$/.test(l)); return ls.slice(0, k + 1).join('\n'); }
  const l1 = s.slice(0, s.indexOf('\n')); if (/}\s*$/.test(l1)) return l1;   // función de una línea
  return s.slice(0, s.indexOf('\n}\n') + 2);
};
const NOMBRES = ['hoy', 'sinTilde', 'bancoR', 'bancoCts', 'bancoMayus', 'bancoCuenta', 'bancoTexto', 'bancoEsN43', 'bancoLeerN43', 'bancoFilasExcel', 'bancoHuellas', 'BANCO_REGLAS', 'BANCO_RUIDO', 'BANCO_GENERICAS', 'bancoPalabras', 'bancoParecido', 'bancoSuma'];
const ctx = vm.createContext({ console, TextDecoder, Date, Math, JSON, Set });
vm.runInContext(NOMBRES.map(trozo).join('\n') + '\nthis.F = { ' + NOMBRES.join(', ') + ' };', ctx);
const F = ctx.F;
const XL = await (async () => { const t = await (await fetch('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js')).text(); const c = vm.createContext({ console, Uint8Array, ArrayBuffer, DataView, TextDecoder, Date }); c.window = c; c.self = c; vm.runInContext(t, c); return c.XLSX; })();

// ---------- 1. Leer el fichero (o nada, con «proponer») ----------
const SOLO = fich === 'proponer';
let nuevos = [], fechas;
if (SOLO) fechas = [(await sql(`select coalesce(min(fecha), current_date)::text f from banco_movimientos where tipo = 'entrada' and estado = 'pendiente' and quien_tipo is null`))[0].f];
else {
const buf = fs.readFileSync(fich); const nombre = path.basename(fich);
let movs, origen;
const txt = F.bancoTexto(new Uint8Array(buf.subarray(0, 2e6)));
if (F.bancoEsN43(txt)) { movs = F.bancoLeerN43(F.bancoTexto(new Uint8Array(buf))); origen = 'norma43'; }
else {
  const wb = XL.read(buf, { type: 'buffer', cellDates: true, raw: false, codepage: 1252 }); origen = 'excel';
  for (const n of wb.SheetNames) { const r = F.bancoFilasExcel(XL.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: '' })); if (r.movs.length) { movs = r.movs; break; } }
}
if (!movs || !movs.length) throw new Error('No he encontrado movimientos en ' + nombre);
if (movs.some(m => !m.cuenta)) throw new Error('El fichero no dice la cuenta de algún movimiento: súbelo desde la app (te la pregunta).');
F.bancoHuellas(movs);
fechas = movs.map(m => m.fecha).sort();
const ya = new Set((await sql(`select huella from banco_movimientos where huella = any(array(select jsonb_array_elements_text(${J(movs.map(m => m.huella))})))`)).map(x => x.huella));
nuevos = movs.filter(m => !ya.has(m.huella));
const cuentas = [...new Set(movs.map(m => m.cuenta))];
console.log(`📄 ${nombre} (${origen}) · cuentas ${cuentas.map(c => '…' + c.slice(-4)).join(', ')} · del ${fechas[0]} al ${fechas.at(-1)}`);
console.log(`   ${movs.length} movimientos leídos · ${nuevos.length} nuevos · ${movs.length - nuevos.length} ya estaban`);
if (GUARDAR && nuevos.length) {
  const sid = (await sql(`insert into banco_subidas (nombre, origen, cuenta, desde, hasta, leidos, nuevos, repetidos) values ((${J([nombre])})->>0, '${origen}', ${cuentas.length === 1 ? `'${cuentas[0]}'` : 'null'}, '${fechas[0]}', '${fechas.at(-1)}', ${movs.length}, ${nuevos.length}, ${movs.length - nuevos.length}) returning id`))[0].id;
  for (let i = 0; i < nuevos.length; i += 400) {
    const filas = nuevos.slice(i, i + 400).map(m => ({ cuenta: m.cuenta, fecha: m.fecha, fecha_valor: m.fecha_valor, tipo: m.tipo, importe: m.importe, concepto: (m.concepto || '').slice(0, 2000), concepto_comun: m.concepto_comun, documento: m.documento, referencia1: m.referencia1, referencia2: m.referencia2, saldo: m.saldo, huella: m.huella, origen, subida_id: sid }));
    await sql(`insert into banco_movimientos (cuenta, fecha, fecha_valor, tipo, importe, concepto, concepto_comun, documento, referencia1, referencia2, saldo, huella, origen, subida_id)
      select cuenta, fecha, fecha_valor, tipo, importe, concepto, concepto_comun, documento, referencia1, referencia2, saldo, huella, origen, subida_id
      from jsonb_to_recordset(${J(filas)}) as x(cuenta text, fecha date, fecha_valor date, tipo text, importe numeric, concepto text, concepto_comun text, documento text, referencia1 text, referencia2 text, saldo numeric, huella text, origen text, subida_id uuid)
      on conflict (huella) do nothing`);
  }
  console.log(`   ✔ guardados ${nuevos.length}`);
}

}

// ---------- 2. Proponer de quién es cada entrada sin confirmar ----------
const pend = GUARDAR || SOLO ? await sql(`select id, fecha, importe::float, concepto from banco_movimientos where tipo = 'entrada' and estado = 'pendiente' and quien_tipo is null order by fecha`)
  : nuevos.filter(m => m.tipo === 'entrada').map((m, k) => ({ id: 'x' + k, fecha: m.fecha, importe: m.importe, concepto: m.concepto }));
const clis = await sql(`select id, codigo, nombre, nombre_comercial, nif, codigo_postal as cp, alias, activo from clientes`);
const gnom = await sql(`select distinct cliente_codigo as codigo, cliente_nombre as n from golden_facturas where cliente_nombre is not null union select distinct codigo, nombre from golden_tesoreria where tipo = 'C' and nombre is not null`);
// En golden_facturas el número va como «P/20.516»; en la tesorería, «20516»
const gf = await sql(`select f.id, f.serie, n.num as numero, f.numero as numero_golden, f.fecha::text, f.cliente_codigo as codigo, f.total::float, t.estado from golden_facturas f
  cross join lateral (select regexp_replace(regexp_replace(f.numero, '^[^/]*/', ''), '\\D', '', 'g') as num) n
  left join golden_tesoreria t on t.tipo = 'C' and t.serie = f.serie and t.numero = n.num and upper(t.codigo) = upper(f.cliente_codigo)
  where not f.borrador and f.total > 0 and f.fecha >= '${fechas[0]}'::date - 200`);
const PROPIOS = /FERJUSANZ|FERJUSAN\b|SANZ HORRILLO/;   // nosotros mismos (traspasos entre cuentas)
const porCod = {}; clis.forEach(c => { c.nombres = [c.nombre, c.nombre_comercial, ...(c.alias || [])].filter(Boolean); if (c.codigo) porCod[String(c.codigo).trim().toUpperCase()] = c; });
gnom.forEach(g => { const c = porCod[String(g.codigo || '').trim().toUpperCase()]; if (c && g.n && !c.nombres.includes(g.n.trim())) c.nombres.push(g.n.trim()); });
const factDe = {}; gf.forEach(f => { (factDe[String(f.codigo || '').trim().toUpperCase()] ||= []).push(f); });
const props = [];
for (const m of pend) {
  const T = F.bancoMayus(m.concepto); let p = null;
  for (const [re, t, otro] of F.BANCO_REGLAS) if ((!t || t === 'entrada') && re.test(T)) { p = { quien_tipo: 'otro', persona: otro }; break; }
  if (!p && PROPIOS.test(T.split(' ').slice(0, 6).join(' ')) && /TRANSFE|TRASPASO|FERJUSANZ C ?B|SANZ HORRIL/.test(T)) p = { quien_tipo: 'otro', persona: 'Traspaso entre cuentas' };
  if (!p) {   // el nº de una factura de Golden que vale justo eso (p. ej. «FACTURA P/20092») manda sobre el nombre
    const fs = gf.filter(f => f.fecha <= m.fecha && Math.abs(f.total - m.importe) <= 0.05 && new RegExp('(^|[^0-9])' + f.numero + '([^0-9]|$)').test(m.concepto));
    const c = fs.length === 1 && porCod[String(fs[0].codigo || '').trim().toUpperCase()];
    if (c) p = { quien_tipo: 'cliente', cliente: c, persona: c.nombre || c.nombre_comercial, facturas: fs };
  }
  if (!p) {
    // El que paga suele ser el primer texto del concepto; el NIF, si viene, manda
    const pal = new Set(F.bancoPalabras(m.concepto.replace(/FERJUSANZ[^·]*/gi, ' '))); const sinEsp = T.replace(/\s/g, '');
    const sinEspNom = n => F.bancoMayus(n).replace(/\b(S ?L ?U?|S ?A|SLU|SOCIEDAD LIMITADA)$/, '').replace(/\s/g, '');
    const cands = clis.map(c => { let s = Math.max(0, ...c.nombres.filter(n => F.bancoPalabras(n).some(w => !F.BANCO_GENERICAS.has(w))).map(n => F.bancoParecido(n, pal)), ...c.nombres.map(n => { const k = sinEspNom(n); return k.length >= 9 && sinEsp.includes(k) ? 0.9 : 0; }));   // «SANCHINARRO» = «San Chinarro»
      if (c.nif && c.nif.length >= 8 && sinEsp.includes(F.bancoMayus(c.nif).replace(/\s/g, ''))) s = 1;
      // a igualdad, gana el nombre que sale antes en el texto (el que paga va primero; detrás suele ir nuestro concepto)
      const pos = Math.min(...c.nombres.flatMap(n => F.bancoPalabras(n)).map(w => { const k = T.indexOf(w); return k < 0 ? 9999 : k; }));
      return { c, s: s >= 0.75 ? s - pos / 1e6 : s }; }).filter(x => x.s >= 0.74).sort((a, b) => b.s - a.s);
    // nº de factura escrito en el concepto (P/20630, FRA P 20505…) o facturas que suman justo el importe
    const facturasDe = c => { const fs = (factDe[String(c.codigo || '').trim().toUpperCase()] || []).filter(f => f.fecha <= m.fecha);
      let el = fs.filter(f => new RegExp('(^|[^0-9])' + f.numero + '([^0-9]|$)').test(m.concepto));
      if (!el.length || Math.abs(el.reduce((a, f) => a + f.total, 0) - m.importe) > 0.05) el = F.bancoSuma(fs, F.bancoCts(m.importe)) || el;
      return { el, ult: fs.reduce((a, f) => f.fecha > a ? f.fecha : a, '') }; };
    // Varias fichas con el mismo nombre (la misma empresa con dos locales, fichas viejas): la que tiene la factura, luego la activa, luego la de compras más recientes
    let top = cands.filter(x => cands.length && Math.abs(x.s - cands[0].s) < 1e-9).map(x => Object.assign(x, facturasDe(x.c)));
    if (top.some(x => x.el.length)) top = top.filter(x => x.el.length);
    if (top.some(x => x.c.activo)) top = top.filter(x => x.c.activo);
    const nifs = new Set(top.map(x => F.bancoMayus(x.c.nif || x.c.id).replace(/[\s0]/g, '')));
    if (top.length && (top.length === 1 || nifs.size === 1)) {
      const x = top.sort((a, b) => b.ult.localeCompare(a.ult))[0];
      p = { quien_tipo: 'cliente', cliente: x.c, persona: x.c.nombre || x.c.nombre_comercial, facturas: x.el };
    }
  }
  if (p) props.push({ m, p });
}
if (process.argv.includes('--ver')) props.filter(x => x.p.cliente).forEach(({ m, p }) => console.log(`   ${m.fecha} ${m.importe} → ${p.cliente.codigo} ${p.cliente.nombre_comercial || ''} | ${(p.facturas || []).map(f => f.numero).join(',')} | ${m.concepto.slice(0, 60)}`));
const nCli = props.filter(x => x.p.quien_tipo === 'cliente').length;
console.log(`💡 Propuestas: ${props.length} de ${pend.length} entradas sin confirmar (${nCli} de clientes, ${props.length - nCli} datáfono/efectivo/cheque/traspasos)`);
if (GUARDAR) for (let i = 0; i < props.length; i += 300) {
  const filas = props.slice(i, i + 300).map(({ m, p }) => ({ id: m.id, quien_tipo: p.quien_tipo, cliente_id: p.cliente ? p.cliente.id : null, persona: p.persona, nif: p.cliente ? (p.cliente.nif || '').toUpperCase().replace(/[\s.\-\/]/g, '') || null : null, cp: p.cliente ? p.cliente.cp || null : null,
    facturas: (p.facturas || []).map(f => ({ tipo: 'golden', id: f.id, numero: f.numero_golden, fecha: f.fecha, total: f.total })) }));
  await sql(`update banco_movimientos b set quien_tipo = x.quien_tipo, cliente_id = x.cliente_id, persona = x.persona, nif = x.nif, cp = x.cp, facturas = x.facturas
    from jsonb_to_recordset(${J(filas)}) as x(id uuid, quien_tipo text, cliente_id uuid, persona text, nif text, cp text, facturas jsonb) where b.id = x.id and b.estado = 'pendiente'`);
}

// ---------- 3. Facturas que Golden da pendientes y el banco dice pagadas ----------
const pagadas = [];
props.forEach(({ m, p }) => { const fs = (p.facturas || []).filter(f => f.estado === 'PEN'); if (!fs.length || fs.length !== p.facturas.length) return;
  if (!fs.every(f => new RegExp('(^|[^0-9])' + f.numero + '([^0-9]|$)').test(m.concepto))) return;   // solo con el nº de factura escrito en el banco; la suma justa se queda en propuesta
  if (Math.abs(fs.reduce((a, f) => a + f.total, 0) - m.importe) > 0.05) return;
  fs.forEach(f => pagadas.push({ serie: f.serie, numero: f.numero, codigo: f.codigo, fecha_cobro: m.fecha, importe: f.total,   // céntimos de redondeo: manda Golden
    nota: 'Banco ' + m.fecha.split('-').reverse().join('/') + ': ' + m.importe.toFixed(2).replace('.', ',') + ' € de ' + (p.cliente.nombre_comercial || p.persona) + ' (subir-banco)', cli: p.cliente.nombre_comercial || p.persona })); });
console.log(`🟠 Facturas pendientes en Golden que el banco da por pagadas: ${pagadas.length}`); pagadas.forEach(x => console.log(`   · ${x.cli}: ${x.serie}/${x.numero} ${x.importe.toFixed(2)} € (pagada el ${x.fecha_cobro})`));
if (GUARDAR && pagadas.length) {
  await sql(`insert into golden_cobros_confirmados (serie, numero, codigo, fecha_cobro, nota, importe) select serie, numero, codigo, fecha_cobro, nota, importe from jsonb_to_recordset(${J(pagadas)}) as x(serie text, numero text, codigo text, fecha_cobro date, nota text, importe numeric) on conflict do nothing`);
  // Sin su primer paso (recalcular «pendiente_golden»): solo vale recién cargado Golden; aquí la copia ya dice «CO» y vaciaría la lista naranja de Carmen
  const aplicar = fs.readFileSync(new URL('../../supabase/migrations/20261234b_aplicar_cobros_confirmados.sql', import.meta.url), 'utf8'), desde = aplicar.indexOf('with dif as');
  if (desde < 0) throw new Error('20261234b ha cambiado: revisar este paso');
  await sql(aplicar.slice(desde));
  console.log('   ✔ apuntadas para Carmen (lista naranja de Deudas) y cobradas en la copia de la app');
}
const sinQuien = pend.filter(m => !props.some(x => x.m === m) && m.importe >= 100);
console.log(`❓ Entradas de 100 € o más sin saber de quién son: ${sinQuien.length}`); sinQuien.slice(-15).forEach(m => console.log(`   · ${m.fecha} ${m.importe.toFixed(2)} € · ${m.concepto.slice(0, 90)}`));
