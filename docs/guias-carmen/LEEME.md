# Guías para Carmen (oficina)
Guías cortas con fotos para el trabajo de oficina desde enero de 2027. Hechas por Claude el 18/11/2026 con la **app naranja de PRUEBAS** (usuario de oficina, datos de prueba; los nombres, NIF, direcciones y teléfonos de las fotos están tapados).

| Guía | Archivo |
|---|---|
| Lo de cada día (desde el 9/12/2026) | `0-lo-de-cada-dia.md` |
| Cómo se llama cada producto (códigos para Golden) | `1-productos.md` |
| Hacer una factura | `2-facturar.md` |
| Caja (efectivo) | `3-caja.md` |
| Banco | `4-banco.md` |
| Facturas de proveedores | `5-proveedores.md` |
| Informes para Jorge | `6-informes-jorge.md` |
| Dar de alta o cambiar clientes, artículos y proveedores | `8-altas.md` |

- Fotos en `fotos/` (lo que hay que pulsar va en un recuadro rojo).
- Página para el móvil: https://claude.ai/artifact/PAhgeMH8eQYdB3HBkxwxvc. Para cambiarla: `node scripts/guias-carmen-html.mjs` (crea `docs/guias-carmen.html` desde estos textos) y publicarla con el Artifact en esa misma URL, con la carpeta `fotos/` como `guias-carmen/fotos/…`.
- Formato de los textos: `# título`, una línea de explicación, pasos `N. texto [foto: nombre]`, notas `> …` y, en el guion, listas `- …`.
- Si cambia la app: volver a sacar las fotos entrando en la naranja (`scripts/claude-entra.mjs` + Playwright) y regenerar.
- **Dentro de la app** («📖 Guías con fotos», 8/12/2026): después de publicar la página, `NODE_USE_ENV_PROXY=1 node scripts/guias-carmen-subir.mjs las-dos` (mete las fotos reducidas dentro y la sube a Storage `facturas/guias/guias-carmen.html` de pruebas y real). Carmen no puede abrir el Artifact; esto sí.


> 8/12/2026 (Tito): Carmen no apunta pedidos ni hace llamadas comerciales (rara vez). Esas dos guías están en `no-carmen/` y no salen en su página.
