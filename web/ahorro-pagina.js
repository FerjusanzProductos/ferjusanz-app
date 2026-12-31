// Lo que pasa en /ahorro/<clave>/: enseña el listado del cliente, lee sus facturas y pinta el resultado. Las cuentas, en ahorro-calculo.js.
(function () {
  const $ = id => document.getElementById(id), clave = (/\/ahorro\/([0-9a-f]{32})/.exec(location.pathname) || [])[1], q = location.search.includes('b=pr') ? '?b=pr' : '';
  const eur = n => n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: true }) + '\u00a0€';
  const nu = n => n.toLocaleString('es-ES', { maximumFractionDigits: 3 });
  const dia = f => f.split('-').reverse().join('/');
  const h = (t, a, ...hs) => { const e = document.createElement(t); for (const k in a || {}) k.startsWith('on') ? e.addEventListener(k.slice(2), a[k]) : a[k] != null && a[k] !== false && e.setAttribute(k, a[k] === true ? '' : a[k]); e.append(...hs.flat().filter(x => x != null)); return e; };
  let L = null, docs = [], cada = '', guardar;
  const CADA = [['', 'Elegid una opción'], ['un día', 'De un día, y compramos a diario', 26], ['un pedido de 3 por semana', 'De un pedido, y hacemos 3 por semana', 13], ['un pedido de 2 por semana', 'De un pedido, y hacemos 2 por semana', 26 / 3], ['una semana', 'De una semana', 52 / 12], ['dos semanas', 'De dos semanas', 26 / 12], ['un mes', 'De un mes entero', 1]];
  const pedir = async b => { const r = await fetch('/api/ahorro' + q, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ clave, ...b }) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'servidor'); return j; };
  const FALLO = { tipo: 'Ese tipo de archivo no lo podemos leer. Haced una foto o una captura de pantalla y subidla.', grande: 'El archivo pesa demasiado. Subid las hojas de una en una.', vacio: 'No hemos encontrado productos con precio. Probad con una foto más cerca, recta y con buena luz.', muchas: 'Hoy ya se han leído muchas facturas con este enlace. Mandádnosla por WhatsApp y os la comparamos nosotros.', enlace: 'Este enlace ya no está activo. Escribidnos y os mandamos otro.', repetida: 'Ese archivo ya está subido.', clave: 'El PDF tiene contraseña. Quitádsela o subid una foto.' };
  const fallo = e => FALLO[e.message] || 'No hemos podido leerlo ahora. Probad otra vez en un minuto o mandádnoslo por WhatsApp.';

  // ── Archivos ──
  const b64 = f => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = () => mal(new Error('tipo')); r.readAsDataURL(f); });
  const script = s => new Promise((ok, mal) => { const e = h('script', { src: s, integrity: 'sha384-vtjasyidUo0kW94K5MXDXntzOJpQgBKXmE7e2Ga4LG0skTTLeBi97eFAXsqewJjw', crossorigin: 'anonymous' }); e.onload = ok; e.onerror = () => mal(new Error('red')); document.head.append(e); });
  async function preparar(f) {
    const n = f.name.toLowerCase();
    if (/\.(csv|txt|tsv)$/.test(n)) { const b = await f.arrayBuffer(); try { return { texto: new TextDecoder('utf-8', { fatal: true }).decode(b) }; } catch (e) { return { texto: new TextDecoder('windows-1252').decode(b) }; } }
    if (/\.(xlsx?|xlsm|xlsb|ods)$/.test(n) || /spreadsheet|ms-excel/.test(f.type)) {
      if (!window.XLSX) await script('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js');
      let w; try { w = XLSX.read(await f.arrayBuffer(), { type: 'array', raw: true, cellDates: true }); } catch (e) { throw new Error('tipo'); }
      return { texto: '(En esta hoja, los números con punto llevan el punto como decimal.)\n' + w.SheetNames.map(s => XLSX.utils.sheet_to_csv(w.Sheets[s], { FS: '\t', rawNumbers: true, dateNF: 'yyyy-mm-dd', blankrows: false })).join('\n') };
    }
    if (f.type === 'application/pdf' || n.endsWith('.pdf')) {
      if (f.size > 14e6) throw new Error('grande');
      return { tipo: 'application/pdf', archivo: await b64(f) };
    }
    if (!f.type.startsWith('image/') && !/\.(hei[cf]|jpe?g|png|webp)$/.test(n)) throw new Error('tipo');
    try { // la foto del móvil se reduce: sube antes y se lee igual
      const i = await createImageBitmap(f, { imageOrientation: 'from-image' }), k = Math.min(1, 2600 / Math.max(i.width, i.height)), c = h('canvas', { width: Math.round(i.width * k), height: Math.round(i.height * k) });
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height);
      return { tipo: 'image/jpeg', archivo: c.toDataURL('image/jpeg', 0.88).split(',')[1] };
    } catch (e) { // el navegador no la abre (HEIC de iPhone en Android)
      if (!/^image\/(jpeg|png|webp)$/.test(f.type)) throw new Error('tipo');
      if (f.size > 14e6) throw new Error('grande');
      return { tipo: f.type, archivo: await b64(f) };
    }
  }
  async function subir(fs) {
    const est = $('ah-estado'), bots = document.querySelectorAll('.ah-subir input'); bots.forEach(b => { b.disabled = true; }); const errores = [];
    for (let i = 0; i < fs.length; i++) {
      const f = fs[i], id = f.name + '|' + f.size + '|' + f.lastModified;
      est.className = 'ah-estado leyendo'; est.textContent = 'Leyendo ' + (fs.length > 1 ? (i + 1) + ' de ' + fs.length : 'la factura') + '… Tarda unos 15 segundos.';
      try { if (docs.some(d => d.id === id)) throw new Error('repetida'); const d = await pedir({ accion: 'leer', ...await preparar(f) }); docs.push({ ...d, id, nombre: f.name }); pintar(); }
      catch (e) { errores.push((fs.length > 1 ? f.name + ': ' : '') + fallo(e)); }
    }
    bots.forEach(b => { b.disabled = false; b.value = ''; });
    est.className = 'ah-estado' + (errores.length ? ' mal' : ''); est.textContent = errores.join(' ') || 'Listo. Aquí abajo tenéis el resultado.';
    if (docs.length && errores.length < fs.length) $('resultado').scrollIntoView({ behavior: 'smooth' });
  }

  // ── Resultado ──
  const uni = (it, n) => ({ kg: 'kg', pieza: n === 1 ? 'pieza' : 'piezas', unidad: n === 1 ? 'unidad' : 'unidades' }[it.unidad] || it.unidad + (n === 1 ? '' : 's'));
  const barra = (t, v, max, c) => h('div', { class: 'ah-barra ' + c }, h('span', {}, t), h('b', {}, eur(v)), h('i', { style: 'width:' + Math.max(2, v / max * 100) + '%' }));
  function corregir(f) {
    const { l, it } = f, cambia = () => { l.abierto = true; pintar(); };
    const campo = (t, v, k) => h('label', {}, t, h('input', { type: 'text', inputmode: 'decimal', value: v != null ? nu(v).replace(/\.(?=\d{3})/g, '') : '', onchange: e => { const n = Number(e.target.value.replace(/\s|€/g, '').replace(',', '.')); l[k] = n > 0 ? n : null; l.confirmado = false; cambia(); } }));
    return h('details', { class: 'ah-corregir', open: l.abierto, ontoggle: e => { l.abierto = e.target.open; } }, h('summary', {}, 'Corregir'),
      h('label', {}, 'Producto de vuestra lista', h('select', { onchange: e => { l.ref = e.target.value || null; l.seguro = true; l.confirmado = false; l.cantidadManual = null; cambia(); } }, h('option', { value: '' }, 'No está en la lista'), L.items.map(x => h('option', { value: x.id, selected: x.id === l.ref }, x.nombre + ' · ' + eur(x.precio) + '/' + x.unidad)))),
      it ? campo('Cantidad total, en ' + uni(it, 2), l.cantidadManual || f.r.q, 'cantidadManual') : null, it ? campo('Lo que pagáis por ella, sin IVA (€)', f.r.pagado, 'importeManual') : null);
  }
  function tarjeta(f) {
    const { l, it, r } = f, cab = h('div', { class: 'ah-cab' }, h('div', {}, h('h3', {}, it ? it.nombre : l.texto), it ? h('small', {}, 'En vuestra factura: ' + l.texto) : null));
    if (r.estado === 'cantidad') {
      const i = h('input', { type: 'text', inputmode: 'decimal', 'aria-label': 'Cantidad total en ' + uni(it, 2), placeholder: uni(it, 2) }), pon = () => { const n = Number(i.value.replace(',', '.')); if (n > 0) { l.cantidadManual = n; pintar(); } else i.focus(); };
      return h('article', { class: 'ah-linea duda' }, cab, h('p', {}, 'Pagáis ' + eur(r.pagado) + (l.cantidad ? ' por ' + nu(l.cantidad) + (l.unidad ? ' ' + (ahUnidad(l.unidad) === 'kg' ? 'kg' : l.unidad.replace(/s$/, '') + (l.cantidad === 1 ? '' : 's')) : '') : '') + '. Nosotros lo vendemos por ' + uni(it, 1) + ' a ' + eur(it.precio) + '. ¿Cuánto es en total, en ' + uni(it, 2) + '?'), h('div', { class: 'ah-pon' }, i, h('button', { type: 'button', class: 'btn btn-wa', onclick: pon }, 'Comparar')), corregir(f));
    }
    if (r.pagado < 0) { cab.append(h('strong', { class: 'ah-dif igual' }, h('small', {}, 'Devolución'), eur(r.pagado))); return h('article', { class: 'ah-linea' + (r.estado === 'duda' ? ' duda' : '') }, cab, h('p', { class: 'ah-pie' }, 'Restada de lo que pagáis y también de lo nuestro (' + eur(r.nuestro) + ').'), r.estado === 'duda' ? h('div', { class: 'ah-duda' }, h('p', {}, r.motivo), h('button', { type: 'button', class: 'btn btn-borde', onclick: () => { l.confirmado = true; pintar(); } }, '✓ Es correcto, sumadlo')) : null); }
    const mejor = r.ahorro >= 0.005, peor = r.ahorro <= -0.005, max = Math.max(r.pagado, r.nuestro);
    cab.append(h('strong', { class: 'ah-dif ' + (mejor ? 'bien' : 'igual') }, mejor ? h('small', {}, 'Os ahorráis') : h('small', {}, peor ? 'Aquí pagaríais más' : 'Mismo precio'), mejor || peor ? eur(Math.abs(r.ahorro)) : ''));
    return h('article', { class: 'ah-linea' + (r.estado === 'duda' ? ' duda' : '') }, cab,
      barra('Pagáis ahora · ' + eur(r.suPrecio) + '/' + uni(it, 1), r.pagado, max, 'antes'), barra('Con Ferjusanz · ' + (it.precio ? eur(it.precio) + '/' + uni(it, 1) : 'de regalo'), r.nuestro, max, 'ahora'),
      h('p', { class: 'ah-pie' }, nu(Math.round(r.q * 1000) / 1000) + ' ' + uni(it, r.q) + (r.pagado && mejor ? ' · un ' + Math.round(r.ahorro / r.pagado * 100) + ' % menos' : '')),
      r.estado === 'duda' ? h('div', { class: 'ah-duda' }, h('p', {}, r.motivo), h('button', { type: 'button', class: 'btn btn-borde', onclick: () => { l.confirmado = true; pintar(); } }, '✓ Es correcto, sumadlo')) : null, corregir(f));
  }
  function pintar() {
    const filas = docs.flatMap(d => d.lineas.map(l => { const it = L.items.find(x => x.id === l.ref) || null; return { l, it, r: ahLinea(l, it, d) }; }));
    const de = (...e) => filas.filter(f => e.includes(f.r.estado)), ok = de('ok').sort((a, b) => b.r.ahorro - a.r.ahorro), dudas = de('duda', 'cantidad'), sin = de('sin').filter(f => ahBruto(f.l) !== 0);
    const T = ahTotal(filas.map(f => f.r), (CADA.find(c => c[0] === cada) || [])[2]), caja = $('ah-resultado'), max = Math.max(T.pagado, T.nuestro), gana = T.ahorro >= 0.005;
    const pedirPrecio = sin.filter(f => !/porte|transporte|env[ií]o|envase|fianza|pal[eé]t|descuento|recargo|dto\b/i.test(f.l.texto));
    const avisos = [], hoy = Date.now();
    if (dudas.length) avisos.push((dudas.length === 1 ? 'Hay un producto por confirmar y todavía no está sumado.' : 'Hay ' + dudas.length + ' productos por confirmar y todavía no están sumados.'));
    docs.forEach(d => { const a = ahAjuste(d); if (a.descuento >= 0.05) avisos.push('«' + d.nombre + '» tiene un descuento de ' + eur(a.descuento) + '. Ya está restado de lo que pagáis.'); if (!a.iva && !d.base && d.total) avisos.push('«' + d.nombre + '» no dice si los precios llevan IVA. Hemos contado que no.'); });
    docs.forEach(d => { const x = ahDescuadre(d); if (x) avisos.push('En «' + d.nombre + '» hemos leído ' + eur(x.leido) + ' y la factura dice ' + eur(x.factura) + '. Revisad que no falte ninguna línea.'); });
    docs.forEach(d => { if (d.fecha && hoy - Date.parse(d.fecha) > 35 * 864e5) avisos.push('«' + d.nombre + '» es del ' + dia(d.fecha) + '. Los precios de la fruta y la verdura cambian cada semana: con una factura reciente la comparación es más justa.'); });
    const texto = 'Hola Fernando, he comparado mi factura en vuestra página' + (L.nombre ? ' (' + L.nombre + ')' : '') + '.\n' + (ok.length ? 'Ahora pago ' + eur(T.pagado) + ' y con vosotros serían ' + eur(T.nuestro) + ' (' + ok.length + ' productos, sin IVA).\n' : '') + (pedirPrecio.length ? 'Decidme precio también de: ' + pedirPrecio.slice(0, 15).map(f => f.l.texto).join(', ') + '.\n' : '') + 'Quiero hablar para empezar.';
    caja.replaceChildren(...[
      ok.length ? h('div', { class: 'ah-total' + (gana ? '' : ' igual') }, h('p', {}, gana ? 'Con nosotros os ahorráis' : T.ahorro <= -0.005 ? 'En esta compra, con nosotros pagaríais más' : 'En esta compra sale igual'), h('strong', {}, eur(Math.abs(T.ahorro))),
        gana ? h('p', {}, 'Un ' + nu(Math.round(T.pct * 10) / 10) + ' % menos en ' + (ok.length === 1 ? 'el producto comparado' : 'los ' + ok.length + ' productos comparados')) : h('p', {}, 'Os lo enseñamos tal cual. Escribidnos y lo miramos juntos.'),
        barra('Pagáis ahora', T.pagado, max, 'antes'), barra('Con Ferjusanz', T.nuestro, max, 'ahora'),
        gana ? h('label', { class: 'ah-cada' }, '¿De cuánto tiempo es la compra que habéis subido?', h('select', { onchange: e => { cada = e.target.value; pintar(); } }, CADA.map(c => h('option', { value: c[0], selected: c[0] === cada }, c[1])))) : null,
        gana && T.mes ? h('div', { class: 'ah-mes' }, h('div', {}, h('b', {}, eur(T.mes)), 'al mes'), h('div', {}, h('b', {}, eur(T.anio)), 'al año'), h('small', {}, 'Cálculo aproximado, si compráis siempre lo mismo a estos precios.')) : null) : null,
      ...avisos.map(a => h('p', { class: 'ah-aviso' }, a)),
      dudas.length ? h('h3', { class: 'ah-grupo' }, 'Por confirmar') : null, ...dudas.map(tarjeta),
      ok.length ? h('h3', { class: 'ah-grupo' }, 'Producto por producto') : null, ...ok.map(tarjeta),
      sin.length ? h('details', { class: 'ah-sin', open: !ok.length && !dudas.length }, h('summary', {}, 'Sin comparar (' + sin.length + ')'), h('p', {}, 'No están en vuestra lista o no son un producto. Trabajamos más de 200: pedidnos precio.'), sin.map(f => h('div', { class: 'ah-linea' }, h('div', { class: 'ah-cab' }, h('h3', {}, f.l.texto), ahBruto(f.l) != null ? h('span', {}, eur(ahBruto(f.l))) : null), corregir(f)))) : null,
      h('p', { class: 'ah-nota' }, 'Todo sin IVA. Precios de vuestra lista a ' + dia(L.fecha) + ', sujetos a mercado. Los productos en los que salimos más caros también están sumados.'),
      h('div', { class: 'acciones apiladas ah-acciones' }, h('a', { class: 'btn btn-wa', target: '_blank', rel: 'noopener', href: 'https://wa.me/34609567354?text=' + encodeURIComponent(texto) }, 'Enviar el resultado a Fernando'), h('button', { type: 'button', class: 'btn btn-borde', onclick: () => print() }, 'Guardar en PDF')),
      h('ul', { class: 'ah-docs' }, docs.map(d => h('li', {}, d.nombre + (d.proveedor ? ' · ' + d.proveedor : '') + ' ', h('button', { type: 'button', 'aria-label': 'Quitar ' + d.nombre, onclick: () => { docs = docs.filter(x => x !== d); pintar(); } }, 'Quitar'))))].filter(x => x != null));
    $('resultado').hidden = !docs.length;
    clearTimeout(guardar); // a la oficina le llega lo mismo que ve el cliente
    if (ok.length) guardar = setTimeout(() => pedir({ accion: 'resultado', lectura: docs[docs.length - 1].lectura, resultado: { pagado: T.pagado, nuestro: T.nuestro, ahorro: T.ahorro, cada, mes: T.mes, lineas: filas.map(f => ({ texto: f.l.texto, producto: f.it && f.it.nombre, estado: f.r.estado, cantidad: f.r.q, unidad: f.it && f.it.unidad, pagado: f.r.pagado, nuestro: f.r.nuestro })) } }).catch(() => { }), 2500);
  }

  // ── Arranque ──
  document.querySelectorAll('.ah-subir input').forEach(i => i.addEventListener('change', () => { if (i.files.length) subir([...i.files]); }));
  pedir({ accion: 'lista' }).then(d => {
    L = d; if (d.nombre) { $('ah-para').textContent = 'Preparado para ' + d.nombre; $('ah-para').hidden = false; }
    const tipo = { hosteleria: 'hosteleria', colectivos: 'colectivos' }[d.tipo] || 'otra'; document.querySelectorAll('[data-tipo]').forEach(e => { e.hidden = e.dataset.tipo !== tipo; });
    if (!d.minimo) document.querySelectorAll('[data-sin-minimo]').forEach(e => { e.hidden = false; });
    $('ah-fecha').textContent = 'Precios a ' + dia(d.fecha) + '. ' + (d.pie || 'Sin IVA y sujetos a mercado.');
    const pinta = t => { const n = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); $('ah-lista').replaceChildren(...d.items.filter(i => n(i.nombre).includes(n(t))).map(i => h('li', {}, h('strong', {}, i.nombre, i.nota ? h('small', {}, ' ' + i.nota) : null), h('span', {}, i.precio ? eur(i.precio) + '/' + i.unidad : 'De regalo')))); };
    pinta(''); $('ah-buscar').addEventListener('input', e => pinta(e.target.value));
    document.querySelectorAll('.ah-subir input').forEach(i => { i.disabled = false; });
  }).catch(e => { $('ah-estado').className = 'ah-estado mal'; $('ah-estado').textContent = e.message === 'enlace' ? FALLO.enlace : 'No hay conexión con la lista. Recargad la página en un minuto.'; });
})();
