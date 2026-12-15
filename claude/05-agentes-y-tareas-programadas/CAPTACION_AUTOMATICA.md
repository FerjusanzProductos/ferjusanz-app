# Captación automática: correos a posibles clientes nuevos (Tito, 07/12/2026)

Tito: «Tienes que seguir contactando, localizando sitios nuevos, siguiendo enviando cosas con los correos… Colegios, caterings, residencias, escuelas infantiles, las que ya tenemos no, evidentemente, restaurantes nuevos, restaurantes en zonas cercanas».

Lo hace la tarea programada **«Captación: correos a posibles clientes (L-V 7:07)»**. Las respuestas las recoge la tarea «Respuestas de correos a posibles clientes» (L-S 16:13). El registro de todo es la tabla **`prospectos`** de la base REAL (no hay archivo aparte).

> **REGLA FIJA (15/12/2026): NUNCA nombrar Mercamadrid.** Mercamadrid nos ha pedido por escrito que no usemos su marca (Ferjusanz no tiene puesto en el mercado). En asuntos, textos y firmas no se escribe «Mercamadrid», «nuestro puesto», «desde el puesto» ni «empresa del mercado». Presentación: «empresa familiar de Madrid que reparte fruta, verdura y patata a cocinas, en su tercera generación y con más de 60 años en el sector». El revisor (`web/revisar-texto.cjs`) lo para si se cuela.

## Qué hace cada día laborable
1. Traer lo último de GitLab main y leer `CLAUDE.md`, `docs/REGLAS_INTERNAS.md`, `web/LEEME.md`, `web/LO_QUE_CUENTA_FERNANDO.md`, este archivo y la skill `.claude/skills/primer-contacto/SKILL.md`.
2. **Lista de excluidos** (base REAL, solo SELECT): nombres y correos de `clientes`; nombres, `email` y `notas` de `prospectos` (con cualquier estado); y `docs/buscador-clientes/ferjusanz-redes/no-contactar.csv`. Se compara por **nombre parecido y por dominio del correo**. Nunca se escribe a un cliente de Golden ni a nadie con «baja», «⚠️ Rebote» o estado `descartado` / `cliente`.
3. **Buscar sitios nuevos (hasta 6 al día)**. El tipo va por día:
   - Lunes: colegios con comedor de cocina propia.
   - Martes: residencias de mayores.
   - Miércoles: escuelas infantiles.
   - Jueves: caterings y empresas de comedores o colectividades pequeñas.
   - Viernes: restaurantes y bares de comida, sobre todo de **zonas cercanas a los clientes que ya tenemos** (localidades y barrios de `clientes`) y aperturas recientes.

   Solo en Madrid y alrededores (y Segovia). Solo el correo **genérico que el propio negocio publica** en su web (info@, cocina@, administración@, secretaría@…); nunca correos personales. Para cada uno se mira su web y se saca **un detalle suyo verdadero** (cocina propia, menú del mes, tipo de carta, número de plazas, apertura reciente…).
