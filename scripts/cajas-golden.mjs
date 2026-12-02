/* Formatos de caja de Mercamadrid a partir de las compras de Golden (Tito, 2/12/2026).
   En Mercamadrid solo se compran cajas enteras: cuánto trae cada caja se deduce de lo que se ha comprado en Golden.
   También lee los formatos que ponen las facturas de proveedores (origen 'factura'; mandan sobre los de Golden en la app).
   Uso: NODE_USE_ENV_PROXY=1 node scripts/cajas-golden.mjs [real|pruebas|prueba]   (prueba = solo la comprobación) */
const REF = { real: 'hvydnjaswdexttogsyen', pruebas: 'pbeuxbwbpmlanbhhnpgy' };
/* qs: cantidades de las compras (en la unidad de venta). Devuelve hasta 3 formatos { trae, veces }. */
export function inferir(unidad, qs) {
  qs = qs.map(Number).filter(x => x > 0); const n = qs.length; if (n < 5) return [];
  if (qs.every(x => Math.abs(x - Math.round(x)) < 1e-6)) {   // siempre enteras: el mayor número que divide casi todas las compras (iceberg de 10 en 10)
    for (let k = 30; k >= 2; k--) { const ok = qs.filter(x => x % k === 0).length; if (ok / n >= 0.8) return [{ trae: k, veces: ok }]; }
    return [];
  }
  if (unidad !== 'kg') return [];
  /* kilos con decimales: los pesos que más se repiten (de medio en medio kilo); fuera los que son 2, 3… cajas de otro */
  const B = new Map(); qs.forEach(x => { if (x < 1.5 || x > 30) return; const k = Math.round(x * 2) / 2; B.set(k, (B.get(k) || 0) + 1); });
  const min = Math.max(3, Math.ceil(n * 0.025)), out = [];
  for (const k of [...B.keys()].sort((a, b) => a - b)) {
    const c = B.get(k); if (c < min || c < (B.get(k - 0.5) || 0) || c < (B.get(k + 0.5) || 0)) continue;
    if (out.some(o => { const r = Math.round(k / o.trae); return r >= 2 && Math.abs(k - r * o.trae) <= 0.06 * r * o.trae; })) continue;
    const xs = qs.filter(x => Math.abs(x - k) <= 0.25).sort((a, b) => a - b);
    out.push({ trae: Math.round(xs[Math.floor(xs.length / 2)] * 10) / 10, veces: c }); if (out.length === 3) break;
  }
  return out;
}
/* Tito 2/12/2026: «puede haber una línea que especifique algo dentro de las facturas de los proveedores».
   Formato que pone una línea de factura: «P.C. SACO 25 KG» → saco 25; «BOLSA 5 KG» → bolsa 5; «C6 kg», «P6 kg», «M10 kg», «CAJA 10K» → caja. Gramos y ml no. */
