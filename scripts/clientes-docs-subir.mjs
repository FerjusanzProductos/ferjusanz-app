// Sube documentos a la ficha de un cliente («📄 Sus documentos» en la app). Almacén privado «clientes-docs», carpeta = id del cliente.
// Uso: NODE_USE_ENV_PROXY=1 node scripts/clientes-docs-subir.mjs <pruebas|real> <CODIGO del cliente> <archivo> [archivo…]
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
const REFS = { pruebas: 'pbeuxbwbpmlanbhhnpgy', real: 'hvydnjaswdexttogsyen' };
const [donde, codigo, ...archivos] = process.argv.slice(2), ref = REFS[donde];
if (!ref || !codigo || !archivos.length) throw new Error('Uso: <pruebas|real> <CODIGO> <archivo>…');
const q = async sql => (await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, { method: 'POST', headers: { Authorization: 'Bearer proxy-injected', 'Content-Type': 'application/json' }, body: JSON.stringify({ query: sql }) })).json();
const c = (await q(`select id, nombre from clientes where codigo = '${codigo.replace(/'/g, "''")}'`))[0];
if (!c) throw new Error('No hay cliente ' + codigo + ' en ' + donde);
const keys = await (await fetch(`https://api.supabase.com/v1/projects/${ref}/api-keys?reveal=true`, { headers: { Authorization: 'Bearer proxy-injected' } })).json();
const service = keys.find(x => x.name === 'service_role')?.api_key;
for (const a of archivos) {
  const n = basename(a).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9._-]+/g, '_');   // igual que la app, pero respetando mayúsculas
  const tipo = /\.pdf$/i.test(n) ? 'application/pdf' : /\.png$/i.test(n) ? 'image/png' : 'image/jpeg';
  const r = await fetch(`https://${ref}.supabase.co/storage/v1/object/clientes-docs/${c.id}/${encodeURIComponent(n)}`, { method: 'POST', headers: { apikey: service, Authorization: `Bearer ${service}`, 'Content-Type': tipo, 'x-upsert': 'true' }, body: readFileSync(a) });
  console.log(c.nombre, '·', n, '→', r.status, r.ok ? 'ok' : (await r.text()).slice(0, 150));
}
