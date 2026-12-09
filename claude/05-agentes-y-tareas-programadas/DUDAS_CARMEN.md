# Dudas para Carmen: repasar sus respuestas y preparar las nuevas

> **QUITADO el 09/12/2026** (Tito: «Vamos a quitar lo de las preguntas a Carmen en la app. Es mucho jaleo… las haré yo de manera interna»). Sin botón en Inicio, dudas sin contestar borradas, tarea «Dudas de Carmen (L-S)» desactivada y `tpv-clientes.py` ya no crea dudas (solo con `--dudas`). No volver a crear preguntas para Carmen en la app sin que Tito lo pida. Lo de abajo queda como referencia.

Pedido por Tito el 09/12/2026: «Todas esas dudas que tendría que preguntar yo a Carmen te las va a resolver ella así… que lo pongas tú automáticamente corregido en función de lo que diga. Autorizo y permito todo».

## Cómo funciona
- En la app, pantalla **«❓ Dudas para Carmen»** (Inicio, botón azul). A Carmen se le abre sola la primera vez de cada día si tiene dudas sin contestar.
- Cada respuesta se guarda al tocarla (`responder_duda`). El disparador `aplicar_duda` la apunta sola en `albaran_pagos`:
  - albarán: cómo se pagó, o que lo debe, está anulado o va en otra factura;
  - datáfono: si los albaranes de ese cliente de ese día cuadran justo con el cobro, quedan «pagado con datáfono».
- Lo que el disparador no puede resolver queda en `dudas.aplicado` como «Lo revisa Claude…» o «Aún no están sus albaranes…». **Eso es lo que repasa esta tarea.**
- Lo que dice el banco (`albaran_pagos.fuente = 'banco'`) nunca lo pisa Carmen. Si ella dice otra cosa, sale «No cambiado: el banco dice…».

## Qué hace la tarea (cada día de lunes a sábado)
1. Leer `docs/REGLAS_INTERNAS.md`, sobre todo «Golden va un día por detrás».
2. Respuestas pendientes de repasar:
   ```sql
   select * from dudas where aplicado like 'Lo revisa Claude%' or aplicado like 'Aún no están%' or aplicado like 'No cambiado%';
   ```
   - **«Aún no están…»:** volver a guardar la misma respuesta para que el disparador lo intente de nuevo: `update dudas set nota = nota where id = …`.
   - **«Lo revisa Claude…» (datáfono):** buscar con la nota y los albaranes del cliente de ±1 día qué combinación da el importe exacto (±3 céntimos).
     - Si hay **una sola** combinación, apuntarla en `albaran_pagos` (`fuente 'carmen'`, `duda_id`) y poner en `aplicado` qué se hizo.
     - Si no, dejarlo y contárselo a Tito.
   - **«No cambiado…»:** contárselo a Tito (el banco y Carmen no coinciden).
3. Preparar dudas nuevas (no repite ninguna):
   - `python3 -I scripts/banco/tpv-clientes.py --guardar --todo`: vuelve a cruzar todo el año con lo que haya contestado Carmen (sobre todo «¿cómo suele pagar?»: los que pagan en efectivo, transferencia o recibo salen del cruce y los de datáfono entran) y apunta en `albaran_pagos` los cobros que ahora cuadran solos. Solo pregunta los cobros de las 5 últimas semanas y borra las dudas del datáfono sin contestar que ya no hacen falta.
   - Quitar las dudas sin contestar que ya se sobreentienden por otra respuesta (p. ej. un albarán de un cliente que, según Carmen, siempre paga en efectivo y está en la hoja de caja). Nunca borrar una duda contestada.
   - Lanzar `scripts/banco/dudas-albaranes.sql`: albaranes de meses anteriores sin factura y sin saber cómo se pagaron.
   - Las dos cosas en la base **real** (`hvydnjaswdexttogsyen`) con la API de Supabase.
4. Si se contestó algo nuevo, la **respuesta final de la tarea** (le llega a Tito al móvil; Tito, 09/12/2026: «Cuando conteste Carmen, vuelve a cruzarlo y reduce más. Quiero ver esas preguntas») dice:
   - cuántas dudas contestó Carmen y cuántas quedan (antes → ahora);
   - cada pregunta contestada con su respuesta y su nota, en una línea;
   - qué se apuntó solo y cuántas preguntas se quitaron al volver a cruzar;
   - qué no cuadra;
   - las preguntas que quedan, de la más importante a la menos (las 10 primeras).
   Las respuestas de **caja** (tipo `caja`) van solo ahí, nunca al chat del equipo (lo lee todo el mundo). En el chat de la app, como mucho una línea para Tito sin detalles de caja. Si no hay novedades, una línea: «Dudas de Carmen: nada nuevo (quedan N)».

## Lo que NO se hace
- No tocar Golden, facturas ni cobros de Golden. Esto solo apunta en `albaran_pagos` y `dudas`.
- Nada de mensajes a clientes.
- No preguntar dos veces lo mismo: la `clave` es única.
