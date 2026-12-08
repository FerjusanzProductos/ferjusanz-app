// Sube la página de guías de Carmen (docs/guias-carmen.html) a la app, para que la vea la oficina desde «📖 Guías con fotos».
// Las fotos van dentro del HTML (reducidas con scripts/guias-fotos-mini.py). Se guarda en el almacén «facturas» (lo leen oficina, compras y admin).
// Uso: NODE_USE_ENV_PROXY=1 node scripts/guias-carmen-subir.mjs [pruebas|real|las-dos]   (antes: node scripts/guias-carmen-html.mjs)
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const REFS = { pruebas: 'pbeuxbwbpmlanbhhnpgy', real: 'hvydnjaswdexttogsyen' };
const cual = process.argv[2] || 'las-dos';
const html0 = readFileSync('docs/guias-carmen.html', 'utf8');
// shortcut: cada foto se reduce una vez por subida (~35 fotos, unos segundos); si crecen mucho, guardar las reducidas
const html = html0.replace(/src="guias-carmen\/fotos\/([\w-]+\.jpg)"/g, (m, f) =>
  'src="data:image/jpeg;base64,' + execFileSync('python3', ['-I', 'scripts/guias-fotos-mini.py', 'docs/guias-carmen/fotos/' + f]).toString().trim() + '"');
if (/src="guias-carmen\//.test(html)) throw new Error('Queda alguna foto sin meter');
console.log('Página con fotos:', Math.round(html.length / 1024), 'KB');

for (const [nombre, ref] of Object.entries(REFS)) {
  if (cual !== 'las-dos' && cual !== nombre) continue;
  const keys = await (await fetch(`https://api.supabase.com/v1/projects/${ref}/api-keys?reveal=true`, { headers: { Authorization: 'Bearer proxy-injected' } })).json();
  const service = keys.find(x => x.name === 'service_role')?.api_key;
  if (!service) throw new Error('Sin llave de ' + nombre);
  const r = await fetch(`https://${ref}.supabase.co/storage/v1/object/facturas/guias/guias-carmen.html`, {
    method: 'POST', headers: { apikey: service, Authorization: `Bearer ${service}`, 'Content-Type': 'text/html; charset=utf-8', 'x-upsert': 'true', 'Cache-Control': 'no-cache' }, body: html });
  console.log(nombre + ':', r.status, (await r.text()).slice(0, 120));
}
