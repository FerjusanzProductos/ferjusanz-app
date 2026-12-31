# Funcionalidades de la app FERJUSANZ
_Sacadas del historial de GitLab y de los documentos (📝). Versión normal v188. Si algo no cuadra con la app, avisar y corregir aquí._


## 📍 Dónde ver cobros, deudas, banco y proveedores (6/12/2026)
- **Lo que debe un cliente, sus facturas (✔ pagadas con fecha y si lo dice Golden o el banco, ⏳/🔴 pendientes) y sus albaranes**: Clientes › su ficha (arriba el resumen y el mensaje para recordarle; pestaña «Facturas»). Al tocar un cliente en Deudas o en la previsión del Banco se abre ahí.
- **Quién nos debe y a quién toca recordar hoy**: Deudas › «📣 Quién debe y avisos» y, lo mismo, Cobros › «💶 Quién nos debe de verdad». Albaranes sin facturar: al final de esa misma lista.
- **Lo que debemos a cada proveedor, sus facturas de compra y lo pagado por el banco**: Proveedores › tocar uno; también desde «Cobros y pagos (Golden)» › Pagos pendientes y desde la previsión del Banco.
- **Saldos, lo que entra en la C.B., previsión de saldo y gastos por tipo**: Más › 🏦 Banco (solo con permiso de cifras).
- **Todo junto de Golden** (por cobrar y por pagar): Más › «Cobros y pagos (Golden)». **Informe para Jorge** (banco con tipo de gasto): Más › «Informes para Jorge».
- Cada una de esas pantallas lleva abajo «📍 También lo ves en…» con botones a las demás.
- **Aviso cuando un cliente paga**: sale solo en el 💬 Chat del equipo y como notificación en el móvil de todos (si tienen activados los avisos), tanto si se apunta en la app como si lo confirma el banco. Cristian y Dani ven lo que debe cada cliente (Deudas, Cobros y su ficha), pero no el Banco.
- **Apuntar que un cliente ha pagado (efectivo, transferencia, Bizum…)**: en su ficha o en Deudas, «💶 Apuntar un cobro». Queda en cada factura con día, forma y quién cobró; «Deshacer» en la ficha si se apuntó mal. Carmen lo marca después en Golden desde su lista naranja.
- **Mandar al cliente sus facturas y lo que debe**: en su ficha o en Deudas, «📤 Mandarle…» › **«📤 Mandárselo»**: con un toque le llega a su correo (con el PDF adjunto, de lunes a sábado de 8:00 a 20:00) y se abre su chat de WhatsApp Business con el mensaje listo para enviar. Tienen que estar su móvil y su correo en la ficha. Le llega el enlace a **su página**, donde ve lo que debe, cada factura (se abre y se baja en PDF) y los albaranes sin facturar.

## Inicio
- Menú corto: lo de cada día en grande arriba y el resto en rejilla, ordenado por uso. Los círculos antiguos siguen disponibles.
- Panel **«Lo de hoy»**: lo pendiente de cada persona (reparto, previstos, preparar, incidencias, deudas de más de 30 días, facturas, móviles nuevos, copia). Solo lee datos.
- **Lupa**: encuentra apartados, ayuda, reglas de productos, equipo, listas, presentaciones y leads.
- Versión visible, botón para cargar la versión nueva (aviso en rojo si el móvil va atrasado) y actualización sola cuando no molesta.
- **Letra grande A+** (115 / 130 / 150 %).
- **🆘 Ayuda**: la persona atascada recibe al momento pasos guiados (IA con la guía de la app) y «Hazlo conmigo» la lleva a la pantalla y le marca el botón. Si no se resuelve, avisa a Fernando por WhatsApp con un enlace a su misma pantalla, la nota, los últimos errores y un audio de hasta 1 minuto. Las peticiones salen en una lista y en «Lo de hoy».

