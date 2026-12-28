// Copia a ofertas.json las ofertas vigentes de la app (Comercial › Recomendaciones, base real), para que la web y el correo de los martes digan lo mismo.
//   NODE_USE_ENV_PROXY=1 node web/ofertas-de-la-app.cjs   (antes de construir.cjs)
// La app las renueva sola cada semana: renovar_ofertas_semana() (supabase/migrations/20261267a_ofertas_semana_sola.sql).
const fs = require('fs'), path = require('path'), ARCHIVO = path.join(__dirname, 'ofertas.json');
const query = `select titulo, precio::float, unidad, desde, hasta from recomendaciones where activa and precio is not null
  and (now() at time zone 'Europe/Madrid')::date between desde and hasta order by orden, created_at`;
(async () => {
  const r = await fetch('https://api.supabase.com/v1/projects/hvydnjaswdexttogsyen/database/query', { method: 'POST', headers: { Authorization: 'Bearer proxy-injected', 'Content-Type': 'application/json' }, body: JSON.stringify({ query }) });
  if (!r.ok) throw new Error('Supabase ' + r.status);
  const filas = await r.json();
  if (!filas.length) throw new Error('no hay ofertas vigentes en la app; ofertas.json se queda como estaba');
  const o = JSON.parse(fs.readFileSync(ARCHIVO, 'utf8'));
  o.desde = filas.map(f => f.desde).sort()[0]; o.hasta = filas.map(f => f.hasta).sort().pop();
  o.items = filas.map(f => [f.titulo, f.precio, f.unidad]);
  fs.writeFileSync(ARCHIVO, JSON.stringify(o, null, 2) + '\n');
  console.log(`Ofertas: ${o.items.length}, del ${o.desde} al ${o.hasta}`);
})().catch(e => { console.error('✗ ' + e.message); process.exit(1); });
