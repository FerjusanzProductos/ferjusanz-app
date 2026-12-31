# Reglas internas de Ferjusanz (productos, pedidos y facturación)
Acordadas con Fernando Sanz. Cualquier sesión de Claude o persona que toque la app debe respetarlas.

## Patatas
- **Patata general** = la de más volumen, la que se compra a diario. En las facturas de proveedor aparece como
  P.C. / patata consumo / hostelería / nueva / jelly. Se pone a **todos los clientes que no piden agria**.
  - «Patata especial para freír» es la que se compra a **Ibérica Patatas Selectas**; a veces es variedad **jelly** (Tito, 14/12/2026).
  - **AHORA (temporada de patata nueva): 09-F «Patata nueva esp. freír»** — en el albarán: «Patata nueva esp. freír».
  - **Dentro de unos meses**, cuando la patata ya venga vieja y se sobreentienda que no es nueva: pasa a
    **01-F «Patata esp. freír»** — en el albarán: «Patata esp. freír». Fernando avisará («cambio de temporada patata»).
- **01 Patata Agria**: SOLO para quien pide agria. Se compra como agria y se vende como agria, con su precio de compra original.
- **Patata de guarnición** («P.C. SACO 10 KG GUARNICIÓN») = **06 Patatas de tornear**.
- **Patata Monalisa** (COSAN01): aparte. Lavandera y El Rincón Banchero (Peninsular) llevan agria + Monalisa.
- Hay clientes que en otra época del año pasan de patata nueva a agria: se cambia su pedido fijo.
- No confundir códigos: 09-F nueva esp. freír · 01-F esp. freír (más adelante) · 01 agria.
- **Pedidos que dicen solo «patata»** (Tito, 2/12/2026): se pone la **patata general** (ahora 09-F nueva esp. freír), salvo clientes que en Golden piden siempre **Agria** (p. ej. La Figal).
- Proveedores habituales de patata: sobre todo **Ibérica Patatas Selectas**, también **Hermanos de Diego** y **Copace**.
  La regla del lector de facturas (fcReglaPatata) vale para cualquier proveedor; no dar por hecho el proveedor.
- La ganancia de cada patata se calcula con SU precio de compra.

### Cambio de temporada (09-F → 01-F) — solo cuando Fernando lo pida
1. `public/index.html`: `const PATATA_GENERAL = '01-F';` (y subir la versión en `public/sw.js`), publicar. También en `supabase/functions/whatsapp/index.ts` (`afinar`, `"09-F"`) y volver a subir la función.
2. Supabase: activar 01-F; en `lineas_habituales` cambiar producto 09-F → 01-F; en los previstos sin confirmar, igual;
   desactivar 09-F cuando ya no queden pedidos con ella. Copiar a 01-F el precio de compra vigente.
3. Avisar a la secretaria para que use 01-F en Golden.

## Tomates
- **El tipo real lo decide la compra**: pera, bola, ensalada, Rambo… se elige en el mercado, cliente por cliente, según precio y calidad.
  Los tomates de los pedidos fijos son una **estimación** (no fiarse); suele coincidir en volumen con la factura de compra.
- La **hoja de compra** muestra un **total de tomate** para comprar por volumen.
- El **albarán** puede llevar el tomate real (no es la factura); la secretaria lo pasa a Golden como corresponda.
- **El Rambo existe** de verdad, pero muchas veces se apuntaba Rambo siendo tomate ensalada (y pera siendo bola).
- Lector de facturas (fcReglaTomate), para cualquier proveedor:
  cherry / cherry pera / cherry rama → **166 Tomate Cherri** · Daniela / Long Life / ensalada → **91-EN Tomate ensalada** ·
  Mar Azul → **91-AZ Tomate Azul** · maduro → **91-M Tomate maduro (salsa)** · bola → **92** · raf → **91-C** · rosa → **91-G** ·
  rambo → **91-B** · rama → **91-E** · beef → **91-BE** · pera → **91-D**.
- 08/11/2026: corregidas compras mal apuntadas (380 kg de Daniela salían como «Berros»; Long Life/Mar Azul/Maduro como «Tomate 1ª»; cherry como pera/rama).

## Cebollas
- **Cebolla general = 21 «Cebollas Gordas Calibre 2-3»** (la que más se vende: 10.533 kg a 79 clientes jun–oct 2026). Se pone a todos salvo que pidan otra.
  En las facturas: «cebolla saco», «cebolla caja», «cal. 3».
- Especiales, solo si las piden: morada/roja → 25 · dulce (Fuentes) → 27 · pelada → 26 · butis → 22 · 1x1 → 21-1 ·
  cebolleta → 24 · cebolleta china → 24-A · cebollino → 23 · chalota/escalonia → 27-C. Lector de facturas: fcReglaCebolla.
- 08/11/2026: corregido «CEBOLLA SACO 25 KG CAL 3» (estaba como Cebolla 1x1).

## Más familias (lector de facturas: REGLAS_FAM)
- **Naranja zumo** de la factura = fruta para zumo (**42**), NO el zumo embotellado (42-Z; en Palacios viene como «ZM-ZUMO NARANJA»). Naranja mesa/navel/lane/late → 42-C · naranja 2ª → 42-B.
- Limones → 40 · banana → 104-C · plátano extra/cuqui → 104 · resto de plátano → 104-B · plátano macho → 104-A.
- Pimiento rojo/verde sin más = **extra** (111 / 110); 2ª solo si la factura lo dice (111-B / 110-B). Italiano 118 · padrón 151 · guernica 152.
- **Ajos caja = ajos enteros (30)**, no pelados; ajo pelado → 34.
- Aguacate (122) y lechuga iceberg (94-C) se compran **por caja**. Lechuga romana/bandeja → 168.
- Zanahoria 159 · calabacín 108 · berenjena 251 · pepino 116 · melón 93 · sandía 96 · perejil 165 · manzana golden 105.
- 08/11/2026: corregidos AJOS CAJA (sin producto / como pelado), PIMIENTO ROJO y VERDE (sin producto), NARANJA ZUMO (como zumo embotellado),
  NARANJA MESA y LECHUGA ICEBERG (a productos desactivados), AGUACATE (sin producto); precios de compra recolocados.

## Abreviaturas y más familias (08/11/2026)
- Abreviaturas de las facturas que entiende el lector: PIM. = pimiento · TTES. = tomates · NAR. = naranja · CEB = cebolla · A.P. = ajo pelado ·
  MAN = manzana · CLEM. = clementina · CALIF = california · P.P. = patata pelada.
- Pimiento lamuyo/california = pimiento rojo/verde (extra; «II» = 2ª). Mandarinas (Clemenules, Oronules, Primasole…) → 45 (2ª → 45-B).
  Kiwi → 98 · red delicious/starking → 153 · lima → 43 · caqui/kaki → 275 · mix frutos rojos → 897-B · nuez → 200 · cogollo → 167 · remolacha → 32.
- Patata pelada: bolsa → 10 · bravas → 10-BR · bastón → 10-BA · dado → 10-D · panaderas → 10-P. Ajo pelado bolsa → 34.
- Corregido: «P.P. BOLSA BRAVA» estaba como Breva (fruta); «PIM. CALIF ROJO II … NEGRA» como Pimienta negra; «P.P. BASTÓN AGRIA» como Patata Agria;
  32 textos de compra recolocados.

## Nombres que confunden (Fernando, 09/11/2026)
- **Tomate Daniela = tomate ensalada (91-EN)**, siempre.
- **Ensalada campestre** («ENSALADA CAMP» en las facturas de Perichán) = **mezclum** → 137-P «Ensalada Campestre». Las bolsas de «Lechuga mézclum 500 g» de las listas son este producto.
- **Lechuga romana (168)** = «Lechuga (2 unidades)» o «bolsa de lechuga». NO confundir con mezclum, campestre ni brotes de lechuga.
- **Plátanos**: hay varios. El «plátano canario» de las listas es el de **1ª (104-B)**.
- **Naranja calibre 5** = **naranja de zumo (42)**.
- **Cebollas**: todas son nuevas. La «cebolla nueva» de las listas es la **cebolla gorda (21)**. La **pequeña calibre 5** es la **20**.
- **Manzana caja** = **golden (105)** de calibre 24 aprox., en caja de unos **7 kg**.
- **Melón** = **piel de sapo (93)**. Ahora viene de **BRASIL** (en España ya no es época): que conste en la procedencia del lote.
- **Patata pelada**: la buena es la de **EL PARLEÑO**, no la de La Ibérica. El Parleño ha subido el precio.
- **Huevos**: se compran a **PATATAS DEL OLMO** (PYFEM) a **1,85–2,00 €/docena** (noviembre 2026); mandan la factura a final de mes.
- **Perejil** (y otros detalles): a veces se regala. En las listas puede quedar por debajo de la compra a propósito.
- **Colectividades** (colegios, residencias, escuelas infantiles) gastan mucho **bananas, pera conferencia y pera de agua** de varios calibres.

