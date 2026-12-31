// Foto de perfil para TikTok e Instagram y portada del vídeo de uvas: node redes/perfil/hacer.mjs <tarrina2.jpg> <carpeta de salida>
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright');
const R = path.join(import.meta.dirname, '../..'), [foto, sale] = process.argv.slice(2);
const b64 = f => fs.readFileSync(f).toString('base64'), F = path.join(R, 'web/public/fuentes/');
const letra = fs.readdirSync(F).filter(f => /barlow-condensed.*700/.test(f))[0];
const css = `<style>@font-face{font-family:B;font-weight:700;src:url(data:font/woff2;base64,${b64(F + letra)})}*{margin:0;box-sizing:border-box}body{font:700 10px B;color:#fff8ea;overflow:hidden}</style>`;
const sol = `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f9b233"/><stop offset=".55" stop-color="#ec6a1e"/><stop offset="1" stop-color="#c2311d"/></linearGradient><clipPath id="c"><path d="M0 0H1080V478H0zM0 496H1080V528H0zM0 546H1080V580H0z"/></clipPath></defs>`;
const perfil = `${css}<svg width="1080" height="1080" viewBox="0 0 1080 1080">${sol}<radialGradient id="g" cx=".5" cy=".5" r=".55"><stop offset="0" stop-color="#4a1f0a"/><stop offset="1" stop-color="#161210"/></radialGradient>
<rect width="1080" height="1080" fill="#161210"/><rect width="1080" height="1080" fill="url(#g)"/>
<path d="M250 580a290 290 0 0 1 580 0z" fill="url(#s)" clip-path="url(#c)"/><rect x="170" y="602" width="740" height="26" rx="13" fill="#2f7d32"/>
<text x="540" y="818" text-anchor="middle" font-family="B" font-size="214" textLength="730" lengthAdjust="spacingAndGlyphs" fill="#fff8ea">FERJUSANZ</text></svg>`;
const portada = `${css}<style>body{width:1080px;height:1920px;position:relative;background:#0a1230}.f{position:absolute;inset:0;background:url(data:image/jpeg;base64,${b64(foto)}) -195px -440px/1480px auto;filter:contrast(1.06) saturate(1.18) brightness(1.06)}
.v{position:absolute;inset:0;background:linear-gradient(#07101f 0,#07101fe6 5%,#0000 13%,#0000 38%,#07101fd9 66%,#07101f 100%)}.t{position:absolute;left:0;right:0;top:960px;text-align:center;text-shadow:0 6px 34px #000c;line-height:.9}
.a{font-size:150px}.b{font-size:330px;color:#ffd36b;letter-spacing:-4px}img{position:absolute;left:310px;top:1490px;width:460px}</style><div class="f"></div><div class="v"></div><div class="t"><div class="a">¿Listos para las</div><div class="b">00:00?</div></div><img src="data:image/png;base64,${b64(path.join(R, 'marca/logo/logo-principal-fondo-oscuro.png'))}">`;
const n = await chromium.launch();
for (const [html, h, f, o] of [[perfil, 1080, 'Ferjusanz-foto-de-perfil.png', { type: 'png' }], [portada, 1920, 'Portada-uvas-TikTok.jpg', { type: 'jpeg', quality: 94 }]]) {
  const p = await n.newPage({ viewport: { width: 1080, height: h } }); await p.setContent(html); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: path.join(sale, f), ...o }); }
await n.close();
