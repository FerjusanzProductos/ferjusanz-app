# Dudas para Carmen: repasar sus respuestas y preparar las nuevas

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
   - `python3 -I scripts/banco/tpv-clientes.py --guardar`: cobros del datáfono de las 2 últimas semanas sin dueño y albaranes pagados con datáfono.
   - Lanzar `scripts/banco/dudas-albaranes.sql`: albaranes de meses anteriores sin factura y sin saber cómo se pagaron.
   - Las dos cosas en la base **real** (`hvydnjaswdexttogsyen`) con la API de Supabase.
4. Si se contestó algo nuevo, escribir a Tito un resumen corto en el chat de la app (`insert into mensajes (texto) …`). El resumen dice:
   - cuántas dudas contestó Carmen;
   - qué se apuntó solo;
   - qué no cuadra.
   No escribir nada si no hay novedades.

## Lo que NO se hace
- No tocar Golden, facturas ni cobros de Golden. Esto solo apunta en `albaran_pagos` y `dudas`.
- Nada de mensajes a clientes.
- No preguntar dos veces lo mismo: la `clave` es única.
