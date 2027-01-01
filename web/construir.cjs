// Construye la web de Ferjusanz (web/public/) a partir de:
//   paginas.json    textos de la web antigua (mismas direcciones, para no perder Google) + artículos nuevos
//   novedades.json  fotos y avisos del almacén (los añade la tarea automática cada 2 días)
// Uso: node web/construir.cjs
const fs = require('fs');
// Cambia con cada estilo nuevo: el móvil no se queda con la hoja vieja en caché.
const VERSION_CSS = require('crypto').createHash('md5').update(fs.readFileSync(require('path').join(__dirname, 'public/estilo.css'))).digest('hex').slice(0, 8);
const path = require('path');
const DIR = __dirname;
const OUT = path.join(DIR, 'public');
const DOMINIO = 'https://www.ferjusanz-frutas-verduras.es';
// Artículos repetidos juntados en uno: no se generan y sus enlaces apuntan al nuevo (el Worker redirige con 301).
const REDIRECCIONES = require('./redirecciones.json');
// Ninguna guía sale si no pasa el revisor de textos (Tito, 27/11/2026: «emplea siempre los revisores»).
{ const { revisar } = require('./revisar-texto.cjs');
  const mal = require('./paginas.json').filter(p => p.isPost && revisar(p.html || '').length);
  if (mal.length) throw new Error('Guías que no pasan el revisor (node web/revisar-texto.cjs --todas): ' + mal.map(p => p.path).join(', ')); }
