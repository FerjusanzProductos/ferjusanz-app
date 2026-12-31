# Web pública de Ferjusanz

Web de FERJUSANZ PRODUCTOS HORTOFRUTÍCOLAS S.L., sin WordPress, en Cloudflare (Worker `ferjusanz-web`).
- **Ahora (pruebas, oculta a Google)**: https://ferjusanz-web.fernandosanzalba.workers.dev
- Mismas direcciones de página, títulos y descripciones que la web antigua de Creativate (www.ferjusanz-frutas-verduras.es) para no perder Google, más páginas nuevas (huevos, hostelería, novedades, legales).

## Datos que se pueden decir (comprobados con Fernando, 13/11/2026)
- FERJUSANZ PRODUCTOS HORTOFRUTÍCOLAS S.L. · NIF B87446670 · C/ Carare, 2 · 28033 Madrid · ferjusanz@hotmail.com · 91 763 21 86.
- WhatsApp y «Llamar» en la web: **el 609 100 690** (el del padre, conectado a 360dialog; Tito, 23/11/2026). El 609 567 354 de Tito solo sale en la tarjeta del QR (`/tarjeta/`). Horario: lunes a viernes, de 4:30 a 14:00, y sábados, de 4:30 a 13:00 (igual que la ficha de Google, Tito 26/11/2026).
- **No prometer cambios ni devoluciones** («si algo llega mal, se lo cambiamos»): Tito dijo que no (26/11/2026).
- **No decir «60 años en Mercamadrid»** (Tito, 26/11/2026: hace 60 años no se iba a Mercamadrid): «más de 60 años de experiencia».
- **NUNCA nombrar Mercamadrid** (15/12/2026): Mercamadrid nos exigió por escrito no usar su marca, porque Ferjusanz no tiene puesto en el mercado. Tampoco «nuestro puesto», «desde el puesto» ni «empresa del mercado». Decir «empresa familiar de Madrid». El revisor lo bloquea.
- Empresa familiar, **tercera generación**, **más de 60 años** (Fernando, 16/11/2026; antes ponía 40) en el sector («alegrando la vida / la mesa a mucha gente»).
- Fruta, verdura, hortaliza, patatas (también peladas y cortadas), cebollas y ajos, setas, legumbres, hierbas y **huevos** (gallina y codorniz). Más de 200 productos activos.
- La familia **empezó con patatas, cebollas y ajos** (Tito, 27/11/2026).
- Clientes: hostelería, colectividades (colegios, residencias, comedores), fruterías. Género fresco cada día.
- **NO hay cosecha propia** (Fernando, 15/11/2026): decir «agricultores de confianza» (sin nombrar Mercamadrid). Agricultura ecológica: «colaboramos con productores ecológicos siempre que tienen producto disponible». Reparto con camiones y furgonetas refrigerados (sí, confirmado).
- Confirmado por Fernando (15/11/2026): más de 200 productos, reparto en Segovia, sin pedido mínimo, pedidos hasta la tarde anterior, exportación posible, pago al contado o con factura.
- Frase de Fernando (15/11/2026): «seleccionamos nuestros productos minuciosamente y pensamos en que nos sentamos a la mesa de ese restaurante a disfrutar del menú; vamos de la mano con nuestros clientes».
- **No** se publican precios en ninguna página pública: siempre «pide precio por WhatsApp». Las ofertas de la semana salen en la portada y en /productos/ **sin precio** (Tito, 2/12/2026: «hay clientes que pueden verlos y ver que les vendemos más caro»). Con precio, fechas y «+ 4 % de IVA» solo en la **página privada** (abajo).

