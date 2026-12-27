// Ferjusanz · Search Console → Hoja «Ferjusanz · Búsquedas en Google» y Jarvis (Supabase, tabla google_busquedas).
// Tito, 29/11/2026: «que siempre esté conectado con Google Sheets en función de las búsquedas de la gente en Google recientes».
// Se instala una vez con «instalar» (pide permiso a la cuenta de Google que sea propietaria de Search Console) y después va solo cada hora (Tito, 27/12/2026).
// Proyecto de Cloud enlazado: ferjusanz-busquedas (nº 267348537958, cuenta personal de Tito, 8/12/2026); el oculto por defecto no deja encender la API.
// Permisos: scripts/seo/appsscript.json (se pega como manifiesto). En el repositorio el secreto va como PONER_SECRETO; el de verdad está en jarvis_ajustes (clave google_secreto) y en la copia de Drive.
const SUPABASE = 'https://hvydnjaswdexttogsyen.supabase.co/rest/v1/rpc/guardar_google';
const CLAVE_PUBLICA = 'sb_publishable_B6ZWPBp54OT62yXU3khygQ_eIm6UnVq';  // la pública de la app, no abre nada por sí sola
const SECRETO = 'PONER_SECRETO';
const HOJA_ID = '1zw_JFNX7msmV5Z6BeMBj97ZKF5Z10OUV2ypB3kV9zyI';

function instalar() {
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('actualizar').timeBased().everyHours(1).create();
  actualizar();
}

function api_(url, cuerpo) {
  const r = UrlFetchApp.fetch(url, { method: cuerpo ? 'post' : 'get', contentType: 'application/json', muteHttpExceptions: true,
    payload: cuerpo ? JSON.stringify(cuerpo) : undefined, headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } });
  if (r.getResponseCode() >= 300) throw new Error('Search Console ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 300));
  return JSON.parse(r.getContentText());
}

function actualizar() {
  const sitios = api_('https://www.googleapis.com/webmasters/v3/sites').siteEntry || [];
  const sitio = (sitios.find(s => s.siteUrl === 'sc-domain:ferjusanz-frutas-verduras.es') || sitios.find(s => /ferjusanz/.test(s.siteUrl)) || {}).siteUrl;
  if (!sitio) throw new Error('Esta cuenta de Google no ve la web de Ferjusanz en Search Console. Entra con la cuenta propietaria.');
  const consulta = 'https://searchconsole.googleapis.com/webmasters/v3/sites/' + encodeURIComponent(sitio) + '/searchAnalytics/query';
  const dia = d => Utilities.formatDate(d, 'Europe/Madrid', 'yyyy-MM-dd');
  const hace = n => new Date(Date.now() - n * 864e5);
  // Último día completo según Google; si no lo dice, hace 3 días.
  const meta = api_(consulta, { startDate: dia(hace(6)), endDate: dia(hace(0)), dimensions: ['date'], dataState: 'all' }).metadata || {};
  const incompleto = meta.first_incomplete_date || meta.firstIncompleteDate;
  const fin = (incompleto && [1, 2].map(hace).find(d => dia(d) < incompleto)) || hace(3);
  const finAntes = new Date(fin.getTime() - 7 * 864e5);
  const filas = [];
  const pedir = (dias, hasta, dim) => {
    const cuerpo = { startDate: dia(new Date(hasta.getTime() - (dias - 1) * 864e5)), endDate: dia(hasta), rowLimit: dim ? 1000 : 1, dataState: 'all' };
    if (dim) cuerpo.dimensions = [dim];
    const rows = api_(consulta, cuerpo).rows || [];
    const tipo = dim === 'query' ? 'consulta' : dim === 'page' ? 'pagina' : 'total';
    (rows.length || dim ? rows : [{ clicks: 0, impressions: 0 }]).forEach(r => filas.push({ fecha: dia(hasta), dias: dias, tipo: tipo,
      clave: dim ? r.keys[0] : '', clics: r.clicks, impresiones: r.impressions, ctr: r.ctr, posicion: r.position }));
  };
  [[7, fin], [7, finAntes], [28, fin]].forEach(([dias, hasta]) => { pedir(dias, hasta); pedir(dias, hasta, 'query'); });
  pedir(28, fin, 'page');

  // La Hoja: una pestaña por ventana, ordenada por veces vista.
  const hoja = SpreadsheetApp.openById(HOJA_ID);
  const pinta = (nombre, filtro) => {
    const h = hoja.getSheetByName(nombre) || hoja.insertSheet(nombre);
    const datos = filas.filter(filtro).sort((a, b) => b.impresiones - a.impresiones)
      .map(f => [f.clave || 'TOTAL', f.clics, f.impresiones, Math.round((f.ctr || 0) * 1000) / 10, Math.round((f.posicion || 0) * 10) / 10]);
    h.clearContents();
    h.getRange(1, 1, 1, 5).setValues([[nombre.indexOf('Páginas') === 0 ? 'Página' : 'Búsqueda', 'Clics', 'Veces vista', 'CTR %', 'Puesto medio']]).setFontWeight('bold');
    if (datos.length) h.getRange(2, 1, datos.length, 5).setValues(datos);
    h.setFrozenRows(1);
  };
  pinta('Búsquedas 7 días', f => f.dias === 7 && f.fecha === dia(fin) && f.tipo !== 'pagina');
  pinta('Búsquedas 7 días antes', f => f.dias === 7 && f.fecha === dia(finAntes) && f.tipo !== 'pagina');
  pinta('Búsquedas 28 días', f => f.dias === 28 && f.tipo !== 'pagina');
  pinta('Páginas 28 días', f => f.tipo === 'pagina');
  const info = hoja.getSheetByName('Léeme') || hoja.insertSheet('Léeme', 0);
  info.getRange(1, 1, 3, 1).setValues([['Datos de Search Console hasta el ' + dia(fin) + ' (se actualiza solo cada hora).'],
    ['Actualizado: ' + Utilities.formatDate(new Date(), 'Europe/Madrid', 'dd/MM/yyyy HH:mm') + ' · ' + filas.length + ' filas · ' + sitio],
    ['No hace falta tocar nada. Jarvis lee lo mismo y lo cuenta en su parte.']]);

  // A Jarvis.
  const r = UrlFetchApp.fetch(SUPABASE, { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { apikey: CLAVE_PUBLICA }, payload: JSON.stringify({ p_secreto: SECRETO, p_filas: filas }) });
  if (r.getResponseCode() >= 300) throw new Error('Supabase ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 300));
}
