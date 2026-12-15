# Artículos para medios, en automático (Tito, 03/12/2026)

Tito: «Vamos a contestar a todos los que hemos hablado… para publicaciones en su web… que siempre pongan Ferjusanz en algún apartado, siempre, y incluso enlace a nuestra web… no se pueden copiar artículos de unos y otros… que esto vaya automáticamente, que yo no tenga que hacer nada y que se envíe solo».

Lo hace la tarea programada **«Artículos para medios (L-V 7:03)»** (`trig_01F98Vq9zQ87dpZb89cCeDgS`, entra en la sesión que tiene Gmail). Lista de medios, estado y todo lo enviado: `medios/registro.json`. Artículos escritos: `medios/AAAA-MM-DD-<medio>.md` (+ `.docx`).

> **REGLA FIJA (15/12/2026): NUNCA nombrar Mercamadrid.** Mercamadrid nos ha pedido por escrito que no usemos su marca (Ferjusanz no tiene puesto en el mercado). Ni en el correo, ni en el artículo, ni en el título, ni en la firma, ni en la ficha: nada de «Mercamadrid», «nuestro puesto», «desde el puesto» ni «empresa del mercado». A Mercamadrid y a Mercasa no se les escribe. El revisor (`web/revisar-texto.cjs`) lo para si se cuela.

## Qué hace la tarea (cada día laborable, a partir de las 7:00 de Madrid)
1. **Traer lo último de GitLab** y leer `CLAUDE.md`, `web/LEEME.md`, `web/LO_QUE_CUENTA_FERNANDO.md`, este archivo y `medios/registro.json`.
2. **Respuestas.** Con el conector de Gmail (ferjusanzfacturas@gmail.com), abrir con `get_thread` el hilo (`hilo`) de cada medio que no esté en `rebote` ni `baja`, y buscar además `newer_than:3d` correos de su dominio. Si hay mensaje nuevo suyo:
   - Sí publican / les interesa → `estado: interesado` (o `publica` si dicen que ya lo han publicado), `seguimientos: 0`, apuntar en `notas` qué dijeron (fecha). Si piden un tema, ponerlo en `pide`.
   - No les interesa, «baja» o que no les escribamos → `estado: baja`, `proximo: ""`. Contestar solo «Entendido, gracias» y no escribir más.
   - Rebote o correo que ya no existe → `estado: rebote`. Si dan otra dirección, cambiar `email` y escribir allí.
   - **Avisan de que lo han publicado** → `estado: publica`, poner en ese envío de `enviados` `publicado: fecha` y `enlace` (si lo dan), contestar «Muchas gracias» en el hilo y **decírselo a Tito** en el resumen final, con el enlace. Si no dan enlace, buscarlo en su web y comprobar que sale «Ferjusanz» y el enlace a la web; si falta, pedirlo amablemente en esa misma respuesta.
   - Respuestas automáticas (vacaciones, «hemos recibido») no cambian nada.
   - Si preguntan algo que no sabemos (precios, condiciones, entrevista, visita), contestar que **Fernando Sanz les llama** y avisarlo en el resumen final.
3. **Envíos de hoy.** Medios con `proximo` ≤ hoy y estado `publica`, `interesado` o `sin_respuesta`; primero `publica`/`interesado`. **Como mucho 6 al día** (el resto, otro día). Para cada uno, un **artículo nuevo** (ver «Cómo es el artículo») y un correo:
   - **Respuesta en su hilo**: `send_message` con `to`, asunto «Re: …» y `replyToMessageId` = id del último mensaje del hilo (`get_thread`). Con adjuntos por referencia **no** vale `replyThreadId` (Gmail lo rechaza), con `to` = `email` del registro (nunca copia ni copia oculta, nunca varios medios en un correo).
   - Saludo con su nombre si lo sabemos (`persona`), «Buenos días» (sale después de las 7:00). Dos o tres líneas: el artículo, que es inédito y **solo para ellos**, que pueden publicarlo tal cual o adaptarlo, y la petición: «Lo único que les pedimos es que lo firmen como Ferjusanz y enlacen a nuestra web, www.ferjusanz-frutas-verduras.es, y que nos avisen cuando lo publiquen (con el enlace, si puede ser)». A los `sin_respuesta`, una línea de recuerdo del primer correo, sin insistir. Si en `notas` pone que ese medio **no enlaza** (Financial Food, 04/12/2026: su política no lo permite), pedir solo que lo firmen como Ferjusanz y que nos avisen.
   - Artículo pegado en el cuerpo + el Word adjunto + la foto adjunta.
   - Firma: «Un saludo, / Fernando Sanz / Ferjusanz Productos Hortofrutícolas · Madrid / 609 567 354 · www.ferjusanz-frutas-verduras.es».
   - **Antes de enviar**, el texto del correo y el del artículo pasan por `node web/revisar-texto.cjs <archivo>` hasta «Todo bien» (si no, se reescribe; nunca se toca el revisor).