## Unidades (Fernando, 10/11/2026)
- **La unidad de cada producto es la del libro de VENTAS** (y el de compras): fijarse siempre en cómo lo hacemos nosotros.
- **Iceberg y aguacate** se venden por caja o por pieza: son productos distintos (94-C caja / 94 pieza; 122 caja / 122-P pieza).
- Ejemplos: **frambuesa → bandeja**, **arándano → bandeja**, **mora → bandeja** (nunca «pieza»). Ensalada campestre → bolsa.
- Al apuntar un precio a mano o leer una factura, usar esa unidad; si la factura viene en otra, convertir o avisar.
- **Piparras = por BOTE** (Fernando, 11/11/2026), no por pieza.
- **En Mercamadrid solo se compran cajas enteras** (Tito, 2/12/2026): si piden 2 kg de tomate, se compra la caja entera. Las hojas de compra y de carga dicen, para cada formato de caja del producto, cuántas cajas hay que comprar y cuánto sobra («Caja de 6 kg: 1 caja, sobran 4 kg»), y las listas por cliente dicen de qué caja sale cada línea. Formatos: «📦 Formatos» (kilos por caja/saco), «se compra por» de la ficha y los sacados de las compras de Golden (tabla `cajas_compra`, `scripts/cajas-golden.mjs`).
- **La ficha manda sobre Golden en las cajas** (Tito, 2/12/2026): los formatos deducidos de las compras de Golden (`cajas_compra`) pueden fallar. Si en la ficha está «se compra por … trae …», solo vale eso. **Ensalada Gourmet (137) = caja de 4 bolsas** (Golden decía 2).
- **Formatos de las facturas de proveedores** (Tito, 2/12/2026): lo que pone la factura («SACO 25 KG», «BOLSA 5 KG», «C6 kg») va a `cajas_compra` con origen `factura` y manda sobre lo de Golden. **Patata = saco de 25 kg.** Patata lavada saco 15, de tornear saco 10, peladas bolsa 5, cebolla gorda saco 25 / 15 o caja 10, cebolla pelada bolsa 5, ajos caja 6, ajo pelado bolsa 1, zanahoria bolsa 5, legumbres saco 10.
- **Los formatos cambian según el día, el proveedor y la época** (Tito, 2/12/2026): no hay que preguntarle uno por uno; manda lo que diga la línea de la factura del proveedor (`scripts/cajas-golden.mjs` la lee sola: «SACO 25 KG», «BOLSA 1 KG», «C6 kg»). Confirmado por Tito: escarola en bolsa caja de 2 bolsas, ajo pelado bolsa 1 kg, jengibre caja 5 kg, ajos caja 6 kg, patata de tornear saco 10 kg, patata lavada saco 15 kg (a veces en caja), pera conferencia caja de 12 kg (según calibre). **Sin formato fijo**: espárragos (no se les pone caja). **Plátano**: en Golden a veces se vende la banana como plátano, por eso sus compras no cuadran; el plátano de verdad viene en caja de 17 kg (factura). **Banana: caja de 10 kg** (Tito, 2/12/2026; Golden decía 18,5). **Si piden plátano o banana en kilos o en piezas** (Tito, 2/12/2026; **unas 5 piezas son 1 kg**), no se sabe cuál se les dejará: la hoja de compra suma esos kilos (las piezas, entre 5) y recomienda plátano (104, 104-B) o banana (104-C) según lo que deje menos sobrante con cajas enteras. El plátano macho va aparte. Varios formatos: cebollas, fresón (2, 3 o 5 kg), setas (caja o bandeja), naranjas.
- **Lo suelto se pasa a bultos enteros** (Tito, 2/12/2026: «20 sacos y 50 kg de patatas son 22 sacos»): en la hoja de compra, si un producto se pide en sacos o cajas y además en kg, y ese bulto tiene un solo peso, los kg se pasan a bultos enteros y se suman. Si hay varios pesos posibles (cebolla gorda 15 o 25), no se junta y salen los dos cálculos.
- **Formatos editables a mano** (desde v208): pantalla «📦 Formatos de compra y venta». Lo que se ponga ahí manda sobre la lista fija de la app. Si se compra distinto de como se vende, se apunta «se compra por» y cuánto trae.
- Desde el 11/11/2026 la unidad buena está en la ficha de cada producto (unidad de venta y precio por unidad). Lista aplicada: `supabase/migrations/20261111b_unidades_libro_ventas.sql`.
- En la app: lista fija `UNIDAD_LIBRO` y función `fcUnidadLibro` de `public/index.html` (arándano/frambuesa/mora → bandeja, campestre/mezclum → bolsa; si no, la unidad de venta del producto). Unidades nuevas que diga Fernando: añadirlas ahí.

## Facturas de proveedor que llegan tarde (12/11/2026)
- La compra se apunta **en el día de la factura** (el escrito dentro), no en el día en que llegó el correo. Si la fecha leída es rara (más de 45 días antes o en el futuro), se usa el día de llegada y se puede cambiar a mano al revisarla.
- Mientras no llega la factura, la ganancia usa el último precio conocido marcado **⏳ provisional** y se corrige sola al llegar.

## Último precio de compra: SIEMPRE el de fecha más nueva (Tito, 13/12/2026)
- Tito: «quiero que des el último precio de compra… por fecha. Esto siempre… que sea de todo en general». En **cualquier sitio** (app, listas automáticas de hostelería y colectivos, albaranes, mensajes), el precio de compra de un producto es el de la **compra con la fecha más nueva**, venga de donde venga: compra registrada (`lotes` + `compras.fecha`), factura leída (`tarifas_compra`, `lineas_factura_leida`), anotado a mano (`precios_compra_dia`) o Golden (`golden_compras_lineas`).
- Las consultas van **ordenadas por fecha, lo más nuevo primero** (Supabase devuelve como mucho 1.000 filas: sin orden se quedaba con unas cualquiera y salían precios de hace semanas).
- Las listas automáticas se recalculan solas también al apuntar una compra registrada (disparador en `lotes`, migración `20261254a`).
- **Cuenta aunque nadie haya registrado ni abierto la factura** (Tito, 29/12/2026): al buscar un precio de compra, la app lee sola las llegadas en los últimos 7 días. Lo leído de un papel **sin proveedor** (p. ej. una factura nuestra a un cliente reenviada al correo) sale al final con «⚠ compruébalo» y nunca como «el más nuevo». Cada precio lleva ▲▼ frente a la compra de un día anterior en la misma unidad (primero la del mismo proveedor). Si la factura no dice la unidad y el precio no cuadra, sale «¿caja?» o «¿unidad?», no «kg»; y las listas de clientes no se mueven con ese precio: avisa para ponerlo a mano. «VALENCIA LATE» es 42-C (confirmado por Tito, 29/12/2026).

## Nombres de proveedor y variedades: el precio de compra va con su producto (Tito, 17/12/2026)
- Tito: «que automáticamente productos así se sepan cuando yo pregunto por precio de compra. Cualquier producto, como nos lo ponen en la factura o como lo ponemos nosotros».
- Al preguntar el precio de compra de algo, buscarlo por **los tres nombres**: el nuestro (`productos.nombre` y `productos.alias`), el de la factura del proveedor (`alias_compra.texto`, `lineas_factura_leida.texto`) y el de Golden (`golden_compras_lineas.descripcion` / `producto_codigo`). Dar el precio más nuevo de cualquiera de ellos (regla de arriba) y decir con qué nombre venía.
- Una variedad que nosotros apuntamos como otro producto se guarda como **alias** de ese producto (así la lectura de facturas y la app lo reconocen solas). Ejemplo: **tomate asurcado = Tomate raf (91-C)**; en Golden se apunta como Tomate raf. «Asurcado azul» sigue siendo Tomate Azul y «asurcado maduro», Tomate maduro (salsa).

## Aviso de margen (Fernando, 11/11/2026)
- **No hay un margen mínimo fijo.** Se compara cada producto con **su propia media de compra de los últimos días** (14 días) y se avisa **cuando sube**, con lo que se pierde de margen frente al precio de venta de Golden. Pantalla «📈 Suben» en Precios de compra.

