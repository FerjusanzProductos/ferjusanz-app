// cuadrante.html → Ferjusanz-cuadrante-rutas.pdf (A4 apaisado) y .jpg
import fs from 'fs'; import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const D = '/home/user/ferjusanz-app/docs/rutas/';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1120, height: 800 }, deviceScaleFactor: 2 });
await p.setContent(fs.readFileSync(D + 'cuadrante.html', 'utf8'));
await p.pdf({ path: D + 'Ferjusanz-cuadrante-rutas.pdf', format: 'A4', landscape: true, printBackground: true });
await p.screenshot({ path: D + 'Ferjusanz-cuadrante-rutas.jpg', fullPage: true, type: 'jpeg', quality: 85 }); await b.close(); console.log('ok');