## Archivos
- La sección de artículos se llama **«Guías»** (15/11/2026) aunque la dirección siga siendo `/blog/`; las últimas salen en la portada.
- `paginas.json`: textos de cada página (los de la web antigua y los artículos nuevos). **Aquí se cambian los textos.**
- `redirecciones.json`: artículos viejos juntados en otro (no se generan; el Worker los manda al nuevo con 301).
- **Las ofertas se renuevan solas** (Tito, 28/12/2026: «aunque caduque que se genere de nuevo»): si una semana nadie pone ofertas nuevas, la base (`renovar_ofertas_semana()`, cada noche) pasa las últimas, con los mismos productos y precios, a la semana en curso (lunes a domingo). `NODE_USE_ENV_PROXY=1 node web/ofertas-de-la-app.cjs` las copia aquí a `ofertas.json`; lo hace la tarea diaria de la web antes de construir. Los precios nunca cambian solos: los cambia Tito en Comercial › ⭐ Recomendaciones.
- **Comprobar que todo funciona**: `NODE_USE_ENV_PROXY=1 node --no-warnings web/probar-web.cjs` (rellena los cuatro formularios y graba un audio contra PRUEBAS, borra lo que crea, y mira la web de verdad sin guardar nada). Lo lanza cada jueves la tarea «Web: revisión y mejora (jueves)».
- `ofertas.json`: **ofertas de la semana** (fechas, nota de IVA y lista producto · precio · unidad). En la portada y /productos/ salen los nombres con el precio tapado (borroso, sin el precio real en el código), seguidos de los más vendidos de Golden (`MAS_VENDIDOS` en `construir.cjs`), 3 filas y «Descubra más productos», y el botón amarillo «Únase para ver los precios» (si `items` está vacío, la sección no sale).
- **Página privada de ofertas con precio** (2/12/2026): `/ofertas/<clave>/`. `construir.cjs` la genera en `ofertas-privada.generado.html` (fuera de `public/`, fuera del mapa del sitio, `noindex`, sin enlaces desde la web) y `worker.js` solo la sirve si la clave es la de Supabase (tabla `ajustes_privados`, fila `ofertas-clave`, en la base **real**; la web pregunta con `ofertas_clave_ok`). Se actualiza sola al publicar la web con el `ofertas.json` nuevo. Desde el 2/12 ya **no** se usa el KV para esto.
  - Ver el enlace: en la app, Comercial › ⭐ Recomendaciones › «🔗 Enlace privado de ofertas» (Abrir, Copiar, Enviar por WhatsApp).
  - **Anular el enlace y sacar otro**: por la API de Supabase, en la real (y en pruebas, para que la app naranja enseñe el mismo): `update ajustes_privados set valor = encode(gen_random_bytes(16), 'hex'), updated_at = now() where clave = 'ofertas-clave'`. El viejo da 404 al momento; no hace falta publicar. Las mismas ofertas van en la app: Comercial › ⭐ Recomendaciones (tabla `recomendaciones`, base real y pruebas).
- **«Ved lo que os ahorráis»** (31/12/2026): `/ahorro/<clave>/`, privada y sin Google. Textos y diseño en `ahorro()` de `construir.cjs` y `ahorro.css`; lo que hace, `ahorro-pagina.js`; las cuentas, `ahorro-calculo.js` (tras tocarlas: `node pruebas/ahorro-calculo.test.cjs`). El Worker pasa `/api/ahorro` a la función `comparador`. Los enlaces los crea la app (Comercial › Listas). `?b=pr` = base de pruebas.
- **Lista de ofertas** (`/lista-de-ofertas/`, Tito 2/12/2026): alta con nombre, negocio, correo o móvil y «acepto», más «Quisiera saber el precio de…» (productos de la tarifa, sin cantidades). El botón amarillo «Únase para ver los precios» lleva aquí. `worker.js` guarda con `web_lista_ofertas` en la tabla `lista_ofertas` (contacto nuevo en Comercial › Contactos con fuente «Web: Lista de ofertas»; uno que ya existía solo se enlaza, no se cambia). Marca sola si ya parece cliente de Golden. Tito aprueba o rechaza cada alta en Comercial › ⭐ Recomendaciones; a los aprobados les llega cada **martes a las 8:00** un correo con el enlace privado (`claude/05-agentes-y-tareas-programadas/LISTA_OFERTAS.md`); quien conteste «baja» pasa a estado `baja`. **Desde el 8/12/2026**: cada alta avisa al móvil, a Telegram y por **correo a ferjusanzfacturas@gmail.com** (`aviso-oficina` con `correo: true`, dirección fija; trigger `avisar_movil_comercial` → `avisar_movil_correo`, migración `20261208a`). Tras enviar, la página oculta el formulario y ofrece «Confírmelo por WhatsApp» (opcional) al 609 100 690 con el negocio ya escrito (`?enviado=1&n=`). Visible en: menú del móvil («⭐ Ofertas de la semana», no en el de ordenador porque aplastaba el logo), pie (Servicios), franja `bandaLista()` en familias y páginas de texto, enlace desde /calcular-tarifa/ y el botón amarillo de la portada. Título, H1 y 3 preguntas pensados para Google (consulta al equipo SEO y de conversión).