const paginas = require('./paginas.json').filter(p => !REDIRECCIONES[p.path])
  .map(p => p.html ? { ...p, html: p.html.replace(/\/blog\/[^"'#?\s]+\//g, r => REDIRECCIONES[r] || r) } : p);
// Ofertas de la semana (las dicta Fernando; mismas que Comercial › Recomendaciones de la app). Se cambian en ofertas.json.
const OFERTAS = fs.existsSync(path.join(DIR, 'ofertas.json')) ? require('./ofertas.json') : null;
const novedades = fs.existsSync(path.join(DIR, 'novedades.json')) ? require('./novedades.json') : [];

// ───────── Datos de la empresa ─────────
const EMPRESA = 'FERJUSANZ PRODUCTOS HORTOFRUTÍCOLAS S.L.';
const NIF = 'B87446670';
const TEL = '91 763 21 86';
const EMAIL = 'ferjusanz@hotmail.com';
const DIRECCION = 'C/ Carare, 2 · 28033 Madrid';
const HORARIO = 'Lunes a viernes, de 4:30 a 14:00; sábados, de 4:30 a 13:00'; // horario real, igual que la ficha de Google (Tito, 26/11/2026)
const WHATSAPP = [ // los dos móviles de la familia
  // Tito 23/11/2026: la cara pública es el WhatsApp del padre (609 100 690, el conectado a 360dialog); el 609 567 354 no sale en la web.
  // Si se vuelve a añadir otro número, el botón flotante enseña otra vez «¿Con quién desea hablar?».
  { num: '34609100690', ver: '609 100 690', nombre: 'Fernando' },
];
const ANIOS = 'más de seis décadas'; // Fernando 16/11/2026: «más de 60 años» e «impacta más decir décadas»

const SUYAS = ['/tarjeta/', '/ahorro/']; // páginas que manda Tito: abajo, su móvil
const TARIFA = '/calcular-tarifa/';
const LISTA = '/lista-de-ofertas/';
// Reseñas en Google (Tito 26/11/2026): enlace oficial «Escribir una reseña» de la ficha (newReviewUri). /resena/ redirige ahí (Worker).
const RESENA = '/resena/';
const bandaResena = () => `<section class="resena-banda" aria-label="Reseñas"><div class="envoltura resena-in">
  <div><p class="resena-estrellas" aria-hidden="true">★★★★★</p><h2>¿Ya es cliente? Cuéntenos qué tal en Google</h2><p>Su opinión ayuda a otros cocineros a conocernos, y la leemos toda: la buena y la que nos ayuda a mejorar.</p></div>
  <a class="btn btn-borde" href="${RESENA}" rel="nofollow" target="_blank">★ <span>Dejar una reseña</span>${I.flecha}</a>
</div></section>`;
// Franja «Confianza asegurada» (Tito, 26/11/2026): solo hechos comprobados de web/LEEME.md.
const bandaConfianza = () => `<section class="bloque" aria-label="Confianza"><div class="envoltura">
  <div class="bloque-cabeza"><div><p class="antetitulo">Confianza asegurada</p><h2>Confianza asegurada: por qué pueden fiarse de nosotros</h2></div></div>
  <ul class="ventajas">
    <li>${I.familia}<strong>Más de 60 años de experiencia</strong><span>Empresa familiar, ya en la tercera generación, que elige el género cada madrugada: la calidad manda.</span></li>
    <li>${I.hoja}<strong>Paga lo que recibe</strong><span>Cada albarán lleva el peso real, el precio y el IVA. Sin pedido mínimo.</span></li>
    <li>${I.camion}<strong>Reparto en frío, de lunes a sábado</strong><span>Camiones y furgonetas refrigerados propios en Madrid y Segovia.</span></li>
    <li>${I.wa}<strong>Trato directo con la familia</strong><span>Pedidos hasta la tarde anterior por WhatsApp o teléfono, y le contesta una persona.</span></li>
  </ul>
</div></section>`;
// Franja «Calcule su tarifa» (Tito, 26/11/2026: «es importante, que salga muchas más veces por la web»).
const bandaTarifa = () => `<section class="resena-banda" aria-label="Calcule su tarifa"><div class="envoltura resena-in">
  <div><h2>¿Cuánto le saldría su pedido?</h2><p>Marque lo que compra ahora y le contestamos con lo que le costaría con nosotros. Sin compromiso y en dos minutos.</p></div>
  <a class="btn btn-wa" href="${TARIFA}"><span>Calcule su tarifa</span>${I.flecha}</a>
</div></section>`;
// Franja «Ofertas de la semana» (Tito 8/12/2026: la Lista de ofertas «más visible en la web»).
const bandaLista = () => `<section class="resena-banda" aria-label="Ofertas de la semana"><div class="envoltura resena-in">
  <div><h2>Ofertas de la semana</h2><p>Reciba cada semana las ofertas con su precio. Apúntese gratis a la Lista de ofertas.</p></div>
  <a class="btn btn-wa btn-unase" href="${LISTA}"><span>⭐ Unirme a la lista</span>${I.flecha}</a>
</div></section>`;
const MENU = [
  ['/productos/', 'Productos'],
  ['/proveedor-de-frutas-y-verduras-para-hosteleria-madrid/', 'Hostelería'],
  ['/mayorista-de-frutas-y-verduras-para-colectividades-madrid/', 'Colectividades'],
  ['/blog/', 'Guías'],
  ['/empresa-de-venta-y-distribucion-de-fruta-y-verdura/', 'Quiénes somos'],
  ['/contacto/', 'Contacto'],
];
// Novedades sale en el menú de las 3 rayas (móvil), en el pie y en la portada; la patata pelada va destacada a la derecha del menú (Tito 26/11/2026).

const F = '/wp-content/uploads/';
// Familias del catálogo (sacadas de los productos activos de la app, sin precios).
const FAMILIAS = [
  { id: 'frutas', nombre: 'Frutas', ruta: '/productos/frutas-2/', foto: '/fotos/granada-mollar-de-elche.jpg',
    lema: 'De temporada y tropicales, todo el año.',
    lista: ['Manzana', 'Pera', 'Naranja de mesa y de zumo', 'Mandarina y clementina', 'Limón y lima', 'Plátano y banana', 'Kiwi', 'Uva', 'Melón y sandía', 'Piña', 'Mango', 'Aguacate', 'Papaya', 'Maracuyá', 'Granada', 'Caqui', 'Chirimoya', 'Higos y brevas', 'Cereza y picota', 'Melocotón y nectarina', 'Albaricoque', 'Ciruela', 'Fresón', 'Frambuesa, arándano y mora', 'Frutos del bosque', 'Pomelo'] },
  { id: 'verduras', nombre: 'Verduras y hortalizas', ruta: '/productos/verduras-y-hortalizas/', foto: '/fotos/tomate-la-campechana.jpg',
    lema: 'Elegidas cada mañana.',
    lista: ['Tomate (varias clases)', 'Lechuga y cogollos', 'Escarola y endivias', 'Canónigos, rúcula y kale', 'Espinaca y acelga', 'Brócoli y coliflor', 'Repollo, lombarda y berza', 'Calabacín y calabaza', 'Berenjena', 'Pimiento', 'Pepino', 'Judía verde', 'Alcachofa', 'Espárrago', 'Puerro y apio', 'Zanahoria', 'Remolacha, nabo y chirivía', 'Rabanitos', 'Cardo, borraja y grelos', 'Maíz', 'Brotes y germinados'] },
  { id: 'patatas', nombre: 'Patatas', ruta: '/productos/patatas-2/', foto: '/fotos/catalogo/01-patata-en-saco.jpg',
    lema: 'Nuestra especialidad desde el primer día.',
    lista: ['Patata Agria', 'Patata Monalisa', 'Patata nueva para freír', 'Patata roja', 'Patata violeta', 'Patata baby', 'Patata para bravas', 'Patata de tornear', 'Patata cocida', 'Patata prefrita', 'Patata pelada en bastón', 'Patata pelada en dados', 'Patata panadera', 'Patata para ensaladilla', 'Patata pelada envasada al vacío', 'Batata', 'Yuca'] },
  { id: 'cebollas', nombre: 'Cebollas y ajos', ruta: '/distribucion-y-venta-de-cebollas-madrid/', foto: '/fotos/catalogo/03-cebolla-morada.jpg',
    lema: 'Junto a la patata, con lo que empezó la familia.',
    lista: ['Cebolla en varios calibres', 'Cebolla dulce', 'Cebolla morada', 'Cebolleta', 'Chalota', 'Calçot', 'Ajo', 'Ajetes', 'Cebolla pelada', 'Ajo pelado'] },
  { id: 'huevos', nombre: 'Huevos', ruta: '/productos/huevos/', foto: '/fotos/2026/11/huevos-ferjusanz.jpg',
    lema: 'De gallina y de codorniz, por tamaños y categorías.',
    lista: ['Huevos de gallina', 'Huevos de codorniz'] },
  { id: 'cuarta', nombre: 'Cuarta gama', ruta: '/distribucion-y-venta-de-productos-de-cuarta-gama-madrid/', foto: '/fotos/catalogo/48-patata-pelada-en-baston-al-vacio.jpg',
    lema: 'Pelado, cortado y listo para la cocina.',
    lista: ['Patata pelada y cortada', 'Patata cocida', 'Cebolla pelada', 'Ajo pelado', 'Ensaladas preparadas', 'Micromezclum y brotes'] },
  { id: 'setas', nombre: 'Setas y champiñones', ruta: '/productos/setas-y-champinones-2/', foto: '/fotos/champinon-y-portobello.jpg',
    lema: 'Champiñón, portobello, setas y shiitake.',
    lista: ['Champiñón', 'Champiñón laminado', 'Champiñón portobello', 'Setas', 'Shiitake'] },
  { id: 'legumbres', nombre: 'Legumbres y secos', ruta: '/distribucion-y-venta-de-legumbres-madrid/', foto: F + '2019/10/venta-de-legumbres-en-madrid.jpg',
    lema: 'Para los guisos de toda la semana.',
    lista: ['Garbanzos', 'Lentejas', 'Judión', 'Arroz', 'Nueces'] },
  { id: 'hierbas', nombre: 'Condimentos frescos', ruta: null, foto: '/fotos/2026/11/pimientos-picantes.jpg',
    lema: 'Guindillas, jengibre y hierbas para dar sabor.',
    lista: ['Guindilla y habanero', 'Piparras', 'Ñora', 'Jengibre', 'Perejil', 'Cilantro', 'Albahaca', 'Hierbabuena y menta', 'Eneldo', 'Romero y tomillo', 'Laurel', 'Cebollino'] },
];

// Patata pelada: todos los cortes, sin precio (Tito 26/11/2026: «que se vea bien claro… precio a consultar»).
const PELADA = '/productos/patata-pelada-para-hosteleria/';
const CORTES = [
  ['Panadera', 'En rodajas, para horno y guarnición'],
  ['Brava', 'En tacos irregulares, para bravas'],
  ['Bastón', 'Para freír, la de toda la vida'],
  ['Dados', 'Para guisos, tortilla y salteados'],
  ['Gajo', 'Con forma de cuña, para horno o freidora'],
  ['Paja', 'Muy fina, para freír crujiente'],
  ['Chips', 'En láminas finas'],
  ['Rodaja', 'Para tortilla y a lo pobre'],
  ['Torneada', 'Para presentaciones de cocina'],
  ['Ensaladilla', 'En dados pequeños, para ensaladilla rusa'],
  ['Entera pelada', 'Pelada y lista, también envasada al vacío'],
];
const bloquePeladas = (titulo = 'h2') => `<section class="bloque peladas" id="patata-pelada"><div class="envoltura">
  <div class="bloque-cabeza"><div><p class="antetitulo">Nuestra especialidad</p><${titulo}>Patata pelada en todos los cortes</${titulo}><p>Pelada, cortada y lista para la cocina. Si necesita otro corte, se lo preparamos.</p></div><a class="enlace" href="${PELADA}">Ver patata pelada ${I.flecha}</a></div>
  <ul class="cortes">${CORTES.map(([n, d]) => `<li><a href="${wa(WHATSAPP[0].num, `Hola, quería precio de patata pelada corte ${n.toLowerCase()}.`)}" rel="nofollow"><strong>${n}</strong><span>${d}</span><em>Precio a consultar</em></a></li>`).join('')}</ul>
</div></section>`;

const SECTORES = [
  { nombre: 'Restaurantes y bares', ruta: '/proveedor-de-frutas-y-verduras-para-hosteleria-madrid/', foto: '/fotos/catalogo/14-genero-gourmet-para-hosteleria.jpg',
    texto: 'Producto del día, gama gourmet y patata, cebolla y ajo pelados para agilizar la cocina.' },
  { nombre: 'Hoteles', ruta: '/proveedor-de-frutas-y-verduras-para-hoteles-madrid/', foto: '/fotos/mango-y-papaya.jpg',
    texto: 'Fruta para desayunos y bufé, verdura para cocina y eventos, con reparto los días que marque el hotel.' },
  { nombre: 'Colegios', ruta: '/proveedor-de-frutas-y-verduras-para-colegios-madrid/', foto: '/fotos/2026/11/comedor-colegio.jpg',
    texto: 'Fruta y verdura para menús escolares, con calibres y cantidades constantes durante todo el curso.' },
  { nombre: 'Residencias', ruta: '/proveedor-de-frutas-y-verduras-para-residencias-madrid/', foto: '/fotos/catalogo/35-granada-mollar-de-elche-d-o-p.jpg',
    texto: 'Producto de temporada, fácil de preparar y servido con la regularidad que exige una residencia.' },
  { nombre: 'Colectividades y catering', ruta: '/mayorista-de-frutas-y-verduras-para-colectividades-madrid/', foto: '/fotos/catalogo/51-patata-pelada-y-cortada-por-cajas.jpg',
    texto: 'Grandes volúmenes para comedores de empresa y cocinas centrales, con reparto planificado.' },
  { nombre: 'Fruterías y tiendas', ruta: '/proveedor-de-frutas-y-verduras-para-fruterias-madrid/', foto: '/fotos/tomate-rosa.jpg',
    texto: 'Género de primera para el mostrador, con la variedad y el precio de un mayorista.' },
];
// Enlaces a los sectores en las páginas de producto y servicio (enlazado interno para Google).
const enlacesSectores = (ruta = '') => `<section class="bloque bloque-sectores"><div class="envoltura">
  <p class="antetitulo">Sectores</p><h2>Servimos a</h2>
  <ul class="sectores-lista">${SECTORES.filter(x => x.ruta !== ruta).map(x => `<li><a href="${x.ruta}">${x.nombre} ${I.flecha}</a></li>`).join('')}</ul>
</div></section>`;

const SERVICIOS = [
  ['/mayorista-de-frutas-y-verduras-madrid/', 'Mayorista y distribuidor de frutas y verduras en Madrid'],
  ['/proveedor-de-frutas-y-verduras-para-hosteleria-madrid/', 'Proveedor para hostelería'],
  ['/mayorista-de-frutas-y-verduras-para-colectividades-madrid/', 'Mayorista para colectividades'],
  ['/proveedor-de-frutas-y-verduras-para-hoteles-madrid/', 'Proveedor para hoteles'],
  ['/proveedor-de-frutas-y-verduras-para-colegios-madrid/', 'Proveedor para colegios'],
  ['/proveedor-de-frutas-y-verduras-para-residencias-madrid/', 'Proveedor para residencias'],
  ['/proveedor-de-frutas-y-verduras-para-fruterias-madrid/', 'Proveedor para fruterías'],
  ['/productos/patata-pelada-para-hosteleria/', 'Patata pelada para hostelería'],
  ['/distribucion-y-venta-de-frutas-madrid/', 'Distribución de frutas'],
  ['/distribucion-y-venta-de-verduras-madrid/', 'Distribución de verduras'],
  ['/distribucion-y-venta-de-hortalizas-madrid/', 'Distribución de hortalizas'],
  ['/distribucion-y-venta-de-patatas-en-madrid/', 'Venta de patatas'],
  ['/distribucion-y-venta-de-cebollas-madrid/', 'Distribución de cebollas'],
  ['/distribucion-y-venta-de-legumbres-madrid/', 'Distribución de legumbres'],
  ['/distribucion-y-venta-de-productos-de-cuarta-gama-madrid/', 'Productos de cuarta gama'],
  ['/servicios-de-distribucion-y-exportacion/', 'Distribución y exportación'],
];

const ZONAS = [
  ['Madrid capital', 'Centro, Chamartín, Hortaleza, Fuencarral, Moncloa y más distritos'],
  ['Zona norte', 'Alcobendas, San Sebastián de los Reyes, Tres Cantos'],
  ['Zona sur', 'municipios del sur de Madrid (pregúntenos por su zona)'], // Fernando 16/11/2026: «pon zona norte y zona sur»; pueblos por confirmar
  ['Noroeste', 'Aravaca, Pozuelo, Majadahonda, Las Rozas'],
  ['Segovia', 'Segovia capital y alrededores'],
];

const PREGUNTAS = [
  ['¿Cómo solicito precio o tarifa?', 'Escríbanos por WhatsApp al 609 100 690, o llame al 91 763 21 86. Los precios de la fruta y la verdura cambian cada día según el mercado, por eso le pasamos el del día y una tarifa ajustada a su volumen de consumo.'],
  ['¿Dónde reparten?', 'En Madrid capital, la zona norte (Alcobendas, San Sebastián de los Reyes, Tres Cantos), el noroeste (Aravaca, Pozuelo, Majadahonda, Las Rozas) y Segovia, con nuestros propios camiones y furgonetas refrigerados. ¿No ve su localidad? Llámenos y le decimos si pasamos cerca.'],
  ['¿Exportan fuera de España?', 'Hay posibilidad de exportar al extranjero. Llámenos o escríbanos por WhatsApp y lo vemos según el producto y el destino.'],
  ['¿Hay pedido mínimo?', 'No. Pida lo que necesite, aunque sea poco.'],
  ['¿Hasta qué hora puedo pedir?', 'Hasta la tarde anterior al reparto, por WhatsApp o por teléfono. También puede dejar pedidos fijos para ciertos días de la semana.'],
  ['¿Venden a particulares?', 'No. Trabajamos con hostelería, colegios, residencias, escuelas infantiles, catering, fruterías y otros negocios con cocina.'],
  ['¿Cómo se paga?', 'Al contado en la entrega o con factura, según lo que acordemos. Cada albarán lleva el peso real, el precio y el IVA: paga lo que recibe.'],
  ['¿Qué huevos tienen?', 'Huevos de gallina y de codorniz, por tamaños y categorías, para cocina, desayunos y repostería.'],
  ['¿Tienen patata pelada y producto cortado?', 'Sí: patata pelada en bastón, en dados, panadera, para ensaladilla o envasada al vacío, y cebolla y ajo pelados.'],
  ['¿De dónde viene el género?', 'Trabajamos con agricultores y productores que conocemos desde hace años; el resto lo elegimos cada mañana entre proveedores de confianza.'],
  ['¿Cuál es su horario?', HORARIO + '.'],
];

// ───────── Utilidades ─────────
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const diaMes = iso => new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });
const fecha = iso => iso ? new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
const tituloCorto = t => String(t).replace(/\s*-\s*Ferjusanz\s*$/i, '');
// Google corta los títulos de más de ~65 letras: si no cabe, se quita la marca del final.
const tituloSeo = t => t.length > 65 ? t.replace(/\s*[-|]\s*Ferjusanz\s*$/i, '') : t;
const anios = s => String(s ?? '').replace(/(m[aá]s de |hace )50 años/gi, (m, a) => (/hace/i.test(a) ? 'hace más de seis décadas' : 'más de seis décadas'));
const wa = (num, texto) => `https://wa.me/${num}?text=${encodeURIComponent(texto)}`;

// Arreglos al texto antiguo: textos sueltos en <p>, nombre de la empresa y años.
function limpiar(html) {
  return anios(html)
    .split('\n').map(l => (l.trim() && !l.trim().startsWith('<') ? `<p>${l.trim()}</p>` : l)).join('\n')
    .replace(/Ferjusanz C\.\s?B\.,?/g, 'Ferjusanz')
    .replace(/<p>\s*<\/p>/g, '');
}
// Separa el primer <h1> del resto (el h1 va en la cabecera de la página).
function partirH1(html) {
  const m = html.match(/<h1>([\s\S]*?)<\/h1>/);
  if (!m) return { h1: '', resto: html };
  const antes = html.slice(0, m.index).replace(/<[^>]+>/g, '').trim();
  return { h1: m[1].replace(/<[^>]+>/g, '').trim(), resto: html.slice(m.index + m[0].length), antes };
}
const primeraFoto = html => (html.match(/<img src="([^"]+)"/) || [])[1];

// ───────── Iconos (dibujo propio, de línea) ─────────
const I = {
  wa: '<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3Zm0 23.7a10.7 10.7 0 0 1-5.5-1.5l-.4-.2-3.9 1 1-3.8-.2-.4A10.7 10.7 0 1 1 16 26.7Zm5.9-8c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7 0a8.8 8.8 0 0 1-4.4-3.8c-.3-.6.3-.5 1-1.7.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 0 0-.9.4 3.6 3.6 0 0 0-1.1 2.7 6.3 6.3 0 0 0 1.3 3.3 14.4 14.4 0 0 0 5.5 4.9c2 .9 2.9 1 3.9.8a3.3 3.3 0 0 0 2.2-1.5 2.7 2.7 0 0 0 .2-1.5c-.1-.2-.3-.3-.6-.4Z"/></svg>',
  tel: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z"/></svg>',
  camion: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1 4h14v12H1zM15 9h4l3 3v4h-7z"/><circle cx="5.5" cy="18.5" r="2"/><circle cx="18.5" cy="18.5" r="2"/></g></svg>',
  hoja: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20A7 7 0 0 1 4 13c0-6 6-10 16-10 0 10-4 17-9 17Z"/><path d="M4 21c3-6 7-9 12-11"/></g></svg>',
  familia: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="7" r="3"/><circle cx="17" cy="9" r="2.4"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M15 20c0-2.4 1-4.3 3-5 2 .7 3 2.6 3 5"/></g></svg>',
  reloj: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></g></svg>',
  lupa: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></g></svg>',
  flecha: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M5 12h14M13 6l6 6-6 6"/></svg>',
  huevo: '<svg viewBox="0 0 64 64" aria-hidden="true"><path fill="currentColor" d="M32 6c-10 0-20 17-20 31a20 20 0 0 0 40 0C52 23 42 6 32 6Z"/></svg>',
};

// ───────── Piezas ─────────
const botonesWA = (texto, clase = '') => `<div class="acciones ${clase}">${WHATSAPP.map((w, i) =>
  `<a class="btn ${i ? 'btn-claro' : 'btn-wa'}" href="${wa(w.num, texto)}" rel="nofollow">${I.wa}<span>WhatsApp ${w.ver}${w.nombre ? ` <small>(${w.nombre})</small>` : ''}</span></a>`).join('')}</div>`;

const tarjetaFamilia = f => {
  const foto = f.foto ? `<img src="${f.foto}" alt="${esc(f.nombre)} al por mayor en Madrid" loading="lazy" width="600" height="450">`
    : `<span class="sin-foto">${I.huevo}${I.huevo}${I.huevo}</span>`;
  const destino = f.ruta || wa(WHATSAPP[0].num, `Hola, quería precio de ${f.nombre.toLowerCase()}.`);
  return `<a class="producto" href="${destino}"${f.ruta ? '' : ' rel="nofollow"'}>
  <span class="producto-foto">${foto}</span>
  <span class="producto-info"><strong>${f.nombre}</strong><span>${f.lema}</span><em>Pedir precio ${I.flecha}</em></span>
</a>`;
};

const tarjetaArticulo = a => `<a class="articulo" href="${a.path}">
  <span class="articulo-foto">${a.ogImage ? `<img src="${a.ogImage}" alt="" loading="lazy" width="600" height="375">` : `<span class="sin-foto">${I.huevo}${I.huevo}${I.huevo}</span>`}</span>
  <span class="articulo-info"><time datetime="${(a.date || '').slice(0, 10)}">${fecha(a.date)}</time><strong>${esc(tituloCorto(a.h1 || a.title))}</strong></span>
</a>`;

const tarjetaNovedad = n => `<figure class="novedad">
  ${n.video ? `<video src="${n.video}" poster="${n.foto}" controls playsinline preload="none" width="720" height="1280" aria-label="${esc(n.alt || n.titulo)}"></video>` : `<img src="${n.foto}" alt="${esc(n.alt || n.titulo)}" loading="lazy" width="600" height="600">`}
  <figcaption><time datetime="${n.fecha}">${fecha(n.fecha)}</time><strong>${n.enlace ? `<a href="${n.enlace}">${esc(n.titulo)}</a>` : esc(n.titulo)}</strong>${n.texto ? `<span>${esc(n.texto)}</span>` : ''}</figcaption>
</figure>`;

const miga = (ruta, nombre, padre) => {
  const items = [['/', 'Inicio']];
  if (padre) items.push(padre);
  items.push([ruta, nombre]);
  return {
    html: `<nav class="miga" aria-label="Estás en">${items.map(([h, t], i) => i < items.length - 1 ? `<a href="${h}">${esc(t)}</a>` : `<span aria-current="page">${esc(t)}</span>`).join('<span aria-hidden="true">/</span>')}</nav>`,
    datos: { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([h, t], i) => ({ '@type': 'ListItem', position: i + 1, name: t, item: DOMINIO + h })) },
  };
};

const NEGOCIO = {
  '@context': 'https://schema.org', '@type': 'WholesaleStore', '@id': DOMINIO + '/#empresa',
  name: 'Ferjusanz', legalName: EMPRESA, taxID: NIF, url: DOMINIO + '/',
  description: `Mayorista de patatas, frutas, verduras, huevos, setas, champiñones y legumbres en Madrid y Segovia para hostelería, colectividades y fruterías. Tercera generación, ${ANIOS} en el sector.`,
  telephone: '+34917632186', email: EMAIL, logo: DOMINIO + '/marca/logo.png', image: DOMINIO + F + '2019/10/proveedores-distribucion_crs2.jpg',
  address: { '@type': 'PostalAddress', streetAddress: 'C/ Carare, 2', postalCode: '28033', addressLocality: 'Madrid', addressRegion: 'Madrid', addressCountry: 'ES' },
  areaServed: [{ '@type': 'City', name: 'Madrid' }, { '@type': 'AdministrativeArea', name: 'Comunidad de Madrid' }, { '@type': 'AdministrativeArea', name: 'Provincia de Segovia' }],
  hasMap: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Ferjusanz, Calle Carare 2, 28033 Madrid'),
  knowsAbout: ['Fruta al por mayor', 'Verdura al por mayor', 'Patata pelada', 'Huevos', 'Productos de cuarta gama', 'Suministro a hostelería', 'Suministro a colectividades'],
  openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '04:30', closes: '14:00' }, { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Saturday'], opens: '04:30', closes: '13:00' }],
  contactPoint: WHATSAPP.map(w => ({ '@type': 'ContactPoint', telephone: '+' + w.num, contactType: 'sales', availableLanguage: 'es' })),
};

// Fotos propias (web/public/fotos/, 13/11/2026) y en qué páginas salen.
const FOTO = {
  'tomate-asurcado': 'Tomate asurcado', 'tomate-la-campechana': 'Tomate de La Campechana', 'tomate-de-temporada': 'Tomate de temporada en caja de madera',
  'tomate-rosa': 'Tomate rosa', 'niscalos': 'Níscalos de temporada', 'setas-de-ostra': 'Setas de ostra (Cuenca)',
  'champinon-y-portobello': 'Champiñón blanco y portobello', 'pitahaya-amarilla': 'Pitahaya amarilla', 'mango-y-papaya': 'Mango listo para comer, papaya y naranja',
  'granada-mollar-de-elche': 'Granada Mollar de Elche D.O.P.', 'grosellas-rojas': 'Grosellas rojas',
  'verduras-gourmet-hosteleria': 'Tomates, pepino mini, tirabeque, tamarillo, pimiento snack, cherry y arándanos para hostelería',
};
const GALERIAS = {
  '/productos/': ['mango-y-papaya', 'verduras-gourmet-hosteleria', 'niscalos', 'tomate-asurcado'],
  '/productos/frutas-2/': ['mango-y-papaya', 'pitahaya-amarilla', 'granada-mollar-de-elche', 'grosellas-rojas'],
  '/productos/verduras-y-hortalizas/': ['verduras-gourmet-hosteleria', 'tomate-asurcado', 'tomate-rosa', 'tomate-la-campechana'],
  '/productos/setas-y-champinones-2/': ['niscalos', 'setas-de-ostra', 'champinon-y-portobello'],
  '/mayorista-de-frutas-y-verduras-madrid/': ['verduras-gourmet-hosteleria', 'niscalos', 'tomate-rosa', 'mango-y-papaya'],
  '/proveedor-de-frutas-y-verduras-para-hosteleria-madrid/': ['verduras-gourmet-hosteleria', 'setas-de-ostra', 'tomate-asurcado', 'grosellas-rojas'],
  '/distribucion-y-venta-de-frutas-madrid/': ['granada-mollar-de-elche', 'mango-y-papaya', 'pitahaya-amarilla', 'grosellas-rojas'],
  '/distribucion-y-venta-de-verduras-madrid/': ['tomate-rosa', 'champinon-y-portobello', 'tomate-de-temporada'],
  '/distribucion-y-venta-de-hortalizas-madrid/': ['tomate-de-temporada', 'verduras-gourmet-hosteleria', 'tomate-asurcado'],
  '/empresa-de-venta-y-distribucion-de-fruta-y-verdura/': ['tomate-la-campechana', 'niscalos', 'granada-mollar-de-elche', 'champinon-y-portobello'],
  '/blog/tipos-de-tomates/': ['tomate-asurcado', 'tomate-la-campechana', 'tomate-de-temporada', 'tomate-rosa'],
  '/blog/setas-y-champinones-beneficios-salud/': ['niscalos', 'setas-de-ostra', 'champinon-y-portobello'],
  '/blog/frutas-exoticas-como-conservarlas/': ['pitahaya-amarilla', 'mango-y-papaya'],
  '/blog/frutas-tropicales-propiedades-y-beneficios-para-la-salud/': ['mango-y-papaya', 'pitahaya-amarilla'],
  '/blog/todo-sobre-los-frutos-rojos/': ['grosellas-rojas', 'verduras-gourmet-hosteleria'],
  '/blog/frutas-de-temporada-otono/': ['granada-mollar-de-elche', 'niscalos'],
};
// Sin las fotos que ya salen en la misma página (diseño, 27/11/2026: la granada salía dos veces).
const galeria = (ruta, ya = '') => (GALERIAS[ruta] || []).filter(n => !ya.includes(n)).length ? `<section class="bloque bloque-crema"><div class="envoltura">
  <div class="bloque-cabeza"><div><p class="antetitulo">Fotos reales</p><h2>Hoy en Ferjusanz</h2></div><a class="enlace" href="/novedades/">Más fotos ${I.flecha}</a></div>
  <div class="novedades">${GALERIAS[ruta].filter(n => !ya.includes(n)).map(n => `<figure class="novedad"><img src="/fotos/${n}.jpg" alt="${esc(FOTO[n])} en el almacén de Ferjusanz" loading="lazy" width="600" height="600"><figcaption><strong>${esc(FOTO[n])}</strong></figcaption></figure>`).join('')}</div>
</div></section>` : '';

// ───────── Plantilla ─────────
function plantilla({ ruta, titulo, descripcion, imagen, cuerpo, datos = [], tipo = 'website', precarga = '' }) {
  const actual = h => ruta === h || (h === '/productos/' ? ruta.startsWith(h) && ruta !== PELADA : h !== '/' && ruta.startsWith(h));
  const nav = MENU.map(([h, t]) => `<a href="${h}"${actual(h) ? ' aria-current="page"' : ''}>${t}</a>`).join('')
    + `<a class="destacado" href="${PELADA}"${ruta === PELADA ? ' aria-current="page"' : ''}>Patata pelada</a>`;
  // «⭐ Ofertas» detrás de Productos solo en el menú del móvil (Tito 8/12/2026); en el de ordenador no cabe (aplastaba el logo). Allí va en el pie y en las franjas.
  const navMovil = nav.replace('>Productos</a>', `>Productos</a><a href="${LISTA}"${ruta === LISTA ? ' aria-current="page"' : ''}>⭐ Ofertas de la semana</a>`);
  const familiasMenu = `<ul class="menu-familias">${FAMILIAS.filter(f => f.ruta).map(f => `<li><a href="${f.ruta}">${f.nombre}</a></li>`).join('')}</ul>`;
  const og = imagen || '/marca/compartir.png';
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(tituloSeo(anios(titulo)))}</title>
<meta name="description" content="${esc(anios(descripcion))}">
<link rel="canonical" href="${DOMINIO}${ruta}">${['/buscar/', '/tarjeta/', '/super9/', '/ofertas/', '/ahorro/'].includes(ruta) ? ['/ofertas/', '/ahorro/'].includes(ruta) ? '\n<meta name="robots" content="noindex, nofollow, noarchive">' : '\n<meta name="robots" content="noindex, follow">' : ''}
<meta property="og:type" content="${tipo}">
<meta property="og:site_name" content="Ferjusanz">
<meta property="og:title" content="${esc(tituloSeo(anios(titulo)))}">
<meta property="og:description" content="${esc(anios(descripcion))}">
<meta property="og:url" content="${DOMINIO}${ruta}">
<meta property="og:locale" content="es_ES">
<meta property="og:image" content="${DOMINIO}${og}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/marca/icono-32.png" sizes="32x32">
<link rel="icon" href="/marca/icono-512.png" sizes="512x512">
<link rel="apple-touch-icon" href="/marca/icono-180.png">
<meta name="theme-color" content="#070b1a">
<link rel="preload" href="/fuentes/inter-latin-700-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fuentes/inter-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
${precarga ? `<link rel="preload" href="${precarga}" as="image" fetchpriority="high">` : ''}
<link rel="stylesheet" href="/estilo.css?v=${VERSION_CSS}">
${datos.map(d => `<script type="application/ld+json">${JSON.stringify(d)}</script>`).join('\n')}
</head>
<body>
<a class="saltar" href="#contenido">Saltar al contenido</a>
<div class="aviso"><span>Género fresco cada día</span><span>Reparto en Madrid y Segovia</span><span class="solo-ancho">${HORARIO}</span><span class="aviso-contacto"><a href="tel:+34917632186">${TEL}</a>${WHATSAPP.map(w => `<a href="tel:+${w.num}">${w.ver}</a>`).join('')}<a href="mailto:${EMAIL}">${EMAIL}</a></span></div>
<header class="cabecera">
  <div class="cabecera-in">
    <a href="/" class="logo" aria-label="Ferjusanz, inicio"><img src="/marca/logo-oscuro.png" alt="Ferjusanz · patatas, frutas, verduras, huevos, setas, champiñones y legumbres" width="600" height="134"></a>
    <nav class="menu-ancho" aria-label="Principal">${nav}</nav>
    <a class="btn btn-wa btn-cab" href="#pedir-precio">${I.wa}<span>Pedir precio</span></a>
    <details class="menu"><summary aria-label="Abrir menú"><span></span><span></span><span></span></summary><nav aria-label="Menú">${navMovil}<a href="/novedades/"${actual('/novedades/') ? ' aria-current="page"' : ''}>Novedades</a><a href="${TARIFA}"${actual(TARIFA) ? ' aria-current="page"' : ''}>Calcule su tarifa</a><a href="${RESENA}" rel="nofollow" target="_blank">★ Déjenos una reseña</a><p class="menu-sub">Productos</p>${familiasMenu}<a href="#pedir-precio" class="btn btn-wa">${I.wa}<span>Pedir precio por WhatsApp</span></a></nav></details>
  </div>
  <div class="buscar-fila"><form class="buscar" action="/buscar/" method="get" role="search"><input type="search" name="q" placeholder="Buscar producto o página" aria-label="Buscar producto o página" enterkeyhint="search"><button type="submit" aria-label="Buscar">${I.lupa}</button></form></div>
</header>
<main id="contenido">
${cuerpo}
</main>
<section class="pedir" id="pedir-precio">
  <div class="envoltura pedir-in">
    <div>
      <p class="antetitulo">Precio del día</p>
      <h2>Solicite su tarifa por WhatsApp</h2>
      <p>Indíquenos qué necesita, para qué tipo de negocio y con qué frecuencia. Le enviamos el precio del mercado de hoy, sin compromiso.</p>
    </div>
    <div class="pedir-botones">
      <form class="tarifa" action="https://wa.me/${WHATSAPP[0].num}" method="get" target="_blank">
        <label>Nombre del negocio<input name="negocio" required autocomplete="organization"></label>
        <label>Tipo de negocio<select name="tipo"><option>Restaurante / bar / hotel</option><option>Colegio / escuela infantil</option><option>Residencia</option><option>Catering / colectividad</option><option>Frutería / tienda</option><option>Otro</option></select></label>
        <label>Teléfono<input name="telefono" type="tel" required autocomplete="tel" inputmode="tel"></label>
        <label>Localidad<input name="localidad" required autocomplete="address-level2"></label>
        <input type="hidden" name="text">
        <button class="btn btn-wa" type="submit">${I.wa}<span>Quiero mi tarifa</span></button>
        <small>Se abre WhatsApp con estos datos para que nos los envíe. La web no guarda nada.</small>
      </form>
      <a class="btn btn-borde" href="tel:+34609100690">${I.tel}<span>Llamar al 609 100 690</span></a>
    </div>
  </div>
</section>
<footer class="pie">
  <div class="envoltura pie-col">
    <div>
      <img class="etiqueta" src="/marca/etiqueta.png" alt="Ferjusanz, mayorista en Madrid y alrededores, reparto en Segovia" width="760" height="240" loading="lazy">
      <p>Tercera generación de mayoristas de patatas, frutas, verduras, huevos, setas, champiñones y legumbres. ${ANIOS[0].toUpperCase() + ANIOS.slice(1)} alegrando la mesa de Madrid.</p>
      <p><a href="tel:+34917632186">${TEL}</a><br><a href="mailto:${EMAIL}">${EMAIL}</a><br>WhatsApp ${WHATSAPP.map(w => `<a href="${wa(w.num, 'Hola')}" rel="nofollow">${w.ver}</a>`).join(' · ')}<br>${DIRECCION}<br>${HORARIO}</p>
    </div>
    <div>
      <h2>Productos</h2>
      <ul>${FAMILIAS.filter(f => f.ruta).map(f => `<li><a href="${f.ruta}">${f.nombre}</a></li>`).join('')}</ul>
    </div>
    <div>
      <h2>Servicios</h2>
      <ul><li><a href="${TARIFA}"><strong>Calcule su tarifa</strong></a></li><li><a href="${LISTA}"><strong>⭐ Ofertas de la semana</strong></a></li>${SERVICIOS.map(([h, t]) => `<li><a href="${h}">${t}</a></li>`).join('')}</ul>
    </div>
    <div>
      <h2>Ferjusanz</h2>
      <ul><li><a href="/empresa-de-venta-y-distribucion-de-fruta-y-verdura/">Quiénes somos</a></li><li><a href="/zonas-de-reparto/">Zonas de reparto</a></li>${PAGINAS_ZONA.map(z => `<li><a href="/fruta-y-verdura-al-por-mayor-${z.slug}/">${z.tit}</a></li>`).join('')}<li><a href="/novedades/">Novedades del almacén</a></li><li><a href="${RESENA}" rel="nofollow" target="_blank">★ Déjenos una reseña en Google</a></li><li><a href="/blog/">Guías para profesionales</a></li><li><a href="/contacto/">Contacto</a></li><li><a href="/aviso-legal/">Aviso legal</a></li><li><a href="/politica-de-privacidad/">Privacidad</a></li><li><a href="/politica-de-cookies/">Cookies</a></li></ul>
    </div>
  </div>
  <div class="envoltura" style="margin-top:24px"><div id="proveedores-sello" style="width:180px; height:90px;"><a title="Empresa colaboradora de Proveedores.com" href="https://www.proveedores.com/proveedores/ferjusanz/" target="_blank" rel="noopener"><img src="https://www.proveedores.com/stamp.xpng?com=2338" alt="Ferjusanz en Proveedores.com" width="180" height="90" style="display:block; width:180px; height:90px; max-height:none; max-width:none;"></a></div></div>
  <p class="envoltura pie-legal">© ${new Date().getFullYear()} ${EMPRESA} · NIF ${NIF}</p>
</footer>
<script>document.querySelector('.tarifa').addEventListener('submit',e=>{const f=e.target;f.text.value='Hola, quería vuestra tarifa.\\nNegocio: '+f.negocio.value+' ('+f.tipo.value+')\\nTeléfono: '+f.telefono.value+'\\nLocalidad: '+f.localidad.value;for(const n of['negocio','tipo','telefono','localidad'])f[n].disabled=true;setTimeout(()=>{for(const n of['negocio','tipo','telefono','localidad'])f[n].disabled=false},0)});</script>
<div class="barra-movil">
  ${WHATSAPP.length === 1 ? `<a class="wa-directo" href="${SUYAS.includes(ruta) ? wa('34609567354', PIDE_PRECIO) : wa(WHATSAPP[0].num, 'Hola, quería información.')}" rel="nofollow">${I.wa}<span>WhatsApp</span></a>` : `<details class="wa-flotante">
    <summary>${I.wa}<span>WhatsApp</span></summary>
    <div class="wa-opciones"><p>¿Con quién desea hablar?</p>${WHATSAPP.map(w => `<a href="${wa(w.num, 'Hola, quería información.')}" rel="nofollow">${I.wa}<span>${w.ver}${w.nombre ? ` · ${w.nombre}` : ''}</span></a>`).join('')}</div>
  </details>`}
  <a class="llamar" href="tel:+34${SUYAS.includes(ruta) ? '609567354' : '609100690'}">${I.tel}<span>Llamar</span></a>
</div>
</body>
</html>
`;
}

function escribir(ruta, html) {
  const f = path.join(OUT, ruta, 'index.html');
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, html);
}

// Cabecera de página interior: miga, h1, entradilla y (si hay) foto.
const cabeceraPagina = (m, h1, entradilla, foto, alt) => `<section class="titular${foto ? ' con-foto' : ''}">
  <div class="envoltura titular-in">
    <div>${m.html}<h1>${esc(h1)}</h1>${entradilla ? `<p class="entradilla">${entradilla}</p>` : ''}${botonesWA(`Hola, quería información sobre: ${h1}.`)}</div>
    ${foto ? `<div class="titular-foto"><img src="${foto}" alt="${esc(alt || h1)}" width="800" height="560"></div>` : ''}
  </div>
</section>`;

// ───────── Páginas ─────────
const articulos = paginas.filter(p => p.isPost).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
// La felicitación sale en la portada y en /blog/, pero no entre las guías relacionadas ni en el carrusel.
const NAVIDAD = '/blog/feliz-navidad-familia-ferjusanz/';
const guias = articulos.filter(a => a.path !== NAVIDAD);
// Temas del blog (grupos para Google y para el lector). Va al primero que encaje, por la dirección del artículo.
const TEMAS = [
  { id: 'colectividades', nombre: 'Colegios y residencias', re: /colegio|escolar|comedor|residenc|mayores|ninos/, paginas: /colegio|residenc|colectividad/ },
  { id: 'hosteleria', nombre: 'Hostelería y cocina', re: /hosteleria|restaurante|guarnicion|cremas|gazpacho|guiso|barbacoa|tipos-de-tomates|pimientos|sandia|piel/, paginas: /hosteleria|hoteles/ },
  { id: 'temporada', nombre: 'Temporada', re: /temporada|invierno|verano|otono|calendario/, paginas: /frutas|verduras|hortalizas/ },
  { id: 'salud', nombre: 'Salud y alimentación', re: /beneficio|dieta|corazon|embarazo|harvard|propiedades|salud|importancia/, paginas: /^$/ },
  { id: 'producto', nombre: 'Producto y conservación', re: /./, paginas: /patata|cebolla|legumbre|cuarta|huevo|setas|mayorista|distribucion|reparto/ },
];
const temaDe = a => TEMAS.find(t => t.re.test(a.path.replace('/blog/', '')));
// Artículos que encajan con una página de producto o de sector (enlazado interno).
function articulosPara(ruta) {
  const t = TEMAS.find(t => t.paginas.test(ruta));
  const delTema = t ? guias.filter(a => temaDe(a) === t) : [];
  const giro = [...ruta].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % Math.max(1, delTema.length); // cada página, otros 3
  // Sin portadas de patata en saco: es la foto de la familia Patatas, que sale justo debajo en «También le llevamos».
  const lista = [...delTema.slice(giro), ...delTema.slice(0, giro)].filter(a => !/patata-(agria-)?en-saco/.test(a.ogImage)).slice(0, 3);
  return lista.length ? `<section class="bloque"><div class="envoltura">
  <div class="bloque-cabeza"><div><h2>Para leer: ${t.nombre.toLowerCase()}</h2></div><a class="enlace" href="/blog/#${t.id}">Más de este tema ${I.flecha}</a></div>
  <div class="articulos">${lista.map(tarjetaArticulo).join('')}</div>
</div></section>` : '';
}
const ultimasNovedades = [...novedades].sort((a, b) => b.fecha.localeCompare(a.fecha));
const familiaDeRuta = r => FAMILIAS.find(f => f.ruta === r);
const sitemap = [];

// Felicitación de Año Nuevo en la portada: se quita sola en la primera publicación después de Reyes. Vídeo: redes/videos/nochevieja/hacer.mjs --ano (en el KV); arranca sin sonido al llegar a él, una sola vez.
const felicitacion = () => new Date().toISOString().slice(0, 10) > '2027-01-06' ? '' : `
<section class="guia-portada" aria-label="Felicitación de Año Nuevo">
  <div class="envoltura guia-portada-in navidad-in">
    <video class="navidad-video" style="aspect-ratio:9/16" src="/fotos/2026/12/feliz-ano-2027-video-voz.mp4" poster="/fotos/2026/12/feliz-ano-2027-video-voz.jpg" controls muted playsinline preload="none" width="720" height="1280" aria-label="Vídeo: patatas, frutas, verduras, setas, huevos y legumbres, los camiones de Ferjusanz y un árbol hecho con el género"></video>
    <div class="guia-portada-info"><strong>Feliz Año 2027</strong><span>Gracias por este año. Y ahora, a disfrutar. De parte de toda la familia Ferjusanz.</span><a class="enlace" href="/videos/feliz-ano-2027/">Ver la felicitación ${I.flecha}</a></div>
  </div>
  <script>(function(){var v=document.querySelector('.navidad-video');if(!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;var o=new IntersectionObserver(function(e){if(e[0].isIntersecting){o.disconnect();v.play().catch(function(){})}},{threshold:.5});o.observe(v)})()</script>
</section>
`;

// Uvas de Nochevieja en la portada: se quita sola en la primera publicación a partir del 1 de enero.
const uvas = () => new Date().toISOString().slice(0, 10) > '2026-12-31' ? '' : `
<section class="guia-portada" aria-label="Uvas para Nochevieja">
  <div class="envoltura guia-portada-in">
    <span class="guia-portada-foto"><img src="/fotos/2026/12/uvas-nochevieja-restaurante-hotel-cuantas-pedir.jpg" alt="Uva blanca en tarrina, en la mano" width="1200" height="1240"></span>
    <div class="guia-portada-info"><strong>Uvas para Nochevieja</strong><span>Uva blanca, en tarrina o en bolsa sin pepitas, para las campanadas de su restaurante, hotel o residencia. Cuente doce por persona y algunas de más.</span><a class="enlace" href="${wa(WHATSAPP[0].num, 'Hola, quería precio de las uvas para Nochevieja.')}" rel="nofollow">Pedir precio de las uvas ${I.flecha}</a> <a class="enlace" href="/blog/uvas-nochevieja-restaurante-hotel-cuantas-pedir/">Cuántas pedir ${I.flecha}</a> <a class="enlace" href="/videos/uvas-nochevieja/">Ver el vídeo ${I.flecha}</a></div>
  </div>
</section>
`;

function inicio(p) {
  const textoWA = 'Hola, quería el precio de hoy para mi negocio.';
  const atajos = `<p class="atajos"><a class="enlace" href="${wa(WHATSAPP[0].num, 'Hola, quería hacer un pedido.')}" rel="nofollow">Hacer un pedido ${I.flecha}</a><a class="enlace" href="${TARIFA}">Calcule su tarifa ${I.flecha}</a><a class="enlace" href="#pedir-precio">Pedir presupuesto ${I.flecha}</a></p>`;
  // Sin repetir las fotos de las tarjetas de productos y sectores de esta misma portada (Tito, 27/11/2026: «no repitas tanto las mismas fotos»).
  const mosaico = ['setas-de-ostra', 'niscalos', 'grosellas-rojas', 'tomate-asurcado', 'pitahaya-amarilla', ['/fotos/catalogo/09-tomate-raf.jpg', 'Tomate raf'], ['/fotos/catalogo/27-boletus.jpg', 'Boletus de temporada']];
  const cuerpo = `
<section class="heroe" style="--foto:url(/fotos/verduras-gourmet-hosteleria.jpg)">
  <div class="envoltura heroe-in">
    <p class="antetitulo">Mayorista hortofrutícola · Madrid</p>
    <h1><span class="h1-pre">Proveedor mayorista de</span> <span class="h1-main">patatas, frutas y verduras</span> <span class="h1-post">para hostelería y colectividades en Madrid y Segovia</span></h1>
    <p class="heroe-tambien">Y también <strong>huevos, setas, champiñones y legumbres</strong></p>
    <p class="entradilla">Abastecemos a restaurantes, hoteles, colegios, residencias y empresas de restauración colectiva con producto fresco seleccionado cada mañana. Tercera generación y ${ANIOS} de oficio.</p>
    <div class="heroe-acciones">
      <a class="btn btn-wa btn-grande" href="${wa(WHATSAPP[0].num, textoWA)}" rel="nofollow">${I.wa}<span>Pedir precio por WhatsApp</span></a>
      <a class="btn btn-transparente" href="${TARIFA}"><span>Calcule su tarifa</span>${I.flecha}</a>
    </div>
    <ul class="heroe-sellos"><li>Reparto refrigerado diario</li><li>Todo en un solo pedido</li><li>Trato directo con la familia</li></ul>
  </div>
</section>
${uvas()}${felicitacion()}
<section class="cifras" aria-label="Ferjusanz en cifras">
  <div class="envoltura cifras-in">
    <div><strong>+60</strong><span>años en el sector</span></div>
    <div><strong>3.ª</strong><span>generación de la familia</span></div>
    <div><strong>+200</strong><span>productos frescos</span></div>
    <div><strong>1</strong><span>solo pedido para todo</span></div>
  </div>
</section>

${bloqueOfertas()}

${(a => `<section class="guia-portada" aria-label="Última guía">
  <a class="envoltura guia-portada-in" href="${a.path}">
    <span class="guia-portada-foto">${a.ogImage ? `<img src="${a.ogImage}" alt="" width="600" height="375" fetchpriority="low">` : ''}</span>
    <span class="guia-portada-info"><span class="meta">Guía nueva · <time datetime="${a.date}">${fecha(a.date)}</time></span><strong>${esc(tituloCorto(a.h1 || a.title))}</strong>${a.description ? `<span>${esc(a.description)}</span>` : ''}<em>Leer la guía ${I.flecha}</em></span>
  </a>
</section>`)(guias[0])}

<section class="bloque">
  <div class="envoltura">
    <div class="bloque-cabeza"><div><p class="antetitulo">Confianza asegurada</p><h2>Un proveedor en el que su cocina puede confiar</h2></div><a class="enlace" href="${TARIFA}">Calcule su tarifa ${I.flecha}</a></div>
    <ul class="ventajas">
      <li>${I.hoja}<strong>Calidad homogénea, pedido tras pedido</strong><span>Trabajamos con agricultores de confianza y seleccionamos caja a caja a primera hora.</span></li>
      <li>${I.camion}<strong>Reparto puntual con cadena de frío</strong><span>Flota propia de camiones y furgonetas refrigerados. Entregamos a la hora que marca su servicio.</span></li>
      <li>${I.reloj}<strong>Precio de mercado, cada día</strong><span>Tarifa según la lonja del día y el volumen de su consumo.</span></li>
      <li>${I.familia}<strong>Un interlocutor directo</strong><span>Pedidos, cambios e incidencias se resuelven con la familia, por WhatsApp o teléfono.</span></li>
    </ul>
  </div>
</section>

<section class="bloque bloque-crema" id="catalogo">
  <div class="envoltura">
    <div class="bloque-cabeza"><div><p class="antetitulo">Catálogo</p><h2>Catálogo profesional de patatas, frutas, verduras, huevos, setas, champiñones y legumbres</h2></div><a class="enlace" href="/productos/">Ver catálogo completo ${I.flecha}</a></div>
    <div class="productos">${FAMILIAS.slice(0, 8).map(tarjetaFamilia).join('\n')}</div>
  </div>
</section>

<section class="bloque">
  <div class="envoltura">
    <div class="bloque-cabeza"><div><p class="antetitulo">Producto real</p><h2>Género de esta semana en Ferjusanz</h2></div><a class="enlace" href="/novedades/">Ver más fotos ${I.flecha}</a></div>
    <div class="mosaico">${mosaico.map((n, i) => `<a href="/novedades/" class="mosaico-${i}"><img src="${Array.isArray(n) ? n[0] : `/fotos/${n}.jpg`}" alt="${esc(Array.isArray(n) ? n[1] : FOTO[n])} en el almacén de Ferjusanz" loading="lazy" width="600" height="600"></a>`).join('')}</div>
  </div>
</section>

<section class="bloque bloque-crema">
  <div class="envoltura">
    <div class="bloque-cabeza"><div><p class="antetitulo">Sectores</p><h2>Soluciones para cada tipo de cliente profesional</h2></div></div>
    <div class="sectores">${SECTORES.map(s => `<a class="sector" href="${s.ruta}"><span class="sector-foto"><img src="${s.foto}" alt="" loading="lazy" width="600" height="400"></span><strong>${s.nombre}</strong><span>${s.texto}</span><em>Ver cómo trabajamos ${I.flecha}</em></a>`).join('')}</div>
  </div>
</section>

<section class="bloque historia">
  <div class="envoltura historia-in">
    <div class="historia-fotos">
      <img src="${F}2019/10/proveedores-distribucion_crs2.jpg" alt="Camión de reparto de Ferjusanz" loading="lazy" width="621" height="465">
      <img src="/fotos/tomate-de-temporada.jpg" alt="Caja de tomate de temporada en el almacén de Ferjusanz" loading="lazy" width="619" height="1100">
    </div>
    <div>
      <p class="antetitulo">Nuestra historia</p>
      <h2>Tres generaciones alegrando la mesa de Madrid</h2>
      <p>Empezamos con las patatas y las cebollas hace ${ANIOS}. El abuelo, luego el padre y hoy el hijo: la misma familia, el mismo trato y la misma manera de elegir el género.</p>
      <p>Trabajamos con agricultores de confianza y escogemos el género a primera hora; de ahí sale en nuestros camiones refrigerados hacia su cocina.</p>
      <blockquote class="firma">«Elegimos cada caja como si fuéramos a sentarnos a la mesa de su restaurante.»</blockquote>
      <a class="enlace" href="/empresa-de-venta-y-distribucion-de-fruta-y-verdura/">Quiénes somos ${I.flecha}</a>
    </div>
  </div>
</section>

<section class="bloque bloque-crema" id="zonas">
  <div class="envoltura zonas-in">
    <div><p class="antetitulo">Zonas de reparto</p><h2>Reparto de fruta y verdura en Madrid y Segovia</h2><p class="entradilla">Rutas diarias propias. ¿No ve su localidad? Llámenos y le decimos si pasamos cerca. <a href="/zonas-de-reparto/">Ver las zonas</a>.</p>${atajos}</div>
    <ul class="zonas">${ZONAS.map(([z, l]) => `<li><strong>${z}</strong><span>${l}</span></li>`).join('')}</ul>
  </div>
</section>

<section class="bloque bloque-granate">
  <div class="envoltura">
    <div class="bloque-cabeza centrada"><div><p class="antetitulo">Cómo trabajamos</p><h2>De nuestro almacén a su cocina en una mañana</h2></div></div>
    <ol class="pasos pasos-4">
      <li><span>1</span><strong>Hace su pedido</strong><p>Por WhatsApp o teléfono, hasta la tarde anterior. También pedidos fijos por días de la semana.</p></li>
      <li><span>2</span><strong>Compramos de madrugada</strong><p>Elegimos el género cada día, con el ojo de tres generaciones.</p></li>
      <li><span>3</span><strong>Peso real</strong><p>Pesamos cada producto y lo anotamos en su albarán. Paga lo que recibe.</p></li>
      <li><span>4</span><strong>Se lo llevamos</strong><p>En nuestros camiones y furgonetas refrigerados, siempre el mismo repartidor en su ruta.</p></li>
    </ol>
    <div class="centro"><a class="btn btn-wa btn-grande" href="${wa(WHATSAPP[0].num, textoWA)}" rel="nofollow">${I.wa}<span>Empezar por WhatsApp</span></a></div>
  </div>
</section>

<section class="bloque bloque-crema" id="guias">
  <div class="envoltura">
    <div class="bloque-cabeza"><div><h2>Guías para cocinas profesionales</h2></div><a class="enlace" href="/blog/">Ver todas las guías ${I.flecha}</a></div>
    <div class="carrusel" aria-roledescription="carrusel" aria-label="Últimos artículos">
      <ul class="carrusel-pista">${guias.slice(1, 9).map(a => `<li><a class="ventana" href="${a.path}"><span class="ventana-foto">${a.ogImage ? `<img src="${a.ogImage}" alt="" loading="lazy" width="600" height="375">` : ''}</span><span class="ventana-info"><em>${esc(temaDe(a).nombre)}</em><strong>${esc(tituloCorto(a.h1 || a.title))}</strong></span></a></li>`).join('')}</ul>
      <div class="carrusel-flechas"><button type="button" data-dir="-1" aria-label="Artículo anterior" class="atras">${I.flecha}</button><button type="button" data-dir="1" aria-label="Artículo siguiente">${I.flecha}</button></div>
    </div>
    <ul class="temas">${TEMAS.map(t => `<li><a href="/blog/#${t.id}">${t.nombre}</a></li>`).join('')}</ul>
  </div>
</section>
<script>(()=>{const c=document.querySelector('.carrusel'),p=c.querySelector('.carrusel-pista');let parado=matchMedia('(prefers-reduced-motion: reduce)').matches;
const paso=d=>{const w=p.firstElementChild.offsetWidth+16,fin=p.scrollLeft+p.clientWidth>=p.scrollWidth-4;p.scrollTo({left:d>0&&fin?0:p.scrollLeft+d*w,behavior:'smooth'})};
c.querySelectorAll('button').forEach(b=>b.onclick=()=>{parado=true;paso(+b.dataset.dir)});
['pointerdown','focusin','mouseenter'].forEach(e=>c.addEventListener(e,()=>parado=true));
setInterval(()=>{if(!parado&&!document.hidden)paso(1)},4500)})();</script>

${bandaTarifa()}
${bandaResena()}

<section class="bloque">
  <div class="envoltura preguntas-in">
    <div><p class="antetitulo">Preguntas frecuentes</p><h2>Lo que nos preguntan antes del primer pedido</h2><p class="entradilla">¿Tiene otra duda? Escríbanos y le contestamos personalmente.</p>
      <div class="recientes"><p class="antetitulo">Noticias recientes</p><ul>${ultimasNovedades.slice(0, 3).map(n => `<li><a href="/novedades/"><time datetime="${n.fecha}">${fecha(n.fecha)}</time><strong>${esc(n.titulo)}</strong></a></li>`).join('')}</ul><a class="enlace" href="/novedades/">Ver todas las novedades ${I.flecha}</a></div>
      ${atajos}</div>
    <div class="preguntas">${PREGUNTAS.map(([q, r]) => `<details><summary>${q}</summary><p>${r}</p></details>`).join('')}</div>
  </div>
</section>`;
  return plantilla({
    ruta: '/', precarga: '/fotos/verduras-gourmet-hosteleria.jpg',
    titulo: 'Proveedor y mayorista de fruta y verdura en Madrid | Ferjusanz',
    descripcion: `Patatas, frutas, verduras, huevos, setas y legumbres al por mayor para restaurantes, hoteles, colegios y residencias de Madrid y Segovia. Pida precio.`,
    cuerpo,
    datos: [NEGOCIO, { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Ferjusanz', url: DOMINIO + '/' },
      { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: PREGUNTAS.map(([q, r]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: r } })) }],
  });
}

// Ofertas de la semana. En la web pública, sin precio (Tito 2/12/2026: «hay clientes que pueden verlos»);
// con precio, IVA y fechas solo en la página privada /ofertas/<clave>/ (worker.js, clave en el KV).
// Más vendidos en Golden (180 días hasta el 2/12/2026, por número de clientes; sin los de las ofertas ni los de verano). En la web, con el precio tapado.
// shortcut: lista fija; si cambian mucho las ventas, volver a sacarla de golden_lineas.
const MAS_VENDIDOS = ['Patata agria', 'Tomate Rambo', 'Zanahoria', 'Pimiento rojo', 'Pimiento verde', 'Puerro', 'Ajos', 'Ajo pelado', 'Pepino', 'Cebolla morada',
  'Piña', 'Pimiento italiano', 'Ensalada gourmet', 'Manzana golden', 'Repollo', 'Tomate en rama', 'Plátano', 'Champiñón', 'Tomate cherry', 'Patata pelada bastón',
  'Aguacate', 'Pera conferencia', 'Fresón', 'Tomate rosa', 'Espárragos trigueros', 'Tomate RAF', 'Lima', 'Tomate azul', 'Patata pelada brava', 'Patata pelada panadera', 'Kiwi'];

function bloqueOfertas(conPrecio = false) {
  if (!OFERTAS || !OFERTAS.items.length) return '';
  if (!conPrecio) {
    // Sin precio de verdad en el código: «•,••» borroso (Tito 2/12/2026: «que el precio salga tapado… únete para ver»).
    const fila = (n, oferta) => `<li><strong>${esc(n)}</strong>${oferta ? '<em>Oferta</em>' : ''}<span class="tapado" aria-hidden="true">•,•• €</span></li>`;
    const nombres = new Set(OFERTAS.items.map(([n]) => n.toLowerCase()));
    const lista = [...OFERTAS.items.map(([n]) => fila(n, true)), ...MAS_VENDIDOS.filter(n => !nombres.has(n.toLowerCase())).map(n => fila(n, false))];
    return `<section class="bloque" id="ofertas">
  <div class="envoltura">
    <div class="bloque-cabeza"><div><h2>Ofertas de la semana</h2><p>Del ${diaMes(OFERTAS.desde)} al ${diaMes(OFERTAS.hasta)} · y los más pedidos por nuestros clientes</p></div></div>
    <div class="precios"><details class="precios-mas"><summary>Descubra más productos (${lista.length}) ${I.flecha}</summary></details>
    <ul class="ofertas precios-lista">${lista.join('')}</ul></div>
    <p class="ofertas-caja">Por caja entera · consultar formato</p>
    <p class="ofertas-tarifa"><a class="btn btn-grande btn-unase" href="${LISTA}">⭐ <span>Únase para ver los precios</span></a></p>
    <p class="ofertas-tarifa"><a class="btn btn-borde" href="${TARIFA}"><span>¿Y lo que usted compra? Calcule su tarifa</span>${I.flecha}</a></p>
  </div>
</section>`;
  }
  const btnWA = `<a class="btn btn-wa" href="${wa(WHATSAPP[0].num, 'Hola, quería pedir de las ofertas de esta semana.')}" rel="nofollow">${I.wa}<span>Pedir por WhatsApp</span></a>`;
  return `<section class="bloque" id="ofertas">
  <div class="envoltura">
    <div class="bloque-cabeza"><div><h2>Ofertas de la semana</h2><p>Del ${diaMes(OFERTAS.desde)} al ${diaMes(OFERTAS.hasta)} · ${esc(OFERTAS.nota).replace(/ /g, "\u00a0")}</p></div></div>
    <ul class="ofertas">${OFERTAS.items.map(([n, p, u]) => `<li><strong>${esc(n)}</strong><span>${p.toFixed(2).replace('.', ',')} €/${esc(u)}</span></li>`).join('')}</ul>
    ${OFERTAS.ejemplo ? `<p class="ofertas-iva">${esc(OFERTAS.ejemplo)}</p>` : ''}
    <p class="ofertas-caja">Precios por caja entera · consultar formato</p>
    <p class="ofertas-tarifa">${btnWA}</p>
  </div>
</section>`;
}

// «Ved lo que os ahorráis» (Tito, 31/12/2026): página privada de cada cliente, /ahorro/<clave>/. No va en public/ ni en el mapa del sitio;
// la sirve worker.js y los precios los pide la propia página con su clave. De «vosotros», como habla Tito. Pasa por revisar-texto.cjs al construir.
function ahorro() {
  const foto = (f, t) => `<figure><img src="/fotos/2026/11/${f}.jpg" alt="${t}" loading="lazy" width="400" height="400"><figcaption>${t}</figcaption></figure>`;
  const cuerpo = `<style>${fs.readFileSync(path.join(DIR, 'ahorro.css'), 'utf8')}</style>
<section class="bloque ah-hero"><div class="envoltura ah-hero-in"><div>
  <p id="ah-para" class="ah-para" hidden></p>
  <h1>Ved lo que os ahorráis</h1>
  <blockquote><p>«Que os ahorráis os lo digo yo, pero también lo podéis ver vosotros mismos aquí. Y en calidad vais a ganar seguro.»</p><cite>Fernando Sanz, Ferjusanz</cite></blockquote>
  <p class="entradilla">Haced la prueba. Subid una factura o un albarán de vuestro proveedor de ahora y en unos segundos veréis, producto por producto, lo que pagáis, lo que os costaría con nosotros y la diferencia.</p>
  <div class="acciones"><a class="btn btn-wa" href="#subir"><span>Comparar mi factura</span></a><a class="btn btn-borde" href="#lista"><span>Ver mis precios</span></a></div>
</div><img src="/fotos/2026/11/novedad-2026-11-26-listo-para-cargar.jpg" alt="Pedidos de fruta y verdura listos para cargar en el almacén de Ferjusanz" width="800" height="800"></div></section>
<section class="bloque" id="subir"><div class="envoltura lectura">
  <h2>Vuestra factura</h2>
  <p data-tipo="hosteleria" hidden>La referencia es la lista de precios que os hemos preparado para vuestro negocio. Comparadla con lo que gastáis de verdad en cocina, que es la forma más clara de decidir.</p>
  <p data-tipo="colectivos" hidden>La referencia es la lista de precios que os hemos preparado para vuestro centro. Comparadla con lo que gasta de verdad el comedor, que es la forma más clara de decidir.</p>
  <p data-tipo="otra" hidden>La referencia es la lista de precios que os hemos preparado. Comparadla con lo que pagáis de verdad ahora, que es la forma más clara de decidir.</p>
  <div class="ah-subir">
    <label class="btn btn-wa"><input type="file" accept="image/*" capture="environment" disabled><span>Hacer una foto</span></label>
    <label class="btn btn-borde"><input type="file" accept="image/*,application/pdf,.pdf,.xls,.xlsx,.ods,.csv,.heic,.heif" multiple disabled><span>Elegir archivos</span></label>
  </div>
  <p id="ah-estado" class="ah-estado" role="status" aria-live="polite">Vale una foto, un JPG, un PDF o un Excel. También varias a la vez.</p>
  <noscript><p>Para comparar hace falta un navegador con JavaScript. También podéis mandarnos la factura por WhatsApp al 609 567 354.</p></noscript>
  <p class="ah-nota">La lee un programa automático de inteligencia artificial y el archivo no se guarda. Sí guardamos los productos y precios leídos, para prepararos la propuesta. Si queréis, tapad vuestros datos antes. <a href="/politica-de-privacidad/">Privacidad</a>.</p>
</div></section>
<section class="bloque" id="resultado" hidden><div class="envoltura lectura"><h2>Vuestro resultado</h2><div id="ah-resultado"></div></div></section>
<section class="bloque"><div class="envoltura ah-dos"><div>
  <h2>En calidad también ganáis</h2>
  <p>Pagar menos no sirve si luego hay que tirar género. Lo tenemos claro. Por eso seleccionamos cada producto pensando en que somos nosotros los que nos sentamos a la mesa de ese comedor o de ese restaurante a disfrutar del menú.</p>
  <p>Trabajamos con agricultores de confianza y el resto lo elegimos cada madrugada, uno a uno. Somos una familia de Madrid, ya en la tercera generación, con más de 60 años en el sector. Se nota al abrir la caja.</p>
</div><div class="ah-fotos">${foto('novedad-2026-11-17-tomate-raf-v2', 'Tomate RAF')}${foto('novedad-2026-11-21-patata-en-saco', 'Patata en saco')}${foto('novedad-2026-11-17-aguacate-hass-v2', 'Aguacate Hass')}${foto('huevos-ferjusanz', 'Huevos')}</div></div></section>
<section class="bloque"><div class="envoltura">
  <h2>Cómo trabajamos</h2>
  <div class="ah-pasos">
    <div>${foto('novedad-2026-11-26-pimiento-rojo-grande-v2', 'Pimiento rojo')}<h3>Pedís la tarde anterior</h3><p>Por WhatsApp o por teléfono. Os contesta una persona.</p></div>
    <div>${foto('novedad-2026-11-15-nuestras-furgonetas-listas-a-primera-hor', 'Nuestras furgonetas')}<h3>Lo preparamos de madrugada</h3><p>Género fresco, con el formato y el calibre que uséis en cocina.</p></div>
    <div>${foto('novedad-2026-11-26-nuestro-camion-refrigerado', 'Nuestro camión refrigerado')}<h3>Os lo llevamos en frío</h3><p>Reparto propio de lunes a sábado, en Madrid y Segovia.</p></div>
  </div>
  <div class="ah-fijos"><p data-sin-minimo hidden><strong>Sin pedido mínimo</strong> Pedid lo que necesitéis, aunque sea poco.</p><p><strong>Pagáis lo que recibís</strong> Cada albarán lleva el peso real, el precio y el IVA.</p><p><strong>Un solo proveedor</strong> Patatas, frutas, verduras, huevos, setas, champiñones y legumbres.</p></div>
</div></section>
<section class="bloque" id="lista"><div class="envoltura lectura">
  <h2>Vuestra lista de precios</h2>
  <p id="ah-fecha"></p>
  <input id="ah-buscar" type="search" placeholder="Buscar un producto" aria-label="Buscar un producto en la lista">
  <ul class="ofertas" id="ah-lista"></ul>
</div></section>
<section class="bloque" id="pedir-precio"><div class="envoltura lectura">
  <h2>Hablamos cuando queráis</h2>
  <p>Fernando Sanz, 609 567 354. Sin compromiso: preguntad lo que sea o haced un pedido de prueba.</p>
  <div class="acciones apiladas"><a class="btn btn-wa" href="${wa('34609567354', 'Hola Fernando, he visto la lista de precios y quería hablar contigo.')}" rel="nofollow">${I.wa}<span>Escribir a Fernando</span></a><a class="btn btn-borde" href="tel:+34609567354">${I.tel}<span>Llamar al 609 567 354</span></a><a class="btn btn-borde" href="/"><span>Conocer Ferjusanz: nuestra web</span>${I.flecha}</a><a class="btn btn-borde" href="/productos/"><span>Todos los productos, con fotos</span>${I.flecha}</a></div>
</div></section>`;
  const mal = require('./revisar-texto.cjs').revisar(cuerpo.replace(/<style>[\s\S]*?<\/style>/, ''));
  if (mal.length) throw new Error('/ahorro/: ' + mal.join(' · '));
  return plantilla({ ruta: '/ahorro/', titulo: 'Ved lo que os ahorráis | Ferjusanz', descripcion: 'Vuestra lista de precios y una comparación con lo que pagáis ahora, producto por producto.', cuerpo })
    .replace(/<link rel="canonical"[^>]*>\n?/, '').replace(/<meta property="og:url"[^>]*>\n?/, '')
    .replace(/<section class="pedir"[\s\S]*?<\/section>\n/, '').replace(/<script>document\.querySelector\('\.tarifa'\)[\s\S]*?<\/script>/, () => `<script>${['ahorro-calculo.js', 'ahorro-pagina.js'].map(f => fs.readFileSync(path.join(DIR, f), 'utf8')).join('\n')}</script>`);
}

// Página privada con precios: no va en public/ (no es una ruta), ni en el mapa del sitio; la sirve worker.js solo con la clave.
function ofertasPrivada() {
  return plantilla({ ruta: '/ofertas/', titulo: 'Ofertas de la semana | Ferjusanz', descripcion: 'Ofertas de la semana de Ferjusanz.', cuerpo: bloqueOfertas(true) || `<section class="bloque"><div class="envoltura lectura"><h1>Esta semana no hay ofertas</h1>${botonesWA('Hola, quería precio de las ofertas de esta semana.')}</div></section>` })
    .replace(/<link rel="canonical"[^>]*>\n?/, '').replace(/<meta property="og:url"[^>]*>\n?/, '');
}

function catalogo(p) {
  const m = miga('/productos/', 'Productos');
  const cuerpo = `${cabeceraPagina(m, p.h1, 'Más de 200 productos frescos cada día. Los precios cambian con el mercado: aquí tiene las ofertas de la semana y cómo pedir el de hoy por WhatsApp.')}
${bloqueOfertas()}
<section class="bloque"><div class="envoltura">
  <div class="productos">${FAMILIAS.map(tarjetaFamilia).join('\n')}</div>
  <div class="familias">${FAMILIAS.map(f => `<div class="familia"><h2>${f.nombre}</h2><ul class="chips">${f.lista.map(x => `<li>${x}</li>`).join('')}</ul>${f.ruta ? `<a class="enlace" href="${f.ruta}">Ver ${f.nombre.toLowerCase()} ${I.flecha}</a>` : ''}</div>`).join('')}</div>
</div></section>
<section class="bloque"><div class="envoltura lectura"><div class="texto">${p.html}</div>
  <p class="ofertas-tarifa"><a class="btn btn-wa" href="${TARIFA}"><span>Calcule su tarifa</span>${I.flecha}</a></p></div></section>
${galeria('/productos/')}`;
  return plantilla({ ruta: '/productos/', titulo: p.title, descripcion: p.description, cuerpo,
    datos: [m.datos, { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: FAMILIAS.filter(f => f.ruta).map((f, i) => ({ '@type': 'ListItem', position: i + 1, name: f.nombre, url: DOMINIO + f.ruta })) }, ...faqDe(p.html)] });
}

// Página de una familia de productos: foto + variedades + pedir precio, y debajo el texto de siempre.
function paginaFamilia(p, f, textoHtml) {
  const m = miga(p.path, f.nombre, ['/productos/', 'Productos']);
  const { h1, resto } = partirH1(limpiar(textoHtml));
  const cuerpo = `<section class="ficha"><div class="envoltura ficha-in">
  <div class="ficha-foto">${f.foto ? `<img src="${f.foto}" alt="${esc(f.nombre)} al por mayor en Madrid" width="800" height="600" fetchpriority="high">` : `<span class="sin-foto grande">${I.huevo}${I.huevo}${I.huevo}</span>`}</div>
  <div class="ficha-info">
    ${m.html}
    <h1>${esc(h1 || f.nombre)}</h1>
    <p class="entradilla">${f.lema} Precio según el mercado de cada día.</p>
    <h2 class="pequeno">Lo que solemos tener</h2>
    <ul class="chips">${f.lista.map(x => `<li>${x}</li>`).join('')}</ul>
    ${botonesWA(`Hola, quería precio de ${f.nombre.toLowerCase()} para mi negocio.`, 'apiladas')}
    <ul class="garantias"><li>${I.camion} Reparto en camión refrigerado</li><li>${I.hoja} Proveedores y agricultores de confianza</li><li>${I.reloj} ${HORARIO}</li></ul>
  </div>
</div></section>
${f.id === 'patatas' ? bloquePeladas() : ''}
<section class="bloque"><div class="envoltura"><article class="texto">${resto}</article></div></section>
${galeria(p.path, (f.foto || '') + resto)}
${bandaLista()}
${bandaTarifa()}
${bandaConfianza()}
${bandaResena()}
${enlacesSectores()}
${relacionados(p.path)}`;
  return plantilla({ ruta: p.path, titulo: p.title, descripcion: p.description, imagen: f.foto, cuerpo, datos: [m.datos] });
}

function relacionados(ruta) {
  const todas = FAMILIAS.filter(f => f.ruta && f.ruta !== ruta);
  const giro = [...ruta].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % todas.length; // cada página, otras 4 (Tito: «no repitas tanto las mismas fotos»)
  const otras = [...todas.slice(giro), ...todas.slice(0, giro)].slice(0, 4);
  return `<section class="bloque bloque-crema"><div class="envoltura">
  <div class="bloque-cabeza"><div><h2>También le llevamos</h2></div><a class="enlace" href="/productos/">Todo el catálogo ${I.flecha}</a></div>
  <div class="productos">${otras.map(tarjetaFamilia).join('')}</div>
</div></section>`;
}

// Páginas de servicio y de sector (textos de siempre con el diseño nuevo).
function paginaTexto(p, opciones = {}) {
  const { h1, resto } = partirH1(limpiar(p.html));
  const foto = opciones.foto || p.foto || primeraFoto(resto);
  const sinFotoRepetida = foto ? resto.replace(new RegExp(`<p>\\s*<img src="${foto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>\\s*</p>|<img src="${foto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>`), '') : resto;
  const titulo = h1 || tituloCorto(p.title);
  const m = miga(p.path, opciones.miga || titulo, opciones.padre);
  const cuerpo = `${cabeceraPagina(m, titulo, opciones.entradilla || '', foto, p.fotoAlt)}
<section class="bloque"><div class="envoltura columnas-texto">
  <article class="texto">${opciones.antes || ''}${sinFotoRepetida}</article>
  <aside class="lateral">
    <div class="lateral-caja">
      <p class="antetitulo">Precio del día</p>
      <strong>Solicite precio por WhatsApp</strong>
      ${botonesWA(`Hola, quería información: ${titulo}.`, 'apiladas')}
      <ul class="garantias"><li>${I.familia} 3.ª generación, ${ANIOS}</li><li>${I.camion} Reparto diario en Madrid y Segovia</li><li>${I.reloj} ${HORARIO}</li></ul>
    </div>
  </aside>
</div></section>
${galeria(p.path, (foto || '') + sinFotoRepetida)}
${opciones.despues || ''}
${bandaLista()}
${bandaTarifa()}
${bandaConfianza()}
${bandaResena()}
${articulosPara(p.path)}
${enlacesSectores(p.path)}
${relacionados(p.path)}`;
  return plantilla({ ruta: p.path, titulo: p.title, descripcion: p.description, imagen: foto, cuerpo, datos: [m.datos, ...(opciones.datos || []), ...faqDe(p.html)] });
}

function blog(p) {
  const m = miga('/blog/', 'Guías');
  const cuerpo = `${cabeceraPagina(m, 'Guías de fruta y verdura para cocinas profesionales', 'Para restaurantes, hoteles, colegios y residencias: normas de menús, temporada, cuánto pedir y cómo conservar el género. Escrito desde dentro del oficio.')}
<section class="bloque"><div class="envoltura">
  <ul class="temas">${TEMAS.map(t => `<li><a href="#${t.id}">${t.nombre}</a></li>`).join('')}</ul>
  <div class="bloque-cabeza"><div><h2>Lo último</h2></div></div>
  <div class="articulos">${articulos.slice(0, 3).map(tarjetaArticulo).join('')}</div>
</div></section>
${TEMAS.map(t => { const l = articulos.filter(a => temaDe(a) === t && !articulos.slice(0, 3).includes(a)); return l.length ? `<section class="bloque bloque-tema" id="${t.id}"><div class="envoltura">
  <div class="bloque-cabeza"><div><h2>${t.nombre}</h2></div></div>
  <div class="articulos">${l.map(tarjetaArticulo).join('\n')}</div>
</div></section>` : ''; }).join('\n')}`;
  return plantilla({ ruta: '/blog/', titulo: 'Guías de fruta y verdura para cocinas profesionales | Ferjusanz', descripcion: 'Guías para cocinas profesionales de Madrid: menús escolares y de residencias, temporada, cuánto pedir y cómo conservar la fruta y la verdura.', cuerpo, datos: [m.datos] });
}

function articulo(p) {
  const titulo = tituloCorto(p.h1 || p.title);
  const m = miga(p.path, titulo, ['/blog/', 'Guías']);
  const mismos = guias.filter(a => a.path !== p.path && temaDe(a) === temaDe(p));
  const giro = [...p.path].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % Math.max(1, mismos.length);
  const otros = [...mismos.slice(giro), ...mismos.slice(0, giro), ...guias.filter(a => temaDe(a) !== temaDe(p) && a.path !== p.path)].slice(0, 3);
  const cuerpo = `<article class="bloque"><div class="envoltura lectura">
  ${m.html}
  <h1>${esc(titulo)}</h1>
  <p class="meta"><time datetime="${(p.date || '').slice(0, 10)}">${fecha(p.date)}</time> · Ferjusanz</p>
  ${p.ogImage ? `<img class="destacada" src="${p.ogImage}" alt="${esc(titulo)}" width="1200" height="750" fetchpriority="high">` : ''}
  <div class="texto">${limpiar(p.html)}</div>
  <aside class="nota"><strong>¿Tiene un restaurante, un hotel, un colegio o una residencia?</strong><p>Le llevamos la fruta, la verdura, las patatas, los huevos, las setas, los champiñones y las legumbres cada día. Solicite su tarifa.</p>${botonesWA('Hola, he leído vuestro blog y quería información de precios.')}<p><a class="btn btn-borde" href="${TARIFA}"><span>Calcule su tarifa</span>${I.flecha}</a></p></aside>
</div></article>
${galeria(p.path, (p.ogImage || '') + p.html)}
${bandaTarifa()}
${bandaConfianza()}
${bandaResena()}
<section class="bloque"><div class="envoltura"><div class="bloque-cabeza"><div><h2>Más artículos</h2></div><a class="enlace" href="/blog/#${temaDe(p).id}">Más de ${temaDe(p).nombre.toLowerCase()} ${I.flecha}</a></div><div class="articulos">${otros.map(tarjetaArticulo).join('')}</div></div></section>`;
  return plantilla({ ruta: p.path, titulo: p.title, descripcion: p.description, imagen: p.ogImage, tipo: 'article', cuerpo, datos: [m.datos, {
    '@context': 'https://schema.org', '@type': 'BlogPosting', headline: titulo, datePublished: p.date, dateModified: p.modified || p.date,
    image: p.ogImage ? DOMINIO + p.ogImage : undefined, mainEntityOfPage: DOMINIO + p.path, description: p.description,
    author: { '@type': 'Organization', name: 'Ferjusanz' }, publisher: { '@id': DOMINIO + '/#empresa' } }, ...faqDe(p.html)] });
}

// Artículos de preguntas (<h3>¿…?</h3><p>…</p>): datos FAQPage para Google y los asistentes de IA (Tito, 26/11/2026).
function faqDe(html) {
  const qs = [...String(html).matchAll(/<h3>(¿[^<]+\?)<\/h3>\s*<p>([\s\S]*?)<\/p>/g)]
    .map(([, q, r]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: r.replace(/<[^>]+>/g, '') } }));
  return qs.length >= 3 ? [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: qs }] : [];
}

function contacto(p) {
  const m = miga('/contacto/', 'Contacto');
  const cuerpo = `${cabeceraPagina(m, 'Contacto: solicite precio de patatas, frutas, verduras, huevos, setas, champiñones y legumbres', 'La forma más rápida es WhatsApp: le pasamos el precio del mercado de ese día.')}
<section class="bloque"><div class="envoltura contacto-in">
  <div class="contacto-caja"><h2>WhatsApp</h2>${botonesWA('Hola, quería información de precios para mi negocio.', 'apiladas')}</div>
  <div class="contacto-caja"><h2>Teléfono y correo</h2><p><a class="grande" href="tel:+34917632186">${TEL}</a></p><p><a href="mailto:${EMAIL}">${EMAIL}</a></p></div>
  <div class="contacto-caja"><h2>Dónde estamos</h2><p>${DIRECCION}</p><p>${HORARIO}</p><p><strong>Zona de reparto</strong>: ${ZONAS.map(([z, l]) => `${z} (${l})`).join('; ')}.</p><p><a class="enlace" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Calle Carare 2, 28033 Madrid')}" rel="nofollow">Cómo llegar ${I.flecha}</a></p></div>
</div>
<div class="envoltura"><form id="formulario" class="formulario" method="post" action="/enviar-contacto">
  <p class="ofertas-tarifa"><a class="btn btn-borde" href="${TARIFA}"><span>¿Quiere saber cuánto le saldría su pedido? Calcule su tarifa</span>${I.flecha}</a></p>
  <h2>O déjenos un mensaje</h2>
  <p>Le contestamos en horario de trabajo. Ponga un teléfono o un correo para poder responderle.</p>
  <p class="aviso-form ok" hidden data-si="enviado">✔ Mensaje enviado. Le contestamos lo antes posible.</p>
  <p class="aviso-form mal" hidden data-si="error">No se ha podido enviar. Revise los datos (nombre, un teléfono o correo y el mensaje) o escríbanos por WhatsApp.</p>
  <label>Nombre *<input name="nombre" required maxlength="80" autocomplete="name"></label>
  <label>Negocio<input name="negocio" maxlength="120" autocomplete="organization"></label>
  <label>Teléfono<input name="telefono" type="tel" maxlength="20" autocomplete="tel" inputmode="tel"></label>
  <label>Correo<input name="email" type="email" maxlength="120" autocomplete="email"></label>
  <label class="trampa" aria-hidden="true">No rellenar<input name="web" tabindex="-1" autocomplete="off"></label>
  <label>Mensaje *<textarea name="mensaje" required minlength="3" maxlength="2000" rows="5" placeholder="Qué productos necesita, cada cuánto y dónde"></textarea></label>
  <p class="nota">Usamos estos datos solo para contestarle. Más información en la <a href="/politica-de-privacidad/">política de privacidad</a>.</p>
  <button class="btn btn-wa" type="submit">Enviar mensaje</button>
</form>
<script>(function(){var q=location.search;document.querySelectorAll('[data-si]').forEach(function(e){if(q.indexOf(e.dataset.si+'=')>-1)e.hidden=false})})()</script></div></section>`;
  return plantilla({ ruta: '/contacto/', titulo: p.title, descripcion: p.description, cuerpo, datos: [m.datos, NEGOCIO] });
}

function empresa(p) {
  const antes = `<p class="entradilla">Somos ${EMPRESA}: una empresa familiar que va ya por la tercera generación, con ${ANIOS} vendiendo y repartiendo patatas, frutas, verduras, huevos, setas, champiñones y legumbres en Madrid y Segovia.</p>
<h2>De padres a hijos</h2>
<p>Lo que empezó con patatas y cebollas es hoy un catálogo de más de 200 productos frescos. Ha cambiado el tamaño, pero no la forma de trabajar: elegir el género uno mismo, cumplir con la hora de entrega y coger el teléfono cuando un cliente llama.</p>
<h2>Del campo a su cocina</h2>
<p>Trabajamos con agricultores y productores con los que llevamos años, y el resto lo elegimos nosotros mismos entre proveedores de confianza. Así sabemos de dónde viene cada caja.</p>
<h2>Como si nos sentáramos a su mesa</h2>
<p>Seleccionamos nuestros productos con mucho cuidado, pieza a pieza. Cuando elegimos el género pensamos en que somos nosotros los que nos vamos a sentar a la mesa de su restaurante a disfrutar del menú. Por eso vamos de la mano con nuestros clientes.</p>`;
  return paginaTexto(p, { antes, entradilla: 'Tercera generación de mayoristas. Más de seis décadas alegrando la mesa de Madrid.', miga: 'Quiénes somos', foto: F + '2019/10/proveedores-distribucion_crs2.jpg' });
}

// Buscador: índice de productos, cortes y páginas dentro de la propia página (no hace falta servidor).
function paginaBuscar() {
  const ix = [
    ...CORTES.map(([n, d]) => ['Patata pelada ' + n.toLowerCase(), d + '. Precio a consultar.', PELADA]),
    ...FAMILIAS.flatMap(f => f.lista.map(x => [x, f.nombre, f.ruta || '/productos/'])),
    ...[...paginas, ...NUEVAS].filter(p => p.title && !/^\/(aviso|politica)/.test(p.path)).map(p => [(p.h1 || p.title).replace(/\s*[|-]\s*Ferjusanz.*$/, ""), p.description || '', p.path]),
    ...MENU.map(([h, t]) => [t, 'Menú de la web', h]),
  ];
  const cuerpo = `<section class="bloque"><div class="envoltura lectura buscador">
  <h1>Buscar</h1>
  <form action="/buscar/" method="get" role="search"><input id="bq" type="search" name="q" placeholder="Ej.: patata panadera, aguacate, colegios" aria-label="Buscar" autofocus enterkeyhint="search"></form>
  <p id="bn" class="meta" aria-live="polite"></p>
  <ul id="br" class="resultados"></ul>
  <p>¿No lo encuentra? <a href="${wa(WHATSAPP[0].num, 'Hola, buscaba un producto que no veo en la web.')}" rel="nofollow">Pregúntenos por WhatsApp</a>: si no lo tenemos, se lo buscamos.</p>
</div></section>
<script>(()=>{const IX=${JSON.stringify(ix).replace(/</g, '\\u003c')};
const n=s=>s.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase();const e=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const q=document.getElementById('bq'),r=document.getElementById('br'),b=document.getElementById('bn');
function ir(){const t=n(q.value).split(/\\s+/).filter(Boolean);if(!t.length){r.innerHTML='';b.textContent='';return}
const h=IX.map(x=>{const a=n(x[0]),d=n(x[1]);if(!t.every(w=>a.includes(w)||d.includes(w)))return null;return[t.filter(w=>a.includes(w)).length,x]}).filter(Boolean).sort((x,y)=>y[0]-x[0]).slice(0,40);
b.textContent=h.length?h.length+' resultado'+(h.length>1?'s':''):'Sin resultados';
r.innerHTML=h.map(([,x])=>'<li><a href="'+x[2]+'"><strong>'+e(x[0])+'</strong><span>'+e(x[1])+'</span></a></li>').join('')}
q.value=new URLSearchParams(location.search).get('q')||'';q.addEventListener('input',ir);ir()})();</script>`;
  return plantilla({ ruta: '/buscar/', titulo: 'Buscar productos | Ferjusanz', descripcion: 'Busque entre nuestras patatas, frutas, verduras, huevos, setas y legumbres.', cuerpo });
}

function paginaNovedades() {
  const m = miga('/novedades/', 'Novedades');
  const cuerpo = `${cabeceraPagina(m, 'Novedades del almacén', 'Lo que entra de temporada, cómo viene el género y lo que preparamos para nuestros clientes.')}
<section class="bloque"><div class="envoltura"><div class="novedades">${ultimasNovedades.map(tarjetaNovedad).join('\n')}</div></div></section>`;
  return plantilla({ ruta: '/novedades/', titulo: 'Novedades del almacén | Ferjusanz', descripcion: 'Fotos y novedades de fruta, verdura y patatas de temporada desde el almacén de Ferjusanz en Madrid.', cuerpo, datos: [m.datos] });
}

// Vídeos con página propia (29/12/2026): Google solo enseña un vídeo en sus resultados si tiene una página dedicada, con sus datos (VideoObject) y en el mapa del sitio.
// «en»: páginas donde también sale, delante del <h2> indicado.
const VIDEOS = [{
  ruta: '/videos/patata-agria-para-freir/', archivo: '/fotos/2026/12/novedad-2026-12-29-video-patata-agria-para-freir', fecha: '2026-12-29T14:45:00+01:00', segundos: 15,
  titulo: 'Patata agria para freír: cómo es por dentro',
  descripcion: 'Vídeo de 15 segundos: pelamos y abrimos una patata agria para ver la carne, amarilla y sin manchas. Patata para freír, para hostelería en Madrid.',
  html: `<h2>Qué se ve en el vídeo</h2>
<ol><li>Miramos la patata por fuera.</li><li>La pelamos un poco y la cortamos por la mitad.</li><li>Enseñamos las dos mitades: carne amarilla y sin manchas.</li></ol>
<p>Comprobamos el género a diario.</p>
<h2>Por qué la agria es buena para freír</h2>
<p>Tiene mucho almidón y poca agua: se dora por fuera y queda seca por dentro. Sirve para bastón, gajo, bravas, paja y chips. Lo contamos con más detalle en la guía de <a href="/blog/patata-agria-usos-freir/">usos de la patata agria</a>. Qué fallos se ven al partirla, en la de <a href="/blog/patata-para-freir-por-dentro-hosteleria/">la patata para freír por dentro</a>.</p>
<h2>Patata agria para su negocio</h2>
<p>La servimos por sacos a bares, restaurantes y colectividades de Madrid y Segovia. Vea la página de <a href="/distribucion-y-venta-de-patatas-en-madrid/">mayorista de patatas</a> o, si no quiere pelar, la <a href="/productos/patata-pelada-para-hosteleria/">patata pelada y cortada</a>.</p>`,
  en: { '/blog/patata-para-freir-por-dentro-hosteleria/': '<h2>Qué tiene que verse al partir una patata de freír</h2>', '/blog/patata-agria-usos-freir/': '<h2>Cómo es la patata Agria</h2>', '/distribucion-y-venta-de-patatas-en-madrid/': '<h2>Patata pelada y cortada para hostelería</h2>' },
  nota: '¿Quiere precio de la patata agria?', mensaje: 'Hola, he visto el vídeo de la patata agria y quería precio.',
}, {
  ruta: '/videos/uvas-nochevieja/', archivo: '/fotos/2026/12/novedad-2026-12-31-video-uvas-nochevieja-voz', fecha: '2026-12-31T15:30:00+01:00', segundos: 21,
  titulo: 'Uvas de Nochevieja: ¿listos para las doce?',
  descripcion: 'Vídeo de 21 segundos: las uvas en tarrina y en bolsitas, la furgoneta de reparto y las doce campanadas.',
  html: `<h2>Qué se ve en el vídeo</h2>
<ol><li>La uva blanca en tarrina y las bolsitas de fiesta.</li><li>Nuestra furgoneta, de reparto en Segovia.</li><li>Las doce uvas, una por campanada, y la felicitación de la familia.</li></ol>
<p>Si organiza una cena de Nochevieja, en la guía de <a href="/blog/uvas-nochevieja-restaurante-hotel-cuantas-pedir/">cuántas uvas pedir</a> tiene la cuenta por persona. Para los sacos, vea <a href="/blog/como-guardar-sacos-de-patatas-restaurante/">cómo guardarlos en un restaurante</a>.</p>`,
  en: { '/blog/uvas-nochevieja-restaurante-hotel-cuantas-pedir/': '<h2>Uva con pepitas o sin pepitas</h2>' },
  nota: '¿Quiere precio de fruta o patatas?', mensaje: 'Hola, he visto el vídeo de Nochevieja y quería precios.',
}, {
  ruta: '/videos/feliz-ano-2027/', archivo: '/fotos/2026/12/feliz-ano-2027-video-voz', fecha: '2026-12-31T15:30:00+01:00', segundos: 55,
  titulo: 'Feliz Año 2027 de parte de la familia Ferjusanz',
  descripcion: 'Vídeo de 55 segundos para desear un feliz 2027: patatas, frutas, verduras, setas, huevos y legumbres, el reparto y un árbol hecho con el género.',
  html: `<p>Somos una empresa familiar de Madrid, tercera generación y más de 60 años de oficio. Gracias a los restaurantes, hoteles, colegios, residencias y fruterías que cuentan con nosotros.</p>
<p>El árbol del final está hecho con lo que repartimos: fruta, verdura, setas, patatas, huevos y legumbres. Es el mismo de nuestra <a href="${NAVIDAD}">felicitación de Navidad</a>.</p>`,
  en: {}, nota: '¿Empezamos el año juntos?', mensaje: 'Hola, quería precios para mi negocio.',
}];
const reproductor = (v, carga) => `<video class="video-vertical" src="${v.archivo}.mp4" poster="${v.archivo}.jpg" controls playsinline preload="${carga}" width="720" height="1280" aria-label="Vídeo: ${esc(v.titulo)}"></video>`;
function conVideo(ruta, html) {
  for (const v of VIDEOS) {
    const h2 = v.en[ruta];
    if (!h2) continue;
    if (!html.includes(h2)) throw new Error(`Vídeo: no encuentro «${h2}» en ${ruta}`);
    html = html.replace(h2, () => `<figure class="video-en-texto">${reproductor(v, 'none')}<figcaption><a href="${v.ruta}">${esc(v.titulo)}</a></figcaption></figure>\n${h2}`);
  }
  return html;
}
function paginaVideo(v) {
  const m = miga(v.ruta, v.titulo, ['/novedades/', 'Novedades']);
  const cuerpo = `<section class="bloque"><div class="envoltura lectura">${m.html}<h1>${esc(v.titulo)}</h1>
  ${reproductor(v, 'metadata')}
  <p class="meta"><time datetime="${v.fecha.slice(0, 10)}">${fecha(v.fecha)}</time> · Ferjusanz</p>
  <div class="texto"><p>${esc(v.descripcion)}</p>${v.html}</div>
  <aside class="nota"><strong>${v.nota}</strong>${botonesWA(v.mensaje)}</aside></div></section>`;
  return plantilla({ ruta: v.ruta, titulo: `${v.titulo} | Ferjusanz`, descripcion: v.descripcion, imagen: v.archivo + '.jpg', cuerpo, datos: [m.datos, {
    '@context': 'https://schema.org', '@type': 'VideoObject', name: v.titulo, description: v.descripcion, thumbnailUrl: [`${DOMINIO}${v.archivo}.jpg`],
    uploadDate: v.fecha, duration: `PT${v.segundos}S`, contentUrl: `${DOMINIO}${v.archivo}.mp4`, inLanguage: 'es', publisher: { '@id': DOMINIO + '/#empresa' } }] });
}
const videoMapa = ruta => VIDEOS.filter(v => v.ruta === ruta).map(v => `<video:video><video:thumbnail_loc>${DOMINIO}${v.archivo}.jpg</video:thumbnail_loc><video:title>${esc(v.titulo)}</video:title><video:description>${esc(v.descripcion)}</video:description><video:content_loc>${DOMINIO}${v.archivo}.mp4</video:content_loc><video:duration>${v.segundos}</video:duration><video:publication_date>${v.fecha}</video:publication_date></video:video>`).join('');

function paginaLegal(ruta, titulo, html) {
  const m = miga(ruta, titulo);
  const cuerpo = `<section class="bloque"><div class="envoltura lectura">${m.html}<h1>${titulo}</h1><div class="texto">${html}</div></div></section>`;
  return plantilla({ ruta, titulo: `${titulo} | Ferjusanz`, descripcion: `${titulo} de la web de ${EMPRESA}.`, cuerpo, datos: [m.datos] });
}

// Formulario «¿cuánto le saldría su pedido?» (16/11/2026): en la tarjeta y en /calcular-tarifa/ (Tito 26/11/2026). El Worker pone los productos (__PP_PRODUCTOS__).
const formTarifa = volver => `<form id="primer-pedido" class="formulario primer-pedido" method="post" action="/enviar-primer-pedido" enctype="multipart/form-data">
  ${volver === '/tarjeta/' ? '<h2>Imagine su primer pedido y le calculamos su tarifa</h2>' : ''}
  <p><strong>Esto nos sirve para calcular los precios que le haríamos.</strong> Destacamos por la <strong>relación calidad-precio</strong>.</p>
  <p>Marque en un minuto qué productos usa y, si quiere, cuánto a la semana. Cuando lo envíe, queda pendiente de mandarle <strong>su tarifa según lo que gasta</strong>, por WhatsApp o por correo. Sin compromiso y <strong>sin pedido mínimo</strong>. Si quiere, quedamos para conocernos y que pruebe el género.</p>
  <p class="aviso-form ok" hidden data-si="enviado">✔ Recibido, ¡gracias! Queda pendiente de enviarle su tarifa con lo que gasta: se la mandamos muy pronto por WhatsApp o por correo.</p>
  <p class="aviso-form mal" hidden data-si="error">No se ha podido enviar. Revise el nombre del negocio y el móvil, o escríbanos por WhatsApp.</p>
  <input type="hidden" name="p" value="__PP_CONTACTO__"><input type="hidden" name="volver" value="${volver}">
  <label>Nombre del negocio *<input name="negocio" required maxlength="100" autocomplete="organization"></label>
  <label>Su nombre<input name="persona" maxlength="80" autocomplete="name"></label>
  <label>Tipo de negocio<select name="tipo"><option value="restaurante">Restaurante u hotel</option><option value="bar">Bar o cafetería</option><option value="colegio">Colegio</option><option value="residencia">Residencia</option><option value="escuela_infantil">Escuela infantil</option><option value="catering">Catering</option><option value="otro">Otro (frutería, tienda…)</option></select></label>
  <label>Localidad<input name="localidad" maxlength="80" autocomplete="address-level2"></label>
  <label>Móvil *<input name="telefono" type="tel" required maxlength="20" autocomplete="tel" inputmode="tel" placeholder="600 000 000"></label>
  <label>Correo<input name="email" type="email" maxlength="120" autocomplete="email"></label>
  <fieldset class="pp-productos"><legend>¿Qué gasta a la semana?</legend>
  <p class="nota">Estos son los más habituales en hostelería. Marque lo que usa y, si quiere, cuánto a la semana (en la unidad de la derecha). Si usa otros, búsquelos debajo. Es orientativo.</p>
  __PP_PRODUCTOS__
  </fieldset>
  <fieldset class="pp-audio" id="pp-audio"><legend>¿Prefiere contárnoslo en un audio?</legend>
  <p class="nota">Grabe un audio con lo que suele pedir y lo escuchamos nosotros. ${volver === '/tarjeta/' ? `O mándelo por WhatsApp a Fernando: <a href="${wa('34609567354', PIDE_PRECIO)}" rel="nofollow">609 567 354</a>.` : ''}</p>
  <button type="button" id="pp-grabar" class="btn btn-borde" hidden>🎙️ Grabar audio</button>
  <span id="pp-estado" class="nota" aria-live="polite"></span>
  <audio id="pp-oir" controls hidden></audio>
  <label class="pp-subir">O elija un audio del móvil<input type="file" name="audio" accept="audio/*"></label>
  </fieldset>
  <label>Otros productos o cantidades<textarea name="otros" maxlength="800" rows="3" placeholder="Por ejemplo: 2 cajas de limones, patata pelada para freír…"></textarea></label>
  <fieldset class="pp-dias"><legend>¿Qué días le viene bien recibirlo?</legend>${['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'].map(d => `<label><input type="checkbox" name="dia" value="${d}"> ${d}</label>`).join('')}</fieldset>
  <label>¿Quedamos para conocernos?<select name="reunion"><option value="Sí, en su local">Sí, que vengan a mi local</option><option value="Sí, por teléfono">Sí, mejor por teléfono</option><option value="Sí, voy yo">Sí, prefiero ir yo</option><option value="Ahora no, solo la tarifa">Ahora no, solo quiero la tarifa</option></select></label>
  <label>Mejor día y hora para hablar<input name="cuando" maxlength="100" placeholder="Por ejemplo: martes por la mañana"></label>
  <label class="trampa" aria-hidden="true">No rellenar<input name="web" tabindex="-1" autocomplete="off"></label>
  <label class="pp-acepto"><input type="checkbox" name="acepto" value="1" required> Quiero recibir mi tarifa por WhatsApp o correo *</label>
  <p class="nota">Usamos estos datos solo para prepararle la tarifa y contactarle. Más información en la <a href="/politica-de-privacidad/">política de privacidad</a>.</p>
  <button class="btn btn-wa" type="submit">Calcular mi tarifa</button>
  </form>
  <script>(function(){var q=location.search;document.querySelectorAll('[data-si]').forEach(function(e){if(q.indexOf(e.dataset.si+'=')>-1)e.hidden=false});var b=document.getElementById('pp-buscar');if(b)b.addEventListener('input',function(){var t=b.value.toLowerCase();document.querySelectorAll('.pp-fila').forEach(function(f){f.hidden=t&&f.textContent.toLowerCase().indexOf(t)<0});document.querySelectorAll('.pp-familia').forEach(function(d){d.open=!!t&&!!d.querySelector('.pp-fila:not([hidden])')});var td=document.getElementById('pp-todos');if(td)td.open=!!t});document.querySelectorAll('.pp-fila input[type=text]').forEach(function(c){c.addEventListener('input',function(){if(c.value.trim())c.parentNode.querySelector('input[type=checkbox]').checked=true})});var g=document.getElementById('pp-grabar'),es=document.getElementById('pp-estado'),oir=document.getElementById('pp-oir'),fi=document.querySelector('.pp-audio input[type=file]');if(g&&window.MediaRecorder&&navigator.mediaDevices&&window.DataTransfer){g.hidden=false;var rec=null,tr=[];g.addEventListener('click',function(){if(rec){rec.stop();return}navigator.mediaDevices.getUserMedia({audio:true}).then(function(st){tr=[];rec=new MediaRecorder(st);rec.ondataavailable=function(e){if(e.data.size)tr.push(e.data)};rec.onstop=function(){st.getTracks().forEach(function(k){k.stop()});var ty=(rec.mimeType||'audio/webm').split(';')[0],b=new Blob(tr,{type:ty}),dt=new DataTransfer();dt.items.add(new File([b],'audio.'+(/mp4/.test(ty)?'m4a':/ogg/.test(ty)?'ogg':'webm'),{type:ty}));fi.files=dt.files;oir.src=URL.createObjectURL(b);oir.hidden=false;es.textContent='✔ Audio listo. Se enviará con el formulario.';g.textContent='🎙️ Grabar otra vez';rec=null};rec.start();g.textContent='⏹ Parar y guardar';es.textContent='🔴 Grabando…'}).catch(function(){es.textContent='No se pudo usar el micrófono. Elija un audio del móvil o escríbalo abajo.'})})}})()</script>`;

// Página propia para calcular la tarifa (Tito 26/11/2026: «que pruebe haciendo el pedido que haría y le decimos cómo son los precios»).
function calcularTarifa() {
  const m = miga(TARIFA, 'Calcule su tarifa');
  const cuerpo = `<section class="bloque"><div class="envoltura lectura">${m.html}
  <h1>¿Cuánto le saldría su pedido con Ferjusanz?</h1>
  <p class="entradilla">Marque lo que compra ahora a su proveedor, como si nos hiciera el pedido, y le decimos qué precios le haríamos. Sin compromiso y sin pedido mínimo.</p>
  ${formTarifa(TARIFA)}
  <p>¿Prefiere recibir solo las ofertas de cada semana? <a href="${LISTA}">Únase a la Lista de ofertas</a>.</p>
</div></section>`;
  return plantilla({ ruta: TARIFA, titulo: 'Calcule su tarifa de fruta y verdura | Ferjusanz', descripcion: 'Marque lo que compra ahora (fruta, verdura, patatas, huevos…) y le decimos qué precios le haríamos según lo que gasta. Sin compromiso.', cuerpo, datos: [m.datos, NEGOCIO] });
}

// Lista de ofertas Ferjusanz (Tito 2/12/2026): alta con «acepto» y, aparte, «Quisiera saber el precio de…». El Worker pone los productos
// (__PP_PRODUCTOS__, sin cantidades) y guarda con web_lista_ofertas; Tito aprueba cada alta en la app antes de mandar el enlace privado.
function listaOfertas() {
  const m = miga(LISTA, 'Ofertas de la semana');
  const cuerpo = `<section class="bloque"><div class="envoltura lectura">${m.html}
  <h1>Ofertas semanales de fruta y verdura para hostelería y colectividades</h1>
  <p class="entradilla">Únase a la Lista de ofertas Ferjusanz: cada semana le enviamos las ofertas con su precio. Es gratis y solo para profesionales: restaurantes, bares, hoteles, colegios, residencias, caterings y fruterías.</p>
  <form id="lista-ofertas" class="formulario primer-pedido" method="post" action="/enviar-lista-ofertas">
  <div class="aviso-form ok lo-ok" hidden data-si="enviado"><span>✔ Recibido, ¡gracias! Revisamos su alta y le mandamos las ofertas de la semana por correo o WhatsApp.</span>
  <a class="btn btn-wa" id="lo-wa" href="${wa(WHATSAPP[0].num, 'Hola, me acabo de apuntar en la web a la Lista de ofertas.')}" rel="nofollow">${I.wa}<span>Confírmelo por WhatsApp</span></a>
  <small>Es opcional: así nos llega también a nuestro WhatsApp.</small></div>
  <p class="aviso-form mal" hidden data-si="error">No se ha podido enviar. Revise el nombre del negocio y ponga un correo o un móvil, o escríbanos por WhatsApp.</p>
  <label>Nombre del negocio *<input name="negocio" required maxlength="100" autocomplete="organization"></label>
  <label>Su nombre<input name="persona" maxlength="80" autocomplete="name"></label>
  <label>Correo<input name="email" type="email" maxlength="120" autocomplete="email"></label>
  <label>O móvil para WhatsApp<input name="telefono" type="tel" maxlength="20" autocomplete="tel" inputmode="tel" placeholder="600 000 000"></label>
  <p class="nota">Ponga al menos uno de los dos.</p>
  <details class="pp-productos"><summary><strong>Quisiera saber el precio de…</strong> <small>(opcional)</small></summary>
  <p class="nota">Marque los productos que le interesan y le decimos su precio.</p>
  __PP_PRODUCTOS__
  <label>Otros<textarea name="otros" maxlength="500" rows="2" placeholder="Por ejemplo: patata pelada para freír"></textarea></label>
  </details>
  <label class="trampa" aria-hidden="true">No rellenar<input name="web" tabindex="-1" autocomplete="off"></label>
  <label class="pp-acepto"><input type="checkbox" name="acepto" value="1" required> Acepto recibir las ofertas de Ferjusanz por correo o WhatsApp *</label>
  <p class="nota">Puede darse de baja cuando quiera contestando «baja». Más información en la <a href="/politica-de-privacidad/">política de privacidad</a>.</p>
  <button class="btn btn-wa" type="submit">Unirme a la lista</button>
  </form>
  <h2>Preguntas frecuentes</h2>
  <h3>¿Qué recibo?</h3>
  <p>Un enlace con las ofertas de la semana: el producto, su precio, la unidad y hasta qué día vale. Los precios son sin IVA.</p>
  <h3>¿Quién puede apuntarse?</h3>
  <p>Restaurantes, bares, hoteles, colegios, residencias, caterings, fruterías y otros negocios con cocina. No vendemos a particulares.</p>
  <h3>¿Y el precio de lo que compro siempre?</h3>
  <p>Para eso está <a href="${TARIFA}">Calcule su tarifa</a>: marque lo que compra y le contestamos con su precio.</p>
  <script>(function(){var q=location.search;document.querySelectorAll('[data-si]').forEach(function(e){if(q.indexOf(e.dataset.si+'=')>-1)e.hidden=false});var f=document.getElementById('lista-ofertas');if(/[?&]enviado=/.test(q)){[].forEach.call(f.children,function(e){if(!e.matches('[data-si="enviado"]'))e.hidden=true});var n=(new URLSearchParams(q).get('n')||'').slice(0,60);if(n)document.getElementById('lo-wa').href='https://wa.me/${WHATSAPP[0].num}?text='+encodeURIComponent('Hola, soy de '+n+'. Me acabo de apuntar en la web a la Lista de ofertas.')}f.addEventListener('submit',function(e){if(!f.email.value.trim()&&!f.telefono.value.trim()){e.preventDefault();f.email.focus();alert('Ponga un correo o un móvil.')}});var b=document.getElementById('pp-buscar');if(b)b.addEventListener('input',function(){var t=b.value.toLowerCase();document.querySelectorAll('.pp-fila').forEach(function(r){r.hidden=t&&r.textContent.toLowerCase().indexOf(t)<0});document.querySelectorAll('.pp-familia').forEach(function(d){d.open=!!t&&!!d.querySelector('.pp-fila:not([hidden])')});var td=document.getElementById('pp-todos');if(td)td.open=!!t})})()</script>
</div></section>`;
  return plantilla({ ruta: LISTA, titulo: 'Ofertas de fruta y verdura para hostelería en Madrid | Ferjusanz', descripcion: 'Reciba cada semana las ofertas de fruta, verdura y patatas de Ferjusanz con su precio. Para restaurantes, bares, colegios y residencias de Madrid.', cuerpo, datos: [m.datos, NEGOCIO] });
}

// Tarjeta virtual (14/11/2026). Tito 23/11/2026: aquí (la abre el QR de la app) sí sale también su 609 567 354.: lo que Fernando manda por WhatsApp o enseña en QR a quien pregunta quiénes somos.
// Sin precios: el precio se lo pasa Fernando después por WhatsApp. La app la abre en /tarjeta (redirige aquí).
// Texto ya escrito al pinchar el WhatsApp de Tito desde la tarjeta (Tito, 6/12/2026).
// Fotos tipo folleto en la tarjeta (Tito, 6/12/2026: «que se vean productos, fotos, como si fuera un folleto»).
const GALERIA_TARJETA = [['/fotos/2026/11/novedad-2026-11-21-patata-en-saco.jpg', 'Patata en saco'], ['/fotos/2026/11/novedad-2026-11-17-patata-baston-grueso-v3.jpg', 'Patata pelada y cortada'], ['/fotos/2026/11/huevos-ferjusanz.jpg', 'Huevos'],
  ['/fotos/2026/11/novedad-2026-11-17-naranja-zumo-v2.jpg', 'Naranja de zumo'], ['/fotos/2026/11/novedad-2026-11-17-naranja-mesa-v2.jpg', 'Naranja de mesa'], ['/fotos/2026/11/novedad-2026-11-24-limon-v3.jpg', 'Limón'],
  ['/fotos/2026/11/novedad-2026-11-17-tomate-raf-v2.jpg', 'Tomate RAF'], ['/fotos/2026/11/novedad-2026-11-17-aguacate-hass-v2.jpg', 'Aguacate Hass'], ['/fotos/2026/11/novedad-2026-11-17-cebolla-morada-v2.jpg', 'Cebolla morada'],
  ['/fotos/2026/11/novedad-2026-11-21-boletus.jpg', 'Boletus'], ['/fotos/2026/11/novedad-2026-11-17-champinon-grande-v2.jpg', 'Champiñón'], ['/fotos/2026/11/novedad-2026-11-17-fresas-v2.jpg', 'Fresas'],
  ['/fotos/2026/11/novedad-2026-11-21-tomate-cherry-de-colores.jpg', 'Cherry de colores'], ['/fotos/2026/11/novedad-2026-11-26-pimiento-rojo-grande-v2.jpg', 'Pimiento rojo'], ['/fotos/2026/11/novedad-2026-11-21-alubia-blanca-y-alubia-pinta.jpg', 'Legumbres']];
const PIDE_PRECIO = 'Hola Fernando, quiero que me mandes precio de los siguientes productos: ';
function tarjeta() {
  const m = miga('/tarjeta/', 'Tarjeta');
  const vcf = ['BEGIN:VCARD', 'VERSION:3.0', 'FN:Fernando Sanz · Ferjusanz', 'ORG:' + EMPRESA, 'TEL;TYPE=CELL:+34609100690', 'TEL;TYPE=CELL:+34609567354', 'TEL;TYPE=WORK:+34917632186',
    'EMAIL:' + EMAIL, 'ADR;TYPE=WORK:;;C/ Carare, 2;Madrid;;28033;España', 'URL:' + DOMINIO + '/', 'END:VCARD'].join('\r\n');
  const fer = WHATSAPP.find(w => w.nombre === 'Fernando');
  // Tarjeta de visita virtual arriba (Tito, 25/11/2026: «nada de papel… que se pueda enviar… enlace directo a la web»).
  const cuerpo = `<section class="bloque"><div class="envoltura lectura">${m.html}
  <figure class="tarjeta-virtual" style="margin:0 0 16px"><img src="/fotos/2026/12/tarjeta-visita.jpg" alt="Tarjeta de visita de Ferjusanz: pedidos y WhatsApp 609 100 690, Fernando Sanz 609 567 354, www.ferjusanz-frutas-verduras.es" width="1100" height="740" style="width:100%;height:auto;border-radius:14px;box-shadow:0 8px 30px rgb(0 0 0/.35)"></figure>
  <a class="btn btn-wa" style="font-size:1.2em;min-height:64px;width:100%" href="${wa('34609567354', PIDE_PRECIO)}" rel="nofollow">${I.wa}<span>Pedir precio por WhatsApp <small>(Fernando, 609 567 354)</small></span></a>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0 0">
    <a class="btn btn-borde" style="min-height:58px" href="#primer-pedido">📝 <span>Lo que gasto<br><small>formulario rápido</small></span></a>
    <a class="btn btn-borde" style="min-height:58px" href="#solo-audio">🎙️ <span>Solo un audio<br><small>sin formulario</small></span></a>
    <button type="button" class="btn btn-borde" style="min-height:58px" id="enviar-tarjeta">📤 <span>Enviárselo<br><small>a su jefe o a otro</small></span></button>
    <a class="btn btn-borde" style="min-height:58px" href="#productos-foto">🥬 <span>Ver productos<br><small>con fotos</small></span></a>
  </div>
  <p class="nota" style="margin:8px 0 0;text-align:center">Pedidos: WhatsApp <a href="${wa(fer.num, 'Hola, quería hacer un pedido: ')}" rel="nofollow">${fer.ver}</a> · Oficina <a href="tel:+34917632186">${TEL}</a> · <a href="${DOMINIO}/">la web</a></p>
  <div class="cifras" style="margin:24px 0 12px;border-radius:14px;padding:0 18px" aria-label="Ferjusanz en cifras"><div class="cifras-in">
    <div><strong>+60</strong><span>años en el sector</span></div>
    <div><strong>3.ª</strong><span>generación de la familia</span></div>
    <div><strong>+200</strong><span>productos frescos</span></div>
    <div><strong>6</strong><span>días de reparto a la semana, sin pedido mínimo</span></div>
  </div></div>
  <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:0 0 20px">${[['novedad-2026-11-15-nuestras-furgonetas-listas-a-primera-hor', 'Nuestras furgonetas'], ['novedad-2026-11-26-nuestro-camion-refrigerado', 'Camión refrigerado'], ['novedad-2026-11-26-listo-para-cargar', 'Pedidos listos para cargar']].map(([f, t]) => `<figure style="margin:0"><img src="/fotos/2026/11/${f}.jpg" alt="${t}" loading="lazy" width="400" height="400" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px"><figcaption style="font-size:.8em;text-align:center;margin-top:4px;opacity:.85">${t}</figcaption></figure>`).join('')}</div>
  <h2 id="productos-foto" style="margin:8px 0 4px">Más de 200 productos</h2>
  <p style="margin:0 0 10px">Patatas, frutas, verduras, huevos, setas, champiñones y legumbres. Algunos de ellos:</p>
  <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:0 0 8px">${GALERIA_TARJETA.map(([f, t]) => `<figure style="margin:0"><img src="${f}" alt="${t}" loading="lazy" width="400" height="400" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px"><figcaption style="font-size:.8em;text-align:center;margin-top:4px;line-height:1.2">${t}</figcaption></figure>`).join('')}</div>
  <p style="margin:0 0 20px"><a class="btn btn-borde" href="/productos/">🥬 <span>Ver los más de 200 productos</span></a></p>
  <script>(function(){var b=document.getElementById('enviar-tarjeta');if(!b)return;var u=location.origin+'/tarjeta/',t='Te paso Ferjusanz, proveedor de patatas, frutas, verduras, huevos, setas y legumbres para hostelería y colectividades. Aquí se ven sus productos, se pide precio por WhatsApp o se manda lo que gastamos: ';b.addEventListener('click',function(){if(navigator.share){navigator.share({title:'Ferjusanz',text:t,url:u}).catch(function(){});}else{location.href='https://wa.me/?text='+encodeURIComponent(t+u);}});})();</script>
  <h1>Ferjusanz: patatas, frutas, verduras, huevos, setas, champiñones y legumbres para su negocio</h1>
  <p class="entradilla">${EMPRESA}: empresa familiar, tercera generación, ${ANIOS} sirviendo a restaurantes, bares, hoteles, colegios, residencias y fruterías de Madrid y Segovia.</p>
  <form id="solo-audio" class="formulario" method="post" action="/enviar-solo-audio" enctype="multipart/form-data" style="margin:0 0 28px">
  <h2>🎙️ ¿Prefiere mandarnos solo un audio?</h2>
  <p>Cuéntenos en un audio lo que suele pedir, su nombre y su negocio. <strong>No hace falta rellenar nada más.</strong></p>
  <p class="aviso-form ok" hidden data-si="audio-enviado">✔ Audio recibido, ¡gracias! Lo escuchamos y le contestamos muy pronto.</p>
  <p class="aviso-form mal" hidden data-si="audio-error">No se ha podido enviar el audio. Pruebe otra vez o mándelo por WhatsApp al 609 567 354.</p>
  <input type="hidden" name="p" value="__PP_CONTACTO__">
  <button type="button" id="sa-grabar" class="btn btn-wa" style="width:100%;min-height:60px;font-size:1.1em" hidden>🎙️ Grabar audio</button>
  <span id="sa-estado" class="nota" aria-live="polite"></span>
  <audio id="sa-oir" controls hidden style="width:100%"></audio>
  <label class="pp-subir">O elija un audio del móvil<input id="sa-archivo" type="file" name="audio" accept="audio/*"></label>
  <label>Su móvil (opcional, para contestarle)<input name="telefono" type="tel" maxlength="20" autocomplete="tel" inputmode="tel" placeholder="600 000 000"></label>
  <label class="trampa" aria-hidden="true">No rellenar<input name="web" tabindex="-1" autocomplete="off"></label>
  <p class="nota">Usamos el audio y el móvil solo para contestarle. Más información en la <a href="/politica-de-privacidad/">política de privacidad</a>.</p>
  <button class="btn btn-wa" type="submit" id="sa-enviar" style="width:100%;min-height:56px">📤 Enviar solo el audio</button>
  </form>
  <script>(function(){var g=document.getElementById('sa-grabar'),es=document.getElementById('sa-estado'),oir=document.getElementById('sa-oir'),fi=document.getElementById('sa-archivo'),fo=document.getElementById('solo-audio');
fo.addEventListener('submit',function(e){if(!fi.files||!fi.files.length){e.preventDefault();es.textContent='Primero grabe el audio (o elija uno del móvil).';}else{document.getElementById('sa-enviar').disabled=true;es.textContent='Enviando…';}});
fi.addEventListener('change',function(){if(fi.files.length){es.textContent='✔ Audio listo. Pulse «Enviar solo el audio».';}});
if(g&&window.MediaRecorder&&navigator.mediaDevices&&window.DataTransfer){g.hidden=false;var rec=null,tr=[];g.addEventListener('click',function(){if(rec){rec.stop();return}navigator.mediaDevices.getUserMedia({audio:true}).then(function(st){tr=[];rec=new MediaRecorder(st);rec.ondataavailable=function(e){if(e.data.size)tr.push(e.data)};rec.onstop=function(){st.getTracks().forEach(function(k){k.stop()});var ty=(rec.mimeType||'audio/webm').split(';')[0],b=new Blob(tr,{type:ty}),dt=new DataTransfer();dt.items.add(new File([b],'audio.'+(/mp4/.test(ty)?'m4a':/ogg/.test(ty)?'ogg':'webm'),{type:ty}));fi.files=dt.files;oir.src=URL.createObjectURL(b);oir.hidden=false;es.textContent='✔ Audio listo. Pulse «Enviar solo el audio».';g.textContent='🎙️ Grabar otra vez';rec=null};rec.start();g.textContent='⏹ Parar y guardar';es.textContent='🔴 Grabando… pulse otra vez para parar';}).catch(function(){es.textContent='No se pudo usar el micrófono. Elija un audio del móvil.'})})}})()</script>
  ${formTarifa('/tarjeta/')}
  <h2 class="pp-separa">Quiénes somos y cómo trabajamos</h2>
  <div class="acciones apiladas"><a class="btn btn-wa" href="${wa(fer.num, 'Hola Fernando, he visto la tarjeta de Ferjusanz y quería información de: ')}" rel="nofollow">${I.wa}<span>Escribir a Fernando por WhatsApp <small>(${fer.ver})</small></span></a>
    <a class="btn btn-wa" href="${wa('34609567354', 'Hola, he visto la tarjeta de Ferjusanz y quería información de: ')}" rel="nofollow">${I.wa}<span>O a Fernando hijo <small>(609 567 354)</small></span></a>
  <a class="btn btn-borde" href="tel:+34917632186">${I.tel}<span>Llamar a la oficina: ${TEL}</span></a>
  <a class="btn btn-borde" href="data:text/vcard;charset=utf-8,${encodeURIComponent(vcf)}" download="Ferjusanz.vcf"><span>📇 Guardar el contacto en el móvil</span></a></div>
  <div class="texto">
  <h2>¿De dónde sale el género?</h2>
  <p>Trabajamos con <strong>agricultores de confianza</strong> con los que llevamos años; el resto lo elegimos nosotros mismos cada mañana entre <strong>proveedores de confianza</strong>. Preparamos los pedidos de madrugada y los llevamos en camiones y furgonetas refrigerados.</p>
  <h2>¿Qué servimos?</h2>
  <p>Más de 200 productos frescos: ${FAMILIAS.map(f => f.ruta ? `<a href="${f.ruta}">${f.nombre.toLowerCase()}</a>` : f.nombre.toLowerCase()).join(', ')}. También patata, cebolla y ajo pelados. Si no ve un producto, se lo buscamos.</p>
  <h2>¿Cuándo y cómo se hace el pedido?</h2>
  <ul><li>Por <strong>WhatsApp</strong> o por <strong>teléfono</strong>, cualquier día: le confirmamos el día de entrega.</li><li><strong>Repartimos de lunes a sábado.</strong> Sin pedido mínimo.</li><li>Oficina: ${HORARIO.toLowerCase()}.</li></ul>
  <h2>¿Dónde repartimos?</h2>
  <ul>${ZONAS.map(([z, l]) => `<li><strong>${z}</strong>: ${l}.</li>`).join('')}</ul>
  <h2>¿Y el precio?</h2>
  <p>Cambia con el mercado de cada día, por eso no lo publicamos. <a href="#primer-pedido"><strong>Rellene arriba lo que suele pedir</strong></a> y le calculamos su tarifa, o díganos por WhatsApp qué productos le interesan. Sin compromiso.</p>
  ${socioSuper9()}
  <h2>Nuestros datos</h2>
  <p>${EMPRESA} · NIF ${NIF}<br>${DIRECCION}<br>Oficina: <a href="tel:+34917632186">${TEL}</a> · <a href="mailto:${EMAIL}">${EMAIL}</a><br>WhatsApp: ${WHATSAPP.map(w => `<a href="${wa(w.num, 'Hola')}" rel="nofollow">${w.ver}${w.nombre ? ` (${w.nombre})` : ''}</a>`).join(' · ')}</p>
  </div>
</div></section>`;
  return plantilla({ ruta: '/tarjeta/', titulo: 'Quiénes somos y cómo hacer el pedido | Ferjusanz', descripcion: 'Ferjusanz: mayorista de patatas, frutas, verduras, huevos, setas, champiñones y legumbres en Madrid. De dónde sale el género, cuándo pedir y cómo pedir precio por WhatsApp.', cuerpo, datos: [m.datos, NEGOCIO] });
}

// Socio recomendado (18/11/2026, Tito): Super 9 Carnicerías (Carlos Zúñiga). Se recomiendan el uno al otro a sus clientes.
// Sin lista de precios de Super 9 todavía: cuando la pase, se añade aquí. Su WhatsApp: 680 27 20 28.
const SUPER9 = { num: '34680272028', ver: '680 27 20 28', insta: 'https://www.instagram.com/super9_carnicerias/', tiktok: 'https://www.tiktok.com/@super9carnicerias', tiendas: ['C/ Costa del Sol, 9', 'C/ Mantuano, 2', 'C/ López de Hoyos, 359'] };
const socioSuper9 = () => `<div class="socio" style="border:1px solid currentColor;padding:16px;margin:24px 0;display:flex;gap:14px;align-items:center;flex-wrap:wrap">
  <img src="/marca/super9.png" alt="Super 9 Carnicerías" width="96" height="96" loading="lazy" style="flex:none">
  <div style="flex:1;min-width:220px"><h2 style="margin-top:0">Socio recomendado: Super 9 Carnicerías</h2>
  <p>Para la carne, trabajamos de la mano con <strong>Super 9 Carnicerías</strong> (Carlos Zúñiga): más de 10 años sirviendo, mucha variedad de género y buena relación calidad-precio. 100 % recomendado. Tres tiendas: ${SUPER9.tiendas.join(' · ')}.</p>
  <p><a class="btn btn-wa" href="${wa(SUPER9.num, 'Hola Carlos, vengo de parte de Ferjusanz y quería información de la carne: ')}" rel="nofollow">${I.wa}<span>WhatsApp de Carlos (Super 9) <small>${SUPER9.ver}</small></span></a></p></div></div>`;
function super9() {
  const fer = WHATSAPP.find(w => w.nombre === 'Fernando');
  const qr = (txt, url) => `<p><a class="btn btn-borde" href="${url}" rel="nofollow"><span>${txt}</span>${I.flecha}</a></p>`;
  const cuerpo = `<section class="bloque"><div class="envoltura lectura">
  <h1>Ferjusanz y Super 9 Carnicerías: dos proveedores de confianza para su negocio</h1>
  <p class="entradilla">Nos recomendamos el uno al otro: patatas, frutas, verduras, huevos, setas, champiñones y legumbres de Ferjusanz y la carne de Super 9. Hable con cada uno directamente por WhatsApp.</p>
  <div style="display:flex;gap:14px;align-items:center;margin-top:24px"><img src="/marca/super9.png" alt="Super 9 Carnicerías" width="96" height="96"><h2 style="margin:0">Super 9 Carnicerías · Carlos Zúñiga</h2></div>
  <p>Más de 10 años sirviendo, empresa en crecimiento y muchísima variedad de género, con buena relación calidad-precio. <strong>100 % recomendado.</strong></p>
  <h3>Nuestras 3 ubicaciones</h3><ul>${SUPER9.tiendas.map(t => `<li>${t}</li>`).join('')}</ul>
  <div class="acciones apiladas"><a class="btn btn-wa" href="${wa(SUPER9.num, 'Hola Carlos, he visto la tarjeta de Super 9 y Ferjusanz y quería información de la carne: ')}" rel="nofollow">${I.wa}<span>WhatsApp de Carlos <small>(${SUPER9.ver})</small></span></a>
  <a class="btn btn-borde" href="${SUPER9.insta}" rel="nofollow"><span>Ver Super 9 en Instagram</span>${I.flecha}</a>
  <a class="btn btn-borde" href="${SUPER9.tiktok}" rel="nofollow"><span>Ver Super 9 en TikTok</span>${I.flecha}</a></div>
  <p class="nota">Lista de precios de Super 9: muy pronto. Mientras tanto, pídasela a Carlos por WhatsApp.</p>
  <div style="display:flex;gap:14px;align-items:center;margin-top:32px"><img src="/marca/logo.png" alt="Ferjusanz" style="width:170px;height:auto"></div>
  <h2>Ferjusanz · patatas, frutas, verduras, huevos, setas, champiñones y legumbres</h2>
  <p>Empresa familiar, tercera generación, ${ANIOS} sirviendo a hostelería y colectividades de Madrid y Segovia. Proveedores y agricultores de confianza, reparto de lunes a sábado y sin pedido mínimo.</p>
  <div class="acciones apiladas"><a class="btn btn-wa" href="${wa(fer.num, 'Hola Fernando, vengo de parte de Super 9 y quería información de: ')}" rel="nofollow">${I.wa}<span>WhatsApp de Fernando <small>(${fer.ver})</small></span></a></div>
  ${qr('Imagine su primer pedido y le calculamos su tarifa', TARIFA + '#primer-pedido')}
  ${qr('Ver las ofertas de la semana', '/')}
</div></section>`;
  return plantilla({ ruta: '/super9/', titulo: 'Ferjusanz y Super 9 Carnicerías | Proveedores recomendados', descripcion: 'Ferjusanz (patatas, frutas, verduras, huevos, setas, champiñones y legumbres) y Super 9 Carnicerías (carne): dos proveedores de confianza para hostelería en Madrid.', cuerpo, datos: [NEGOCIO] });
}

// ───────── Páginas nuevas (no estaban en la web antigua) ─────────
const NUEVAS = [
  { path: '/productos/huevos/', familia: 'huevos', title: 'Huevos al por mayor para hostelería en Madrid | Ferjusanz',
    description: 'Huevos de gallina y de codorniz al por mayor para restaurantes, colegios, residencias y fruterías de Madrid, por tamaños y categorías.',
    html: `<h1>Huevos al por mayor en Madrid</h1>
<p>Además de fruta, verdura y patatas, llevamos <strong>huevos frescos</strong> a restaurantes, bares, colegios, residencias y fruterías de Madrid. Así recibe todo en un solo pedido y un solo reparto.</p>
<h2>Huevos de gallina y de codorniz</h2>
<p>Trabajamos huevo de gallina para cocina diaria (tortillas, rebozados, repostería, desayunos) y huevo de codorniz para tapas, ensaladas y presentaciones.</p>
<h2>Por qué pedir los huevos con la fruta</h2>
<ul><li><strong>Un solo proveedor</strong>: menos llamadas, menos albaranes y una sola entrega.</li><li><strong>Reparto refrigerado</strong> en nuestros camiones y furgonetas.</li><li><strong>Precio de mayorista</strong>, según cantidad y frecuencia.</li></ul>
<p>Indíquenos cuántas docenas necesita a la semana y le pasamos precio.</p>` },
  { path: '/proveedor-de-frutas-y-verduras-para-hosteleria-madrid/', foto: '/fotos/catalogo/14-genero-gourmet-para-hosteleria.jpg', title: 'Proveedor de frutas y verduras para hostelería en Madrid | Ferjusanz',
    description: 'Fruta, verdura, patatas, huevos y setas al por mayor para restaurantes, bares y hoteles de Madrid y Segovia. Reparto refrigerado y sin pedido mínimo.',
    html: `<h1>Proveedor de frutas y verduras para hostelería en Madrid</h1>
<p>Un restaurante vive de su género. Por eso llevamos ${ANIOS} sirviendo a <strong>restaurantes, bares, hoteles y empresas de catering</strong> de Madrid con patatas, frutas, verduras, huevos, setas, champiñones y legumbres de agricultores de confianza, seleccionados cada mañana en el almacén.</p>
<h2>Todo lo que necesita una cocina, en un solo pedido</h2>
<p>Verdura y hortaliza de temporada para guarniciones, ensaladas y el menú del día. Patata para freír, cocer o asar, y <a href="/productos/patata-pelada-para-hosteleria/">patata pelada</a> en bastón, dados o panadera, lista para la freidora. La cebolla y el ajo también van pelados si lo prefiere, que en una cocina con prisas son horas ahorradas.</p>
<p>Para postres, zumos y desayunos, fruta de temporada y también tropical y exótica. Y si su carta lo pide, gama gourmet: tomates de variedad, setas de temporada, brotes y hierbas frescas. Completan el pedido los <a href="/productos/huevos/">huevos</a> de gallina y de codorniz.</p>
<h2>Cómo trabajamos con la hostelería</h2>
<p>Nos envía el pedido por WhatsApp o por teléfono, le confirmamos el precio del día y se lo llevamos en nuestros camiones y furgonetas refrigerados antes de su servicio. Si algo no le convence, nos lo dice a nosotros directamente, sin centralitas.</p>
<h2>Por qué Ferjusanz</h2>
<p>Somos la tercera generación de una familia de mayoristas, con proveedores y agricultores de confianza. Conocemos el producto. Y conocemos las prisas de una cocina.</p>` },
  { path: '/proveedor-de-frutas-y-verduras-para-hoteles-madrid/', foto: '/fotos/mango-y-papaya.jpg', title: 'Proveedor de frutas y verduras para hoteles en Madrid | Ferjusanz',
    description: 'Proveedor de frutas y verduras para hoteles y cafeterías de Madrid: desayunos, bufé, cocina y eventos. Reparto refrigerado y sin pedido mínimo.',
    html: `<h1>Proveedor de frutas y verduras para hoteles en Madrid</h1>
<p>En un hotel la fruta y la verdura están en todas partes: el bufé del desayuno, la carta del restaurante, el room service y los eventos. Ferjusanz abastece a <strong>hoteles de Madrid</strong> con producto fresco, de calidad homogénea y servido con la regularidad que pide una ocupación que cambia cada semana.</p>
<h2>Producto para cada servicio del hotel</h2>
<p>Para desayunos y bufé, fruta de temporada y tropical (piña, mango, papaya, kiwi, frutos rojos), naranja de zumo y fruta lista para cortar. Para la cocina y la carta, verdura y hortaliza de temporada, tomates de variedad, setas, brotes y hierbas frescas.</p>
<p>En eventos y banquetes preparamos volúmenes grandes con antelación, con calibres iguales para que la presentación quede bien. Y para ganar tiempo en cocina, <a href="/productos/patata-pelada-para-hosteleria/">patata pelada</a>, cebolla y ajo pelados y productos de <a href="/distribucion-y-venta-de-productos-de-cuarta-gama-madrid/">cuarta gama</a>. También <a href="/productos/huevos/">huevos</a> de gallina y de codorniz, por tamaños.</p>
<h2>Un servicio pensado para el hotel</h2>
<p>Ajustamos el pedido a la ocupación de cada semana y repartimos con camiones y furgonetas refrigerados los días que necesite. Su responsable de compras o su jefe de cocina hablan siempre con las mismas personas, por WhatsApp o por teléfono.</p>
<h2>Proveedor de frutas para cafeterías y desayunos</h2>
<p>Una cafetería gasta poca variedad pero cada mañana: naranja para el zumo, tomate para las tostadas, aguacate, plátano y alguna fruta para el bol o el yogur. Lo que más le importa es que la naranja tenga zumo y que el tomate de la tostada no salga harinoso. Por eso a la naranja de zumo le miramos el calibre y el peso en mano, y el tomate de untar lo elegimos maduro, aunque no sea el más vistoso.</p>
<p>El aguacate es lo que más se tira en una barra de desayunos si llega todo igual de hecho. Conviene pedirlo con madurez escalonada, una parte para usar ya y otra más firme para el final de la semana; lo explicamos en la guía de <a href="/blog/aguacate-para-restaurantes-madrid/">aguacate para restaurantes</a>. Para montar la carta de la mañana, en la guía de <a href="/blog/desayuno-saludable-cafeteria-hosteleria-madrid/">desayuno saludable en cafetería</a> repasamos qué fruta y verdura funciona en cada época.</p>
<p>Como no hay pedido mínimo, una cafetería pequeña puede pedir solo naranja y tomate un día y completar con fruta otro. Los pedidos se hacen hasta la tarde anterior.</p>
<h2>Distribuidor de verduras para hoteles: bufé, carta y eventos a la vez</h2>
<p>En un hotel la misma cocina sirve el desayuno, la carta y a veces un banquete el mismo día, y cada uno pide una verdura distinta. Al bufé le conviene producto que aguante expuesto, como pepino, tomate cherry o pimiento. La carta quiere verdura de temporada. El evento necesita cantidad y calibre igualado, y eso se avisa con días para tenerlo apartado en el almacén.</p>
<p>Un consejo que ahorra mermas: separe en el pedido lo del bufé y lo de cocina. Así lo que va a la sala llega en su punto para ese día y lo de cocina se puede pedir algo más firme para que dure.</p>
<h3>¿Servís a cafeterías pequeñas?</h3>
<p>Sí. No hay pedido mínimo y el pedido se hace hasta la tarde anterior, por WhatsApp o por teléfono.</p>
<h3>¿Podéis preparar fruta para un evento grande del hotel?</h3>
<p>Sí, avisando con antelación para reservar el género y que el calibre sea igual en toda la partida.</p>
<h3>¿En qué zonas repartís?</h3>
<p>En Madrid y Segovia, con camiones y furgonetas refrigerados.</p>
<h2>Tarifa según su consumo</h2>
<p>No publicamos precios porque cambian con el mercado. Indíquenos el volumen aproximado y la frecuencia y le enviamos una tarifa ajustada, sin compromiso.</p>` },
  { path: '/proveedor-de-frutas-y-verduras-para-colegios-madrid/', foto: '/fotos/2026/11/comedor-colegio.jpg', title: 'Proveedor de fruta y verdura para colegios en Madrid | Ferjusanz',
    description: 'Distribuidor y mayorista de fruta y verdura para colegios y comedores escolares de Madrid: calibres constantes, temporada y sin pedido mínimo.',
    html: `<h1>Proveedor de fruta y verdura para colegios en Madrid</h1>
<p>Un comedor escolar no puede esperar. Necesita lo mismo cada día: <strong>producto fresco, cantidades exactas y que llegue a su hora</strong>. Ferjusanz es distribuidor y mayorista de fruta y verdura para colegios en Madrid: servimos patatas, frutas, verduras, huevos, setas, champiñones y legumbres a colegios, escuelas infantiles y empresas que gestionan comedores escolares y otras colectividades.</p>
<h2>Pensado para el menú escolar</h2>
<p>La fruta de postre va en calibres pensados para niños: manzana, pera, plátano, mandarina, naranja y lo que esté de temporada. La verdura y la hortaliza, para cremas, purés, guisos y ensaladas, según la planificación del menú.</p>
<p>La patata, para cocer, guisar o freír, y también pelada si la cocina va justa de tiempo. En el mismo pedido entran las <a href="/distribucion-y-venta-de-legumbres-madrid/">legumbres</a> para los guisos y los <a href="/productos/huevos/">huevos</a> de gallina.</p>
<h2>Distribuidor de verduras para colegios: qué cambia frente a un restaurante</h2>
<p>Un restaurante pide según cómo vaya la sala. Un colegio pide según un menú que está escrito con semanas de antelación, y lo que necesita es que ese menú se cumpla. Por eso a un comedor escolar le servimos pensando en tres cosas: que la fruta llegue en el punto justo para el día que toca, que la verdura de las cremas venga en la cantidad del menú y que el calibre no cambie de una semana a otra.</p>
<p>La fruta del postre se pide más firme si se va a dar a final de semana y más hecha si se da al día siguiente. La verdura para cremas y purés no necesita ser la más bonita, pero sí estar sana y fresca, porque es la que más pesa en el menú de invierno. De cómo elegirla y guardarla hablamos en la guía de <a href="/blog/verdura-para-cremas-y-pures-comedor-colegio-residencia/">verdura para cremas y purés de comedor</a>.</p>
<h2>Constancia durante todo el curso</h2>
<p>Trabajamos con la planificación del menú mensual para tener el producto a tiempo y mantener calibres y calidad semana tras semana. Repartimos con vehículos refrigerados y nos adaptamos al calendario escolar: puentes, vacaciones y días sin comedor.</p>
<p>Los pedidos se pueden hacer hasta la tarde anterior y no hay pedido mínimo. Es útil cuando un día falla el número de comensales o hace falta reforzar una semana con excursiones o jornadas especiales.</p>
<h2>Producto de temporada</h2>
<p>La fruta y la verdura de temporada están en su mejor momento. Y salen más baratas. Cuando un producto sube o escasea, le proponemos otro para que el menú no se resienta. Qué entra cada mes lo tiene en la guía de <a href="/blog/fruta-temporada-diciembre-comedor-colegio-residencia/">fruta y verdura de diciembre para comedores</a> y en el <a href="/blog/calendario-frutas-verduras-temporada-mes-a-mes/">calendario de temporada</a>.</p>
<h2>Mayorista de frutas para colegios y colectividades</h2>
<p>Además de colegios, servimos a empresas de colectividades que llevan varios comedores a la vez. Ahí lo que pesa es que cada centro reciba lo suyo y que la calidad sea igual en todos. Si su empresa gestiona comedores escolares, residencias o comedores de empresa, también le servimos para <a href="/proveedor-de-frutas-y-verduras-para-residencias-madrid/">residencias</a>, y en la guía <a href="/blog/proveedor-fruta-colegios-residencias-madrid/">cómo elegir proveedor de fruta para colegios y residencias</a> tiene lo que conviene preguntar antes de empezar.</p>
<h2>Preguntas frecuentes de los comedores escolares</h2>
<h3>¿Son mayoristas o distribuidores de fruta para colegios?</h3><p>Las dos cosas. Vendemos la fruta por cajas, al por mayor, y la llevamos al comedor en nuestros vehículos refrigerados. El centro trata con una sola empresa para el pedido y para el reparto.</p>
<h3>¿Qué calibre de fruta piden los colegios?</h3><p>Sobre todo manzana golden y pera conferencia en cajas de calibre 24 o 26, que es el número de piezas que trae la caja. Son piezas más pequeñas y fáciles de comer. Para saber cuántas cajas pedir, divida los comensales del día entre las piezas de la caja y redondee hacia arriba: con 300 niños y calibre 24 salen 13 cajas. Lo explicamos en la guía de <a href="/blog/fruta-comedor-escolar-calibre-24-26/">fruta para comedor escolar en calibre 24-26</a>.</p>
<h3>¿Cómo se calcula la verdura al por mayor para un colegio?</h3><p>Se parte del menú, plato por plato: los gramos limpios de cada ración por el número de niños, y se suma lo que se pierde al pelar y limpiar. Después se redondea a cajas. Tiene la cuenta hecha paso a paso en <a href="/blog/kilos-verdura-100-menus-comedor/">cuántos kilos de verdura pedir para 100 menús</a>.</p>
<h3>¿Sirven a colegios fuera de Madrid capital?</h3><p>Sí, repartimos en Madrid y en Segovia. Díganos dónde está el centro y le confirmamos los días de reparto.</p>
<h3>¿Hay pedido mínimo para un colegio pequeño?</h3><p>No. Se sirve lo que el comedor necesite, sea una escuela infantil o un colegio con varios turnos.</p>
<h3>¿Hasta cuándo se puede hacer el pedido?</h3><p>Hasta la tarde anterior al reparto, por WhatsApp o por teléfono.</p>
<h3>¿Pueden traer la patata pelada?</h3><p>Sí. La servimos pelada y cortada en varios cortes, lista para la cocina. Mire la <a href="/productos/patata-pelada-para-hosteleria/">patata pelada</a>.</p>
<h2>Tarifa sin compromiso</h2>
<p>No publicamos precios porque cambian con el mercado. Díganos cuántos menús sirve al día y con qué frecuencia quiere el reparto, y le enviamos precio. Por WhatsApp al 609 100 690 o en <a href="/calcular-tarifa/">calcule su tarifa</a>.</p>` },
  { path: '/proveedor-de-frutas-y-verduras-para-residencias-madrid/', foto: '/fotos/catalogo/35-granada-mollar-de-elche-d-o-p.jpg', title: 'Proveedor de fruta y verdura para residencias en Madrid | Ferjusanz',
    description: 'Distribuidor y mayorista de fruta y verdura para residencias de mayores de Madrid: fruta en su punto, verdura para purés y sin pedido mínimo.',
    html: `<h1>Proveedor de fruta y verdura para residencias en Madrid</h1>
<p>En una residencia, comer bien es parte del cuidado. Ferjusanz es distribuidor y mayorista de fruta y verdura para <strong>residencias de mayores, centros de día y centros sociosanitarios</strong> de Madrid, con el género fresco que pide una cocina que funciona todos los días del año, fines de semana y festivos incluidos.</p>
<h2>Producto adaptado a la cocina de una residencia</h2>
<p>Fruta madura y de temporada, fácil de comer y de preparar: plátano, pera, manzana, melocotón, mandarina o kiwi. Para cremas, purés y dietas blandas, verdura como calabacín, calabaza, zanahoria, puerro, judía verde, acelga y espinaca.</p>
<p>La patata, la cebolla y el ajo pueden ir pelados, para que el personal de cocina gane tiempo. Y en el mismo pedido, <a href="/productos/huevos/">huevos</a> y <a href="/distribucion-y-venta-de-legumbres-madrid/">legumbres</a>.</p>
<h2>Distribuidor de verduras para residencias: lo que cambia frente a un colegio</h2>
<p>Un colegio cierra en vacaciones. Una residencia, no. El sábado, el domingo y el día de Navidad se come igual, así que el pedido del viernes tiene que dejar la cocina cubierta hasta el lunes. Por eso con las residencias miramos el calendario con más cuidado que con nadie: qué fruta aguanta el fin de semana sin pasarse y qué verdura conviene que entre el viernes y no el jueves.</p>
<p>La otra diferencia está en la textura. Muchos residentes comen triturado o blando, y para eso la verdura de las cremas no tiene que ser la más vistosa, pero sí estar sana y con su agua. Una calabaza o un calabacín que han perdido firmeza dan un puré aguado. De cómo elegirla y guardarla hablamos en la guía de <a href="/blog/verdura-para-cremas-y-pures-comedor-colegio-residencia/">verdura para cremas y purés</a>.</p>
<h2>Mayorista de frutas para residencias: fruta en su punto, no verde</h2>
<p>La fruta dura se queda en el plato. Para una residencia pedimos la pera y el plátano con la maduración pensada para el día que se van a servir, y en calibres que se puedan comer enteros sin esfuerzo. La manzana, la más tierna de la temporada. Si una semana la fruta que toca no está bien en el mercado, le proponemos otra de temporada antes de mandarle algo que no se va a comer.</p>
<p>En invierno entra bien la mandarina, que se pela sola, y el caqui maduro, que se come con cuchara. Qué hay cada mes lo tiene en la guía de <a href="/blog/fruta-temporada-diciembre-comedor-colegio-residencia/">fruta de temporada de diciembre para comedores</a>.</p>
<h2>La norma de menús de residencias</h2>
<p>El Real Decreto 950/2026, que entra en vigor el 6 de noviembre de 2027 y vale también para las residencias privadas, pide en pensión completa de dos a tres raciones de fruta al día y al menos tres de hortaliza, y que la mayor parte de la fruta sea fresca y de temporada. Lo que significa para la compra de la cocina lo contamos en <a href="/blog/fruta-verdura-residencias-mayores-real-decreto-menus/">fruta y verdura en residencias: la nueva norma de menús</a>.</p>
<h2>Regularidad y confianza</h2>
<p>Repartimos con camiones y furgonetas refrigerados. Mantenemos la calidad estable pedido tras pedido y, si hay una incidencia, se habla directamente con la familia Ferjusanz. Sin centralitas. Si su empresa lleva también comedores escolares, le servimos igual para <a href="/proveedor-de-frutas-y-verduras-para-colegios-madrid/">colegios</a>.</p>
<h2>Preguntas frecuentes de las residencias</h2>
<h3>¿Hay pedido mínimo para una residencia pequeña o un centro de día?</h3><p>No. Se sirve lo que la cocina necesite, tenga veinte plazas o doscientas.</p>
<h3>¿Hasta cuándo se puede hacer el pedido?</h3><p>Hasta la tarde anterior al reparto, por WhatsApp o por teléfono.</p>
<h3>¿Sirven a residencias fuera de Madrid capital?</h3><p>Sí, repartimos en Madrid y en Segovia. Díganos dónde está el centro y le confirmamos los días de reparto.</p>
<h3>¿Pueden traer la patata y la cebolla peladas?</h3><p>Sí. La patata la servimos pelada y cortada en varios cortes, lista para la cocina. Mire la <a href="/productos/patata-pelada-para-hosteleria/">patata pelada</a>.</p>
<h3>Vamos a abrir una residencia. ¿Por dónde empezamos?</h3><p>Lo tiene en la guía <a href="/blog/proveedor-fruta-verdura-residencia-nueva-madrid/">residencia nueva: cómo elegir proveedor de fruta y verdura</a>.</p>
<h2>Tarifa sin compromiso</h2>
<p>No publicamos precios porque cambian con el mercado. Díganos cuántas plazas tiene y cuánto consume, más o menos, y le enviamos precio. Por WhatsApp al 609 100 690 o en <a href="/calcular-tarifa/">calcule su tarifa</a>.</p>` },
  { path: '/proveedor-de-frutas-y-verduras-para-fruterias-madrid/', foto: '/fotos/catalogo/45-tomate-asurcado.jpg', title: 'Proveedor de fruta y verdura para fruterías en Madrid | Ferjusanz',
    description: 'Suministro de frutas y verduras para fruterías y tiendas de Madrid: género elegido cada mañana para el mostrador, por cajas y sin pedido mínimo.',
    html: `<h1>Proveedor de fruta y verdura para fruterías en Madrid</h1>
<p>Una frutería vende con los ojos. El cliente mira el mostrador antes de mirar el precio, y una caja con piezas tocadas hace que no se lleve las buenas que hay al lado. Ferjusanz hace el suministro de frutas y verduras para fruterías, tiendas de barrio y puestos de mercado de Madrid con género elegido cada mañana, pensado para que se venda en el mostrador y no se quede en la trastienda.</p>
<h2>Suministro de frutas y verduras para fruterías: qué cambia frente a una cocina</h2>
<p>A un restaurante le servimos la fruta para el día que la va a cocinar. A una frutería, para los días que va a estar expuesta. Eso cambia cómo se escoge: la pera y el plátano, con margen para que maduren en el mostrador y no en la cámara; el tomate, con distintos puntos según lo rápido que rote en su tienda; y la verdura de hoja, la justa para venderla fresca.</p>
<p>La presentación también cuenta. La fruta llega en su caja de origen, con el calibre parejo dentro de cada caja, para que la pueda poner tal cual o pasarla a su exposición sin tener que separar piezas.</p>
<h2>Variedad de mayorista para el mostrador</h2>
<p>Más de 200 productos: fruta de temporada y de todo el año, verdura, hortaliza, patatas, cebollas y ajos, setas, <a href="/productos/huevos/">huevos</a> y <a href="/distribucion-y-venta-de-legumbres-madrid/">legumbres</a>. También la fruta que da color al mostrador y que el cliente no encuentra en el supermercado, como la granada mollar, el mango o la pitahaya cuando están en temporada. Puede ver todo en el <a href="/productos/">catálogo de frutas y verduras al por mayor</a>.</p>
<p>La familia empezó con patatas, cebollas y ajos, y siguen siendo lo nuestro: patata para freír, para cocer y nueva, cebolla de varias clases y ajo. Lo tiene en <a href="/distribucion-y-venta-de-patatas-en-madrid/">venta de patatas al por mayor</a>.</p>
<h2>Distribuidor para mercados y fruterías: cómo se trabaja</h2>
<p>Se pide por WhatsApp o por teléfono hasta la tarde anterior, y no hay pedido mínimo, así que una tienda pequeña puede pedir unas pocas cajas y completar lo que le falte. Repartimos en Madrid y Segovia con camiones y furgonetas refrigerados.</p>
<p>Las ofertas de la semana salen en la portada de la web, por caja entera. Son la forma de saber qué está bien en el mercado esos días y qué conviene sacar al mostrador. El precio no lo publicamos porque cambia con el mercado: se pide por WhatsApp.</p>
<h2>Preguntas frecuentes de las fruterías</h2>
<h3>¿Venden por cajas sueltas?</h3><p>Sí. Se sirve por cajas y no hay pedido mínimo.</p>
<h3>¿Hasta cuándo se puede hacer el pedido?</h3><p>Hasta la tarde anterior al reparto, por WhatsApp o por teléfono.</p>
<h3>¿Tienen fruta de temporada fuera de lo normal?</h3><p>Sí, según el mercado de cada semana. Qué entra cada mes lo tiene en el <a href="/blog/calendario-frutas-verduras-temporada-mes-a-mes/">calendario de temporada</a>.</p>
<h3>¿Cómo pago?</h3><p>Al contado o con factura.</p>
<h2>Tarifa sin compromiso</h2>
<p>Díganos qué vende más en su tienda y cuántas cajas mueve a la semana, más o menos, y le enviamos precio. Por WhatsApp al 609 100 690 o en <a href="/calcular-tarifa/">calcule su tarifa</a>.</p>` },
  { path: '/productos/patata-pelada-para-hosteleria/', foto: '/fotos/catalogo/patata-pelada-collage.jpg', title: 'Patata pelada en Madrid para hostelería: cortes y reparto | Ferjusanz',
    description: 'Proveedor de patata pelada y cortada en Madrid para restaurantes y colectividades: bastón, brava, panadera, dados y más, al vacío. Sin pedido mínimo.',
    html: `<h1>Patata pelada y cortada para hostelería en Madrid</h1>
<p>La patata es nuestra especialidad desde el primer día: la familia empezó con patatas, cebollas y ajos. Además de patata entera para todos los usos, servimos patata pelada y cortada lista para la cocina a restaurantes, bares, hoteles, colegios, residencias y empresas de colectividades de Madrid y Segovia, en el mismo reparto que el resto de la fruta y la verdura.</p>
<h2>Cortes de patata pelada que servimos</h2>
<p>La servimos en todos los cortes: ${CORTES.map(([n]) => n.toLowerCase()).join(', ')}. También patata cocida. Llega envasada al vacío, en bolsas de 5 kilos y por cajas. Si necesita otro corte, se lo preparamos. <strong>Precio a consultar</strong>, porque va con el mercado de la patata de cada semana.</p>
<h2>Cuándo compensa la patata pelada en una cocina</h2>
<p>Compensa cuando pelar y cortar le quita a alguien de la cocina una hora o más cada mañana, cuando falta personal o cuando el plato necesita el mismo corte todos los días, como las bravas, la tortilla o la guarnición del menú. Con la patata entera hay que contar la merma de la piel y los ojos, el agua y el tiempo; con la pelada se paga lo que se usa. Para un bar que gasta poca patata, muchas veces le sale mejor el saco. La cuenta completa, con merma y horas de trabajo, está en la guía <a href="/blog/cuarta-gama-hosteleria-madrid/">cuándo le compensa a tu cocina la patata pelada</a>.</p>
<h2>Proveedor de patata pelada en Madrid: cómo trabajamos</h2>
<p>Se pide por WhatsApp o por teléfono hasta la tarde anterior y llega en camiones y furgonetas refrigerados, para que la bolsa no pierda el frío por el camino. No hay pedido mínimo: puede pedir unas pocas bolsas de bastón junto con la verdura de la semana. Repartimos en Madrid capital, su Comunidad y Segovia; mire las <a href="/zonas-de-reparto/">zonas de reparto</a>.</p>
<h2>Preguntas de los cocineros sobre la patata pelada</h2>
<h3>¿Cuánto dura la patata pelada al vacío?</h3><p>Lo que marque la fecha de la etiqueta, siempre guardada en cámara o nevera y con la bolsa cerrada. Una vez abierta, conviene gastarla ese mismo día o el siguiente, cubierta con agua fría para que no se ponga oscura.</p>
<h3>¿Por qué se oscurece la patata pelada al abrir la bolsa?</h3><p>Al darle el aire, la patata cortada se oxida y se pone marrón por fuera. No es que esté mala, pero queda fea en el plato. Por eso se abre la bolsa justo antes de usarla y lo que sobre se cubre con agua fría y se guarda en frío.</p>
<h3>¿Se puede freír directamente?</h3><p>Sí, pero escúrrala y séquela bien antes, porque el agua de la bolsa hace saltar el aceite y deja la patata blanda. Para unas patatas fritas crujientes, mucha cocina las fríe dos veces: primero a fuego medio y después fuerte, justo antes de servir.</p>
<h3>¿Qué corte pido para bravas, tortilla o guarnición?</h3><p>Para bravas, el corte brava o los dados grandes; para tortilla, rodaja o dados según le guste; para guarnición frita, el bastón; para horno, panadera o gajo; para ensaladilla, el corte de ensaladilla. Si duda, díganos el plato y le decimos qué corte le va mejor.</p>
<h3>¿Hay pedido mínimo de patata pelada?</h3><p>No. Puede pedir lo que gaste en la semana, aunque sean pocas bolsas, junto con el resto del pedido.</p>
<h3>¿Cuánto cuesta la patata pelada?</h3><p>El precio cambia con el mercado de la patata, por eso no lo publicamos. Pídalo por WhatsApp al 609 100 690 o en <a href="/calcular-tarifa/">calcule su tarifa</a>, diciendo qué corte y cuántas bolsas gasta más o menos.</p>
<h2>También patata entera</h2>
<p>Agria, Monalisa, nueva para freír, roja, violeta, baby, para bravas o para tornear. Consulte el <a href="/productos/patatas-2/">catálogo de patatas</a>, la página de <a href="/distribucion-y-venta-de-patatas-en-madrid/">mayorista de patatas en Madrid</a> y la guía de <a href="/blog/patatas-variedades-y-usos-en-la-cocina/">tipos de patatas y para qué plato va cada una</a>.</p>` },
];
// ───────── Páginas por zona (15/11/2026) ─────────
// Zonas sacadas de dónde están los clientes reales (localidad y código postal en la base). Sin nombres de clientes.
// Solo condiciones confirmadas por Fernando (REGLAS_INTERNAS): sin pedido mínimo, reparto en Madrid y Segovia, camiones y furgonetas refrigerados.
const PAGINAS_ZONA = [
  { slug: 'hortaleza-sanchinarro-las-tablas-valdebebas', tit: 'Hortaleza y Las Tablas', corto: 'Hortaleza, Sanchinarro, Las Tablas y Valdebebas', foto: '/fotos/catalogo/05-cebolleta-fina-de-madrid.jpg',
    sitios: ['Hortaleza', 'Canillas', 'Pinar del Rey', 'Sanchinarro', 'Las Tablas', 'Valdebebas'],
    intro: 'Es nuestra zona de casa: la oficina está en la calle Carare (28033) y buena parte de nuestros clientes de hostelería están en Hortaleza, Sanchinarro, Las Tablas y Valdebebas.',
    extra: 'En los barrios nuevos del norte abren cada año restaurantes, cafeterías y escuelas infantiles. Si acaba de abrir, le ayudamos a montar el primer pedido con lo que de verdad va a gastar, sin pedido mínimo.' },
  { slug: 'chamartin-ciudad-lineal-tetuan-san-blas', tit: 'Chamartín y Ciudad Lineal', corto: 'Chamartín, Ciudad Lineal, Tetuán y San Blas', foto: '/fotos/mango-y-papaya.jpg',
    sitios: ['Chamartín', 'Prosperidad', 'Ciudad Lineal', 'Ventas', 'Tetuán', 'San Blas'],
    intro: 'Servimos a restaurantes, bares, cafeterías y comedores de Chamartín, Ciudad Lineal, Tetuán y San Blas, muy cerca de nuestra oficina de la calle Carare.',
    extra: 'Son barrios de menú del día y de mucho movimiento a mediodía: verdura para guarniciones y cremas, patata para freír, cebolla y ajo pelados, y fruta de postre, todo en un mismo pedido.' },
  { slug: 'moratalaz-vicalvaro-coslada-san-fernando', tit: 'Moratalaz y Coslada', corto: 'Moratalaz, Vicálvaro, Coslada y San Fernando de Henares', foto: '/fotos/catalogo/02-patata-pelada-corte-baston-grueso.jpg',
    sitios: ['Moratalaz', 'Vicálvaro', 'Valdebernardo', 'Coslada', 'San Fernando de Henares'],
    intro: 'Llevamos patatas, frutas, verduras, huevos, setas, champiñones y legumbres a hostelería y colectividades de Moratalaz, Vicálvaro, Coslada y los polígonos de San Fernando de Henares.',
    extra: 'En los polígonos hay comedores de empresa y caterings que necesitan volumen y regularidad. Ajustamos el pedido a sus servicios de la semana.' },
  { slug: 'pozuelo-boadilla-las-rozas', tit: 'Pozuelo y Las Rozas', corto: 'Pozuelo, Boadilla y Las Rozas', foto: '/fotos/2026/11/comedor-colegio.jpg',
    sitios: ['Pozuelo de Alarcón', 'Aravaca', 'Boadilla del Monte', 'Las Rozas'],
    intro: 'En la zona oeste servimos a restaurantes, colegios y residencias de Pozuelo de Alarcón, Aravaca, Boadilla del Monte y Las Rozas.',
    extra: 'Aquí trabajamos mucho con colegios y residencias: fruta de postre en calibres constantes, verdura para cremas y purés y patata pelada para ahorrar tiempo de cocina.' },
  { slug: 'alcobendas-la-moraleja-san-sebastian-de-los-reyes', tit: 'Alcobendas y La Moraleja', corto: 'Alcobendas, La Moraleja y San Sebastián de los Reyes', foto: '/fotos/catalogo/04-chalotas-de-bretana.jpg',
    sitios: ['Alcobendas', 'La Moraleja', 'San Sebastián de los Reyes'],
    intro: 'Repartimos patatas, frutas, verduras, huevos, setas, champiñones y legumbres a hostelería y colectividades de Alcobendas, La Moraleja y San Sebastián de los Reyes.',
    extra: 'Restaurantes, hoteles de empresa y comedores: le llevamos el género que marque su carta y le avisamos cuando un producto sube o escasea, con una alternativa.' },
  { slug: 'segovia', tit: 'Segovia', corto: 'Segovia', foto: '/fotos/2026/11/furgoneta-acueducto-segovia.jpg', fotoAlt: 'Furgoneta de reparto de Ferjusanz junto al acueducto de Segovia', // foto de Tito, 29/11/2026
    h1: 'Patatas, fruta, verdura, huevos y legumbres al por mayor en Segovia', // Tito, 29/11/2026
    sitios: ['Segovia capital', 'La Lastrilla', 'Otero de Herreros', 'la sierra de Guadarrama'],
    intro: 'Además de Madrid, repartimos en Segovia: a restaurantes, asadores, hoteles y colectividades de Segovia capital y alrededores, como La Lastrilla u Otero de Herreros.',
    extra: 'La hostelería segoviana vive del producto: verdura de temporada, patata para asados y guarniciones, setas y fruta. Se la llevamos desde Madrid en camiones y furgonetas refrigerados.' },
];
const rutaZona = z => `/fruta-y-verdura-al-por-mayor-${z.slug}/`;
for (const z of PAGINAS_ZONA) NUEVAS.push({
  path: rutaZona(z), foto: z.foto, fotoAlt: z.fotoAlt,
  title: z.h1 || `Fruta y verdura al por mayor en ${z.tit || z.corto} | Ferjusanz`, // tit: corto para que Google no lo corte (~60 letras)
  description: `Fruta, verdura y patatas al por mayor para hostelería y colectividades de ${z.corto}. Sin pedido mínimo.`,
  html: `<h1>${z.h1 || `Fruta y verdura al por mayor en ${z.corto}`}</h1>
<p>${z.intro}</p>
<h2>Dónde repartimos</h2>
<p>${z.sitios.slice(0, -1).join(', ')} y ${z.sitios.at(-1)}. Si su negocio está cerca y no lo ve en la lista, pregúntenos: <a href="/zonas-de-reparto/">ver todas las zonas</a>.</p>
<h2>Qué le llevamos</h2>
<ul><li><a href="/productos/frutas-2/">Fruta</a> de temporada y tropical.</li><li><a href="/productos/verduras-y-hortalizas/">Verdura y hortaliza</a> para guarniciones, ensaladas, cremas y guisos.</li><li><a href="/productos/patatas-2/">Patata</a> y <a href="/productos/patata-pelada-para-hosteleria/">patata pelada</a>, cebolla y ajo.</li><li><a href="/productos/huevos/">Huevos</a> en el mismo reparto.</li></ul>
<p>${z.extra}</p>
<h2>Cómo trabajamos</h2>
<ul><li><strong>Sin pedido mínimo.</strong></li><li><strong>Reparto en camiones y furgonetas refrigerados.</strong></li><li><strong>Precio del día</strong>: cambia con el mercado, por eso no lo publicamos. Díganos qué productos le interesan por WhatsApp o por teléfono y se lo pasamos sin compromiso.</li><li><strong>Trato directo</strong> con la familia: ${ANIOS} en el sector.</li></ul>
<p>Para su tipo de negocio: <a href="/proveedor-de-frutas-y-verduras-para-hosteleria-madrid/">restaurantes</a>, <a href="/proveedor-de-frutas-y-verduras-para-hoteles-madrid/">hoteles</a>, <a href="/proveedor-de-frutas-y-verduras-para-colegios-madrid/">colegios</a> y <a href="/proveedor-de-frutas-y-verduras-para-residencias-madrid/">residencias</a>.</p>` });
NUEVAS.push({ path: '/zonas-de-reparto/', foto: F + '2019/10/proveedores-distribucion_crs2.jpg',
  title: 'Zonas de reparto de fruta y verdura en Madrid y Segovia | Ferjusanz',
  description: 'Dónde reparte Ferjusanz fruta, verdura y patatas al por mayor: Madrid capital, zona norte, zona oeste, corredor del Henares y Segovia.',
  html: `<h1>Zonas de reparto en Madrid y Segovia</h1>
<p>Repartimos patatas, frutas, verduras, huevos, setas, champiñones y legumbres a hostelería, colectividades y fruterías de <strong>Madrid y Segovia</strong>, en camiones y furgonetas refrigerados y sin pedido mínimo. Estas son las zonas donde más trabajamos:</p>
<ul>${PAGINAS_ZONA.map(z => `<li><a href="${rutaZona(z)}">${z.corto}</a></li>`).join('')}</ul>
<p>También servimos en el resto de Madrid capital. Si no ve su zona, <a href="/contacto/">pregúntenos</a>.</p>` });

// Páginas legales: datos reales de la empresa. Registro Mercantil sacado del BORME-A del 22/02/2016 (nº 78947, Madrid).
const LEGALES = [
  ['/aviso-legal/', 'Aviso legal', `<p>En cumplimiento de la Ley 34/2002, de servicios de la sociedad de la información y de comercio electrónico (LSSI-CE), estos son los datos del titular de esta web:</p>
<ul><li><strong>Titular</strong>: ${EMPRESA}</li><li><strong>NIF</strong>: ${NIF}</li><li><strong>Registro Mercantil</strong>: inscrita en el Registro Mercantil de Madrid, tomo 34358, folio 101, sección 8ª, hoja M-618046, inscripción 1ª</li><li><strong>Domicilio</strong>: ${DIRECCION}</li><li><strong>Teléfono</strong>: ${TEL}</li><li><strong>Correo</strong>: <a href="mailto:${EMAIL}">${EMAIL}</a></li></ul>
<h2>Uso de la web</h2><p>Esta web informa sobre los productos y servicios de ${EMPRESA}. Los precios no se publican porque dependen del mercado de cada día; cualquier precio que le demos por teléfono o WhatsApp es orientativo hasta que se confirma el pedido.</p>
<h2>Propiedad intelectual</h2><p>Los textos, el logotipo y el diseño de esta web pertenecen a ${EMPRESA} o se usan con permiso. No se pueden copiar con fines comerciales sin autorización.</p>
<h2>Responsabilidad</h2><p>Procuramos que la información sea correcta y esté al día, pero no respondemos de errores puntuales ni del contenido de webs de terceros enlazadas desde aquí.</p>
<h2>Legislación</h2><p>Esta web se rige por la legislación española.</p>`],
  ['/politica-de-privacidad/', 'Política de privacidad', `<p><strong>Responsable</strong>: ${EMPRESA}, NIF ${NIF}, ${DIRECCION}. Correo: <a href="mailto:${EMAIL}">${EMAIL}</a>.</p>
<h2>Qué datos tratamos y para qué</h2><p>Si nos escribe por WhatsApp, nos llama, nos envía un correo o nos deja un mensaje en el formulario de contacto, usamos su nombre, su teléfono o correo y lo que nos cuente para contestarle, darle precios y, si llega a ser cliente, gestionar sus pedidos, albaranes y facturas.</p>
<p>Si se apunta a la <a href="/lista-de-ofertas/">Lista de ofertas</a>, usamos su nombre, el de su negocio y su correo o móvil para mandarle cada semana las ofertas con precio. Puede darse de baja cuando quiera contestando «baja».</p>
<p>Si compara su factura en la página que le enviamos, un programa automático de inteligencia artificial (de Anthropic) la lee para sacar los productos y los precios. No guardamos el archivo; guardamos lo leído y el resultado para prepararle una propuesta. Puede pedirnos que lo borremos.</p>
<h2>Base legal</h2><p>Su consentimiento al escribirnos y, si es cliente, la relación comercial y las obligaciones legales (facturación y contabilidad).</p>
<h2>Cuánto tiempo</h2><p>Mientras dure la conversación o la relación comercial y, después, el tiempo que obliguen las leyes fiscales y mercantiles.</p>
<h2>A quién se comunican</h2><p>A nadie, salvo obligación legal (por ejemplo, a Hacienda) y a quienes nos prestan servicios con las debidas garantías (gestoría, alojamiento de la web y, si compara su factura con nuestra lista, el programa de inteligencia artificial que la lee, de Anthropic, que puede tratarla en Estados Unidos). WhatsApp es un servicio de Meta, con su propia política de privacidad.</p>
<h2>Sus derechos</h2><p>Puede pedir acceso, rectificación, supresión, oposición, limitación y portabilidad escribiendo a <a href="mailto:${EMAIL}">${EMAIL}</a>. Si no le atendemos bien, puede reclamar ante la Agencia Española de Protección de Datos (aepd.es).</p>`],
  ['/politica-de-cookies/', 'Política de cookies', `<p>Esta web <strong>no usa cookies</strong> propias ni de terceros para analizar su visita ni para publicidad, por eso no le pedimos que las aceptes.</p>
<p>Para saber qué páginas interesan, <strong>contamos las visitas de forma anónima y sin cookies</strong>: solo apuntamos la página vista, la web desde la que llega (por ejemplo, Google), el país y si es un móvil. No guardamos su dirección IP ni nada en su dispositivo, y no se puede saber quién es.</p>
<p>Si en el futuro añadimos alguna herramienta de medición con cookies, lo indicaremos aquí y le pediremos permiso antes de usarla.</p>
<p>Los enlaces a WhatsApp y a Google Maps le llevan a servicios de terceros, que tienen sus propias políticas de cookies.</p>`],
];

// ───────── Construcción ─────────
// Borra las páginas generadas antes (no las fotos ni las letras) para no dejar páginas viejas.
for (const n of fs.readdirSync(OUT)) {
  if (['wp-content', 'fotos', 'fuentes', 'marca', 'estilo.css', 'robots.txt'].includes(n)) continue;
  fs.rmSync(path.join(OUT, n), { recursive: true, force: true });
}

for (const p of [...paginas, ...NUEVAS]) {
  let html;
  const fam = p.familia ? FAMILIAS.find(f => f.id === p.familia) : familiaDeRuta(p.path);
  if (p.path === '/') html = inicio(p);
  else if (p.path === '/productos/') html = catalogo(p);
  else if (p.path === '/blog/') html = blog(p);
  else if (p.isPost) html = articulo(p);
  else if (p.path === '/contacto/') html = contacto(p);
  else if (p.path === '/empresa-de-venta-y-distribucion-de-fruta-y-verdura/') html = empresa(p);
  else if (fam && p.path.startsWith('/productos/')) html = paginaFamilia(p, fam, p.html);
  else html = paginaTexto(p, { ...(fam ? { foto: fam.foto, padre: ['/productos/', 'Productos'] } : { foto: p.foto }),
    despues: p.path === PELADA || fam?.id === 'cuarta' ? bloquePeladas() : '' });
  escribir(p.path, conVideo(p.path, html));
  sitemap.push([p.path, [p.modified || p.date || '', ...VIDEOS.filter(v => v.en[p.path]).map(v => v.fecha)].sort().pop().slice(0, 10)]);
}
escribir('/buscar/', paginaBuscar());
escribir('/tarjeta/', tarjeta());
escribir(TARIFA, calcularTarifa());
escribir(LISTA, listaOfertas());
sitemap.push([LISTA, '2026-12-02']);
sitemap.push([TARIFA, '2026-11-26']);
escribir('/super9/', super9()); // tarjeta de socios, fuera del mapa del sitio
fs.writeFileSync(path.join(DIR, 'ahorro.generado.html'), ahorro()); // fuera de public/: solo con el enlace de cada cliente
fs.writeFileSync(path.join(DIR, 'ofertas-privada.generado.html'), ofertasPrivada()); // fuera de public/: solo con la clave
escribir('/novedades/', paginaNovedades());
for (const v of VIDEOS) { escribir(v.ruta, paginaVideo(v)); sitemap.push([v.ruta, v.fecha.slice(0, 10)]); }
sitemap.push(['/novedades/', (ultimasNovedades[0]?.fecha || '').slice(0, 10)]);
for (const [ruta, titulo, html] of LEGALES) { escribir(ruta, paginaLegal(ruta, titulo, html)); sitemap.push([ruta, '']); }

fs.writeFileSync(path.join(OUT, '404.html'), plantilla({ ruta: '/404', titulo: 'Página no encontrada | Ferjusanz', descripcion: 'Esta página no existe.', cuerpo:
  `<section class="bloque"><div class="envoltura lectura"><h1>Esta página no existe</h1><p class="entradilla">Puede que la hayamos movido. Consulte el catálogo o escríbanos.</p><p><a class="btn btn-borde" href="/productos/"><span>Ver productos</span>${I.flecha}</a></p></div></section>` }));

// Mapa del sitio para Google, con la fecha de cada página.
const hoy = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${sitemap.map(([r, d]) => `<url><loc>${DOMINIO}${r}</loc><lastmod>${r === '/' ? hoy : d || hoy}</lastmod>${videoMapa(r)}</url>`).join('\n')}
</urlset>
`);

// RSS de las guías: lo vigila Zapier para publicar cada guía nueva en la ficha de Google (docs/FICHA_GOOGLE.md).
fs.writeFileSync(path.join(OUT, 'feed.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>Guías Ferjusanz</title><link>${DOMINIO}/blog/</link><description>Guías para cocinas profesionales de Madrid y Segovia</description><language>es</language>
${articulos.slice(0, 10).map(a => `<item><title>${esc(tituloCorto(a.h1 || a.title))}</title><link>${DOMINIO}${a.path}</link><guid>${DOMINIO}${a.path}</guid><description>${esc(a.description || '')}</description><pubDate>${new Date(a.date).toUTCString()}</pubDate>${a.ogImage ? `<enclosure url="${DOMINIO}${a.ogImage}" type="image/${/\.png$/i.test(a.ogImage) ? 'png' : 'jpeg'}" length="0"/>` : ''}</item>`).join('\n')}
</channel></rss>
`);

// Resumen para ChatGPT, Gemini y otros asistentes (estándar llms.txt). Solo datos de web/LEEME.md.
const enlace = p => `- [${(p.h1 || p.title || '').replace(/ [|-] Ferjusanz.*$/, '')}](${DOMINIO}${p.path})`;
fs.writeFileSync(path.join(OUT, 'llms.txt'), `# Ferjusanz

> ${EMPRESA}: mayorista de patatas, frutas, verduras, huevos, setas, champiñones y legumbres en Madrid. Suministra a hostelería (restaurantes, bares, hoteles, cafeterías), colectividades (colegios, residencias, comedores, catering) y fruterías de Madrid y Segovia. Empresa familiar, tercera generación, más de 60 años en el sector.

- Más de 200 productos, también patata pelada y cortada y cuarta gama. Sin pedido mínimo; pedidos hasta la tarde anterior; reparto propio con camiones y furgonetas refrigerados.
- Zona de reparto: Madrid capital, zona norte (Alcobendas, San Sebastián de los Reyes, Tres Cantos), noroeste (Aravaca, Pozuelo, Majadahonda, Las Rozas) y Segovia.
- Precio: cambia cada día según el mercado; se pide por WhatsApp al 609 100 690 o al 91 763 21 86. Lunes a viernes, de 4:30 a 14:00; sábados, de 4:30 a 13:00.
- Dirección: C/ Carare, 2, 28033 Madrid. NIF B87446670. Correo: ferjusanz@hotmail.com.

## Servicios y productos
${[...paginas, ...NUEVAS].filter(p => !p.isPost && /^\/(productos\/|proveedor-|distribu|reparto|mayorista|empresa-|contacto)/.test(p.path)).map(enlace).join('\n')}

## Guías para cocinas profesionales
${paginas.filter(p => p.isPost && (p.nuevo || (p.date || '') >= '2026-11')).map(enlace).join('\n')}
`);

// Lista de archivos que el Worker lleva dentro (Cloudflare no deja subir «assets» por el proxy del entorno).
const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' };
const archivos = [];
(function recorrer(d) {
  for (const n of fs.readdirSync(d)) {
    const f = path.join(d, n);
    if (fs.statSync(f).isDirectory()) recorrer(f);
    else if (TIPOS[path.extname(n).toLowerCase()]) archivos.push(path.relative(OUT, f));
  }
})(OUT);
fs.writeFileSync(path.join(DIR, 'archivos.generado.js'),
  '// Generado por construir.cjs: no editar a mano.\n' +
  // Los .js van como texto dentro (wrangler los empaquetaría como código, no como archivo).
  archivos.map((a, i) => a.endsWith('.js') ? `const f${i} = ${JSON.stringify(fs.readFileSync(path.join(OUT, a), 'utf8'))};` : `import f${i} from "./public/${a}";`).join('\n') +
  '\nexport default {\n' +
  archivos.map((a, i) => {
    const ruta = '/' + a.replace(/\\/g, '/').replace(/index\.html$/, '');
    return `  ${JSON.stringify(ruta)}: [f${i}, ${JSON.stringify(TIPOS[path.extname(a).toLowerCase()])}],`;
  }).join('\n') + '\n};\n');
console.log('Web construida:', sitemap.length, 'páginas,', archivos.length, 'archivos.');
