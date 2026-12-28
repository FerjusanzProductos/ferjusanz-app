// Prueba la web entera como un visitante (Tito, 28/12/2026: «comprueba que funciona todo, formulario y audio… programa automáticamente»).
//   NODE_USE_ENV_PROXY=1 node --no-warnings web/probar-web.cjs
// 1) Copia local de la web contra la base de PRUEBAS: rellena los 4 formularios con navegador, graba con el micrófono y mira que lleguen.
// 2) Web de verdad: solo páginas, enlace de ofertas y formularios con el campo trampa (contesta «ok» sin guardar ni mandar nada).
// shortcut: cada vuelta deja 2 audios de 2 s en la carpeta privada de PRUEBAS (Supabase no deja borrar archivos por SQL).
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const REAL = 'hvydnjaswdexttogsyen', PRUEBAS = 'pbeuxbwbpmlanbhhnpgy', WWW = 'https://www.ferjusanz-frutas-verduras.es', LOCAL = 'https://127.0.0.1:8799';
const NEG = 'Prueba automática web', TEL = '600000199', MAIL = 'prueba-web@pruebas.invalid';
const llave = { Authorization: 'Bearer proxy-injected', 'Content-Type': 'application/json' };
const sql = async (ref, query) => { const r = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, { method: 'POST', headers: llave, body: JSON.stringify({ query }) }); if (!r.ok) throw new Error('SQL ' + r.status + ' ' + await r.text()); return r.json(); };
const limpiar = () => sql(PRUEBAS, `with a as (delete from primer_pedido where telefono = '${TEL}' or negocio = '${NEG}'), b as (delete from lista_ofertas where negocio = '${NEG}'),
  c as (delete from avisos where texto like '%${NEG}%' or titulo like '%${NEG}%' or titulo like '%${TEL}%') select 1`)
  .then(() => sql(PRUEBAS, `delete from prospectos where telefono = '${TEL}' or email = '${MAIL}'`));
let mal = 0;
const di = (ok, que, extra = '') => { if (!ok) mal++; console.log(`${ok ? '✔' : '✗'} ${que}${extra ? ' · ' + extra : ''}`); };
const paso = async (que, f) => { try { const r = await f(); di(r !== false, que); } catch (e) { di(false, que, String(e.message || e).split('\n')[0].slice(0, 160)); } };

