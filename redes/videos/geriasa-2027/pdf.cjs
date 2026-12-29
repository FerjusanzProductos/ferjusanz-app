// PDF para Geriasa. Uso: node pdf.cjs <salida.pdf>
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(), p = await b.newPage();
  await p.goto('file://' + __dirname + '/pdf.html'); await p.evaluate(() => document.fonts.ready);
  await p.pdf({ path: process.argv[2], preferCSSPageSize: true, printBackground: true }); await b.close(); })();