## Pedidos
- **Pedidos fijos** (con repartidor y tipo) que generan **previstos** cada madrugada, 2 semanas por delante. Se confirman ✅ o se quitan ❌ el día antes.
- **Calendario**: los fijos se ven en cualquier fecha futura.
- **Semana**: mover pedidos a otro día con el dedo («solo esta vez» o «siempre») y ordenar el reparto.
- Al apuntar pedidos se reconocen los productos según las reglas internas.
- «Contador a cero» mientras se está en pruebas (`supabase/contador_a_cero.sql`).

## Preparar, carga y compra
- **🚦 Camino de los pedidos** (⚠️ en pruebas, v231): cada pedido del día con Preparado → Entregado → Albarán enviado → Cobrado → Facturado en Golden, qué falta y a quién le toca; la oficina ve además lo entregado del mes sin pasar a Golden (`vistaCamino`). Solo lee.
- Preparar con **pesos reales**, la etiqueta «📄 Papel» para los clientes que lo quieren impreso y el botón 🗓.
- **Hoja de compra**, con un total de tomate por volumen, y **hoja de carga**: lo único que se imprime.
- **Trazabilidad por lotes**: propone siempre el lote más antiguo, reparte si no llega y deja confirmarlo todo de una vez. El origen consta en el lote (p. ej. melón de Brasil).

## Albaranes y clientes
- Albarán con el nombre comercial para el cliente («Patata esp. freír») y **copia ROSA** en pantalla con el nombre interno y el código para Golden.
- **Envío al entregar**: correo automático desde el Gmail de la empresa y botón de WhatsApp desde el móvil del repartidor. Si no hay móvil, el repartidor lo escribe y queda apuntado.
- **Clientes sin IVA en azul** y con IVA en dorado (solo en las pantallas internas). Desde la v514: albarán con IVA como todos; al cobrar, casilla «🔵 ¿cuánto le rebajas?» (como mucho el IVA) que se apunta como cobro «Descuento sin IVA» y sale aparte en la caja. Desde la v516, bajo el total sale «A COBRAR» con lo que paga de verdad. Cambio desde Preparar, la ficha o al confirmar previstos.
- **Portal de clientes privado**: albaranes con el descuento restado, «Guardarlo en mi WhatsApp» y recuadro para dejar móvil y correo (la oficina lo revisa y lo pasa a la ficha). QR.
- «Móviles y correos de clientes».

## Compras y facturas de proveedor
- **Lector de facturas** (también escaneadas, con OCR): une líneas partidas, coloca cada fila por la posición de las palabras y prioriza la base imponible.
- Reglas por familia (`fcReglaPatata`, `fcReglaTomate`, `fcReglaCebolla`, `REGLAS_FAM`) y abreviaturas (PIM., TTES., NAR., A.P., P.P.…).
- Función `recibir-factura` y «Leer con IA».
- **Coste del día**: la ganancia compara cada venta con la compra del mismo día y se corrige sola al llegar la factura.
- **⚠️ Raros** (Precios de compra, desde v202): precios de las facturas de proveedor que se apartan de la mediana de los 60 días anteriores (misma unidad); marca en morado los que parecen unidad o producto mal apuntado. Función `panelPreciosRaros` / `precioRaroCalc`. Solo lee.
- **🔀 Mal apuntados** (Precios de compra, desde v333/v334): líneas ya guardadas de las facturas de proveedor cuyo producto contradice las reglas internas (`fcRegla*`): «apuntado como X · según las reglas es Y». Funciones `malApuntadosCalc` / `panelMalApuntados`. Solo lee.
- **📈 Suben** (Precios de compra, desde v204): productos cuya última compra supera la media de los 14 días anteriores y cuánto margen se pierde frente al precio de venta de Golden. Funciones `subidasCalc`, `ventaGolden`, `panelSuben`. Solo lee.
- **Avisos en Facturas de proveedores** (desde v207): cada factura de la bandeja dice cuántos precios son raros, suben o bajan, aunque no esté registrada (lee sola las que falten).
- **📄 Ver factura / 💶 Precios de venta** en cada producto de Raros y Suben (desde v207): `botonesCompraVenta`, `verFacturaLeida`, `hojaPreciosVenta`.
- **📦 Formatos de compra y venta** (desde v210, Más → 📐 Formatos, primera pestaña; y «Se compra por» en Productos): unidad de venta, de compra y cuánto trae, editable a mano, con «⚠️ Revisar» automático (`panelFormatosCV`, `detectarFormatos`, `editorFormato`, `hojaFormato`).

