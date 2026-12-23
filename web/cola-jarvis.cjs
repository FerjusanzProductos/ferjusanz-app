// Cola de artículos para Jarvis (Tito, 29/11/2026: «Quiero saber en Jarvis cuáles serán los próximos artículos que se subirán a la web»).
// Lee el orden de la tarea de la web (web/cola/*.json, tanda S, tanda P y tabla del punto 3 de docs/PLAN_MARKETING.md),
// quita lo hecho (✅, «Saltar», la lista de «Ya publicados» y las búsquedas que ya salen en web/DIARIO.md),
// le pone a cada uno su hora (11:43, hora de Madrid) y lo guarda en la tabla web_cola de las dos bases.
// Uso (desde la raíz del repositorio): NODE_USE_ENV_PROXY=1 node web/cola-jarvis.cjs   ·   node web/cola-jarvis.cjs --probar
const fs = require('fs');
const path = require('path');
const RAIZ = path.join(__dirname, '..');
const HORAS = ['11:43'];  // las de la tarea trig_01AXKhyzZyg7sMDufq37Ahuw (web/TAREA_AUTOMATICA.md)

const filas = txt => txt.split('\n').filter(l => /^\|\s*[SP]?\d+\s*\|/.test(l)).map(l => l.split('|').slice(1, -1).map(c => c.trim()));
const hecho = fila => fila.some(c => /✅|⏭️|⏸️|^⚠️ Salta|Saltar\.|Mercamadrid/.test(c));

function cola(plan, diario, colaJson = []) {
  const trozo = (desde, hasta) => plan.slice(plan.indexOf(desde), hasta ? plan.indexOf(hasta) : undefined);
  const principal = trozo('## 3.', '### Tanda S'), s = trozo('### Tanda S', '### Tanda P'), p = trozo('### Tanda P', '## 4.');
  const yaPub = ((principal.match(/Ya publicados[^:]*\*\*:\s*([\d,\sy]+)/) || [])[1] || '').match(/\d+/g) || [];
  const dic = diario.toLowerCase();
  const out = colaJson.map(a => ({ codigo: 'cola', titulo: a.titulo, busqueda: a.busqueda || null }));
  // shortcut: la tanda S no tiene búsqueda en una columna sola (va con cifras); si vuelve a haber S pendientes, se usa su texto tal cual.
  for (const f of filas(s)) if (!hecho(f)) out.push({ codigo: f[0], titulo: f[1], busqueda: f[2].replace(/\s*\([^)]*\)/g, '') });
  for (const f of filas(p)) if (!hecho(f)) out.push({ codigo: f[0], titulo: f[2].replace(/\s*⚠️/, ''), busqueda: f[3] });
  for (const f of filas(principal)) if (!hecho(f) && !yaPub.includes(f[0])) out.push({ codigo: f[0], titulo: f[3].replace(/\s*⚠️/, ''), busqueda: f[4] });
  return out.filter(a => !(a.busqueda && dic.includes('«' + a.busqueda.toLowerCase() + '»')));
}

// Próximas horas de publicación desde «ahora» (en hora de Madrid, con su cambio de horario).
function horas(n, ahora = new Date()) {
  const res = [];
  for (let d = 0; res.length < n; d++) for (const h of HORAS) {
    const dia = new Date(ahora.getTime() + d * 86400000).toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
    const local = new Date(`${dia}T${h}:00Z`);  // la hora de Madrid como si fuera UTC…
    const desfase = new Date(local.toLocaleString('en-US', { timeZone: 'Europe/Madrid' })) - new Date(local.toLocaleString('en-US', { timeZone: 'UTC' }));
    const t = new Date(local.getTime() - desfase);  // …y se corrige con el desfase de ese día
    if (t > ahora && res.length < n) res.push(t);
  }
  return res;
}