4. **Apuntarlo** en `registro.json`: añadir a `enviados` {fecha, titulo, archivo}; `proximo` = hoy + 7 días para `publica`/`interesado`, hoy + 14 para `sin_respuesta` (y `seguimientos` + 1). Con **3 seguimientos sin respuesta** → `estado: pausado`, `proximo: ""` (para no cansarles; si algún día contestan, vuelve a `interesado`). Vaciar `pide` si ya se escribió lo pedido.
5. Una línea en `docs/HISTORIAL.md` solo si hubo envíos o respuestas, y **guardar en GitLab** (`git add docs/redes/prensa docs/HISTORIAL.md && git commit && git push origin main`).
6. **Respuesta final** (le llega a Tito al móvil), corta: a quién se ha mandado qué título, quién ha contestado y qué, y lo que tiene que hacer Fernando (si algo). Si no hubo nada: una línea.

## Cómo es el artículo
- **Siempre distinto**: tema y título que no estén en ningún `enviados` de ningún medio, ni en los artículos de la web (`web/paginas.json`). Nunca el mismo texto ni el mismo artículo cambiado de título para dos medios. Ángulo pensado para el `tema` de ese medio (supermercado para Financial Food, comercialización para Horticultura Market, comedores para Restauración Colectiva, carta y cocina para hostelería, patata para PotatoPro, Madrid para Time Out…). Si el medio pidió algo (`pide`), eso primero.
- Temporada de la semana (lo que de verdad está en el mercado; si hace falta, `public.resumen_mercado` en la base real, solo lectura).
- 500-800 palabras, frases cortas, títulos de sección, útil y práctico.
- **Ferjusanz siempre**: firma «Por Ferjusanz, empresa familiar de frutas y verduras de Madrid» bajo el título; «Ferjusanz» al menos una vez más en el texto; y al final la ficha: «Ferjusanz Productos Hortofrutícolas es una empresa familiar de Madrid que reparte frutas, verduras y patatas a cocinas profesionales, en su tercera generación y con más de 60 años de experiencia en el sector. https://www.ferjusanz-frutas-verduras.es». Pie de foto «(foto: Ferjusanz)».
- Frases de Fernando Sanz **solo** las de `web/LO_QUE_CUENTA_FERNANDO.md` (nada inventado: ni datos, ni clientes, ni anécdotas). Sin precios, sin nombres de clientes, salud solo lo general y sabido, lo de `web/LEEME.md` (sin cosecha propia, «más de 60 años de experiencia», sin prometer cambios).
- Foto **real** de Ferjusanz: `docs/redes/prensa/foto-*.jpg` o las de `web/fotos/` (de Fernando o del almacén). Mejor una que ese medio no haya recibido.
- Guardar como `medios/AAAA-MM-DD-<medio>.md` (cabecera `foto:` y `pie:` como en `06-mermas-frescos.md`) y sacar el Word con pandoc, como `hacer.sh` pero **sin** el recuadro de «EJEMPLO» (llevando arriba: «Artículo inédito de Ferjusanz para <medio>. Por favor, fírmenlo como Ferjusanz y enlacen a www.ferjusanz-frutas-verduras.es.»).

## Reglas que no se saltan
- Un correo por medio, cada uno en su hilo. Nunca de noche ni en fin de semana (la tarea va de lunes a viernes a las 7:03).
- Nada a `rebote`, `baja` o `pausado`. Nada a clientes ni a nadie que no esté en el registro (medios nuevos: solo si Tito lo pide).
- Sin Gmail, no se envía nada: decirlo en una línea.
