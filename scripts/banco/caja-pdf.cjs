// PDF de la página de caja (Tito, 01/12/2026: «Hazme en pdf todo lo del análisis»). Uso: node scripts/banco/caja-pdf.cjs docs/caja-banco-2026.pdf (antes, caja-datos.py --html). No se sube: lleva márgenes y nóminas.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1000,height:1200}});const e=[];p.on('pageerror',x=>e.push(x.message));p.on('console',m=>m.type()=='error'&&e.push(m.text()));
await p.goto('file://'+require('path').resolve(__dirname,'../../docs/caja-banco.html'));await p.waitForTimeout(800);
await p.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=true));
await p.setViewportSize({width:733,height:1100});await p.emulateMedia({media:'print'});await p.waitForTimeout(800);
await p.pdf({path:process.argv[2],format:'A4',printBackground:true,margin:{top:'12mm',bottom:'12mm',left:'8mm',right:'8mm'},displayHeaderFooter:true,headerTemplate:'<span></span>',footerTemplate:'<div style="font-size:8px;width:100%;text-align:center;color:#777">Caja del banco 2026 · FERJUSANZ · página <span class="pageNumber"></span> de <span class="totalPages"></span></div>'});
console.log(e);await b.close()})()