if (process.argv.includes('--probar')) {
  const assert = require('assert');
  const plan = '## 3. x\n| 1 | 17/11 | 🏫 | Uno | busca uno |\n| 2 | 19/11 | 🍽️ | Dos ⚠️ | busca dos |\n| 3 | 21/11 | 🍽️ | Tres | busca tres |\n**Ya publicados o en la cola (23/11/2026), saltarlos**: 1 y 3.\n### Tanda S\n| S1 | ✅ Hecho. Saltar. | a (1 · 2) |\n| S2 | Mejorar algo | patata roja (31 · 23) |\n### Tanda P\n| P1 | 🍽️ | ⚠️ Saltar (ya está) | x |\n| P2 | 🍽️ | ✅ Hecho | y |\n| P3 | 🏢 | ¿Pedido mínimo? | pedido mínimo |\n| P4 | 🏢 | ¿Hora? | hora pedido |\n| P5 | 🏢 | ⚠️ Saltado el 30/11: ya está | z |\n| P6 | 🏢 | ⏭️ Saltada | w |\n| P7 | 🏪 | Mercamadrid por dentro | v |\n## 4. fin\n';
  const c = cola(plan, '- vuelta · P4 (búsqueda «hora pedido»)', [{ titulo: 'De la cola' }]);
  assert.deepStrictEqual(c.map(a => a.codigo), ['cola', 'S2', 'P3', '2']);
  assert.strictEqual(c[1].busqueda, 'patata roja');
  assert.strictEqual(c[3].titulo, 'Dos');
  const hs = horas(3, new Date('2026-11-29T11:00:00Z'));  // 12:00 en Madrid (invierno, UTC+1)
  assert.deepStrictEqual(hs.map(h => h.toISOString().slice(0, 16)), ['2026-11-30T10:43', '2026-12-01T10:43', '2026-12-02T10:43']);
  assert.strictEqual(horas(1, new Date('2026-07-01T08:00:00Z'))[0].toISOString().slice(0, 16), '2026-07-01T09:43');  // verano, UTC+2
  console.log('Todo bien');
  process.exit(0);
}

(async () => {
  const dirCola = path.join(__dirname, 'cola');
  const colaJson = fs.existsSync(dirCola) ? fs.readdirSync(dirCola).filter(f => f.endsWith('.json')).sort()
    .map(f => JSON.parse(fs.readFileSync(path.join(dirCola, f), 'utf8'))) : [];
  const lista = cola(fs.readFileSync(path.join(RAIZ, 'docs/PLAN_MARKETING.md'), 'utf8'), fs.readFileSync(path.join(__dirname, 'DIARIO.md'), 'utf8'), colaJson).slice(0, 20);
  const hs = horas(lista.length);
  const q = s => s == null ? 'null' : "'" + String(s).replace(/'/g, "''") + "'";
  const valores = lista.map((a, i) => `(${i + 1}, ${q(a.codigo)}, ${q(a.titulo)}, ${q(a.busqueda)}, ${q(hs[i].toISOString())})`).join(',\n');
  const sql = `begin; delete from public.web_cola;${lista.length ? ` insert into public.web_cola (orden, codigo, titulo, busqueda, fecha_prevista) values ${valores};` : ''} commit;`;
  let fallo = false;
  for (const ref of ['hvydnjaswdexttogsyen', 'pbeuxbwbpmlanbhhnpgy']) {
    const r = await fetch('https://api.supabase.com/v1/projects/' + ref + '/database/query', { method: 'POST',
      headers: { Authorization: 'Bearer proxy-injected', 'Content-Type': 'application/json' }, body: JSON.stringify({ query: sql }) });
    if (!r.ok) fallo = true;
    console.log(ref, r.ok ? 'guardado' : 'ERROR ' + r.status + ' ' + (await r.text()).slice(0, 150));
  }
  lista.slice(0, 5).forEach((a, i) => console.log(hs[i].toLocaleString('es-ES', { timeZone: 'Europe/Madrid' }), a.codigo, a.titulo));
  if (fallo) process.exit(1);
})();