## Tarifa de colectividades: compra + 0,20 € (Tito, 22/11/2026)
- La lista **«Colegios, residencias y escuelas infantiles»** = **última compra + 0,20 €** por producto, siempre. Se recalcula sola al apuntar una compra (factura leída en la app o compras de Golden): función `recalcular_listas_auto()` y columna `margen_auto` de `listas_precios` (migración `20261208a`).
- **Precios fijos** (no los toca el cálculo): patata especial freír (09-F) **0,57 €/kg** y patata agria (01) **0,64 €/kg** y **perejil a 0 €** (se regala) y **lechuga iceberg por pieza (94) a 0,90 €** (Tito, 23/11/2026; el mix de frutos del bosque fuera de la lista).
- **Cajas: + 0,30 € por cada kilo que trae la caja** (Tito, 23/11/2026; columna `margen_kg_caja`). Kilos por caja en «📦 Formatos»: aguacate 4 · lima 4,3 · champiñón 2,5 · manzana 7 · tomate raf 7,35 · yuca 18. Si no se saben los kilos, + 0,20 € y avisa en el correo.
- En la lista solo van productos que **se compran**: fuera los que no tienen ninguna compra apuntada, la Ciruela Claudia y la patata repetida (Tito, 22/11/2026).
- «Última compra» = la más reciente (por fecha) entre las compras registradas (`lotes`), `tarifas_compra` y `golden_compras_lineas`. Si la unidad de compra no es la de la lista (kg frente a manojo, caja o pieza), **no se pone precio**: queda en «para contrastar», salvo que «📦 Formatos» (`formatos_producto`) diga cuántos kilos trae la caja o pieza: entonces precio del kilo × kilos (sacado de las facturas, neto ÷ bultos; Tito, 23/11/2026). Champiñón 2,5 kg/caja · melón 4 kg/pieza · tomate raf 7,35 kg/caja · yuca 18 kg/caja · manzana 7 kg/caja · acelgas 8 manojos por bulto (1,18 kg/manojo) · apio 4 manojos por bulto (1,41 kg/manojo).
- Cada día, en el correo de «Comercial del día» (punto 4, `scripts/tarifa-colectivos.mjs`): cambios, lo que hay que contrastar y la lista completa. Lleva precios de compra: solo para Tito, no en `resumen_comercial`.
- Las **limas** se venden **por caja** en todas las listas.
- **Precios que se mandan a colegios nuevos** (Tito, 26/11/2026: «a ellos les bajes 20 céntimos… No te digo que bajes los que hay en la web»): los productos que estén en las **ofertas de la semana de la web** (`recomendaciones`) van al **más barato** entre la lista de colegios y la **oferta de la web − 0,20 €**, pero **nunca por debajo de compra + 0,10 €**. El resto, a precio de lista. La web no se toca. **Las patatas, siempre a precio de la lista de colectivos, sin descuento** («las patatas son igual que los colectivos… No lo confundas»).
- **Un PDF de precios por tipo de cliente** (Tito, 26/11/2026: «¿cómo se te ocurre… precio para colegios y residencias?»): a un colegio, «Precios para colegios»; a una residencia, «Precios para residencias». **Nunca** un PDF con los dos nombres juntos. Generadores en `docs/colegios/`.

## Tarifa de hostelería: compra + 0,40 € (Tito, 23/11/2026: «0,40. Con las excepciones que ya había»)
- Igual que la de colectividades (mismo cálculo automático), con **+ 0,40 €** y **las cajas + 0,40 € por kilo** (Tito, 23/11/2026: «Si. Cambia») con su peso en el nombre.
- Fijos: patata agria **0,66**, patata nueva esp. freír **0,60**, perejil **0**, lechuga iceberg **por pieza 1,00**.
- Fuera lo que no se compra (ciruela, mix de frutos del bosque, aguacate repetido, canónigos, brote de lechuga, cebolla pequeña, naranjas de mesa, tomate bola).
- **Restaurantes Río (Río 1 y Río 2, mismos dueños): patata pelada a 1,45 €/kg en todos los cortes** (Tito, 17/12/2026: «Al río en general, porque es de los mismos jefes. Es a 1,45»). El 15/12 se les mandó por error a 2,45. Lo que se les mande a uno vale para el otro.
- **Restaurantes Río: lechuga iceberg a 1,00 € la pieza** (caja de 10 piezas, 10,00 €) (Tito, 17/12/2026: «Vamos a ponérsela a 1 euro la pieza»).
- **Restaurantes Río: aguacate Hass por caja (unos 4 kg): normal 18,00 € y maduro extra 21,00 €** (Tito, 17/12/2026: «El aguacate ponlo a 21€ caja el extra y pon a 18€ caja aguacate a secas»).

## Pedidos
- Los pedidos fijos generan **previstos** (2 semanas por delante, cada madrugada). Se confirman el día antes (✅) o se quitan (❌).
  Más allá de 2 semanas, el calendario los calcula al momento.
- **Previstos y compra** (Tito, 3/12/2026): los previstos **sin confirmar NO se suman a la compra**; salen aparte como «⏳ Posibles» en Compras › Qué comprar (con ✅/❌). Cuando entra el **pedido de verdad** de ese cliente para ese día (WhatsApp, a mano, Dani…), **el previsto se descarta solo** (queda anulado con la nota «Descartado solo: llegó el pedido de verdad»); nunca se juntan los dos.
- **No se pudo llevar → pasar a mañana** (3/12/2026): el pedido va al siguiente día de reparto (salta el domingo), el primero y «URGENTE: llegar pronto». Su género **ya va en la furgoneta: no se vuelve a comprar** (sale en «🚚 Ya en la furgoneta»).
- **Lo comprado es de todos** (3/12/2026): lo que marca uno en Qué comprar lo ven los demás. Si después de marcarlo entra o sube algo, sale **«🆕 Compra extra»** en rojo y llega un **aviso al móvil de todos** los que tengan «🔔 Avisos» activados.
- **Albarán** (Tito, 3/12/2026): un pedido no se entrega sin albarán, y el albarán lleva siempre peso y precio. **Se hace solo** en cuanto el pedido tiene todo pesado y con precio (lo que va a 0 o «No hay» no cuenta).
- **Precio según la compra** (3/12/2026): al poner precios, colectivos = compra del día + 0,20 € y hostelería = + 0,40 € (cajas + 0,30/+ 0,40 por kilo); los precios fijos de las tarifas mandan. Qué tarifa lleva cada cliente: su ficha (`tarifa`) o, si está vacía, el nombre (colegio, residencia, escuela, facultad… = colectivos).
- Pantalla **Semana**: mover pedidos de día («solo esta vez» o «siempre») y ordenar el reparto.
- **📆 Pasar a otro día** (botón en el previsto o deslizar su tarjeta en Preparar): lo mismo que Semana, eligiendo el día de una lista o la fecha.
- **«Contador a cero»**: en la app de PRUEBAS, botón «🔄 Poner contadores a cero» (Copia de seguridad, solo admin; albaranes de prueba en la serie PRUEBA-F). En la base REAL no existe: allí, `supabase/contador_a_cero.sql` solo si Fernando lo pide con esas palabras.
- **Los números de albarán salen de los talonarios físicos** (Tito, 9/12/2026): suele haber 4 o 5 talonarios abiertos a la vez (los de urgencia, para hacer una nota a un cliente…), así que en Golden los números **no van en orden de fecha** y hay saltos. Es normal. Un albarán va **nulo** si tiene tachones, si se equivocó la suma a mano o si el cliente de la ruta «de preguntar» no quiso nada.
- **Numeración de albaranes**: cuando se empiece de verdad, la app **sigue la numeración que ya se tenía** (Golden, serie F). Fernando avisará y dirá el último número; entonces `setval('public.albaran_f_seq', <último + 1>, false)` en lugar de empezar en 1.

## Albaranes para WhatsApp mientras no se usa la app (Tito, 12/12/2026)
- Cuando Tito pide «hazme un albarán para X» para mandárselo él por WhatsApp: `docs/albaranes-whatsapp/<fecha>-<CLIENTE>.json` y `NODE_USE_ENV_PROXY=1 node scripts/albaran-whatsapp.mjs <ese .json>` → PDF y JPG en la misma carpeta. Se guarda siempre solo (el JSON queda como registro con lote, compra y de dónde sale cada precio) y se sube a GitLab.
- **Precio**: si Tito dice «margen de X» = **compra de hoy o ayer + X** (p. ej. tomate + 0,15). El resto, **lo que ese cliente paga en Golden** (último precio); si nunca lo llevó, **lo que vendemos ese producto en Golden** (mediana de 30 días), **no la lista Hostelería**, que va por debajo (Tito, 12/12/2026: «¿por qué no pones para ganar?»); si no, compra + 0,40. Nunca por debajo de compra + 0,15.
- **Lotes**: los de lo comprado **hoy o ayer** (tabla `lotes`); si no hay, la línea va sin lote.
- Peso aproximado cuando piden por unidades o cajas (caja de tomate ensalada 6 kg, manojo de apio ~1,4 kg): se avisa a Tito para que ponga el peso real.

