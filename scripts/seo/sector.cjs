// Qué busca la gente del sector en Google (Tito, 08/12/2026: «ver qué visita más el sector en Google para escribir sobre ello»).
// Usa las sugerencias de Google al escribir (van por orden de lo más buscado; Trends y la búsqueda normal bloquean robots).
//   NODE_USE_ENV_PROXY=1 node scripts/seo/sector.cjs            → saca, cruza con la web y escribe docs/BUSQUEDAS_SECTOR.md
//   NODE_USE_ENV_PROXY=1 node scripts/seo/sector.cjs --guardar  → además lo guarda en google_sector (real y pruebas)
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '../..');
const SEMILLAS = ['patatas', 'patata', 'proveedor de patatas', 'patatas al por mayor', 'patata para freir', 'fruta', 'proveedor de fruta',
  'verdura', 'frutas y verduras', 'proveedor de fruta y verdura', 'mayorista fruta', 'mercamadrid', 'huevos', 'setas', 'champiñones',
  'legumbres', 'fruta de temporada', 'verdura de temporada', 'menú escolar fruta', 'cuarta gama'];
const PREFIJOS = ['qué', 'cómo', 'cuánto', 'por qué', 'cuál', 'dónde', 'mejor', 'tipos de', 'cuando'];
const LETRAS = ' abcdefghijlmnoprstuvz'.split('');
const pide = async q => {
  const r = await fetch('https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&q=' + encodeURIComponent(q));
  if (!r.ok) throw new Error('Google ' + r.status);
  return (await r.json())[1];
};
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
(async () => {
  const puntos = new Map(); // sugerencia → {p, semilla}
  for (const s of SEMILLAS) {
    const pedidos = [...LETRAS.map(l => (s + ' ' + l).trim()), ...PREFIJOS.map(p => p + ' ' + s)];
    for (const q of pedidos) {
      let lista; try { lista = await pide(q); } catch (e) { console.error(q, e.message); continue; }
      lista.forEach((t, i) => { const k = t.trim().toLowerCase(); const o = puntos.get(k) || { p: 0, semilla: s, veces: 0 }; o.p += 10 - i; o.veces++; puntos.set(k, o); });
      await new Promise(r => setTimeout(r, 120));
    }
  }
  if (puntos.size < 50) throw new Error('Google devolvió muy pocas sugerencias (' + puntos.size + '): no se guarda nada');
  // ¿Lo cubre ya la web? Alguna página (solo su <main>, sin menús) lleva todas las palabras importantes de la búsqueda.
  const paginas = [];
  (function busca(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const r = path.join(d, f.name);
    if (f.isDirectory()) busca(r); else if (f.name === 'index.html') {
      const h = fs.readFileSync(r, 'utf8'), m = h.match(/<main[\s\S]*?<\/main>/), t = h.match(/<title>([^<]*)/);
      paginas.push(new Set(norm(((t && t[1]) || '') + ' ' + (m ? m[0] : '').replace(/<[^>]+>/g, ' ')).split(/[^a-z0-9ñ]+/).map(w => w.replace(/e?s$/, ''))));
    } } })(path.join(raiz, 'web/public'));
  const VACIAS = new Set('de la el los las y en para que por con un una a al del como se es mas lo su sus mi o hay sin cual cuanto donde porque cuando tipos mejor mejores son esta este'.split(' '));
  const cubre = t => { const ws = norm(t).split(/[^a-z0-9ñ]+/).filter(w => w.length > 2 && !VACIAS.has(w)).map(w => w.replace(/e?s$/, ''));
    return ws.length > 0 && paginas.some(p => ws.every(w => p.has(w))); };
  for (const [k] of puntos) if (k.split(/\s+/).length < 3 || SEMILLAS.some(s => k === s || PREFIJOS.some(p => k === p + ' ' + s))) puntos.delete(k);
  const filas = [...puntos].map(([t, o]) => ({ t, ...o, cubre: cubre(t) })).sort((a, b) => b.p - a.p);
  const hoy = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
  const preguntas = filas.filter(f => /^(qué|que|cómo|como|cuánto|cuanto|por qué|cuál|cual|dónde|donde|cuando|cuándo)\b/.test(f.t));
  const linea = f => `| ${f.t} | ${f.p} | ${f.cubre ? '✅' : '❌ falta'} |`;
  const md = `# Qué busca la gente del sector en Google\n\nSale de las sugerencias de Google al escribir (orden = lo más buscado; «puntos» suma lo arriba que sale). ` +
    `Se rehace cada lunes (\`scripts/seo/sector.cjs\`). «❌ falta»: la web no tiene una página que hable de eso. Última vez: ${hoy}.\n\n` +
    `## Preguntas que más se hacen (para artículos)\n\n| Búsqueda | Puntos | ¿En la web? |\n|---|---|---|\n${preguntas.slice(0, 40).map(linea).join('\n')}\n\n` +
    `## Lo más buscado en general\n\n| Búsqueda | Puntos | ¿En la web? |\n|---|---|---|\n${filas.slice(0, 60).map(linea).join('\n')}\n`;
  fs.writeFileSync(path.join(raiz, 'docs/BUSQUEDAS_SECTOR.md'), md);
  console.log(filas.length, 'sugerencias;', preguntas.length, 'preguntas;', filas.filter(f => !f.cubre).length, 'sin página');
  if (!process.argv.includes('--guardar')) return;
  const q = s => "'" + s.replace(/'/g, "''") + "'";
  const sql = `insert into public.google_sector (fecha, busqueda, semilla, puntos, en_web) values ${filas.slice(0, 800).map(f => `('${hoy}', ${q(f.t)}, ${q(f.semilla)}, ${f.p}, ${f.cubre})`).join(',')}
    on conflict (fecha, busqueda) do update set puntos = excluded.puntos, en_web = excluded.en_web`;
  for (const ref of ['hvydnjaswdexttogsyen', 'pbeuxbwbpmlanbhhnpgy']) {
    const r = await fetch('https://api.supabase.com/v1/projects/' + ref + '/database/query', { method: 'POST',
      headers: { Authorization: 'Bearer proxy-injected', 'Content-Type': 'application/json' }, body: JSON.stringify({ query: sql }) });
    console.log(ref, r.ok ? 'guardado' : 'ERROR ' + r.status + ' ' + (await r.text()).slice(0, 150));
    if (!r.ok) process.exitCode = 1;
  }
})();
