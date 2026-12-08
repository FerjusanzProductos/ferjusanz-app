# Capturas de Golden Soft (Tito, 08/12/2026)

Para dejar la pantalla de ordenador de Carmen (`vistaEscritorio`) igual que Golden.

## Cómo es Golden (visto en las capturas)
- Árbol a la izquierda: Ventas (Ofertas, Pedidos, Albaranes, Albaranes de depósito, Facturas, Histórico, Clientes, Atributos, Tarifas de venta, Agentes comerciales, Condiciones especiales, Proyectos, Procesos), Compras (Ofertas, Pedidos, Albaranes, Facturas, Histórico, Proveedores, Procesos), Producción, Almacén (Artículos, Familias…, Inventarios, Procesos), Mantenimientos, Herramientas de Gestión, Informes (Ventas, Compras, Producción…). Abajo «Mis Favoritos» y «Gestión».
- Cada pantalla abierta es una pestaña arriba.
- Documentos (albarán, factura, pedido): lista arriba · ficha en medio (pestañas Albarán/Factura · Cobros (Pagos en compras) · Observaciones · Auditoría; Serie/Número, Fecha, Su número, Fecha entrega/operación, Código, Nombre fiscal, NIF, Dirección, Agente, IVA, IVA incluido) · líneas (Cód. Artículo, Descripción, Uds., P. Venta/P. Compra, %Dto., Imp. Dto., Importe) · Resumen (Bruto, Descuentos, Gastos, IVA, Total) · barra de estado «N registros en … (Total = …)».
- Botones de documento: Imprimir, Vista previa, PDF, Correo, Traer pedido/albarán, Facturar albarán, Pasar a pedido/albarán/histórico. Filtros: «Sin filtro», «Pendientes de servir», «Pendientes de facturar».
- Ficha de cliente: pestañas Cliente, Condiciones, Forma pago, Varios, Estadística, Documentos, Cobros, CRM, Atributos, Otros, Condiciones especiales; Direcciones y Contactos lado a lado; Alertas abajo.
- Vacías o sin uso (no copiar, solo enlazar): Ofertas, Pedidos, Albaranes de depósito, Atributos, Tarifas (una, casi todo a 0), Condiciones especiales (una de prueba), Proyectos, Ofertas/Pedidos de compra.
- Procesos de Compras (ventanas de proceso por lotes; Tito: «todo lo de procesos está vacío», no se usan): Aceptar ofertas, Servir pedidos, Generar pedidos (x2), Facturar albaranes, Pasar a histórico facturas, Pasar facturas de compra…, Cambio de proveedor habitual, Marcar inactivo de proveedor. Producción: vacía.
- Facturas de compra: serie SV, 3.974 registros (550.971,36 €); clip = archivos adjuntos; «Fra. rect. (Resto)».
- Artículos: 860; ficha con pestañas Artículo, Almacén, Compras, Ventas, Estadística, Escandallo, Series/Lotes, Uds. Medida, Varios, Condiciones especiales; campos Descripción, Características, Familia, SubFamilia, Cód. barras, Marca, Tipo de impuesto (2 = Reducido), Ref. interna, No sujeto IRPF, No aplicar RE, Foto. Hay artículos raros que no son de fruta (chuletón, gel de baño, pilas…).
- Familias (7): AJO, CEB, GAR, JUD, LEN, LIM, PAT. La mayoría de artículos sin familia.
- Almacenes (4): Juli, Fernando, Nuevo Juli, Nuevo Fernando (camión de cada uno).
- Trazabilidad (ficha): casi vacía. PERO «Movimientos Series/Lotes» tiene 82.327 registros: cada lote (p. ej. «PARLEÑO 19/03/26», «.360633») entra con la factura de compra (E, serie SV/S) y sale en las facturas de venta (S, serie P/F1). Es la trazabilidad real: el albarán de la app debe dejar poner el lote en cada línea.
- Movimientos de almacén: 73.239, generados solos por cada albarán (Salida, subtipo 7 «Salida Alb./Fras.», almacén 1, precio de coste).
- Inventarios: solo los 4 de apertura (01/01/2026, uno por almacén) con cifras sin sentido (61.280 kg de patata, negativos). Stocks no se usan (Tito: «stocks vacíos»). Procesos de almacén: Regeneración y Consolidación de stocks, Marcar inactivo de artículos (no se usan).
- Proveedores: 142. Ficha con pestañas Proveedor, Condiciones (tipo de impuesto, retención, riesgo, descuentos), Forma de pago (00 Contado, días de pago, banco/IBAN), Tarifas de compra (precios de 2003-2005, viejos), Varios (campos libres vacíos), Estadística, Documentos, Actividades comerciales, Pagos.
- **Lo azul es un enlace** (Tito): en cualquier lista, lo que sale en azul (cliente, factura, pago, dirección) abre su ficha. En la app: todo nombre/nº/cobro en azul y pulsable, que lleve a su ficha.
- Proveedor › Estadística (meses Ene-Dic, facturado, descuentos), Documentos (sus facturas), Actividades comerciales (vacío), Pagos (Estado, Situación, Fecha, Observación «Fra. , PROVEEDOR», Remesa, Banco, Nº efecto, Emitido, Efecto, F. Pago, Total, Empresa).
- Ficha de Pago/Cobro (Tesorería): Vencimiento (Fecha, Plazo 1 de 1, Total, Observación), Banco de la empresa (CM = Caja Madrid), datos del proveedor/cliente (NIF, dirección, IBAN), Clasificación (Situación, Remesa, Efecto + Nº, **Pagado ✓ + fecha**, Entrega a cuenta, Medio de pago, Emitido, Tipo venc.). Botones: Pagar efectos, Anular pago, Eliminar pago definitivo, Dividir, Imprimir, PDF. Pestañas Pago · Otros.
- Herramientas de Gestión: solo «Revisión de documentos» (proceso que CAMBIA datos: recalcular, crear/eliminar cabeceras, marcar pendientes albaranes facturados sin factura; ~17 min) y «Auditoría». No hay Tesorería ni Cajas en el árbol.
- Informes › Ventas: Ofertas, Pedidos, Albaranes, Facturas, Facturas (Histórico), Clientes (Agenda, Facturado a clientes, Etiquetas, Estadística de clientes x2, Atributos, Cartas), Agentes comerciales. Luego Compras, Producción, Almacén.
- Cliente › Cobros (TOPE): filtro «Cobrados»; columnas Estado (Cobrado), Situación, Fecha, Observación («Fra. P/20582, Cubastur2007 S.L», a veces «Paga a cuenta 584.88€»), Remesa, Banco (CM), Nº efecto, Emitido, Efecto, F. Cobro, Total, Divisa, Empresa (FJS = este año, FJS25 = 2025). Total abajo (72.512,42 €, 41 registros). Pulsar lo azul abre la ficha del cobro (igual que la de pago: Cobrado ✓ + fecha, Entrega a cuenta, Medio cobro; botones Anular cobro, Eliminar cobro definitivo, Dividir).
- Dirección del cliente (al pulsar lo azul): Nombre comercial, Domicilio, País, CP, Población, Ruta, Transportista, Fiscal/Envío habitual, Teléfonos, Fax, Horario, Web.
- **Paneles de abajo a la izquierda**: Mis Favoritos, Gestión, **CRM**, **Tesorería**. Mis Favoritos (Carmen): Pedidos, Albaranes, Facturas, Clientes, Artículos, Proveedores, Agentes comerciales, Movimientos de almacén, Cobros, Pagos, Mis Asuntos, Calendario, Llamadas, Tareas, Diario de venta, Impresión de pedidos de venta.
- Golden avisa al guardar un cliente con el mismo nombre fiscal que otro («Conservar / Limpiar»).
- Agentes: Angel, Darwin, Fernando Sanz Horrillo, Julián Sanz Horrillo.