- **Calcule su tarifa** (`/calcular-tarifa/`, Tito 26/11/2026): mismo formulario que la tarjeta (`formTarifa()` en `construir.cjs`; el Worker pone los productos y guarda con `web_primer_pedido`). Enlazada en el menú del móvil, bajo las ofertas y en Contacto.
- **Reseñas** (26/11/2026): `/resena/` → «Escribir una reseña» de la ficha de Google (en `worker.js`). Franja `bandaResena()` en portada, guías y páginas de productos; enlace en el menú del móvil y en el pie.
- `novedades.json`: fotos y avisos del almacén (página `/novedades/` y portada).
- `construir.cjs`: diseño, catálogo (`FAMILIAS`), preguntas frecuentes, páginas nuevas y legales; genera `public/` y `archivos.generado.js`.
- **Vídeos con página propia** (29/12/2026): lista `VIDEOS` en `construir.cjs`. Hace la página `/videos/…/` (con `VideoObject` y en el mapa del sitio, lo que pide Google para enseñar un vídeo) y lo mete en las guías que diga `en`. En `novedades.json`, `"enlace"` lleva el título a esa página.
- **Vídeos en Novedades** (16/11/2026): en `novedades.json`, `"video": "/fotos/AAAA/MM/x.mp4"` y `"foto"` con su portada (.jpg). Los dos se suben al KV como las fotos (copia en `fotos/`). MP4 ligero (720 px, ver `redes/videos/LEEME.md`).
- `anadir.cjs`: añade una novedad o un artículo (lo usa la tarea automática).
- `public/estilo.css`: colores y aspecto. `public/fuentes/`: letra Inter (servida desde la propia web). Estilo «Amanecer en órbita» (20/11/2026, elegido por Tito): fondo azul noche con estrellas (CSS, sin animación), resplandor naranja de amanecer en la portada (el sol del logo), botones con degradado de fuego (`--sol-1/2/3`), cifras en dorado, tarjetas de cristal oscuro, logo claro (`logo-oscuro.png`). Revisado con Hallmark (`node .claude/skills/hallmark/scripts/sloplint.mjs web/public/index.html web/public/estilo.css --genre atmospheric`). Antes: «Claro» estilo Apple (20/11) y «Sobrio de mercado» (14/11).
- `public/wp-content/`: fotos de la web antigua (mismas rutas). `fotos/`: copia de las fotos nuevas, que se sirven desde el almacén KV de Cloudflare `ferjusanz-web-fotos` en `/fotos/…` (así el Worker no crece).
- `worker.js`: sirve la web; pasa el formulario de `/contacto/` a la función `web-contacto` de Supabase (correo a ferjusanz@hotmail.com y a ferjusanzfacturas@gmail.com —este último desde el 26/12/2026, para que salga en el resumen de correo— y, además, lo apunta en Contactos/prospectos con fuente «Formulario de la web») y manda el dominio sin `www` a `www`. `PRUEBAS` = la dirección acaba en `.workers.dev` → esa copia no la ve Google; en el dominio sí.
- `TAREA_AUTOMATICA.md`: lo que hace la tarea programada (2 veces al día). `DIARIO.md`: lo que ha publicado.
- `copiar-web-antigua.cjs`: cómo se copiaron los textos de la web antigua (no hace falta volver a usarlo).

## Fotos de Fernando
Desde el móvil, en Google Drive, carpeta **«Fotos web Ferjusanz»** (compartida con su cuenta). La tarea automática las publica en «Novedades» y en los artículos.

## Publicar
```
cd web && node construir.cjs && CLOUDFLARE_API_TOKEN=proxy-injected CLOUDFLARE_ACCOUNT_ID=9a4f085c6f3a0c2671fa344c288b3e46 npx -y wrangler@4 deploy
```
Comprobar en local (el entorno no abre `ferjusanz-web…`): `npx -y wrangler@4 dev --port 8799` y abrir http://127.0.0.1:8799.
Cloudflare no deja subir «assets» por el proxy del entorno (401): por eso los archivos van dentro del Worker.

## El día que tengamos el dominio
1. `PRUEBAS = false` en `worker.js` y publicar.
2. En Cloudflare, añadir el dominio y apuntar `www` a este Worker (y la app a `app.`). Antes, preparar el correo del dominio si hay buzones.
3. Google Search Console: dar de alta y enviar `sitemap.xml`. Ficha de Google (Perfil de Empresa) con la web nueva.
4. Si se quiere medir visitas: añadir la herramienta y actualizar la política de cookies (hoy dice que no hay cookies).
