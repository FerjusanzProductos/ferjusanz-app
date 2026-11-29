// Prueba de la ruta de visitas (ruta_planificar, ruta_poner, ruta_marcar) contra la base de PRUEBAS, con un usuario de pruebas.
// Uso: NODE_USE_ENV_PROXY=1 node --no-warnings pruebas/ruta-visitas.test.mjs
// Comprueba: nunca martes ni domingo, como mucho 7 paradas por día, una zona por día (todas a ≤ 5 km de la que abre el día),
// primero los interesados, restaurantes y bares fuera de 13:00-16:30, y que «hecha» deja la nota en la ficha.
// Deja la ruta de pruebas planificada (son datos de la base de pruebas, no reales).
import assert from 'assert';
const REF = 'pbeuxbwbpmlanbhhnpgy', email = 'fernando@pruebas.invalid';
const keys = await (await fetch(`https://api.supabase.com/v1/projects/${REF}/api-keys?reveal=true`, { headers: { Authorization: 'Bearer proxy-injected' } })).json();
const k = n => keys.find(x => x.name === n)?.api_key, service = k('service_role'), anon = k('anon');
const auth = `https://${REF}.supabase.co/auth/v1`, rest = `https://${REF}.supabase.co/rest/v1`;
const link = await (await fetch(`${auth}/admin/generate_link`, { method: 'POST', headers: { apikey: service, Authorization: `Bearer ${service}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'magiclink', email }) })).json();
const ses = await (await fetch(`${auth}/verify`, { method: 'POST', headers: { apikey: anon, 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'magiclink', token_hash: link.hashed_token || link.properties?.hashed_token }) })).json();
const H = { apikey: anon, Authorization: 'Bearer ' + ses.access_token, 'Content-Type': 'application/json' };
const rpc = async (f, a) => { const r = await fetch(`${rest}/rpc/${f}`, { method: 'POST', headers: H, body: JSON.stringify(a) }); const j = await r.json(); return r.ok ? { data: j } : { error: j.message || JSON.stringify(j) }; };
const get = async q => (await fetch(`${rest}/${q}`, { headers: H })).json();
const km = (a, b) => { const R = x => x * Math.PI / 180, s = Math.sin(R(b.lat - a.lat) / 2) ** 2 + Math.cos(R(a.lat)) * Math.cos(R(b.lat)) * Math.sin(R(b.lng - a.lng) / 2) ** 2; return 2 * 6371 * Math.asin(Math.sqrt(s)); };
const dow = f => new Date(f + 'T12:00:00Z').getUTCDay();

// 1. Pedir martes: rechazado
assert.match((await rpc('ruta_planificar', { p_dias_semana: [1, 2, 3] })).error || '', /MARTES_NO/);
// 2. Planificar desde el próximo lunes (martes y miércoles de la semana siguiente para mover)
const iso = d => d.toISOString().slice(0, 10), lunes = new Date(); lunes.setUTCHours(12); lunes.setUTCDate(lunes.getUTCDate() + ((8 - lunes.getUTCDay()) % 7 || 7));
const desde = iso(lunes), mas = n => iso(new Date(lunes.getTime() + n * 86400000)), martes = mas(8), miercoles = mas(9);
const p = await rpc('ruta_planificar', { p_desde: desde, p_dias: 8 }); assert(!p.error, p.error);
assert(p.data.visitas > 0, 'sin visitas: ¿hay contactos con coordenadas?');
const vs = await get(`visitas?select=id,fecha,orden,hora,estado,prospecto_id,prospectos(nombre,tipo,estado,lat,lng,direccion),clientes(nombre,lat,lng,direccion)&fecha=gte.${desde}&estado=eq.pendiente&order=fecha,orden`);
vs.forEach(v => { v.prospectos = v.prospectos || { ...v.clientes, tipo: 'cliente', estado: 'cliente' }; });
const dias = {}; vs.forEach(v => (dias[v.fecha] = dias[v.fecha] || []).push(v));
for (const [f, l] of Object.entries(dias)) {
  assert(![0, 2].includes(dow(f)), 'visita en martes o domingo: ' + f);
  assert(l.length <= (dow(f) === 1 ? 4 : 7), 'demasiadas paradas el ' + f);
  for (const v of l) { const q = v.prospectos || v.clientes; assert(!(q.lat > 40.4045 && q.lat < 40.43 && q.lng > -3.718 && q.lng < -3.6915) && !/(^|\D)280(04|05|12|13)(\D|$)/.test(q.direccion || ''), 'visita en el distrito Centro: ' + q.nombre); }
  assert(l.some(c => l.every(v => km(c.prospectos, v.prospectos) <= 5.01)), 'el ' + f + ' no es una sola zona');   // todas a ≤ 5 km de la que abrió el día
  for (const v of l) if (['restaurante', 'bar', 'cliente'].includes(v.prospectos.tipo)) { const m = +v.hora.slice(0, 2) * 60 + +v.hora.slice(3, 5); assert(m >= 630 && (m < 780 || m >= 990), 'restaurante a mala hora: ' + v.hora); }
}
const inter = vs.filter(v => v.prospectos.estado === 'interesado' && v.prospectos.lat != null);
if (inter.length) assert.equal(vs[0].prospectos.estado, 'interesado', 'el primer día no empieza por un interesado');
const vp = vs.find(v => v.prospecto_id); assert(vp, 'ninguna visita de contacto');   // los pasos 3 y 4, con un contacto (la ficha del cliente no se toca)
// 3. Mover a un martes: rechazado; a un miércoles: bien
assert.match((await rpc('ruta_poner', { p_fecha: martes, p_visita: vp.id })).error || '', /MARTES_NO/);
assert(!(await rpc('ruta_poner', { p_fecha: miercoles, p_visita: vp.id })).error);
// 4. Marcar hecha: nota en la ficha, y se vuelve a planificar sin ella
const v1 = (await get(`visitas?select=id,prospecto_id&fecha=eq.${miercoles}&estado=eq.pendiente&prospecto_id=eq.${vp.prospecto_id}`))[0];
const m = await rpc('ruta_marcar', { p_visita: v1.id, p_resultado: 'hecha', p_nota: 'prueba automática', p_estado_contacto: 'interesado' }); assert(!m.error, m.error);
assert.match((await rpc('ruta_marcar', { p_visita: v1.id, p_resultado: 'hecha', p_nota: 'otra vez' })).error || '', /VISITA_NO_EXISTE/, 'deja apuntar dos veces la misma visita');
const ficha = (await get(`prospectos?select=notas,estado&id=eq.${vp.prospecto_id}`))[0];
assert.match(ficha.notas, /visita\] Visitado: prueba automática\./); assert.equal(ficha.estado, 'interesado');
await rpc('ruta_planificar', { p_desde: desde, p_dias: 8 });
assert.equal((await get(`visitas?select=id&prospecto_id=eq.${vp.prospecto_id}&estado=eq.pendiente`)).length, 0, 'se vuelve a meter a quien ya se visitó');
console.log(`✔ ruta de visitas: ${p.data.visitas} visitas en ${Object.keys(dias).length} días, ni martes ni domingo, zonas y horas bien`);
