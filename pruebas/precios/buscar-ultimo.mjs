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

// Sube/baja, unidad que no viene en la factura y emparejados malos (29/12/2026)
const g = new Function(linea('const uno = ') + linea('const sinTilde = ') + trozo('function ajustaUnidades', '/* Quita repetidos') + '\nreturn { ajustaUnidades, ponAnterior };')();
const s = g.ponAnterior([x('2026-12-28', 1.1, 'PATALETA S.A'), x('2026-12-27', 3, 'OTRO'), x('2026-12-26', 1, 'Pataleta, S.A.'), x('2026-12-28', 1.05, 'PATALETA S.A')]);
assert.equal(s[0].precioAnt, 1); assert.equal(Math.round(s[0].pct), 10);   // mismo proveedor antes que otro más reciente, y nunca del mismo día
assert.equal(g.ponAnterior([x('2026-12-28', 2, 'A'), x('2026-12-20', 1, '', { sinProv: true })])[0].precioAnt, undefined);   // un papel sin proveedor no sirve para comparar
assert.equal(g.ponAnterior([x('2026-12-24', 0.5, 'I'), x('2026-12-23', 0.72, 'I'), x('2026-12-23', 0.52, 'I')])[0].precioAnt, 0.52);   // dos calidades el mismo día: se compara con la parecida
const k = g.ponAnterior(g.ajustaUnidades([x('2026-12-28', 30, 'H', { supuesta: true }), x('2026-12-20', 3.8, 'H'), x('2026-12-19', 4, 'H', { supuesta: true })]));
assert.deepEqual(k.map(a => a.unidad), ['¿caja?', 'kg', 'kg']); assert.equal(k[0].precioAnt, undefined);
const R = new Function(trozo('const FC_ABREV_R', '/* Regla de las patatas') + linea('const fcNorm = ') + trozo('const REGLAS_FAM', 'function fcReglaFamilias') + trozo('function fcReglaFamilias', '\n}') + '\n}\nreturn fcReglaFamilias;')();
const prods = ['42', '42-C', '42-Z', '257', '32', '32-C', '45'].map(codigo => ({ codigo })), va = t => R(t, prods)?.producto.codigo;
assert.deepEqual(['ZM-ZUMO NARANJA', '1 NARANJA ZUMO', 'BJ-MORA 12UN.*125GR', 'MOR MORA BANDEJA CAT.', '5 VALENCIA LATE', '1 REMOLACHA EN', 'REMOLACHA COCIDA'].map(va), ['42-Z', '42', '257', '257', '42-C', '32-C', '32']);
console.log('Sube/baja, unidades y emparejados: bien');