4. **Segundo correo (hasta 6 al día)** a prospectos con un correo enviado hace 12 días o más, sin respuesta, sin rebote ni baja y con **menos de 2 correos de seguimiento** (se cuentan las líneas «📧» de `notas`). Se escribe en el mismo hilo si lo hay. Primero los que se mandaron el 26-28/11 (estado `nuevo` con correo en notas). Con 2 seguimientos sin respuesta: `estado = 'descartado'` y nota «🔕 Sin respuesta tras 3 correos (fecha)», y no se les escribe más.
5. **El correo** (uno por sitio, su dirección en «Para», nunca copia ni copia oculta, nunca varios sitios en un correo):
   - Asunto corto y con su nombre (p. ej. «Fruta y verdura fresca para el comedor de <nombre>»).
   - «Buenos días» (sale de 7 a 12), su nombre en el saludo, el detalle suyo en la primera línea, y en 3-5 líneas qué hacemos: empresa familiar de Madrid, tercera generación, más de 60 años en el sector, fruta, verdura, patata (también pelada), huevos, setas y legumbres, reparto en Madrid. Solo datos de `web/LEEME.md`. **Sin precios, sin promesas, sin clientes con nombre, nada inventado.**
   - Una petición sencilla: si les viene bien que Fernando les llame o pase a verles, o que nos digan qué suelen pedir.
   - **Folleto: NO enlazarlo** (15/12/2026: el folleto A5 de Drive, 1mky9W-lhj6M967azDOQ2Bp9zgDjvALrC, dice «Mercamadrid»). Hasta que Tito apruebe uno nuevo sin esa palabra, solo la línea de la web.
   - Firma: «Un saludo, / Fernando Sanz / Ferjusanz Productos Hortofrutícolas · Madrid / 609 567 354 · www.ferjusanz-frutas-verduras.es».
   - Última línea: «Si no quiere recibir más correos nuestros, contésteme «baja» y no le escribiremos más.»
   - **Siempre la web** (Tito, 07/12/2026), también en los seguimientos: «Y aquí puede ver más: www.ferjusanz-frutas-verduras.es». (El folleto, en pausa desde el 15/12/2026: ver arriba.)
   - **Que no parezca escrito con IA** (Tito, 07/12/2026): como lo escribiría Fernando desde el móvil. Frases cortas y normales, de usted, sin adornos ni palabras de folleto («soluciones», «calidad excepcional», «nos encantaría», «no dude en»), sin guiones largos, sin listas ni negritas, sin «no es X, es Y», sin tres adjetivos seguidos, sin preguntas retóricas. Cada correo distinto de los demás (no la misma plantilla cambiando el nombre). Antes del revisor, repasarlo con la skill `humanizer`.
   - El seguimiento: 2-3 líneas, recordando el primero y con otro detalle o algo de temporada, sin insistir.
   - **Antes de enviar**: el texto pasa por `node web/revisar-texto.cjs <archivo>.txt` hasta «Todo bien» (si no, se reescribe; nunca se toca el revisor).
   - Envío con el conector Gmail (ferjusanzfacturas@gmail.com), `send_message`. Seguimiento: respuesta en su hilo (`replyThreadId`).
6. **Apuntarlo en `prospectos`** (base REAL, API de Supabase):
   - Nuevo: `insert` con nombre, tipo (`colegio`, `residencia`, `escuela_infantil`, `catering`, `restaurante`, `bar`), dirección y localidad si se ven, teléfono público del negocio, `email`, `web`, `fuente = 'Captación automática DD/MM/AAAA'`, `estado = 'contactado'`, `proximo_contacto = hoy + 12 días` y en `notas`: «📧 DD/MM HH:MM enviado: <asunto> · hilo <threadId> · detalle: <el detalle usado> · fuente del correo: <url>».
   - Seguimiento: añadir a `notas` la línea «📧 DD/MM HH:MM seguimiento N: <asunto> · hilo <threadId>», `estado = 'contactado'` y `proximo_contacto = hoy + 12 días`.
   - Comprobar con otra consulta que ha quedado.
7. Una línea en `docs/HISTORIAL.md` y guardar en GitLab main.
8. **Respuesta final** (le llega a Tito al móvil), corta: cuántos nuevos (nombre, tipo, zona) y cuántos seguimientos; si algo falló, una línea.

## Límites
- Como mucho **12 correos al día** (6 nuevos + 6 seguimientos), para no parecer correo masivo y que Gmail no lo marque.
- Lunes a viernes; nunca de noche ni en fin de semana. Si la tarea se lanza a mano fuera de 7:00-19:00 de Madrid, no se envía nada: se deja preparado en borrador de Gmail y se dice. El saludo, según la hora («Buenos días» hasta las 14:00, «Buenas tardes» después).
- Sin Gmail, no se envía nada: decirlo en una línea.
- No tocar la app ni la web.