## Falta pedir
Cajas (pantalla o Excel) · Cobros/Tesorería · pestaña Cobros de un albarán · desplegables ⚡ Procesos y 🍃 Informes · ficha de cliente real (Condiciones, Forma pago, Varios, Cobros) · Histórico de ventas · [+] Mantenimientos, Herramientas de Gestión e Informes.

## Tesorería (panel de abajo a la izquierda, 8/12/2026)
- Árbol: Cobros (Cobros, Remesas de cobros, Previsiones periódicas de cobro, Seguimiento de cobros, Procesos) · Pagos (Pagos, Remesas de pagos, Previsiones periódicas de pago, Seguimiento de pagos, Procesos: Remesar efectos de pago, Emisión de remesas de pago, Pagar efectos, Agrupar pagos, Cambiar situación de pagos) · Mantenimientos (Bancos, Formas de pago, Situaciones de efectos, Tipo de vencimiento, Divisas, Tablas geográficas) · Herramientas Tesorería · Informes (Cobros, Pagos, Control mensual de tesorería, Vencimientos).
- **Cobros**: 4.672 registros (1.675.756,22 €). Columnas Estado, Situación, Fecha, Observación («Fra. F1/8772, Clientes Varios Fernando»), Remesa, Banco, Nº efecto, Emitido, Efecto, Total, Divisa, F. Cobro, Empresa. Ficha debajo con pestañas Cobro · Otros · Varios (igual que la de pago). Clientes varios: 0001 «Clientes Varios Fernando».
- **Seguimiento de pagos**: lista de proveedores con su total (52, 1.114.856,07 €) y debajo sus pagos y la ficha.
- Remesas y previsiones: **vacías** (no se usan). Los procesos de remesas cambian datos: no tocarlos.
- **Bancos**: solo uno, «CM Caja Madrid», sin cuenta (nombre antiguo; el banco es CaixaBank).
- **Las cajas NO están en Golden**: Carmen las lleva en Excel (CAJA1 cobros de clientes, CAJA2 gastos y varios). En la app: «💵 Caja (efectivo)» con las dos cajas.
