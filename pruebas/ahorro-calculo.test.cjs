// Prueba de las cuentas del comparador de facturas. Uso: node pruebas/ahorro-calculo.test.cjs
const assert = require('assert');
const { ahContenido, ahAjuste, ahLinea, ahTotal, ahDescuadre } = require('../web/ahorro-calculo.js');
const cerca = (a, b) => assert(Math.abs(a - b) < 0.005, a + ' ≠ ' + b);
const it = (nombre, precio, unidad, nota) => ({ nombre, precio, unidad, nota });
const l = (o) => ({ cantidad: null, unidad: null, kilos: null, precio: null, dto: null, importe: null, seguro: true, ...o });
const D = { iva_incluido: false }, T = it('Tomate pera', 1.4, 'kg');

let r = ahLinea(l({ cantidad: 10, unidad: 'KG', precio: 2, importe: 20 }), T, D);
assert.equal(r.estado, 'ok'); cerca(r.ahorro, 6);
// Cajas con los kilos aparte y precio por kilo
r = ahLinea(l({ cantidad: 2, unidad: 'cajas', kilos: 12, precio: 2, importe: 24 }), T, D); assert.equal(r.estado, 'ok'); cerca(r.nuestro, 16.8);
// Cajas sin kilos: no se inventa
r = ahLinea(l({ cantidad: 2, unidad: 'caja', precio: 12, importe: 24 }), T, D); assert.equal(r.estado, 'cantidad');
r = ahLinea(l({ cantidad: 2, unidad: 'caja', precio: 12, importe: 24, cantidadManual: 12 }), T, D); assert.equal(r.estado, 'ok'); cerca(r.ahorro, 7.2);
// Descuento e IVA incluido (ticket)
cerca(ahLinea(l({ cantidad: 10, unidad: 'kg', precio: 2, dto: 10 }), T, D).pagado, 18);
cerca(ahLinea(l({ cantidad: 10, unidad: 'kg', precio: 2.08, importe: 20.8 }), T, { iva_incluido: true }).pagado, 20);
cerca(ahLinea(l({ cantidad: 10, unidad: 'kg', precio: 2, importe: 20, iva: 0 }), T, { iva_incluido: true }).pagado, 20);
// Línea que no cuadra, precio disparatado y producto dudoso: no suman hasta confirmar
for (const x of [{ precio: 2, importe: 25 }, { precio: 9, importe: 90 }, { precio: 2, importe: 20, seguro: false }]) {
  const li = l({ cantidad: 10, unidad: 'kg', ...x }); assert.equal(ahLinea(li, T, D).estado, 'duda'); assert.equal(ahLinea({ ...li, confirmado: true }, T, D).estado, 'ok');
}
// Somos más caros: resta, no se esconde
cerca(ahLinea(l({ cantidad: 10, unidad: 'kg', precio: 1.2, importe: 12 }), T, D).ahorro, -2);
// Formatos nuestros
assert.deepEqual(ahContenido(it('Aguacate Hass', 18.6, 'caja', 'caja de 4 kg aprox.')), { kg: 4 });
assert.deepEqual(ahContenido(it('Limas (caja de 4,3 kg aprox.)', 13, 'caja')), { kg: 4.3 });
assert.deepEqual(ahContenido(it('Mézclum 500 g', 2.4, 'bolsa')), { kg: 0.5 });
assert.deepEqual(ahContenido(it('Huevos · caja de 30 docenas', 69, 'caja', '2,30 € la docena')), { uds: 360 });
assert.deepEqual(ahContenido(it('Cogollo (bandeja de 3)', 1.4, 'bandeja')), { uds: 3 });
assert.deepEqual(ahContenido(it('Lechuga romana (x2)', 1.8, 'bandeja')), { uds: 2 });
assert.deepEqual(ahContenido(it('Lechuga iceberg', 1, 'pieza', 'caja de 10 piezas')), {});
cerca(ahLinea(l({ cantidad: 8, unidad: 'kg', precio: 6, importe: 48 }), it('Aguacate (caja de 4 kg aprox.)', 18.6, 'caja'), D).nuestro, 37.2);
cerca(ahLinea(l({ cantidad: 60, unidad: 'ud', precio: 0.25, importe: 15 }), it('Huevos', 2.25, 'docena'), D).nuestro, 11.25);
assert.equal(ahLinea(l({ cantidad: 1, unidad: 'caja', precio: 22, importe: 22 }), it('Aguacate (caja de 4 kg aprox.)', 18.6, 'caja'), D).estado, 'duda');
// Perejil de regalo, producto que no tenemos y abonos
cerca(ahLinea(l({ cantidad: 2, unidad: 'manojo', precio: 0.8, importe: 1.6 }), it('Perejil', 0, 'manojo'), D).ahorro, 1.6);
r = ahLinea(l({ cantidad: 1, precio: 1.2, importe: 1.2 }), it('Perejil', 0, 'manojo'), D); assert.equal(r.estado, 'duda'); assert.match(r.motivo, /regalo/);
r = ahLinea(l({ cantidad: 2, precio: 0.8, importe: 160 }), it('Perejil', 0, 'manojo'), D); assert.match(r.motivo, /no da el importe/);
{ const pe = it('Perejil', 0, 'manojo'), d2 = { lineas: [l({ cantidad: 10, precio: 1, importe: 10, ref: 'p' }), l({ cantidad: -8, precio: 1, importe: -8, ref: 'p' })] }; assert.match(ahLinea(d2.lineas[0], pe, d2).motivo, /devolución/); }
for (const texto of ['TOMATE PERA CAJA 6 KG', 'TOMATE 6KG', 'Tomate x 6', 'Tomate saco']) assert.equal(ahLinea(l({ texto, cantidad: 3, precio: 4.5, importe: 13.5 }), it('Tomate pera', 2, 'kg'), D).estado, 'cantidad');
// Peso bruto y neto (factura real de Madremía): vale el neto cobrado; unos «kilos» muy distintos siguen en duda
r = ahLinea(l({ cantidad: 8.1, unidad: 'kg', kilos: 8.5, precio: 1.1, importe: 8.91 }), it('Berenjena', 1.3, 'kg'), D); assert.equal(r.estado, 'ok'); cerca(r.nuestro, 10.53);
assert.equal(ahLinea(l({ cantidad: 2, unidad: 'kg', kilos: 12, precio: 1.5, importe: 3 }), it('Berenjena', 1.3, 'kg'), D).estado, 'duda');
// Factura sin unidades (factura real P/20695): se proponen los kilos si el precio es creíble; un kiwi a 35 € es una caja y se pregunta
r = ahLinea(l({ cantidad: 10, precio: 1.8, importe: 18 }), it('Puerro', 2.3, 'kg'), D); assert.equal(r.estado, 'duda'); assert.match(r.motivo, /¿Son 10 kg\?/); cerca(r.nuestro, 23);
assert.equal(ahLinea(l({ cantidad: 1, precio: 35, importe: 35 }), it('Kiwi', 3.65, 'kg'), D).estado, 'cantidad');
assert.equal(ahLinea(l({ cantidad: 1, precio: 5, importe: 5 }), null, D).estado, 'sin');
assert.equal(ahLinea(l({ cantidad: -1, unidad: 'kg', precio: 2, importe: -2 }), T, D).ahorro.toFixed(2), '-0.60');
// Descuento general: se reparte (100 € − 10 € = 90 €; nuestro 70 €)
const kg = (c, p, o) => l({ cantidad: c, unidad: 'kg', precio: p, importe: +(c * p).toFixed(2), ref: 'x', ...o }), dto = l({ texto: 'DTO', importe: -10 });
let doc = { base: 90, lineas: [kg(50, 2), dto] }; r = ahLinea(doc.lineas[0], T, doc); cerca(r.pagado, 90); cerca(r.ahorro, 20); assert.equal(ahDescuadre(doc), null);
doc = { base: 100, lineas: [kg(50, 2), dto] }; cerca(ahLinea(doc.lineas[0], T, doc).pagado, 100);   // ya estaba aplicado en los precios
doc = { base: 90, lineas: [kg(50, 2)] }; cerca(ahLinea(doc.lineas[0], T, doc).pagado, 90); assert(ahDescuadre(doc));   // descuento que no se ha leído
doc = { lineas: [kg(50, 2), dto] }; cerca(ahLinea(doc.lineas[0], T, doc).pagado, 90);
// Devolución de un producto: resta por los dos lados (10 kg − 5 kg)
doc = { base: 10, lineas: [kg(10, 2), kg(-5, 2)] }; cerca(ahTotal(doc.lineas.map(x => ahLinea(x, T, doc)), 0).ahorro, 3);
doc.lineas[1].seguro = false; assert.equal(ahLinea(doc.lineas[0], T, doc).estado, 'duda'); doc.lineas[1].confirmado = true; assert.equal(ahLinea(doc.lineas[0], T, doc).estado, 'ok');   // devolución sin confirmar: la compra tampoco suma
// IVA mal marcado, en los dos sentidos
doc = { iva_incluido: false, base: 100, total: 104, lineas: [kg(50, 2.08)] }; cerca(ahLinea(doc.lineas[0], T, doc).pagado, 100); assert.equal(ahDescuadre(doc), null); cerca(ahAjuste(doc).descuento, 0);
doc = { iva_incluido: true, base: 100, total: 104, lineas: [kg(50, 2)] }; cerca(ahLinea(doc.lineas[0], T, doc).pagado, 100);
// Kilos que contradicen la cantidad o de una sola caja: preguntar
assert.equal(ahLinea(kg(10, 2, { kilos: 6 }), T, D).estado, 'duda');
assert.equal(ahLinea(l({ cantidad: 2, unidad: 'caja', kilos: 6, precio: 9, importe: 18 }), T, D).estado, 'duda');
r = ahLinea(l({ texto: 'TOMATE CJ 6 KG', cantidad: 2, unidad: 'caja', kilos: 12, precio: 9, importe: 18 }), T, D); assert.equal(r.estado, 'ok'); cerca(r.ahorro, 1.2);
// Piezas contra bandeja, y «uds» que son bolsas: preguntar
assert.equal(ahLinea(l({ texto: 'LECHUGA ROMANA BOLSA 2 UDS', cantidad: 10, unidad: 'ud', precio: 1.6, importe: 16 }), it('Lechuga romana (x2)', 1.75, 'bandeja'), D).estado, 'duda');
assert.equal(ahLinea(l({ texto: 'LECHUGA CAJA 10', cantidad: 2, unidad: 'ud', precio: 1.6, importe: 3.2 }), it('Lechuga iceberg', 1, 'pieza'), D).estado, 'duda');
assert.deepEqual(ahContenido(it('Aguacate, maduro (caja de 4,5 kg)', 18, 'caja')), { kg: 4.5 });
// Totales
const t = ahTotal([{ estado: 'ok', pagado: 100, nuestro: 80 }, { estado: 'duda', pagado: 50, nuestro: 1 }], 52 / 12);
assert.equal(t.n, 1); cerca(t.ahorro, 20); cerca(t.pct, 20); cerca(t.anio, 1040); assert.equal(ahTotal([], 0).mes, null);
assert.equal(ahDescuadre({ base: 20, lineas: [l({ importe: 20 })] }), null); assert(ahDescuadre({ base: 30, lineas: [l({ importe: 20 })] }));
console.log('Cuentas del comparador: bien');
