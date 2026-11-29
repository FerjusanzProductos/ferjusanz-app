// Fotos repetidas que se ven a la vez en el móvil (Tito, 28/11/2026: «una foto repetida, pero que no se vean
// casi juntas o que estén en la misma pantalla cuando bajas»). Repetir una foto vale; que dos gemelas salgan
// en la misma pantalla (390×844) o casi pegadas, no.
//   node web/construir.cjs && node web/fotos-juntas.cjs   → lista las parejas juntas; código 1 si hay alguna
// Gemelas: misma foto aunque tenga otro recorte o nombre (fotos-repetidas.py --json; tarda ~1 min).
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const DIR = __dirname, PUB = path.join(DIR, 'public'), ALTO = 844;
const HUECO = +(process.env.HUECO || 2 * ALTO); // Tito 29/11: a pantalla y media «están casi juntas»; mínimo 2 pantallas
const pares = JSON.parse(execFileSync('python3', ['-I', path.join(DIR, 'fotos-repetidas.py'), '--json']));
const gemela = {}; // foto → sus gemelas (incluida ella misma, por si sale dos veces)
for (const [a, b] of pares) { (gemela[a] ||= new Set()).add(b); (gemela[b] ||= new Set()).add(a); }
const paginas = [];
(function andar(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) andar(p); else if (f === 'index.html') paginas.push('/' + path.relative(PUB, d).split(path.sep).join('/') + (d === PUB ? '' : '/')); } })(PUB);
const tipos = { '.css': 'text/css', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.html': 'text/html' };
(async () => {
  const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 390, height: ALTO } });
  // Sirve la web generada sin servidor: public/ y, para /fotos/ del almacén, la copia de web/fotos/.
  await pag.route('**/*', r => {
    const u = new URL(r.request().url()); if (u.hostname !== 'local') return r.abort();
    let p = decodeURI(u.pathname); if (p.endsWith('/')) p += 'index.html';
    const f = [path.join(PUB, p), path.join(DIR, p)].find(x => fs.existsSync(x) && fs.statSync(x).isFile());
    return f ? r.fulfill({ body: fs.readFileSync(f), contentType: tipos[path.extname(f)] || 'application/octet-stream' }) : r.fulfill({ status: 404, body: '' });
  });
  let juntas = 0;
  for (const ruta of paginas) {
    await pag.goto('http://local' + ruta, { waitUntil: 'domcontentloaded' });
    const imgs = (await pag.$$eval('img', l => l.map(i => { const r = i.getBoundingClientRect(); return { src: new URL(i.src).pathname, y: r.top + scrollY, alto: r.height, ancho: r.width }; }).filter(i => i.ancho > 0 && i.alto > 0)))
      .concat(await pag.$$eval('[style*="url("]', l => l.map(e => { const r = e.getBoundingClientRect(), m = e.getAttribute('style').match(/url\(['"]?([^'")]+)/); return m && { src: new URL(m[1], location.href).pathname, y: r.top + scrollY, alto: r.height, ancho: r.width }; }).filter(Boolean)));
    for (let i = 0; i < imgs.length; i++) for (let j = i + 1; j < imgs.length; j++) {
      const [a, b] = imgs[i].y <= imgs[j].y ? [imgs[i], imgs[j]] : [imgs[j], imgs[i]];
      if (!gemela[a.src]?.has(b.src)) continue;
      const hueco = b.y - (a.y + a.alto); // espacio entre el final de la de arriba y el principio de la de abajo
      if (hueco < HUECO) { juntas++; console.log(`JUNTAS en ${ruta}: ${a.src} y ${b.src} (separadas ${Math.max(0, Math.round(hueco))} px; mínimo ${HUECO})`); }
    }
  }
  await nav.close();
  console.log(juntas ? `${juntas} parejas de fotos iguales a la vista a la vez.` : `Bien: ninguna foto repetida a la vista junto a su gemela (${paginas.length} páginas).`);
  process.exit(juntas ? 1 : 0);
})();
