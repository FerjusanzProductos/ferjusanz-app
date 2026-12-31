// Cuentas del comparador «Ved lo que os ahorráis» (31/12/2026). La IA solo transcribe la factura; aquí se calcula.
// Va dentro de la página (construir.cjs lo mete) y lo prueba pruebas/ahorro-calculo.test.cjs.
// Regla: lo que no es seguro NO suma al ahorro hasta que el cliente lo confirma.
const AH_UNI = [[/^(kg|kgs|kilo|kilos|k|kgr)$/, 'kg'], [/^(g|gr|grs|gramo|gramos)$/, 'g'], [/^(ud|uds|u|un|und|unidad|unidades|pieza|piezas|pz|pza)$/, 'pieza'], [/^(caja|cajas|cj|cja|c)$/, 'caja'],
  [/^(saco|sacos|malla|mallas)$/, 'saco'], [/^(manojo|manojos|mjo|mj)$/, 'manojo'], [/^(bandeja|bandejas|bdja|bdj|barqueta)$/, 'bandeja'], [/^(bolsa|bolsas|paquete|paquetes)$/, 'bolsa'], [/^(docena|docenas|doc|dna)$/, 'docena'], [/^(bote|botes|tarro|tarros)$/, 'bote']];
function ahUnidad(u) { const t = String(u || '').toLowerCase().replace(/[.\s]/g, ''); const f = AH_UNI.find(x => x[0].test(t)); return f ? f[1] : t; }
// Lo que trae nuestro formato, según su nombre o su nota: «caja de 4 kg aprox.», «Mézclum 500 g», «caja de 30 docenas», «bandeja de 3», «(x2)».
function ahContenido(it) {
  const u = ahUnidad(it.unidad), t = (it.nombre + ' ' + (it.nota || '')).toLowerCase().replace(/(\d),(\d)/g, '$1.$2'); if (u === 'kg') return {};
  let m = /(\d+(?:\.\d+)?)\s*(?:kg|kilos?)\b/.exec(t); if (m) return { kg: +m[1] };
  if (u !== 'pieza' && u !== 'docena') {
    m = /(\d+)\s*(?:gr?|gramos)\b/.exec(t); if (m) return { kg: m[1] / 1000 };
    m = /(\d+)\s*docenas/.exec(t); if (m) return { uds: m[1] * 12 };
    m = /(?:bandeja|bolsa|caja) de (\d+)(?!\s*(?:mm|cm))|\(x\s*(\d+)\)|(\d+)\s*(?:unidades|piezas|uds)/.exec(t); if (m) return { uds: +(m[1] || m[2] || m[3]) };
  }
  return {};
}
// Cantidad de la línea puesta en NUESTRA unidad de venta. { q } si se sabe, { q, duda } si hay que confirmarlo, {} si falta el dato.
function ahCantidad(l, it) {
  if (l.cantidadManual > 0) return { q: l.cantidadManual };
  const u = ahUnidad(l.unidad), n = ahUnidad(it.unidad), c = ahContenido(it), cant = l.cantidad;
  const peso = u === 'kg' ? cant : u === 'g' ? cant / 1000 : null, kilos = peso > 0 ? peso : l.kilos > 0 ? l.kilos : null;
  if (kilos > 0 && (n === 'kg' || c.kg)) {
    // Los kilos leídos aparte solo valen sin preguntar si el papel lo confirma: precio por kilo, o «caja 6 kg» × cajas = kilos.
    const igual = (a, b) => Math.abs(a - b) <= Math.max(0.03, Math.abs(b) * 0.01), dto = 1 - (l.dto || 0) / 100, w = /(\d+(?:[.,]\d+)?)\s*(?:kg|kgs|kilos?)\b/i.exec(l.texto || '');
    // bruto y neto en la misma línea (la tara son unos gramos): manda el neto si es el que se cobra
    const tara = l.kilos > peso && l.kilos <= peso * 1.25 && l.precio != null && l.importe != null && igual(peso * l.precio * dto, l.importe);
    const claro = peso > 0 ? !(l.kilos > 0) || igual(l.kilos, peso) || tara : l.precio != null && l.importe != null && cant !== kilos && igual(kilos * l.precio * dto, l.importe) || (w && cant > 0 && igual(cant * w[1].replace(',', '.'), kilos));
    return { q: n === 'kg' ? kilos : kilos / c.kg, duda: claro ? '' : '¿Son ' + String(+kilos.toFixed(2)).replace('.', ',') + ' kg en total? En la factura no queda claro.' };
  }
  // Sin unidad en el papel (muchas facturas no la ponen): si a ese precio son kilos creíbles, se propone y se confirma con un toque.
  if (n === 'kg') return !u && cant > 0 && it.precio > 0 && !/\b(cj|cajas?|sacos?|mallas?|bolsas?|bandejas?|bdja|pack|manojos?|docenas?)\b|\bx\s*\d|\d\s*(kg|kgs|kilos?|gr?)\b/i.test(l.texto || '') && l.precio / it.precio >= 0.4 && l.precio / it.precio <= 2.5 ? { q: cant, duda: 'Vuestra factura no pone la unidad. ¿Son ' + String(cant).replace('.', ',') + ' kg?' } : {};
  if (!(cant > 0)) return {};
  const uds = u === 'pieza' ? cant : u === 'docena' ? cant * 12 : null;
  const suelta = u === 'docena' || !/\b(cj|cajas?|bolsas?|bandejas?|bdja|pack|saco|malla|docenas?)\b|\bx\s*\d+\b(?![.,]\d)/i.test(l.texto || '') ? '' : '¿Son ' + uds + ' piezas sueltas? En la factura parece que van en cajas, bolsas o bandejas.';
  if (n === 'pieza' && uds) return { q: uds, duda: suelta };
  if (n === 'docena' && uds) return { q: uds / 12, duda: suelta };
  if (c.uds && uds) return { q: uds / c.uds, duda: '¿Son ' + uds + ' piezas sueltas? Nuestro formato (' + it.nombre + ') trae ' + c.uds + '.' };
  if (u === n) return n === 'manojo' ? { q: cant } : { q: cant, duda: '¿Vuestro formato es igual que el nuestro (' + it.nombre + ')?' };
  return {};
}
const ahBruto = l => l.importe != null ? l.importe : l.cantidad != null && l.precio != null ? l.cantidad * l.precio * (1 - (l.dto || 0) / 100) : null;
// ¿Cantidad × precio da el importe impreso? (con los kilos si el precio va por kilo y la cantidad son cajas)
function ahCuadra(l) {
  if (l.importe == null || l.precio == null) return true;
  const d = 1 - (l.dto || 0) / 100, tol = Math.max(0.03, Math.abs(l.importe) * 0.01);
  return [l.cantidad, l.kilos].some(q => q != null && Math.abs(q * l.precio * d - l.importe) <= tol);
}
const ahCerca = (a, b) => Math.abs(a - b) <= Math.max(0.05, Math.abs(b) * 0.01);
// Lo que hay que quitar a cada línea para no inflar el ahorro: descuentos y abonos generales, y lo que la factura cobra de menos sobre lo leído.
function ahAjuste(doc) {
  const ls = doc.lineas || [], s = f => ls.filter(f).reduce((a, l) => a + (ahBruto(l) || 0), 0), pos = s(l => ahBruto(l) > 0), neg = s(l => ahBruto(l) < 0 && !l.ref), todo = s(() => true);
  // si las líneas suman la base, no llevaban IVA; si suman el total y no la base, sí, diga lo que diga la lectura
  const iva = doc.base > 0 && ahCerca(todo, doc.base) ? false : !!doc.iva_incluido || (doc.base > 0 && doc.total > doc.base && ahCerca(todo, doc.total)), b = iva ? doc.total : doc.base;
  let k = pos > 0 && neg < 0 && !(b > 0 && ahCerca(todo - neg, b)) ? Math.max(0, 1 + neg / pos) : 1;               // si sin el descuento ya cuadra, estaba aplicado
  const queda = todo - neg - (1 - k) * pos;
  if (b > 0 && queda > b && !ahCerca(queda, b) && b / queda > 0.7) k *= b / queda;                                    // menos de 0,7 es una mala lectura: la avisa ahDescuadre
  return { k, iva, descuento: (1 - k) * pos };
}
function ahLinea(l, it, doc) {
  if (!it) return { estado: 'sin' };
  const bruto = ahBruto(l);
  if (bruto < 0 && !(l.importeManual > 0)) { // devolución de un producto: resta por los dos lados
    const r = ahLinea({ ...l, cantidad: l.cantidad && Math.abs(l.cantidad), kilos: l.kilos && Math.abs(l.kilos), precio: l.precio && Math.abs(l.precio), importe: Math.abs(bruto) }, it, { iva_incluido: ahAjuste(doc).iva });
    return r.nuestro == null ? r : { ...r, pagado: -r.pagado, nuestro: -r.nuestro, ahorro: -r.ahorro };
  }
  let pagado = l.importeManual > 0 ? l.importeManual : bruto;
  if (!(pagado > 0)) return { estado: 'sin' };
  if (!(l.importeManual > 0)) { const a = ahAjuste(doc); pagado *= a.k; if (a.iva) pagado /= 1 + (l.iva != null ? l.iva : 4) / 100; if (!(pagado > 0)) return { estado: 'sin' }; }
  const c = it.precio === 0 ? { q: l.cantidadManual || l.cantidad || 1, duda: 'Con nosotros va de regalo con vuestro pedido, en cantidad normal. ¿Lo sumamos?' } : ahCantidad(l, it); if (!(c.q > 0)) return { estado: 'cantidad', pagado };
  const nuestro = c.q * it.precio, r = { q: c.q, pagado, nuestro, ahorro: pagado - nuestro, suPrecio: pagado / c.q, estado: 'ok' };
  const x = it.precio > 0 ? r.suPrecio / it.precio : 1;
  if (!l.confirmado) {
    const manual = l.cantidadManual > 0 || l.importeManual > 0;
    r.motivo = !manual && !ahCuadra(l) ? 'En la factura, la cantidad por el precio no da el importe. Comprobad que esté bien leído.'
      : x > 2.5 || x < 0.4 ? 'La diferencia de precio es muy grande: puede ser otro formato u otro producto.'
      : (doc.lineas || []).some(o => o !== l && o.ref && o.ref === l.ref && ahBruto(o) < 0 && ahLinea(o, it, { iva_incluido: doc.iva_incluido }).estado !== 'ok') ? 'Hay una devolución de este producto por confirmar. Confirmadla antes para no contar de más.'
      : c.duda || (l.seguro === false ? '¿Es el mismo producto?' : '');
    if (r.motivo) r.estado = 'duda';
  }
  return r;
}
// Suma solo lo seguro. `porMes`: cuántas veces al mes se repite lo subido (0 = no se sabe, no se hace la cuenta del mes).
function ahTotal(filas, porMes) {
  const ok = filas.filter(f => f.estado === 'ok'), s = k => ok.reduce((a, f) => a + f[k], 0);
  const pagado = s('pagado'), nuestro = s('nuestro'), ahorro = pagado - nuestro;
  return { n: ok.length, pagado, nuestro, ahorro, pct: pagado ? ahorro / pagado * 100 : 0, mes: porMes ? ahorro * porMes : null, anio: porMes ? ahorro * porMes * 12 : null };
}
// ¿Lo leído suma lo que dice la factura? null = la factura no lleva total.
function ahDescuadre(doc) {
  const b = ahAjuste(doc).iva ? doc.total : doc.base; if (!(b > 0)) return null;
  const s = doc.lineas.reduce((a, l) => a + (ahBruto(l) || 0), 0);
  return Math.abs(s - b) > Math.max(0.05, b * 0.01) ? { leido: s, factura: b } : null;
}
if (typeof module !== 'undefined') module.exports = { ahUnidad, ahContenido, ahCantidad, ahCuadra, ahAjuste, ahLinea, ahTotal, ahDescuadre };
