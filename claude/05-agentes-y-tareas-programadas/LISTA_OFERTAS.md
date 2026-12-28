# Lista de ofertas: correo de los martes

- **Pedido por**: Tito, 2/12/2026 («El correo semanal que sea el martes a las 8 am»). La lista y la aprobación: ver `web/LEEME.md` («Lista de ofertas»).
- **Tarea**: «Lista de ofertas: correo de los martes» (`trig_01SWqGhbEU7kcKCvD5Gjhuhj`), martes a las 7:57 (Madrid), para que lleguen hacia las 8:00. Despierta **la misma conversación** donde se montó (`session_01VB7xFRkS4eRUggeano8h17`), porque esa tiene el conector **Gmail** (a las tareas con sesión nueva no se les pudo poner, 2/12/2026). Sale de `ferjusanzfacturas@gmail.com`.
- **A quién**: solo las altas con `estado = 'aprobado'` de `lista_ofertas` (base **real**), que Tito aprueba una a una en la app (Comercial › ⭐ Recomendaciones). Si Tito aprueba a alguien marcado «⚠️ ya parece cliente», ese «sí» vale: se le manda.
- Correo modelo (pasado por el revisor): `lista-ofertas/correo-modelo.txt`.

## Qué hace la tarea (instrucciones para Claude)

1. `git clone --depth 1 https://gitlab.com/ferjusanz-productos/ferjusanz-app.git && cd ferjusanz-app` (si falla, leer los archivos con el conector de GitLab). Leer `CLAUDE.md` y este archivo.
2. Base real por la API de Supabase (`curl … /v1/projects/hvydnjaswdexttogsyen/database/query`, «proxy-injected» literal; si falla, conector Supabase `execute_sql`).
3. **Bajas primero**: en Gmail, buscar respuestas de los últimos 8 días a «Ofertas de la semana de Ferjusanz» (`subject:"Ofertas de la semana de Ferjusanz" newer_than:8d -from:me`). Si alguien pide la baja (o «no me escribáis», etc.): `update lista_ofertas set estado = 'baja', decidido_at = now() where lower(email) = '<correo>'`. Otras respuestas (pide precio, quiere pedir): no contestar; avisar a Tito en el resumen final.
4. **Ofertas de esta semana**: `select titulo, precio, unidad from recomendaciones where activa is not false and (desde is null or desde <= hoy) and (hasta is null or hasta >= hoy)`. Si no hay ninguna vigente, **no mandar nada** y decírselo a Tito (desde el 28/12/2026 se renuevan solas cada semana con `renovar_ofertas_semana()`: si no hay, algo ha fallado; «No hay ofertas vigentes esta semana: hay que mirarlo»). Las fechas del correo: de hoy al `max(hasta)` de las vigentes.
5. **Enlace**: `select valor from ajustes_privados where clave = 'ofertas-clave'` → `https://www.ferjusanz-frutas-verduras.es/ofertas/<valor>/`. Comprobar que abre (`curl -s -o /dev/null -w "%{http_code}"` = 200); si no, no mandar nada y avisar.
6. **A quién**: `select id, persona, negocio, email, telefono from lista_ofertas where estado = 'aprobado' and (ultimo_envio is null or ultimo_envio < hoy - 6)`.
   - Con correo: **uno por uno** (`send_message`, un destinatario en «Para», nunca copia ni copia oculta), con el texto de `correo-modelo.txt` cambiando solo: el nombre (si no hay `persona`, «Buenos días:» sin nombre), el negocio, las fechas y el enlace. Asunto: «Ofertas de la semana de Ferjusanz (DD/MM a DD/MM)». Firma «Fernando Sanz». Nada de precios en el correo (están en el enlace) ni nada inventado. Antes del primer envío, pasar uno de los correos ya rellenos por `node web/revisar-texto.cjs <archivo.txt>`: tiene que salir «Todo bien».
   - Después de cada envío correcto: `update lista_ofertas set ultimo_envio = hoy where id = '<id>'`.
   - Solo WhatsApp (sin correo): no se manda nada; ponerlos en el resumen para que Tito les envíe el enlace con «📲 Enviar por WhatsApp» de la app.
7. No tocar nada más: ni la app, ni la web, ni otras tablas, ni commits ni push. Si algo falla, no insistir y decirlo.
8. **Respuesta final** (le llega a Tito al móvil), corta: «Ofertas enviadas por correo a N: negocio1, negocio2…», «Por WhatsApp, mándales tú el enlace: …», bajas nuevas y respuestas que haya que atender. Sin correos ni teléfonos completos.