(async () => {
  const claves = await (await fetch(`https://api.supabase.com/v1/projects/${PRUEBAS}/api-keys`, { headers: llave })).json();
  const pub = claves.find(k => k.type === 'publishable').api_key, base = `https://${PRUEBAS}.supabase.co`;
  const srv = spawn('npx', ['-y', 'wrangler@4', 'dev', '--port', '8799', '--local-protocol', 'https', '--var', 'SUPABASE_URL:' + base, '--var', 'SUPABASE_CLAVE:' + pub, '--var', `FUNCION_CONTACTO:${base}/functions/v1/web-contacto`],
    { cwd: __dirname, detached: true, stdio: 'ignore' });
  const nav = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  try {
    const ctx = await nav.newContext({ ignoreHTTPSErrors: true, permissions: ['microphone'], viewport: { width: 390, height: 844 } });
    const p = await ctx.newPage();
    for (let i = 0; ; i++) { try { await p.goto(LOCAL + '/contacto/'); break; } catch (e) { if (i > 40) throw e; await new Promise(r => setTimeout(r, 2000)); } }
    await limpiar();
    const grabar = async (boton, archivo) => { await p.click(boton); await p.waitForTimeout(2000); await p.click(boton); await p.waitForFunction(s => document.querySelector(s).files.length === 1, archivo, { timeout: 8000 }); };
    const enviado = q => p.waitForURL(u => u.search.includes(q), { timeout: 30000 });
    console.log('— Formularios (base de PRUEBAS)');
    await paso('Contacto: llega y se apunta en Contactos', async () => {
      const f = p.locator('form[action="/enviar-contacto"]');
      await f.locator('[name=nombre]').fill('Prueba'); await f.locator('[name=negocio]').fill(NEG); await f.locator('[name=telefono]').fill(TEL);
      await f.locator('[name=mensaje]').fill('Hola, quería precio de patatas y tomates para un bar.'); await f.locator('[type=submit]').click(); await enviado('enviado=1');
      return (await sql(PRUEBAS, `select 1 from prospectos where telefono = '${TEL}' and notas like '%patatas y tomates%'`)).length === 1;
    });
    await paso('Lista de ofertas: alta pendiente de aprobar', async () => {
      await p.goto(LOCAL + '/lista-de-ofertas/'); const f = p.locator('#lista-ofertas');
      await f.locator('[name=negocio]').fill(NEG); await f.locator('[name=email]').fill(MAIL); await f.locator('[name=acepto]').check(); await f.locator('[type=submit]').click(); await enviado('enviado=1');
      return (await sql(PRUEBAS, `select 1 from lista_ofertas where negocio = '${NEG}' and email = '${MAIL}'`)).length === 1;
    });
    await paso('Calcule su tarifa: productos y audio grabado', async () => {
      await p.goto(LOCAL + '/calcular-tarifa/'); const f = p.locator('form[action="/enviar-primer-pedido"]');
      await f.locator('[name=negocio]').fill(NEG); await f.locator('[name=telefono]').fill(TEL); await f.locator('.pp-fila input[type=checkbox]').first().check();
      await grabar('#pp-grabar', '.pp-audio input[type=file]'); await f.locator('[name=acepto]').check(); await f.locator('[type=submit]').click(); await enviado('enviado=1');
      return (await sql(PRUEBAS, `select 1 from primer_pedido where negocio = '${NEG}' and audio is not null and jsonb_array_length(productos) = 1`)).length === 1;
    });
    await paso('Solo un audio (tarjeta): grabado y recibido', async () => {
      await p.goto(LOCAL + '/tarjeta/'); await p.locator('#solo-audio [name=telefono]').fill(TEL);
      await grabar('#sa-grabar', '#sa-archivo'); await p.click('#sa-enviar'); await enviado('audio-enviado=1');
      return (await sql(PRUEBAS, `select 1 from primer_pedido p join storage.objects o on o.bucket_id = 'primer-pedido-audios' and o.name = p.audio where p.telefono = '${TEL}' and p.notas = 'Solo audio' and (o.metadata->>'size')::int > 1000`)).length === 1;
    });
    await limpiar();

    console.log('— Web de verdad');
    const xml = await (await fetch(WWW + '/sitemap.xml')).text(), urls = [...xml.matchAll(/<loc>([^<]+)</g)].map(m => m[1]), rotas = [];
    for (let i = 0; i < urls.length; i += 10) await Promise.all(urls.slice(i, i + 10).map(async u => { const r = await fetch(u, { redirect: 'manual' }).catch(() => ({ status: 0 })); if (r.status !== 200) rotas.push(`${r.status} ${u}`); }));
    di(urls.length > 50 && !rotas.length, `${urls.length} páginas del mapa abren`, rotas.slice(0, 5).join(', '));
    for (const [ruta, datos, ok] of [['/enviar-contacto', { web: 'x' }, 'enviado=1'], ['/enviar-lista-ofertas', { web: 'x' }, 'enviado=1'], ['/enviar-primer-pedido', { web: 'x' }, 'enviado=1']])
      await paso('Conectado con la base: ' + ruta, async () => { const r = await fetch(WWW + ruta, { method: 'POST', redirect: 'manual', headers: { origin: WWW }, body: new URLSearchParams(datos) }); return (r.headers.get('location') || '').includes(ok); });
    const [d] = await sql(REAL, `select (select valor from ajustes_privados where clave = 'ofertas-clave') clave,
      (select count(*) from recomendaciones where activa and precio is not null and current_date between desde and hasta) vigentes,
      (select max(hasta) from recomendaciones where activa and precio is not null and current_date between desde and hasta) hasta,
      (select count(*) from lista_ofertas) altas, (select count(*) from lista_ofertas where estado = 'pendiente') pendientes, (select count(*) from lista_ofertas where estado = 'aprobado') aprobadas,
      (select count(*) from primer_pedido where created_at > now() - interval '7 days') pedidos7, (select count(*) from primer_pedido where audio is not null and created_at > now() - interval '7 days') audios7`);
    const of = await fetch(`${WWW}/ofertas/${d.clave}/`); const html = await of.text();
    di(of.status === 200 && html.includes('€/'), 'Enlace privado de ofertas abre con precios', (html.match(/Del \d[^·<]*/) || [''])[0].trim());
    const fin = d.hasta && new Date(d.hasta + 'T12:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });
    di(fin && html.includes('al ' + fin), 'La web enseña las ofertas de esta semana', fin ? 'hasta el ' + fin : 'no hay ofertas vigentes');
    di(d.vigentes > 0, `Ofertas vigentes en la app: ${d.vigentes}`);
    console.log(`Altas en la Lista de ofertas: ${d.altas} (${d.pendientes} por aprobar, ${d.aprobadas} aprobadas) · «Calcule su tarifa» y audios en 7 días: ${d.pedidos7} (${d.audios7} con audio)`);
  } finally { await nav.close(); try { process.kill(-srv.pid); } catch {} }
  console.log(mal ? `\n${mal} cosa(s) que mirar.` : '\nTodo funciona.');
  process.exit(mal ? 1 : 0);
})().catch(e => { console.error('✗ No se ha podido probar:', e.message); process.exit(1); });
