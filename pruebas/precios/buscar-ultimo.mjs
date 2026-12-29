// Comprueba «último precio de compra de X» (public/index.html): varias variedades, Golden, papeles sin proveedor y lectura de facturas nuevas.
// Uso: node pruebas/precios/buscar-ultimo.mjs
import { readFileSync } from 'fs';
import assert from 'assert/strict';
const src = readFileSync(new URL('../../public/index.html', import.meta.url), 'utf8');
const trozo = (a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, a); return src.slice(i, src.indexOf(b, i)); };
const linea = a => trozo(a, '\n') + '\n';
const codigo = linea('const uno = ') + linea('const sinTilde = ') + trozo('function soloFamiliaPrecio', 'async function ultimosPreciosVarios') + trozo('const facFallidas', 'async function leerFacturasRecientes(');
let lecturas = 0, soltar;
const f = new Function('leerFacturasRecientes', codigo + '\nreturn { soloFamiliaPrecio, ordenPrecio, limpiaPrecios, leerFacturasNuevas };')(() => { lecturas++; return new Promise(r => { soltar = r; }); });

assert.deepEqual(f.soloFamiliaPrecio([{ nombre: 'Manzana fuji' }, { nombre: 'Tarta de manzana' }], 'manzanas').map(p => p.nombre), ['Manzana fuji']);
assert.equal(f.soloFamiliaPrecio([{ nombre: 'Manzana Golden' }], 'golden').length, 1);

const x = (fecha, precio, prov, mas) => ({ fecha, precio, unidad: 'kg', prov, fuente: 'f', ...mas });
const l = f.limpiaPrecios([
  x('2026-12-22', 1.85, 'Fernández'), x('2026-12-22', 1.85, 'Hemanos', { golden: true }),   // la misma compra dos veces
  x('2026-12-24', 2.7, 'Nadador', { golden: true }), x('2026-12-29', 2.15, '', { sinProv: true }), x('2026-12-20', 0, 'A'), x('', 1, 'A')], 6);
assert.deepEqual(l.map(a => a.precio), [2.7, 1.85, 2.15]);   // el papel sin proveedor nunca es «el más nuevo»

const a = f.leerFacturasNuevas(() => { }), b = f.leerFacturasNuevas(() => { });
assert.equal(a, b); soltar({ leidas: 2, fallos: 0 }); await a; await new Promise(r => setTimeout(r));
assert.equal((await f.leerFacturasNuevas(() => { })).leidas, 0); assert.equal(lecturas, 1);
console.log('Último precio de compra: bien');
assert.equal(f.soloFamiliaPrecio([{ nombre: 'Lechuga romana' }, { nombre: 'Ensalada', alias: ['lechuga gourmet'] }], 'lechuga').length, 2);
assert.equal(f.limpiaPrecios([x('2026-12-22', 1, 'A', { fuente: 'registrada' }), x('2026-12-22', 1, 'A', { fuente: '«MAN»' })], 6)[0].fuente, '«MAN»');   // se dice con qué nombre venía