## Imprimir
- **Lo único que se imprime es la hoja de COMPRA y la hoja de CARGA** (la de carga, con todos los clientes preparados).
- **Hoja de compra en el orden en que la escribe Tito** (3/12/2026): **verdura** (lechugas primero, luego todos los tomates, pimientos, padrón, calabacines, berenjenas y el resto: zanahoria, calabaza, pepino…), **fruta** (manzanas, peras, naranjas, piña, banana, aguacate…), **patatas, cebollas, ajos, huevos y limones** (con legumbres y lo pelado o cortado de El Parleño) y, al final, lo **suelto** que no va en cajas enteras y se compra en otros puestos (Móstoles, Perichán…: hierbas, manojos, mezclum, micro, setas de bandeja, champiñón). Código: `GRUPOS_COMPRA` en `public/index.html`.
- **Hoja de compra en PDF: una hoja, máximo dos** (Tito, 3/12/2026; la de **carga puede ocupar varias**, con letra normal, para que se lea bien). Si no entra, la compra baja algo la letra (nunca de 6,5 pt) y quita lo repetido (dirección de clientes, «quién lo pide» en cada producto, que ya va en «Por cliente»).
- **Tick de comprado** (Tito, 3/12/2026, a petición de Fernando padre): en la Hoja de compra se marca lo comprado, a quién y, si se sabe, el precio. Se guarda en `compra_dia` (lo mismo que Compras › Qué comprar) y el precio en el precio de compra del día. Sale también en «Por cliente» y en el PDF. La app recuerda a quién se compró la última vez cada producto.

## Albaranes: ENVIADOS, no impresos
- El **90-95 %** de los albaranes **ya no se imprime**: se envían al cliente por su **portal de clientes** (se carga solo al marcar la entrega) o por WhatsApp/correo/QR. Se dice «albarán enviado», no «albarán impreso».
- Excepción: clientes marcados en su ficha con **«📄 Quiere el albarán en PAPEL»** (no se manejan con el móvil). En Preparar llevan la etiqueta «📄 Papel» y en su albarán sale abierta la opción de imprimir.
- La copia **ROSA** (oficina, con el código de Golden) se ve **en pantalla**, sin imprimir.
- Lo que no se lleva («No hay», no disponible o «Se compra después») sale en el albarán como **«No servido»**, sin precio ni importe (12/11/2026).

## IVA y albaranes
- **Clientes 🔵 azules y 🟠 naranjas** (Tito, 8/12/2026). En la app **no se dice «sin IVA» ni «con IVA»**: se dice **azul** y **naranja** (antes azul y dorado; el campo de la base sigue siendo `clientes.sin_iva`). Lo sabe todo el equipo (guía «Clientes azules y naranjas», para todos), pero al cliente no se le dice el color.
  - 🟠 **Naranja**: paga el albarán entero, con IVA, y recibe su factura.
  - 🔵 **Azul**: **paga siempre en efectivo** (Tito, 8/12/2026; al cobrar, la app pone «efectivo» sola) y se le cobra sin el IVA (la rebaja de abajo). No necesita la factura; **si la quiere, paga el IVA y pasa a naranja**.
  - **Desde el 1/1/2027 la empresa hace la factura de todos, azules incluidos, y todo va a Jorge** (hasta que haya algún cambio).
  - **Lo puede marcar cualquiera del equipo** (Tito, 8/12/2026: «también lo podría hacer Carmen y todos»): arriba de la ficha del cliente, botón «🟠 Naranja / 🔵 Azul» (pide confirmación). Carmen además tiene «Tu plan de hoy» › «🔵🟠 Marcar clientes» (`clientes.color_revisado` = cuándo se confirmó; vacío = sin revisar, cuenta como naranja). Es una de sus tareas hasta que estén todos.
  - **Caja**: el efectivo de los naranjas va a la **Caja 1**; el de los azules, a la **Caja 2** (en «Entra efectivo» la caja la elige quien apunta y no cambia sola, Tito 10/12/2026; los cobros de albaranes sí van solos por su color). Las dos cajas van a Jorge.
- Clientes en azul (sin IVA) a 10/11/2026: **Bar Camarero (BACAM)**, **Bar Andorra (BAAND)**, **Bar Delfín** (ficha provisional) y **Frutas Pedro** (= SKUB, Frutas Skuby, Zbigniew Dudzik). **Bar La Torre (PVP) es naranja** (Tito, 29/12/2026; antes estaba aquí como azul). Pendiente: que Fernando confirme el resto de la lista.
- **«Bar Delfín» y «Bar Delfines» (DEFINES) NO son el mismo cliente** (Fernando, 16/11/2026). Son dos fichas distintas: Bar Delfín es sin IVA (azul); Bar Delfines (DEFINES) va con IVA. No juntarlas ni confundirlas.
- **Desde el 19/11/2026 (Tito): a los azules se les trata igual que al resto**: albarán y factura con su IVA, sin la línea «Descuento por productos». El IVA se declara entero. Al cobrar, el repartidor les rebaja a mano unos euros (como mucho el IVA del albarán) y queda apuntado como cobro «🔵 Rebaja cliente azul» (antes «Descuento sin IVA»; no es dinero; esa diferencia la pierde la empresa). Sale aparte en la caja del día, en «Por repartidor», en el resumen del día y en el Excel de cobros. Nada se esconde: no se lleva ninguna venta fuera de la facturación.
- **Hasta el 31/12/2026 se factura en Golden Soft**, no desde la app. **Desde el 1/1/2027 se factura en la app** (plan en `docs/PLAN_FACTURACION.md`). La copia ROSA del albarán muestra el nombre interno y el código para teclearlo bien.

## Lote en las facturas de Golden (Tito, 09/12/2026)
- Cada producto lleva **el lote real que se apuntó en Golden** («Nº Serie» de la línea, el mismo que sale en la factura de Golden), línea por línea. Tito: «que salga del lote que pertenece a su factura original de Golden».
- Sale en todo: factura de Golden en la app, su albarán, «Su página» / ver como cliente, estado de cuenta, PDF, JPG y Excel.
- Si Golden no tiene lote en esa línea: «lote no registrado» (desde el 28/10/2026; antes, nada). Si una línea tiene varios lotes, salen todos separados por comas.
- La nota de los documentos (la ve el cliente, sin nombrar Golden): «Lote: el anotado en cada producto del albarán al servirlo. «Lote no registrado»: no se anotó.»
- Las facturas que haga la app (desde 2027) llevan el lote **asignado** en la trazabilidad del albarán.
- Datos: tabla `golden_series` (copia de la tabla «Series» de Golden, solo ventas) y las funciones `lote(golden_lineas)` / `lote(golden_albaran_lineas)` (`20261251d_lote_real_golden.sql`). La línea de factura se empareja por factura + albarán + producto (y por orden si el producto se repite en el mismo albarán); la de albarán, por su Contador.
- (Hasta el 9/12/2026 se deducía de la última compra; se quitó al ver que Golden sí guarda el lote.)

## Qué debe un cliente (Tito, 09/12/2026)
- A muchos clientes se les factura **una vez al mes, a final de mes**. Lo que **debe** es lo de las **facturas pendientes** (p. ej. Las Tejas: 275,17 € de noviembre). Los albaranes del mes en curso aún sin facturar son normales: se enseñan en su cuadro y **se suman a lo que debe en todas partes, también para el cliente** (página, importe de la transferencia, PDF, Excel y mensajes) (Tito, 29/12/2026: «si debe eso tendrá que salir eso. Y en todos igual»). Un albarán que ya va en una factura no cuenta suelto.
- **Albaranes sin facturar y sin cobrar** (Tito, 29/12/2026, por La Barrica): los que en Golden van «pendiente» (11) y no tienen ningún cobro anotado salen en un recuadro amarillo del estado de cuenta (su página, ficha, PDF y Excel), aparte de las facturas. El total con las facturas es el mismo para la oficina y para el cliente, y es el que piden los mensajes de recordar el pago. A quien solo debe albaranes, el mensaje le manda su página sin reclamarle. Los «contado» (00) no se cuentan como deuda; los azules, solo si consta «lo debe».
- **Cómo paga cada cliente** sale debajo de lo que debe (ficha y Deudas): la nota de su ficha, con qué ha pagado (banco, caja o lo dicho por Tito; los azules no lo llevan) y cuántos días tarda de media en las facturas a crédito. Si no tiene día de pago, la nota de la ficha empieza por «Sin fecha fija…» y la app deja de decir «suele pagar hacia el día N», también en el mensaje al cliente.
- **La Barrica (BARR)** (Tito, 29/12/2026): no tiene fecha fija de pago; deja acumular y paga de golpe (p. ej. 1.000 €), **siempre con tarjeta, en el datáfono** al llevarle el pedido.
- Si paga un albarán al entregar otro, se apunta en el albarán (Golden «a cuenta» u observación) y la app lo descuenta de su factura.

## Envío del albarán al cliente (desde 10/11/2026)
- **Correo:** automático al marcar la entrega, desde fernandosanzalba@gmail.com, al correo de la ficha o al que dejó el cliente con el QR **solo después de que la oficina lo acepte** («✅ Guardar en su ficha»). Fernando, 16/11/2026 (auditoría de seguridad): así nadie con un enlace suelto se apunta solo.
- **WhatsApp:** hasta nueva orden lo manda **cada repartidor desde su propio WhatsApp** (botón que sale al marcar «Entregado»). Si el cliente no tiene móvil, el repartidor lo escribe y queda apuntado en «Móviles y correos de clientes».
- **En marcha (Tito, 22/11/2026):** envío automático por WhatsApp desde el 609 567 354 (coexistencia de WhatsApp Business con la API de Meta). Ver `docs/PENDIENTES.md` y `docs/PLAN_WHATSAPP.md`. Mandar mensajes o precios solos: **solo a los clientes que marque Tito**.


