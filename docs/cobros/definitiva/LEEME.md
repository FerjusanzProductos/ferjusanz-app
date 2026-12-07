# Estado de cuenta de Nadamalu SL (La Definitiva)

Página para enviar al cliente: lo que debe (P/20.095 y P/20.206, 1.829,41 €), los albaranes y el número de cuenta.
Worker propio `ferjusanz-cuenta` (no toca la app). Solo responde en una dirección secreta (está en `worker.js`, constante `T`); el resto da 404.
Publicar: `CLOUDFLARE_API_TOKEN=proxy-injected CLOUDFLARE_ACCOUNT_ID=9a4f085c6f3a0c2671fa344c288b3e46 npx -y wrangler@4 deploy` desde esta carpeta.
Datos sacados de Golden (golden_tesoreria, estado PEN a 07/12/2026). Si pagan, quitar el Worker.
