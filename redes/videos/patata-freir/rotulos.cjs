// Rótulos (PNG transparentes 1080x1920) y cierre del vídeo «Patata para freír».
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, '../../..'), S = process.argv[2];
const b64 = f => fs.readFileSync(path.join(R, f)).toString('base64');
const logo = `data:image/png;base64,${b64('marca/logo/logo-principal-fondo-oscuro.png')}`;
const css = `@font-face{font-family:I;src:url(data:font/woff2;base64,${b64('web/public/fuentes/inter-latin-700-normal.woff2')});font-weight:700}
@font-face{font-family:I;src:url(data:font/woff2;base64,${b64('web/public/fuentes/inter-latin-500-normal.woff2')});font-weight:500}
*{margin:0;box-sizing:border-box}body{width:1080px;height:1920px;font:700 104px/1.04 I;color:#fff;letter-spacing:-.02em}
.r{height:760px;padding:230px 80px 0;background:linear-gradient(#05070fe6,#05070fb0 55%,#05070f00)}
.r p{text-shadow:0 4px 24px #0009}.r i{display:block;width:150px;height:14px;border-radius:7px;margin-bottom:34px;background:linear-gradient(90deg,#ffd36b,#ff8a3d,#f0452b)}
.f{height:1920px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:56px;text-align:center;background:radial-gradient(90% 45% at 50% 100%,#ff8a3d66,#0000),#070b1a}
.f img{width:820px}.f p{font-size:84px}.f span{font:500 48px/1.4 I;letter-spacing:0;color:#dfe4f2}.f b{font:700 60px I;padding:34px 60px;border-radius:99px;color:#1a0d05;background:linear-gradient(90deg,#ffd36b,#ff8a3d);letter-spacing:0}`;
const rot = ['¿Cómo es por dentro?', 'Comprobación diaria', 'Revisión de género', 'Calidad', 'Patata agria,<br>especial para freír'];
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  const foto = async (n, h) => { await p.setContent(`<style>${css}</style>${h}`); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: path.join(S, n + '.png'), omitBackground: true }); };
  for (const [i, t] of rot.entries()) await foto('r' + i, `<div class="r"><i></i><p>${t}</p></div>`);
  await foto('fin', `<div class="f"><img src="${logo}"><p>Patata agria<br>para hostelería</p><b>WhatsApp 609 100 690</b><span>www.ferjusanz-frutas-verduras.es</span></div>`);
  await b.close();
})();