export function formatoFactura(texto) {
  const t = String(texto || '').toUpperCase(), m = t.match(/(?:^|[\s(])(?:[CPM](?=\d))?(\d+(?:[.,]\d+)?)\s*(?:KG|KGRS|K)\b/); if (!m) return null;
  const trae = Number(m[1].replace(',', '.')); if (!(trae >= 1 && trae <= 30) || /\bTUBO\b/.test(t)) return null;
  const bolsa = /\bBOLSA\b|\bMALLA\b/.test(t); if (trae < 1.5 && !bolsa) return null;   /* «F-FRESÓN 1 KG» es la tarrina, no la caja (Tito: fresón en cajas de 2, 3 o 5 kg) */
  return { bulto: /\bSACO\b|\bSC\b/.test(t) ? 'saco' : /\bBOLSA\b|\bMALLA\b/.test(t) ? 'bolsa' : 'caja', trae };
}
/* La línea tiene que nombrar el producto (que no cuele el alquiler de la nave puesto como «Nabo» o la alubia pinta como «Piña») */
const sinT = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
export const nombraProducto = (nombre, texto) => { const ws = sinT(texto).split(/[^A-Z]+/).map(w => w.replace(/S$/, '')); return sinT(nombre).split(/[^A-Z]+/).filter(w => w.length >= 4).map(w => w.replace(/S$/, '')).some(w => ws.includes(w)); };
console.assert(JSON.stringify(formatoFactura('P.C. SACO 25 KG AGRIA')) === '{"bulto":"saco","trae":25}', 'saco');
console.assert(JSON.stringify(formatoFactura('PIM. LAMUYO ROJO II C5 kg NEGRA ES')) === '{"bulto":"caja","trae":5}', 'C5');
console.assert(JSON.stringify(formatoFactura('A.P.BOLSA 1 KG')) === '{"bulto":"bolsa","trae":1}', 'bolsa');
console.assert(formatoFactura('F-FRESÓN 1 KG EXTRA') === null, 'tarrina');
console.assert(formatoFactura('CEBOLLITA FRANCESA BOLSA 500GR') === null && formatoFactura('CEBOLLA TUBO 1 KG') === null, 'gramos/tubo');
console.assert(!nombraProducto('Nabo', 'NAVE D PTOS MERCAMADRID') && !nombraProducto('piña', 'LEG ALUBIA PINTA SC 10 KG') && nombraProducto('Patata Lavada', 'P.C. SACO 15 KG LAVADAS'), 'nombre');
/* Tito 2/12/2026: productos sin formato fijo («los espárragos es que depende mucho»): no se les pone caja deducida de Golden */
const SIN_FORMATO = new Set(['113']);
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
console.assert(igual(inferir('pieza', [10, 20, 30, 10, 40, 10]), [{ trae: 10, veces: 6 }]), 'iceberg');
console.assert(igual(inferir('kg', [10.4, 10.3, 10.4, 15, 15, 15, 20.8, 10.4]).map(x => x.trae), [10.4, 15]), 'limones');
console.assert(inferir('kg', [1, 2, 3]).length === 0, 'pocas compras');
const dest = process.argv[2] || 'prueba';
if (dest !== 'prueba') {
  const q = async (ref, query) => { const r = await fetch('https://api.supabase.com/v1/projects/' + ref + '/database/query', { method: 'POST', headers: { Authorization: 'Bearer proxy-injected', 'Content-Type': 'application/json' }, body: JSON.stringify({ query }) }); const j = await r.json(); if (!r.ok) throw new Error(JSON.stringify(j)); return j; };
  // Las compras de Golden están en la base real; los productos se cruzan por código
  const ps = await q(REF.real, "select p.codigo, p.unidad_venta, coalesce(json_agg(l.cantidad) filter (where l.cantidad > 0), '[]') q from productos p join golden_compras_lineas l on l.producto_codigo = p.codigo group by p.codigo, p.unidad_venta");
  const filas = ps.filter(p => !SIN_FORMATO.has(p.codigo)).flatMap(p => inferir(p.unidad_venta, p.q).map(f => ({ codigo: p.codigo, unidad: p.unidad_venta, trae: f.trae, veces: f.veces })));
  const datos = JSON.stringify(filas).replace(/'/g, "''");
  await q(REF[dest], "begin; delete from cajas_compra where origen = 'golden'; insert into cajas_compra (producto_id, trae, unidad, veces, origen) select p.id, f.trae, f.unidad, f.veces, 'golden' from json_to_recordset('" + datos + "') f(codigo text, trae numeric, unidad text, veces int) join productos p on p.codigo = f.codigo on conflict (producto_id, trae) do nothing; commit;");
  // Formatos que dicen las facturas de proveedores leídas (al menos 2 líneas con lo mismo); no se borran los ya puestos
  const lf = await q(REF.real, "select p.codigo, p.nombre, l.texto from lineas_factura_leida l join productos p on p.id = l.producto_id where p.unidad_venta = 'kg'");
  const cuenta = new Map(); lf.forEach(l => { const f = formatoFactura(l.texto); if (!f || SIN_FORMATO.has(l.codigo) || !nombraProducto(l.nombre, l.texto)) return; const k = l.codigo + '|' + f.bulto + '|' + f.trae; cuenta.set(k, (cuenta.get(k) || 0) + 1); });
  const ff = [...cuenta].filter(([, n]) => n >= 2).map(([k, n]) => { const [codigo, bulto, trae] = k.split('|'); return { codigo, bulto, trae: Number(trae), veces: n }; });
  console.log('De las facturas: ' + ff.map(f => f.codigo + ' ' + f.bulto + ' ' + f.trae).join(', '));
  await q(REF[dest], "insert into cajas_compra (producto_id, trae, unidad, bulto, veces, origen) select p.id, f.trae, 'kg', f.bulto, f.veces, 'factura' from json_to_recordset('" + JSON.stringify(ff).replace(/'/g, "''") + "') f(codigo text, bulto text, trae numeric, veces int) join productos p on p.codigo = f.codigo on conflict (producto_id, trae) do update set bulto = excluded.bulto, origen = 'factura', veces = excluded.veces, actualizado = now() where cajas_compra.origen = 'golden'");
  const n = await q(REF[dest], 'select count(*) n, count(distinct producto_id) p from cajas_compra');
  console.log(dest + ': ' + n[0].n + ' formatos de caja de ' + n[0].p + ' productos');
}
