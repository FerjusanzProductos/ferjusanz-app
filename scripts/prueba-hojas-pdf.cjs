/* Prueba de las hojas de compra y de carga en PDF (Tito 2/12/2026: «que no vuelva a pasar»).
   Abre public/index.html en Chromium, hace las hojas con pedidos inventados y difíciles, y comprueba:
   - en «a comprar» no sale nada sin pedido ni con 0; la misma unidad va sumada («5 cajas», no «1 caja + 4 cajas»);
   - el sobrante en otra unidad se avisa; lo cubierto y el sobrante sin pedido van aparte;
   - los PDF se abren (pdftoppm) y, si se pasa una carpeta, deja las imágenes para mirarlas.
   Uso: node scripts/prueba-hojas-pdf.cjs [carpeta-para-imagenes] */
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path'); const { execFileSync } = require('child_process'); const assert = require('assert');
const pub = path.join(__dirname, '..', 'public'), out = process.argv[2];
const P = (id, nombre) => ({ id, codigo: id, nombre });
const L = (id, prod, q, u, x) => Object.assign({ id, estado: 'pendiente', notas: null, cantidad_pedida: q, unidad_pedida: u, peso_real: null, unidad_precio: 'kg', productos: prod, carga_lineas: [] }, x || {});
const cli = n => ({ codigo: n, nombre: n, nombre_comercial: n, forma_pago: n.includes('Contado') ? 'contado' : 'credito', ruta: '2', direccion: 'Calle de Ejemplo Muy Larga Con Número 123, Nave 4', localidad: 'MADRID' });
const man20 = P('m20', 'Manzana golden calibre 20'), man26 = P('m26', 'Manzana golden calibre 26'), ber = P('ber', 'Berenjenas'), lec = P('lec', 'Lechuga iceberg Piezas'), huevo = P('hue', 'Huevos'), largo = P('lar', 'Patata nueva española para freír (general) de calibre grande seleccionada');
const pedidos = [];
for (let i = 0; i < 30; i++) pedidos.push({ id: 'p' + i, estado: 'pendiente', notas: 'Nota interna larguísima de la oficina que no debe salir en la hoja de carga', repartidor_id: i < 15 ? 'r1' : null, orden_reparto: i < 15 ? i + 1 : null, clientes: cli('Cliente de prueba número ' + i + (i % 4 ? '' : ' Contado')), albaranes: [],
  lineas_pedido: [L('a' + i, man20, 1, 'caja'), L('b' + i, man26, 2, 'caja'), L('c' + i, ber, 3, 'pieza'), L('d' + i, lec, 1, 'pieza'), L('e' + i, huevo, 31, 'docena'), L('f' + i, largo, 25, 'kg', { peso_real: 24.6 })].slice(0, 2 + (i % 5)) });
