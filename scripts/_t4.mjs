// Claude entra solo en la app de PRUEBAS (naranja) y hace una captura.
// No crea usuarios ni cambia contraseñas: pide a Supabase un enlace de entrada de un solo uso.
// Necesita la llave de api.supabase.com del entorno de Claude (la pone el proxy).
// Uso: node scripts/claude-entra.mjs [usuario] [captura.png]
//   usuario por defecto: fernando@pruebas.invalid (admin). Otros: oficina@, compras@, preparador@, repartidor@ …@pruebas.invalid
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright'); // el playwright ya instalado en el entorno

const REF = 'pbeuxbwbpmlanbhhnpgy'; // solo la base de PRUEBAS, nunca la real
const APP = 'https://ferjusanz-pruebas.fernandosanzalba.workers.dev';
const email = process.argv[2] || 'fernando@pruebas.invalid';
const captura = process.argv[3] || 'entrada.png';
if (!email.endsWith('@pruebas.invalid')) throw new Error('Solo usuarios @pruebas.invalid');

const keys = await (await fetch(`https://api.supabase.com/v1/projects/${REF}/api-keys?reveal=true`,
  { headers: { Authorization: 'Bearer proxy-injected' } })).json();
const k = n => keys.find(x => x.name === n)?.api_key;
const service = k('service_role'), anon = k('anon');
if (!service || !anon) throw new Error('No se pudieron leer las claves de pruebas: ' + JSON.stringify(keys).slice(0, 200));

const base = `https://${REF}.supabase.co/auth/v1`;
const link = await (await fetch(`${base}/admin/generate_link`, {
  method: 'POST', headers: { apikey: service, Authorization: `Bearer ${service}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ type: 'magiclink', email }) })).json();
const hash = link.hashed_token || link.properties?.hashed_token;
if (!hash) throw new Error('Sin enlace de entrada: ' + JSON.stringify(link).slice(0, 200));
const sesion = await (await fetch(`${base}/verify`, {
  method: 'POST', headers: { apikey: anon, 'Content-Type': 'application/json' },
  body: JSON.stringify({ type: 'magiclink', token_hash: hash }) })).json();
if (!sesion.access_token) throw new Error('No se pudo entrar: ' + JSON.stringify(sesion).slice(0, 200));
sesion.expires_at ??= Math.floor(Date.now() / 1000) + sesion.expires_in;

const browser = await chromium.launch();
const page = await (await browser.newContext({ timezoneId: 'Europe/Madrid', viewport: { width: 412, height: 915 } })).newPage();
await page.goto(APP);
await page.evaluate(([key, val]) => localStorage.setItem(key, val), [`sb-${REF}-auth-token`, JSON.stringify(sesion)]);
await page.reload({ waitUntil: 'networkidle' });
page.on('dialog', d => d.accept());
page.on('pageerror', e => console.log('ERRPAG', e.message));
await page.waitForTimeout(5000); await page.getByRole('button', { name: 'Cerrar' }).click().catch(()=>{});
await page.evaluate(() => { LS.set('fj_precios_dia_f', { dia: 'todos', solo: false }); go('preciosdia', { dia: 'todos' }); });
await page.waitForTimeout(5000);
await page.screenshot({ path: '/tmp/claude-0/-home-user-ferjusanz-app/4ac61a22-6f4c-54d7-a7a0-7393bba062d7/scratchpad/p4pre.png' }); 0&&console.log('VER', await page.evaluate(async () => (await (await fetch('/sw.js')).text()).match(/ferjusanz-v\d+/)?.[0]), await page.evaluate(()=>document.body.innerText.slice(0,300)));
await page.waitForTimeout(15000); console.log('BODY', await page.evaluate(()=>document.querySelector('#app').innerText.slice(0,1500)));
await page.evaluate(() => [...document.querySelectorAll('button')].find(b => /Poner TODO lo que falta/.test(b.textContent)).click());
await page.waitForTimeout(3000);
await page.screenshot({ path: '/tmp/claude-0/-home-user-ferjusanz-app/4ac61a22-6f4c-54d7-a7a0-7393bba062d7/scratchpad/p4a.png', fullPage: false });
const txt = await page.evaluate(() => [...document.querySelectorAll('.card')].filter(c => /Cebolla|agria/i.test(c.textContent)).map(c => c.innerText.replace(/\n+/g,' | ').slice(0,700)).join('\n\n'));
console.log(txt);
await page.evaluate(() => [...document.querySelectorAll('button')].find(b => /Guardar todos los precios/.test(b.textContent)).click());
await page.waitForTimeout(4000);
console.log('TOAST', await page.evaluate(() => [...document.querySelectorAll('.toast,#toast')].map(t=>t.textContent).join(' / ')));
await browser.close();