## Lo que se puede decir de la empresa (Fernando, 15/11/2026)
- **No decir «cosecha propia»** (no la hay) en web, presentaciones ni mensajes: «agricultores de confianza» y «elegido cada madrugada». **Nunca nombrar Mercamadrid** en nada que salga fuera (lo exigió Mercamadrid el 15/12/2026). **Excepción (Tito, 31/12/2026: «Pon que es género fresco de Mercamadrid diario»)**: en los textos para clientes de la app (firma, guiones, presentaciones, socios, vídeo, `nuevos-clientes`) va solo la frase «género fresco de Mercamadrid a diario»; nunca «mayoristas en», «puesto en» ni «años en Mercamadrid». Listados, web y artículos siguen sin nombrarlo (`web/revisar-texto.cjs` lo sigue bloqueando).
- **Años**: «**más de seis décadas**» en las frases («impacta más», Fernando, 16/11/2026) y «**+60 años**» en las cifras; antes se ponía 40, mal.
- **Qué somos** (Fernando, 16/11/2026; Tito añadió setas, champiñones y legumbres el 20/11/2026: «mucha gente no sabe que lo vendemos»): «Ferjusanz: **patatas, frutas, verduras, huevos, setas, champiñones y legumbres**» (en ese orden), nunca solo «frutas y verduras». Siempre «setas **y champiñones**» (el champiñón no se ve como seta). Siempre en **plural** (Tito, 20/11/2026), también en logos y franjas: dos renglones «PATATAS · FRUTAS · VERDURAS · HUEVOS» / «SETAS · CHAMPIÑONES · LEGUMBRES». **Zona** (Tito, 20/11/2026): «mayorista en Madrid y alrededores, reparto en Segovia»; nunca solo «en Madrid». En títulos grandes, si no cabe: «Patatas, frutas y verduras…» y debajo «También huevos, setas, champiñones y legumbres».
- **Orden** (Fernando, 16/11/2026): primero «agricultores de confianza» y después «elegido cada madrugada» (sin nombrar Mercamadrid). Con posibles clientes: «destacamos por la relación calidad-precio» y la tarifa se calcula con lo que gastan.
- Agricultura ecológica: «colaboramos con productores ecológicos siempre que tienen producto disponible».
- Camiones y furgonetas refrigerados: sí.
- **También vendemos** (Tito, 23/11/2026): frutos secos (almendras, anacardos, avellanas, cacahuetes, dátiles…), aceite de oliva y de girasol, miel, mermeladas y compotas.

## Condiciones comerciales (confirmadas por Fernando el 12/11/2026)
- **Sin pedido mínimo.**
- **Zonas de reparto: Madrid y Segovia.** Dentro de Madrid: capital, zona norte, noroeste y **zona sur** (Fernando, 16/11/2026; falta que diga qué pueblos del sur).
- Usar solo estas condiciones en la web, anuncios y mensajes; no prometer otras sin confirmarlo con Fernando.

## Facturas de proveedores (Fernando, 12/11/2026)
- El **nº de documento** de cada compra es siempre el **número real** que pone en la factura, nunca el nombre del archivo (MADREMIA manda todas como «Factura_Electronica.pdf»).
- El archivo de la factura se nombra **«PROVEEDOR · Fra. Nº»** para que se sepa de quién es.
- Cada factura de proveedor guarda **NIF, CP y desglose de IVA** (base, %, cuota, recargo y total por tipo). Lo leído por la app solo rellena lo vacío; lo corregido por la oficina manda. En el listado de COMPRAS para Jorge el concepto es **«Compra de mercaderías»** (Jorge, 13/11/2026).
- Las facturas deben venir a nombre de **FERJUSANZ PRODUCTOS HORTOFRUTÍCOLAS S.L. (B87446670)**; si vienen a nombre de FERJUSANZ C.B. (E80746670), la app avisa.
- **El coste de cada línea de Golden no vale para decir «se vendió por debajo de coste»** (Tito, 26/11/2026: «Esto no es verdad… no sabías las facturas en esos momentos de los proveedores… o no estaba bien enlazado el producto»). Golden pone en cada línea un coste que no siempre es el de la compra de ese día ni del mismo producto. Sí vale el total del mes (cuadra con las compras: mar–oct 389.449 € de coste frente a 384.108 € comprados). No sacar listas de «vendido por debajo de coste» ni conclusiones de productos o clientes sueltos con ese coste; el margen por cliente, solo orientativo.
- **Margen, rentabilidad, compras y cobros/pagos de Golden: solo Fernando, su padre y Jorge** (Fernando, 18/11/2026). Carmen y el resto, no. Lista en la tabla `ver_margenes`.
- **La C.B. sigue existiendo, pero todo se hace ya a través de la S.L.** (Fernando, 18/11/2026). Lo que aún esté a nombre de la C.B. (furgonetas, orden SEPA, certificados, facturas de proveedores) es algo pendiente de pasar a la S.L., no una forma válida de trabajar.
- **El proveedor se identifica mirándolo todo: NIF, logo, dirección de correo, nombre que sale en el correo y lo que dice el correo** (Fernando, 18/11/2026: «mira bien a quién pertenece, si no estaría repetido el gasto» · «guíate por el logo, correo, nombre del correo, lo que dice el correo, NIF»). Si no cuadran, manda el NIF. La base lo hace sola al llegar o leer cada factura (por NIF, luego correo exacto, luego nombre legal en el asunto; SQL `20261203d`); el nombre legal de cada puesto va en `proveedores.razon_social`. Antes de sumar gastos o pagos pendientes, comprobar que dos nombres no son el mismo proveedor. Comprobado el 18/11/2026: **«CARMEN MARTINEZ ORTEGA Y DOS MAS C.B.» es Herederos de Carlos Gómez Izquierdo** (puesto 44, Nave B, NIF E79125241, código Golden `HERE`), **no Madremía** (B46207858, código `MADRE`). Sus correos van a carmensegu@hotmail.com con copia a ferjusanz@hotmail.com. No había facturas repetidas entre los dos.

## Reparto (Fernando, 12/11/2026)
- Reparten: **Dani** (Daniel Ferjusanz), **Cristian**, **Fernando Sanz (hijo)** y **Fernando Sanz Boss**. **Juli** (Julián) prepara pedidos; su ruta la lleva Dani.
- Los pedidos **sin repartidor** los ven **todos los que reparten**, no solo la oficina: a veces depende de lo que digan los repartidores, que son los que hablan con los clientes. Cualquiera puede quedárselo («Me lo llevo yo»).
- El **Modo reparto** se abre solo el día que el repartidor tiene pedidos asignados por entregar, **salvo a los dueños y Jorge (lista `ver_margenes`)**, a no ser que en ese móvil ya lo hayan abierto a mano alguna vez con «🚚 Entrar en MODO REPARTO» (Tito, 2/12/2026: a su padre le salía solo).
- **Quién ve las cifras de la empresa** (Tito, 2/12/2026): Dani y Cristian (rol oficina, lista `sin_cifras`) ven todo el trabajo, precios de compra y venta, cobros y lo que debe cada cliente, pero **no** paneles, Resumen y correo, Informes para Jorge, Banco, Rentabilidad, Cuenta de resultados, Gastos de personal **ni Jarvis** (Tito, 2/12/2026).
- **Entrar sin contraseña** (Tito, 2/12/2026: «somos 7»): cada uno tiene su enlace personal (`?entrar=`). No se pasa a nadie; si se pierde o se comparte, se anula (`enlaces_entrada.activo = false`) y se hace otro.
- El **orden del reparto** lo puede cambiar **cualquiera** de la app (Fernando, 12/11/2026), arrastrando con el dedo o con ↑↓.
- En las pantallas de reparto siempre se recuerda si el cliente es **CON IVA (dorado) o SIN IVA (azul)**, para que los repartidores no se líen (Fernando, 12/11/2026).
- **Venta en ruta** (no suele ocurrir, pero pasa): dentro del Modo reparto, con su explicación. Si el cliente es sin IVA, se recalcula sola la línea «Descuento por productos» (si el pedido tenía otro descuento puesto a mano, no se toca) (Fernando, 12/11/2026: «que lo haga la app sola»).

