/* Formatos de caja de Mercamadrid a partir de las compras de Golden (Tito, 2/12/2026).
   En Mercamadrid solo se compran cajas enteras: cuánto trae cada caja se deduce de lo que se ha comprado en Golden.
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
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
console.assert(igual(inferir('pieza', [10, 20, 30, 10, 40, 10]), [{ trae: 10, veces: 6 }]), 'iceberg');
console.assert(igual(inferir('kg', [10.4, 10.3, 10.4, 15, 15, 15, 20.8, 10.4]).map(x => x.trae), [10.4, 15]), 'limones');
console.assert(inferir('kg', [1, 2, 3]).length === 0, 'pocas compras');
const dest = process.argv[2] || 'prueba';
if (dest !== 'prueba') {
  const q = async (ref, query) => { const r = await fetch('https://api.supabase.com/v1/projects/' + ref + '/database/query', { method: 'POST', headers: { Authorization: 'Bearer proxy-injected', 'Content-Type': 'application/json' }, body: JSON.stringify({ query }) }); const j = await r.json(); if (!r.ok) throw new Error(JSON.stringify(j)); return j; };
  // Las compras de Golden están en la base real; los productos se cruzan por código
  const ps = await q(REF.real, "select p.codigo, p.unidad_venta, coalesce(json_agg(l.cantidad) filter (where l.cantidad > 0), '[]') q from productos p join golden_compras_lineas l on l.producto_codigo = p.codigo group by p.codigo, p.unidad_venta");
  const filas = ps.flatMap(p => inferir(p.unidad_venta, p.q).map(f => ({ codigo: p.codigo, unidad: p.unidad_venta, trae: f.trae, veces: f.veces })));
  const datos = JSON.stringify(filas).replace(/'/g, "''");
  await q(REF[dest], "begin; delete from cajas_compra where origen = 'golden'; insert into cajas_compra (producto_id, trae, unidad, veces, origen) select p.id, f.trae, f.unidad, f.veces, 'golden' from json_to_recordset('" + datos + "') f(codigo text, trae numeric, unidad text, veces int) join productos p on p.codigo = f.codigo on conflict (producto_id, trae) do nothing; commit;");
  const n = await q(REF[dest], 'select count(*) n, count(distinct producto_id) p from cajas_compra');
  console.log(dest + ': ' + n[0].n + ' formatos de caja de ' + n[0].p + ' productos');
}
