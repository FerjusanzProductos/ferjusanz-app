# Harvey v2 — orquestador (acciones con confirmación)

Función de Supabase `harvey-v2`. Es Harvey (ver `../harvey/LEEME.md`) **más acciones que cambian datos**,
siempre con confirmación. La app normal usa `harvey-v2`; la de PRUEBAS usa `harvey-v2-pruebas` (mismo código).
**Cómo trabajar:** cambiar `index.ts`, subirlo SOLO como `harvey-v2-pruebas`; con «Autorizo publicar», subir el mismo archivo como `harvey-v2`.
`harvey` (la antigua) ya no se usa.
**Jarvis (28/11/2026):** este mismo `index.ts` se despliega también como `jarvis` (real) y `jarvis-pruebas` (pruebas). Si el nombre de la función lleva «jarvis», antepone el texto `JARVIS` (asistente de dirección, 🏢 Oficina y Telegram). Al cambiar este archivo, volver a subirlo también como `jarvis`/`jarvis-pruebas`. Telegram: `../jarvis-telegram/index.ts`. **2/12/2026**: subido como `jarvis` (real, v10) y `jarvis-pruebas` con el cierre a quien está en `sin_cifras` (Dani y Cristian).
**Ojo (23/11/2026):** la `harvey-v2` de la normal (v5) **no** es este `index.ts`: es el código del 12/11 sin «investigar empresa / crear oferta» (aparcado), solo con el lema nuevo. Para cambiarle algo antes de publicar lo nuevo, bajar lo publicado (API `functions/harvey-v2/body`) y tocar eso.

## Cómo se confirma (igual en la app y, más adelante, en WhatsApp)
1. Harvey resume exactamente lo que va a guardar y termina con la línea `[CONFIRMAR]`.
2. La app quita esa marca y enseña **«✅ Sí, hazlo»** / **«❌ No»** (en WhatsApp bastará con contestar «sí»).
3. La función solo guarda si el mensaje anterior de Harvey llevaba `[CONFIRMAR]` **y** la respuesta empieza por «sí / vale / ok / adelante…».
   Si no, la herramienta contesta «no confirmado» y no toca nada.

## Herramientas (plan)
| # | Acción | Qué toca | Estado |
|---|---|---|---|
| 1 | `apuntar_contacto`: contacto nuevo, nota, «volver a llamar el…», estado | tabla `prospectos` (nota se añade, nunca se borra) | ✔️ publicado (v216) |
| — | `crear_cliente_provisional` (ya existía) | `clientes` | ahora con el mismo sistema de confirmar |
| 2 | `previstos_dia` + `decidir_previstos`: ver previstos de un día y ✅ confirmar / ❌ quitar | `confirmar_previsto` (la misma de los botones de la app) | ✔️ publicado (v220) |
| 5 | Investigar una empresa en internet (`web_search`/`web_fetch` de Anthropic) y guardar su ficha con `apuntar_contacto` (también correo, web y redes) | `prospectos` | 🟡 en PRUEBAS (v289) |
| 6 | `tarifa_general` + `crear_oferta`: oferta con productos de la tarifa general (precios copiados, nunca de la IA); la app enseña «📄 Abrir la oferta» con la marca `[OFERTA id=…]` | `listas_precios`, `listas_precios_items`, nota en `prospectos` | 🟡 en PRUEBAS (v289) |
| 7 | Ruta de visitas: `ver_ruta`, `planificar_ruta`, `poner_visita`, `anotar_visita` (con confirmación las que escriben; nunca martes ni domingo, lo frena también la base). Sin IA: `{accion:"geocodificar"}` busca coordenadas de contactos en CartoCiudad (40 por vuelta) | `visitas`, `prospectos` (funciones `ruta_*`, `20261129a_ruta_visitas.sql`) | ✔️ `jarvis` real v3 y `jarvis-pruebas` (29/11/2026) |
| 3 | Preparar pedido desde un WhatsApp pegado | borrador (`harvey.borradores`), nunca pedido real sin confirmar | ⚪ cuando se use la app de verdad |
| 4 | Preparar recordatorios de cobro | solo texto + apuntar en `harvey.contactos`; nunca envía | ⚪ cuando se use la app de verdad |

## Coste
Igual que Harvey: cada pregunta son 1–3 llamadas a la IA (con Opus 5.5 y caché, del orden de **1–3 céntimos**;
con `HARVEY_MODEL=claude-sonnet-5-5`, bastante menos). Confirmar añade un mensaje más (≈1 céntimo).
No hay costes fijos nuevos ni cambios en la base de datos. Investigar una empresa: 1 céntimo por búsqueda (máx. 5) más lo leído, en total unos 5–20 céntimos.

**Ojo (13/11/2026):** la app naranja llama a las funciones del proyecto de pruebas (`pbeuxbwbpmlanbhhnpgy`), que ya tiene `harvey-v2-pruebas` (subida el 14/11/2026) pero aún no la clave de Anthropic. La copia `harvey-v2-pruebas` del proyecto real ya no la usa nadie.