## Facturas emitidas desde la app (Jorge, 12/11/2026; desde el 1/1/2027)
- Emisor siempre completo: FERJUSANZ PRODUCTOS HORTOFRUTÍCOLAS S.L. · NIF B87446670 · dirección con CP 28033 · teléfono · ferjusanz@hotmail.com.
- Cliente siempre completo (nombre, NIF, dirección con CP, teléfono, correo); sin nombre, NIF o dirección con CP no se emite.
- **Datos mínimos para facturar a un cliente** (los que comprueba la app, 12/11/2026): nombre, **NIF válido** (la letra o dígito de control cuadra), dirección, **código postal de 5 cifras** y localidad. Teléfono y correo, si los hay. Los datos de la empresa (emisor) están en la ficha «🏢 Datos de la empresa» y **solo los cambia admin**; el sello es la cabecera de los albaranes de papel.
- Fecha = la de emisión. Número correlativo por año con el año dentro (2027-0001…), empieza de cero cada año, sin huecos.
- **Una factura nunca se borra**: se corrige con una **rectificativa** (serie propia) que dice qué factura corrige.
- Concepto «Venta de fruta / verdura / patata» y, por producto, base, % IVA, cuota y total; resumen por tipo de IVA.
- Sello o firma en el PDF. Forma de pago siempre. **Efectivo (Ley 7/2012, art. 7)**: si la operación con una empresa o autónomo es de **1.000 € o más, no se puede pagar NADA en efectivo** (ni una parte); se suman todos los pagos de la misma operación. Corregido el 12/11/2026 (antes decía «máximo 1.000 €», que estaba mal). **Confirmado por Jorge (13/11/2026): cada albarán es una operación.** Se pueden cobrar juntos en efectivo varios albaranes de menos de 1.000 € aunque sumen más; lo que no se puede es pagar en efectivo un albarán de 1.000 € o más. (La factura mensual sigue bloqueando el efectivo si llega a 1.000 €: es más prudente; Fernando decide dejarlo así, 13/11/2026.)
- **IBAN** (Fernando, 13/11/2026): si la forma de pago es **transferencia**, la factura lleva el IBAN de FERJUSANZ (casilla de «🏢 Datos de la empresa»). Con otras formas de pago, no sale.
- Todas las ventas se facturan; la app no tendrá ventas fuera de facturación.
- **Cómo factura la app (fase 2, 12/11/2026)**: solo albaranes **entregados**; una factura junta albaranes del **mismo cliente y del mismo mes** (factura recapitulativa); lo «No servido» no se factura; los descuentos del albarán van como línea en negativo. Series: `2027-0001` (ordinarias) y `R2027-0001` (rectificativas); en la base de pruebas `PRUEBA-…` con «SIN VALOR FISCAL». Rectificativa siempre con motivo; «anular entera» deja libres sus albaranes para la factura buena. Efectivo bloqueado si la factura (o la que se rectifica) llega a 1.000 €. La fecha y el número los pone la base de datos.
- **Paso a 2027 (13/11/2026)**: los albaranes de **2026** se facturan **siempre en Golden** (la base real no deja facturarlos en la app). La app factura desde el **1/1/2027** y solo si se enciende (decisión del 22/12, `docs/FACTURACION_2027.md`). Primera factura **2027-0001**, primera rectificativa **R2027-0001**.
- **Conservar las facturas 6 años** (Jorge, 16/11/2026): emitidas y de proveedores, también el histórico de Golden.
- **Facturas de diciembre de 2026** que se hagan en Golden en enero: con **fecha 31/12/2026** (Jorge, 16/11/2026). Se sigue facturando en Golden hasta que se empiece con la app.
- Listados para Jorge (ventas y compras): fecha, nº, nombre, NIF, CP, concepto, base, % IVA, cuota, total; una fila por tipo de IVA.
- **El tipo de IVA siempre tiene que estar bien** (Fernando, 13/11/2026): solo tipos legales (0, 2, 4, 5, 10, 21 %) y la cuota de cada fila = base × tipo. La app lo comprueba en los listados y avisa en rojo (⛔) antes de mandar nada a Jorge.

## Decidido con Jorge en persona (19/11/2026, de palabra)
- **Se empieza a facturar con la app el 1/1/2027.** Verifactu se retrasa: la app **no manda nada a Hacienda**. Jorge ve las facturas en la app (PDF y Excel, buscador por cliente, producto y fecha), las pasa a su programa y las presenta él.
- **Declaración responsable: no hace falta firmarla** mientras Verifactu no sea obligatorio. Claude, Cloudflare y Supabase no firman nada.
- **Una factura por semana** por cliente (antes se dijo al mes). Al enviarla al cliente queda en **negro = entregada**; si la pide otra vez, se le reenvía.
- **Ticket (factura simplificada)** para el cliente que no quiere dar sus datos (Jorge dijo que sí, 19/11/2026): **sin nombre ni NIF**, con su IVA y **se declara igual** (sale en los listados de Jorge). Serie propia **T** (T2027-0001…), tope **400 € con IVA** por ticket, pago en efectivo, tarjeta, Bizum o transferencia. Un ticket no se rectifica: si está mal, se anula y se hace otro. En los listados sale a nombre de **«Clientes varios (ticket)»**, como en Golden. **Nunca** se esconden ventas a Jorge ni a Hacienda.
- **Jorge hasta el 1/1/2027** (Tito, 19/11/2026): solo **mira la app** para familiarizarse, con **datos reales** (Golden, clientes, proveedores, productos). **No se le mandan correos, avisos ni tareas** y no se le apuntan encargos: no es su labor todavía. La tarea «Panel Ferjusanz a Jorge (lunes)» sigue apagada hasta entonces.
- **Domicilio en las facturas: C/ Carare, 2, 1º Izq., 28033 Madrid** hasta que se cambie el domicilio fiscal (se quiere en enero).
- Comidas, propinas y lotería pagadas de caja: **gasto de la empresa**.
- Furgonetas: siguen a nombre de la C.B. La orden SEPA se pasa a la S.L.
- Ayuntamiento de Becerril: factura electrónica por FACe con el certificado digital.
- **No se hace**: llevar ventas sin factura en otra app o a escondidas de Jorge (pedido el 19/11). Es ilegal (art. 29.2.j y 201 bis de la Ley General Tributaria).

## Programa de facturación propio (Verifactu) — desde el 12/11/2026
- FERJUSANZ es la **productora** del programa de facturación de la app. Claude programa y prueba, pero **nunca firma** la declaración responsable ni dice que el programa cumple sin pruebas.
- La app **no emite facturas reales** hasta que estén ✅ todas las pruebas de `docs/SIF_PRODUCTOR/PRUEBAS_TECNICAS.md` y haya declaración firmada de esa versión.
- Todo cambio en la facturación (`public/sif/`, funciones o tablas `sif_*`) **sube la versión del SIF** y exige declaración nueva antes de usarla. Detalle: `docs/SIF_PRODUCTOR/LEEME.md`, punto 8.

## Caja (efectivo) — fase 5 de facturación (13/11/2026)
- Jorge solo quiere: **entra efectivo** (fecha, cuánto, de quién y qué factura) y **sale efectivo** (fecha, cuánto, a quién y qué factura o justificante). Sustituye al «Debe / Haber» que mandaba Carmen.
- Los **cobros en efectivo de los albaranes entran solos** en la caja: no se apuntan otra vez.
- Si el justificante llega después (gasolina…), se apunta igual y se añade luego: queda marcado con la fecha y quién.
- **Un apunte de caja nunca se borra**: se corrige o se anula, siempre con motivo. Todo queda registrado y sale en el informe de Jorge.
- Con empresas o autónomos, nada en efectivo si la operación llega a **1.000 €** (Ley 7/2012): la app avisa.
- **La caja puede quedar en negativo** (Fernando, 18/11/2026: «a veces es necesario»): la app **no lo bloquea**. No volver a proponerlo.
- **Descuadres de más de 20 €, siempre con su porqué** (Tito, 9/12/2026): un «redondeo» son céntimos. Si un «Redondeo», «Trae de menos / de más» o «Pone lo que faltaba» pasa de 20 €, la app pide escribir la «Explicación». Vale para todos.