const previo = [{ fecha: '2026-12-02', producto_id: 'ber', cantidad: 1, unidad: 'caja', productos: ber }, { fecha: '2026-12-02', producto_id: 'lec', cantidad: 500, unidad: 'pieza', productos: lec }, { fecha: '2026-12-02', producto_id: 'ajo', cantidad: 2, unidad: 'kg', productos: P('ajo', 'Ajetes') }, { fecha: '2026-12-02', producto_id: 'm20', cantidad: 100, unidad: 'caja', productos: man20 }];
const datos = { pedidos, sobrante: [], previo, previoFecha: '2026-12-02', gente: [{ id: 'r1', nombre: 'Repartidor Uno' }], repartidores: [] };
const srv = http.createServer((q, r) => { const f = path.join(pub, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200); r.end(b); }); });
srv.listen(0, async () => {
  const b = await chromium.launch(); const pg = await b.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  try {
    await pg.goto('http://localhost:' + srv.address().port + '/index.html'); await pg.waitForFunction(() => typeof hojaPdfA4 === 'function');
    const r = await pg.evaluate(d => { const o = { c: compraGrupos(d) }; for (const [k, t, q] of [['compra', 'compra', ''], ['carga', 'carga', 'clientes'], ['totales', 'carga', 'totales']]) o[k] = Array.from(hojaPdfA4(t, '2026-12-03', d, q).bytes); return o; }, datos);
    /* buscador de la hoja de compra (Tito 3/12/2026): reconoce aunque esté mal escrito, y no confunde */
    const bus = await pg.evaluate(() => [['manazans', 'Manzana golden calibre 20'], ['manzanas', 'Manzana Golden perlin'], ['patatas agria', 'Patata Agria'], ['limon', 'Limones 1ª'], ['cebolla', 'Cebollas Gordas Calibre 2-3'], ['pera', 'Patata Agria'], ['manzana', 'Naranjas de zumo'], ['ajo', 'Tomate pera'], ['tomtes chery', 'Tomate Cherri'], ['melon', 'Limones 1ª'], ['pera', 'Perejil'], ['melon', 'Melocotón calanda'], ['patata', 'Papaya'], ['pera', 'Perla']].map(([q, n]) => buscaCoincide(q, n)));
    assert.deepStrictEqual(bus, [true, true, true, true, true, false, false, false, true, false, false, false, false, false], 'buscador de productos: ' + bus);
    const c = r.c, nom = n => c.comprar.find(g => g.producto.startsWith(n));
    assert.ok(c.comprar.every(g => g.pedido && g.comprar && !/(^|\+ )0 /.test(g.comprar)), 'en «a comprar» no puede haber nada sin pedido ni a 0');
    c.comprar.forEach(g => { const us = g.comprar.split(' + ').map(x => x.split(' ').slice(1).join(' ').replace(/s$/, '')); assert.strictEqual(new Set(us).size, us.length, 'unidad repetida en ' + g.producto + ': ' + g.comprar); });
    assert.strictEqual((nom('Manzana') || {}).comprar, '60 cajas', 'manzana: una sola cifra de cajas y el sobrante del calibre 20 no resta del 26');
    assert.ok(nom('Berenjenas') && nom('Berenjenas').otra === '1 caja', 'berenjenas: avisar del sobrante en caja');
    assert.ok(c.cubierto.some(g => g.producto.startsWith('Lechuga')), 'lechuga cubierta por el sobrante va aparte');
    assert.ok(c.soloSobrante.some(g => g.producto === 'Ajetes') && !c.comprar.concat(c.cubierto).some(g => g.producto === 'Ajetes'), 'ajetes (sin pedido) solo en «sobrante que nadie ha pedido»');
    for (const k of ['compra', 'carga', 'totales']) {
      const f = path.join(out || require('os').tmpdir(), 'prueba-' + k + '.pdf'); fs.writeFileSync(f, Buffer.from(r[k]));
      assert.ok(Buffer.from(r[k]).slice(0, 5).toString() === '%PDF-', k + ': no es un PDF');
      execFileSync('pdftoppm', ['-r', '40', '-png', f, f.replace(/\.pdf$/, '')]);   // falla si el PDF está roto
      const txt = execFileSync('pdftotext', ['-layout', f, '-']).toString();
      assert.ok(/Página 1 de \d+/.test(txt), k + ': falta «Página X de N»');
      if (k === 'carga') assert.ok(!/Nota interna/.test(txt), 'las notas de la oficina no van en la hoja de carga');
    }
    /* JPG: una imagen por hoja, A4 al doble de resolución, y el botón la descarga de verdad */
    const jp = await pg.evaluate(async d => { const r = []; for (const [t, q] of [['compra', ''], ['carga', 'clientes']]) { const bs = await hojaJpgs(t, '2026-12-03', d, q); r.push({ n: bs.length, b: Array.from(new Uint8Array(await bs[0].arrayBuffer())) }); } return r; }, datos);
    jp.forEach((j, i) => { assert.ok(j.n >= 1 && j.b[0] === 0xFF && j.b[1] === 0xD8, 'JPG mal hecho'); if (out) fs.writeFileSync(path.join(out, 'prueba-' + i + '.jpg'), Buffer.from(j.b)); });
    await pg.evaluate(d => { window.__d = d; toast = () => { }; }, datos);
    const [dl] = await Promise.all([pg.waitForEvent('download'), pg.evaluate(() => descargarHoja('compra', '2026-12-03', window.__d, '', 'jpg'))]);
    assert.ok(/^Hoja-de-compra-2026-12-03(-hoja1)?\.jpg$/.test(dl.suggestedFilename()), 'nombre del JPG: ' + dl.suggestedFilename());
    const [dp] = await Promise.all([pg.waitForEvent('download'), pg.evaluate(() => descargarHoja('carga', '2026-12-03', window.__d, 'clientes', 'pdf'))]);
    assert.strictEqual(dp.suggestedFilename(), 'Hoja-de-carga-2026-12-03.pdf');
    /* Tabla clientes × productos: 60 clientes y 31 productos → varios bloques de columnas y varias hojas; PDF y JPG sanos */
    const tb = await pg.evaluate(async () => { const cols = Array.from({ length: 31 }, (_, i) => ({ nombre: 'Producto de nombre bastante largo número ' + i, unidad: i % 2 ? 'kg' : 'caja', ini: i % 3 === 0 }));
      const filas = Array.from({ length: 60 }, (_, i) => ({ nombre: 'Cliente con un nombre larguísimo que no cabe ' + i, ruta: String(i % 4), vals: cols.map((c, j) => (i + j) % 5 ? 0 : 1234.5) }));
      const maq = tablaOps({ fecha: '2026-12-03', cols, filas, totales: [{ nombre: 'TOTAL PEDIDO', tipo: 'tt', vals: cols.map(() => 9) }, { nombre: '− Sobrante', tipo: 'ts', vals: cols.map(() => 0) }, { nombre: 'A COMPRAR', tipo: 'ta', vals: cols.map(() => 9) }] });
      const fuera = maq.pags.flat().filter(o => o.s === 't' && (o.y > maq.H - 20 || o.x > maq.W)).length;
      return { n: maq.pags.length, fuera, pdf: Array.from(opsPdf(maq).bytes), j: (await opsJpgs(maq)).length }; });
    assert.ok(tb.n >= 6 && tb.j === tb.n && tb.fuera === 0, 'tabla: hojas ' + tb.n + ', jpg ' + tb.j + ', fuera ' + tb.fuera);
    { const f = path.join(out || require('os').tmpdir(), 'prueba-tabla.pdf'); fs.writeFileSync(f, Buffer.from(tb.pdf)); const txt = execFileSync('pdftotext', ['-layout', f, '-']).toString(); assert.ok(/A COMPRAR/.test(txt) && /- Sobrante/.test(txt) && /Página 1 de/.test(txt), 'tabla: faltan totales o páginas'); }
    assert.deepStrictEqual(errs, [], 'errores en la página');
    console.log('Todo bien: hojas de compra y de carga y tabla de la compra, en PDF y JPG.');
  } catch (e) { console.error('FALLA:', e.message); process.exitCode = 1; } finally { await b.close(); srv.close(); }
});
