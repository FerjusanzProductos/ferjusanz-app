// RUTAS.md → Ferjusanz-rutas-semana.pdf y .jpg (Tito, 29/12/2026)
import fs from 'fs'; import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const D = '/home/user/ferjusanz-app/docs/colegios/jcmadrid/';
const md = fs.readFileSync(D + 'RUTAS.md', 'utf8').split('\n');
const inl = s => s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/🏫 ([^→]+)/g, '<span class=col>🏫 $1</span>');
let h = '', abierta = false;
for (const l of md) {
  if (l.startsWith('# ')) h += `<h1>${l.slice(2)}</h1>`;
  else if (l.startsWith('## ')) { if (abierta) h += '</div>'; const [d, c] = l.slice(3).split(' · '); h += `<div class=dia><h2>${d}<span>${c || ''}</span></h2>`; abierta = true; }
  else if (l.startsWith('- ')) h += `<p class=van>🚐 ${inl(l.slice(2))}</p>`;
  else if (l.trim()) h += abierta ? `<p class=nota>${inl(l)}</p>` : `<p class=intro>${inl(l)}</p>`;
}
if (abierta) h += '</div>';
const html = `<!doctype html><meta charset=utf-8><style>@page{size:A4;margin:10mm}body{font:11px/1.45 Arial,sans-serif;color:#222;margin:0;padding:6px;width:780px}
h1{font-size:19px;color:#1f5f2e;margin:0 0 6px}.intro{margin:3px 0;color:#444}.dia{border:1px solid #e0d8cc;border-radius:9px;margin:9px 0;padding:6px 10px;break-inside:avoid}
h2{font-size:14px;margin:0 0 4px;color:#fff;background:#1f5f2e;border-radius:6px;padding:4px 8px;display:flex;justify-content:space-between}h2 span{font-weight:normal;color:#ffe0c7}
.van{margin:4px 0}.col{background:#fde3cf;border-radius:4px;padding:0 3px;font-weight:bold}.nota{color:#555;margin:3px 0}</style>${h}`;
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 800, height: 1000 }, deviceScaleFactor: 2 });
await p.setContent(html); await p.pdf({ path: D + 'Ferjusanz-rutas-semana.pdf', format: 'A4', printBackground: true });
await p.screenshot({ path: D + 'Ferjusanz-rutas-semana.jpg', fullPage: true, type: 'jpeg', quality: 88 }); await b.close(); console.log('ok');