## Datos de clientes y proveedores: manda Golden (Fernando, 18/11/2026)
- Lo que dice **Golden** (NIF, razón social, dirección, código) **manda** sobre lo buscado en internet por el nombre y sobre las **fichas provisionales** que puso Fernando sin Golden (código «Falta poner N», «Por poner…», NIF «FALTA PONER»).
- Si una ficha provisional es un cliente que ya está en Golden: se usa el **código de Golden**; si había dos fichas, todo pasa a la de Golden y la provisional queda **inactiva** (no se borra).
- Excepción: **Bar Delfín** no está en Golden porque es cliente «sin IVA»; no se une con «Bar Delfines». **Frutas Pedro** es **SKUB** de Golden (Zbigniew Dudzik, Frutas Skuby; Tito, 11/12/2026), no «Frutas Pedro S.L.»: sin IVA, se reparte en C/ Corregidor José de Pasamonte 29. **Purakay** es **PURAKAI** (Company Purakai SL). **Mesón Jesús** («Falta poner 13») se factura en Golden a **LALI** (LALI ATM SL) pero se reparte en otra dirección: conserva su ficha.
- Golden se lee solo cada día (`scripts/golden/LEEME.md`): rellena huecos, nunca borra.
- **Patatas del Olmo** (proveedor) = **PYFEM Patatas y Frutas S.L.** (Alcobendas; es primo de Fernando). En Golden desde sept. 2026; factura una vez al mes con sus albaranes. Se le compra **patata agria, huevos, cebolla gorda**, algo de ajo, cebolla morada y tomate pera. Precios de compra de **noviembre 2026** (factura 002681, 6.217,55 € + 4 % IVA): patata agria **0,39–0,42 €/kg**, huevos **1,85–2,00 €/doc**, cebolla gorda **0,40 €/kg**, ajo extra **2,40 €/kg**, tomate pera **0,55 €/kg**, cebolla morada **0,95–1,10 €/kg**. Guardados en `tarifas_compra` (7/12/2026). **Es el más barato** en lo que se le compra (oct-nov 2026, precio medio): patata agria 0,41 (Ibérica y Comercio de Patatas 0,43), cebolla gorda 0,43 (los otros 0,47), ajo extra 2,40 (2,74-2,90), huevos 1,95 €/doc (Central de Compras 2,35). Si da para más volumen, comprarle a él antes que a Ibérica (Tito, 7/12/2026).
- **Mercasol Logística Norte SLU** (Tito, 26/11/2026): es del **primo del padre**. **No ir a por sus clientes** ni ofrecerles precios para quitárselos (p. ej. Taberna El Silo, que se dejó). Si un posible cliente compra a Mercasol, avisar a Tito antes de seguir.
- Bulevar: el cliente bueno es **BULEVAR** (C/ López de Hoyos 401); BULE (Gran Vía de Hortaleza 62) ya no. Handyman: **HANDYMAN** (Made For You Iris Taberna SL); la ficha antigua HATA se borró (18/11/2026, Fernando).

## Golden: facturas pendientes y pagadas (Tito, 24/11/2026)
- Cada albarán se marca en Golden **pendiente** o **pagado**. Si un pendiente se paga antes de facturar, se cambia a pagado.
- Al facturar el mes, Golden hace **dos facturas** por cliente si hay de los dos tipos: una con los albaranes pendientes y otra con los pagados (si todo es de un tipo, una sola).
- Cuando llega el cobro de una factura pendiente, se marca pagada en **Tesorería** (no en albaranes).
- Por eso, al ver lo que debe un cliente en Golden, **lo del mes en curso no es deuda**: los que pagan al mes lo pagan la 1.ª semana del mes siguiente. Deuda de verdad: **lo de meses ya cerrados** (estando en noviembre, hasta octubre), según cómo pague cada cliente.
- **Notas de la oficina en Golden › Cobros** (Tito, 24/11/2026): en la «Observación» de cada factura se apunta lo que el cliente ya ha pagado: «A cuenta ALB/5097 (259,31 €)…», «Paga ALB/…» o solo «A cuenta 300 €» (una transferencia sin decir de qué albarán). **«A cuenta» = dinero ya pagado de esa factura: se resta de lo que debe.** La app y el panel lo leen de Golden (columna «Descripcion Corta» de Tesorería) y enseñan «Factura · Ya pagado (a cuenta) · Queda por pagar»; la deuda que sale es lo que queda. Si lo anotado cubre toda la factura, deja de contar como deuda.
- **En la app (Tito, 24/11/2026)**: una sola factura con todos los albaranes; los que ya se han cobrado salen marcados «PAGADO» (o «pagado a cuenta») y debajo del total: «Ya pagado: −X €» y «PENDIENTE DE PAGO: Y €» (o «FACTURA PAGADA»). La base, el IVA y el total de la factura no cambian. Se calcula al abrir o descargar la factura con los cobros apuntados (la rebaja de los «sin IVA» no cuenta como pagado). Si la factura está rectificada o anulada, no sale.

- **Facturas anuladas por una rectificativa (Tito, 26/11/2026)**: si a una factura pendiente le sigue un abono (rectificativa, importe negativo) del mismo cliente por el mismo importe, la factura **no es deuda** aunque Golden la siga dejando «pendiente». Caso real: Cafetería El 93 (C/ Cartagena 93), P/19508 de 279,65 € anulada con R/41 porque el local había cambiado de dueño. En la copia de la app queda con estado `AN` (anulada) y no sale en deudas, panel ni app. En Golden conviene marcarla cobrada.

## Cómo se pagó cada albarán (Tito, 09/12/2026)
- Cada albarán dice cómo se pagó: «💳 datáfono», «💶 efectivo», «🏦 transferencia» o «🏦 recibo», con el día. Si no está pagado: «⏳ lo debe». También puede estar «❌ anulado» o ir «🧾 en otra factura». Está en la tabla `albaran_pagos`.
- **Del banco (manda)**: un cobro del datáfono que cuadra al céntimo con los albaranes de **un solo cliente** (±1 día; el día es el DDMM del concepto, el de la venta). Si cuadra con varios clientes **que pagan con datáfono** y solo de **una** manera, también se apunta (Tito, 09/12/2026: «Sí. Para todos en general»; 28 cobros así contra 0 en el placebo). Si cuadra de varias maneras, o un albarán sale en dos cobros, no se apunta. **Clientes que pagan siempre con tarjeta según Tito** (`TARJETA_TITO` en `scripts/banco/tpv-clientes.py`, hoy Vicens): sus albaranes se apuntan con datáfono aunque el banco no lo identifique (fuente «tito»; lo del banco manda).
- **Transferencias, del banco (manda)** (Tito, 09/12/2026: «muchos pagos son por transferencia»): (1) la transferencia de un cliente que lleva sus facturas de Golden y su importe es la suma exacta de ellas (±5 céntimos): sus albaranes, «pagado por transferencia» el día de la transferencia; (2) si no dice factura, solo si el importe cuadra con **una sola** factura o **un solo** albarán de ese cliente (±2 céntimos, facturas de hasta 150 días antes y albaranes de hasta 60) y con ninguna otra forma. Juntando varias facturas o albaranes **no** se apunta: por casualidad salen casi tantas como de verdad. Esos albaranes no entran en el cruce del datáfono. Lo hace `scripts/banco/tpv-clientes.py --guardar`.
- **De Carmen**: lo que conteste en «❓ Dudas». No pisa lo del banco.
- **Efectivo**: solo si lo dice Carmen (o sus hojas de caja: un apunte de la hoja con el mismo cliente e importe vale, fuente `caja`; o la caja de la app cuando se use). Nunca suponerlo por ser «contado» en Golden.
- **Clientes 🔵 azules**: pagan siempre en efectivo. En sus albaranes no se pone cómo se pagaron, ni en la app ni en su página. Solo sale si lo deben. No se le pregunta a Carmen por ellos y no entran en el cruce del datáfono (Tito, 09/12/2026).

## Recibos domiciliados: «FATIR» en el banco (comprobado 09/12/2026)
- «FATIR<nº> … TIR ABONO ADEUDOS» es la **remesa de recibos domiciliados** que pasa Ferjusanz a sus clientes; «PR.FA<mismo nº> · PREC.FATUR.DOMICIL» es la comisión del banco por esa remesa.
- Van a primeros de mes (las facturas mensuales P del mes anterior) y una pequeña hacia el día 15. Golden marca esas facturas cobradas el día que se presenta la remesa; el dinero entra 1-3 días después.
- Clientes en la remesa de primeros (2026): **Midia Asesores (LEON), Bastian Catering, Café Reggio y Los Cinco de Sax (TERTULIA)**; Young Whale (DEFI) a veces. Cuadres: 5/10 = 4.843,70 €; 5/11 = 5.828,21 €; 7/12 = 4.124,83 € (P/20.620 2.301,38 + P/20.613 839,75 + P/20.632 613,09 + P/20.618 370,61); 23/11 = 77,58 € (Young Whale P/20.581).
- Si un recibo vuelve (devolución), sale en el banco como cargo «RETROC. REC.» o «DEVOLUCION»: entonces esa factura vuelve a ser deuda.

## Golden va un día por detrás (Tito, 09/12/2026: «Carmen los mete un día después. Tenlo en cuenta en todo esa regla»)
- Carmen mete en Golden los albaranes de cada día **al día siguiente** de trabajo: los del lunes, el martes; los del miércoles, el jueves; los del sábado, el lunes.
- Los **festivos y domingos no se trabaja**: no hay albaranes de ese día (p. ej. el martes 8/12/2026, Inmaculada).
- Por eso, que en Golden falten los albaranes del **último día trabajado** es lo normal, **no un fallo ni un olvido de Carmen**. Solo se avisa si faltan los de **dos o más días trabajados** hacia atrás.
- Vale para todo: cargas de Golden, paneles, avisos de cobro, «qué ha metido Carmen», estados de cuenta, comercial (un cliente no «ha dejado de pedir» por no tener albarán de ayer) y lo que se le diga a Tito.

