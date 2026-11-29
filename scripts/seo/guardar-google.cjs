// Guarda en Supabase (real y pruebas) lo de Google que no llega solo, para que Jarvis lo cuente (Tito, 29/11/2026).
//   node scripts/seo/guardar-google.cjs maps scripts/seo/pos.json        (lo que deja pos.cjs)
//   node scripts/seo/guardar-google.cjs ficha <reseñas> <nota> <sin_contestar>
// Con NODE_USE_ENV_PROXY=1. Search Console no va aquí: lo manda cada día el Apps Script (scripts/seo/search-console.gs).
const fs = require('fs');
const [tipo, ...a] = process.argv.slice(2);
const q = s => s == null ? 'null' : "'" + String(s).replace(/'/g, "''") + "'";
const hoy = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
let sql;
if (tipo === 'maps') {
  const filas = JSON.parse(fs.readFileSync(a[0], 'utf8')).filter(r => r.q && r.total != null);
  if (!filas.length) throw new Error('pos.json sin resultados');
  sql = `insert into public.google_maps (fecha, busqueda, puesto, de, primero) values ${filas.map(r => `('${hoy}', ${q(r.q)}, ${Number.isInteger(r.pos) ? r.pos : 'null'}, ${Number(r.total) | 0}, ${q((r.top3 || [])[0])})`).join(',')}
    on conflict (fecha, busqueda) do update set puesto = excluded.puesto, de = excluded.de, primero = excluded.primero`;
} else if (tipo === 'ficha') {
  const [resenas, nota, sin] = a.map(Number);
  if (![resenas, nota, sin].every(Number.isFinite)) throw new Error('Uso: ficha <reseñas> <nota> <sin_contestar>');
  sql = `insert into public.google_ficha values ('${hoy}', ${resenas}, ${nota}, ${sin}) on conflict (fecha) do update set resenas = excluded.resenas, nota = excluded.nota, sin_contestar = excluded.sin_contestar`;
} else throw new Error('Uso: maps <pos.json> | ficha <reseñas> <nota> <sin_contestar>');
(async () => {
  for (const ref of ['hvydnjaswdexttogsyen', 'pbeuxbwbpmlanbhhnpgy']) {
    const r = await fetch('https://api.supabase.com/v1/projects/' + ref + '/database/query', { method: 'POST',
      headers: { Authorization: 'Bearer proxy-injected', 'Content-Type': 'application/json' }, body: JSON.stringify({ query: sql }) });
    console.log(ref, tipo, r.ok ? 'guardado' : 'ERROR ' + r.status + ' ' + (await r.text()).slice(0, 150));
    if (!r.ok) process.exitCode = 1;
  }
})();