## Precios, tarifas y listas
- **Tarifas**: pestañas por lista, buscador, ▲▼ por precio, precio a mano y ganancia por kg o por unidad real (caja, bandeja, pieza), en orden alfabético. Productos sin compra enlazada se pueden enlazar.
- **Listas de precios**: envío por WhatsApp o PDF con un diseño elegante. Se permiten productos regalados (por ejemplo perejil a 0,00) avisando.
- **💶 Lo que se ahorra** (Comercial › Listas): enlace privado para que un cliente suba su factura y vea, producto por producto, lo que pagaría con ese listado. Mensaje listo para WhatsApp o correo; debajo, quién lo ha abierto y su resultado.
- Aprobación de precios por WhatsApp (Harvey 2).

## Comercial: 🔎 Buscar clientes
- (v490, 18/11/2026) Comercial › «🔎 Buscar clientes»: negocios por tipo y pueblo/barrio de Madrid o Segovia desde OpenStreetMap (lo pide el móvil), marca los que ya son clientes o posibles clientes, filtros «solo los que no tenemos» y «sin web», y botón «➕ A posibles clientes». `tabBuscar`, `buscaNegocios`.

## Comercial: Harvey
- **🧮 Primer pedido y tarifa** (16/11/2026): la tarjeta del QR (`/tarjeta/`) pide arriba lo que el negocio suele pedir a la semana, días de reparto y si quiere reunión. Se manda con enlace personal desde la ficha del contacto o desde Harvey (WhatsApp, correo o copiar). Llega a Comercial › Avisos › «Primeros pedidos» con la tarifa general calculada y el total por semana; precios tapados hasta que Fernando los aprueba.
- **Harvey 1**: escribe mensajes, guiones, ofertas y respuestas a quejas. Consulta clientes, deudas, pedidos, ventas, prospectos y quejas (solo lectura). Alta de cliente provisional con confirmación. No envía nada solo.
- **Harvey 2**: «Hoy, a quién escribir», pedido pegado convertido en borrador, borradores diarios de tarifas para clientes nuevos, ofertas para recuperar clientes (compra + 0,25 €), productos dejados, hora de contacto, pestaña Actividad, venta con visita, confirmar pedidos, presentaciones y listas.
- Mensajes cortos y naturales («mañana», «hoy»): ⚠️ solo en pruebas.

## Secretaría, guía y formación
- Guía «Cómo se pone cada producto» (proveedor → app → albarán → Golden) con fotos y aviso de bienvenida.
- `guia.html`, página de ejemplos con fotos y vídeo (cobro sin IVA, portal) y **Modo prácticas** (desde Mi perfil).

## Solo en la app de pruebas (sin publicar)
- **Informes para Jorge**: Excel del mes con facturas emitidas y recibidas, cobros, albaranes sin facturar y jornada. Comprueba Golden y las facturas sin revisar, enseña el resumen antes de compartir y tiene una lista de cierre de mes y tarea en Secretaría (días 1 a 10).

## Sistema
- Funciona sin conexión (`sw.js`). App de pruebas inconfundible (naranja, «Ferjusanz PRUEBAS»).
- Arreglos de pantalla: «modo ordenador» del móvil en Android y tamaño correcto en iPhone.
- Copia nocturna de la base de datos en GitLab.