## ✅ Cuándo ha pagado un cliente: LA REGLA (Tito, 8/12/2026: «que quede conciso y bien definido… quitar al máximo dudas»)
1. **Un cobro tiene una sola fecha: el día en que el cliente paga** (da el dinero, pasa la tarjeta o hace la transferencia). **Nunca** el día en que llega al banco ni el día en que Carmen lo mete en Golden.
2. **Tres pasos, siempre en este orden**:
   - **Lo apunta quien cobra, ese mismo día**, en la app: el repartidor al entregar, o Tito/Carmen con «💶 Apuntar un cobro» (día, forma —efectivo, datáfono, Bizum, transferencia— y quién lo cobró). Si se apunta tarde, se pone **el día en que pagó**, no el de hoy.
   - **El banco lo confirma** (lo mira Claude cada mañana, L-V): el **datáfono** aparece **al día siguiente**, pero el concepto lleva el día real («ON <aparato> <DDMM>»): vale el DDMM. Las **transferencias** valen el día de la transferencia. El **efectivo** no pasa por el banco: vale lo apuntado y la caja del día.
   - **Carmen lo marca en Golden** desde la lista naranja, con la fecha del cobro (no la de hoy).
3. **El albarán puede tener un día de diferencia**: Carmen mete en Golden el miércoles lo del martes, así que la fecha del albarán puede ir un día antes o después del cobro. Se cruza siempre **día del cobro ± 1 día**.
4. **Si no cuadra, manda el banco** (para datáfono y transferencias). Si el banco no lo tiene (efectivo), manda lo apuntado en la app y la caja. Golden es lo último: se pone al día con lo anterior.
5. **Lo que Claude no puede decidir solo**: cuando una suma de datáfono del día es de varios clientes a la vez. Sin el detalle de cada operación (ticket de cierre o portal del datáfono) no se reparte: se pregunta.

## Cobros con datáfono: manda el banco (Tito, 6/12/2026: «no te fíes de lo que dicen los trabajadores… te tienes que fiar de lo que salga reflejado ahí… y no te fíes de lo de Golden»)
- **Manda lo que sale en el banco**, no lo que digan los trabajadores ni lo que tenga Golden. A Carmen se le puede pasar marcar un cobro con datáfono: hay que buscarlo y apuntarlo.
- **Fecha del cobro = la del concepto, no la del apunte**: el banco (cuaderno 43) apunta cada liquidación **1 día después** de la venta (las 489 del año, siempre 1 día), y el día de la venta va escrito en el concepto («ON <aparato> <DDMM>»). Comprobado el 6/12/2026: 61 cobros cuadran justo con un albarán de un cliente en el día del concepto, y solo 2 en el día del apunte. Siempre se cruza con el día del concepto.
- Hay varios datáfonos (369214119, 369240668, 369240726, 369240825; antes 351544929) y **cualquiera puede cobrar a cualquier cliente**. El banco da una sola suma por aparato y día de venta («ON <aparato> <DDMM> · FACTURAC.COMERCIOS», abonada al día siguiente).
- **La Figal de Pablo (FIGAL) nunca paga con datáfono** (Tito, 17/12/2026): el cruce la salta (`NUNCA_DATAFONO`). El 15/12 la suma de un datáfono (564,02 €) coincidió por casualidad con su albarán F/1541 + su pedido del día; se borró ese apunte.
- Se revisa solo cada mañana (L-V) con `scripts/banco/datafono-cruce.py --guardar` (tarea «Avisos de cobro»). **SEGURO** (NO se da por cobrado: queda en `datafono_comprobar` y le sale a Carmen en Deudas › Facturas por cobrar, «🔎 Carmen: comprobar cobros del datáfono»; lo mira con el ticket y solo con su «✔ Sí, es suyo» pasa a la lista naranja; «✖ No» lo descarta y no vuelve a salir. Tito, 17/12/2026: «que sea tarea de Carmen»; el placebo da ~2 «seguros» por casualidad): el cliente tuvo reparto ese día y la liquidación de un datáfono = su deuda + su pedido del día (o la deuda sola el día del albarán), con hasta 10 céntimos de diferencia por tecleo, y **ningún otro grupo de albaranes de ese día** llega a esa cantidad. **DUDOSO** (solo se enseña): coincide pero el cliente no tuvo reparto ese día.
- **La fecha del albarán en Golden puede ir un día antes o después del cobro** (Tito: Carmen mete el miércoles los albaranes del martes). Ejemplo: Prada a Tope F/6057 con fecha 20/11, cobrado con datáfono el 21/11 (525,79 €). El cruce mira el día del cobro ± 1 día.
- Nunca dar algo por pagado solo porque una suma de varios clientes cuadra: el «placebo» del script (los mismos cobros contra otra semana) demuestra que eso sale por casualidad casi siempre.

## Lo que no va en las tareas de Carmen (Tito, 6/12/2026)
- **Lubrimatic** (16.005,84 € en 2025): es un crédito del coche de Tito que paga él; no ponerlo como deuda de la empresa ni en listas, PDF o avisos para Carmen.
- **VERI*FACTU de Golden**: no hace falta recordárselo a Carmen.

## Cuándo paga cada cliente (Tito, 24/11/2026)
- Se apunta en la ficha del cliente › «📅 Cuándo paga»: al contado, cada semana (qué día), cada 15 días o al mes (qué día del mes siguiente), y una nota (transferencia, efectivo, quién lo trae…).
- Con eso la app avisa en Cobros › Deudas › «📅 Avisos de cobro» (y el Panel Ferjusanz cada mañana): **le toca pagar en 7 días**, **se ha pasado su fecha** y **han pagado esta semana** (lo marcado como cobrado en Golden).
- Si no está apuntado, la fecha es **supuesta**: factura de fin de mes = al mes, **día 7 del mes siguiente** («la primera semana»).
- Las fechas de cobro de Golden **no sirven** para saber el día real de pago: las facturas de albaranes ya pagados salen cobradas el mismo día de la factura, y el resto el día en que se marcó. El día real lo da el **banco** (Más › «🏦 Banco», subiendo el fichero de movimientos).
- **Cuentas del banco** (Tito, 6/12/2026): se trabaja con la de la **S.L. (CaixaBank …4501)**: los clientes pagan ahí y es la que sale en los mensajes y facturas. La de la **C.B. (…1450)** ya casi no se usa (saldo 0 € el 1/12/2026), pero lo que entre en ella se vigila: si un cliente paga una factura de la S.L. a la C.B., avisarle de la cuenta buena y pasar el dinero a la S.L. La …8774 lleva recibos de casa (IBI, luz, agua), no es de la empresa. En la app, Más › Banco abre con la S.L.

## Clientes que no se contactan (Fernando, 18/11/2026)
- Las tareas comerciales (Comercial del día, Plan de la semana, Leads) **solo proponen clientes con `activo = true`**. Los inactivos no salen en «a quién llamo», «clientes a recuperar» ni «clientes que se enfrían».
- **LA DEFINITIVA** (Nadamalu SLU, Alcobendas, código `DEFINITIVA`): **no contactar nunca**. Ya no se llama así y el nuevo dueño es **mal pagador**: dejó deuda, devolvió 2 recibos y hubo que cobrarle con datáfono. No volver a proponerla.

## Gastos del reparto (Fernando, 18/11/2026)
- Al **terminar el reparto**, el repartidor apunta si ha **repostado** (gasolina o gasóleo, cuántos euros y, si lo sabe, litros) o «No he repostado».
- Antes de **fichar la salida** apunta si ha tenido **otros gastos** (parking, peaje, comida…) o «No, ninguno». La app no deja fichar la salida hasta contestar.
- El **ticket o la factura** se deja siempre **en el sobre para la oficina**. La oficina lo marca como recibido en «⛽ Gastos de reparto». Un gasto no se borra: si está mal o repetido, se anula.

## Mensajes a clientes: nunca de noche (Fernando, 18/11/2026)
- Correos y WhatsApp a clientes **solo entre las 8:00 y las 20:00** (hora de Madrid), de lunes a sábado. Si Fernando dice «manda» fuera de esa hora sin decir cuándo, se **programa para las 8:00** siguientes; nunca se envía al momento de noche. (El 18/11 salieron 17 correos a las 3:00 y no estuvo bien.)

## Vídeos de Super 9 (Tito, 18/11/2026)
- El vídeo con la **voz de Carlos** va **solo en la app** (para mandárselo a él). En la **web** va el de **Tito hablando de Carlos**.
- Siempre **«Super 9 Carnicerías»** (en plural), nunca «Carnicería Super 9».

## Fotos para clientes: solo propias (Tito, 21/11/2026)
- Catálogo de WhatsApp Business, tarjetas y todo lo que vea el cliente como «nuestro género»: **solo fotos propias** (las del puesto y el almacén que sube Tito al Drive y están en la web nueva) **o las que parecían propias en la web antigua** (las furgonetas y el camión). Nada de fotos de banco de imágenes ni hechas con IA.
- Cada foto **una sola vez** y un artículo por producto.
- Sin precios (cambian cada día): «Precio según mercado: pídenos tarifa».
