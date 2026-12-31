// Vídeo de Nochevieja: node redes/videos/nochevieja/hacer.mjs <carpeta con uvas.mp4, almacen.jpg, furgo.jpg> [segundos sueltos para ver capturas: 0.5,2]
// Con --ano sale el de «Feliz Año» (Ferjusanz-Feliz-Ano-2027.mp4): palés, furgonetas y el árbol de Navidad. Música: «Celebration», FreePD.com, CC0; el principio (0 a 46,53 s) empalmado con el final (desde 132,54 s).
// Originales en Drive «Fotos web Ferjusanz» (31/12/2026): VID-20261231-WA0022.mp4, IMG-20261231-WA0035.jpg, IMG-20261231-WA0034.jpg.
// Música: «Inventing Flight», FreePD.com, CC0 (uso comercial, sin citar; misma página de licencia que en patata-freir/hacer.sh). Las doce campanadas van encima, hechas aquí.
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { execFileSync as ej, spawn } from 'child_process'; import { once } from 'events';
const { chromium } = createRequire(import.meta.url)('playwright');
const AQUI = import.meta.dirname, RAIZ = path.join(AQUI, '../../..'), ANO = process.argv.includes('--ano'), [dir, seg] = process.argv.slice(2).filter(a => a !== '--ano'), S = path.resolve(dir), sueltos = seg?.split(',').map(Number);
const ff = (...a) => ej('ffmpeg', ['-v', 'error', '-y', ...a], { cwd: S });
// Pulsos medidos con librosa: el golpe fuerte cae en el 40, al acabar las campanadas. Cuatro pulsos más al principio para que Tito acabe «a por las doce» antes de la primera campanada.
const PULSOS = [63.85,64.24,64.66,65.08,65.5,65.9,66.32,66.73,67.15,67.55,67.96,68.38,68.8,69.22,69.61,70.03,70.45,70.84,71.29,71.73,72.12,72.52,72.93,73.35,73.77,74.16,74.58,75,75.42,75.84,76.23,76.65,77.07,77.48,77.88,78.32,78.74,79.16,79.55,79.97,80.39];
const INI = PULSOS[0], beats = PULSOS.map(p => +(p - INI).toFixed(3)), DUR = ANO ? 56.5 : 22.6, FPS = 30, SALE = ANO ? 'Ferjusanz-Feliz-Ano-2027.mp4' : 'Ferjusanz-Nochevieja-2027.mp4';
const limpia = 'hqdn3d=2:1.5:4:4,scale=1080:1212:flags=lanczos,eq=brightness=.03:contrast=1.08:saturation=1.08,unsharp=5:5:.8,fps=30';
// Las furgonetas (Drive, 31/12/2026): iveco.mp4 = VID-20261231-WA0044, iveco-calle.mp4 = WA0042. Sin caras y con las matrículas tapadas; a media velocidad, porque pasan muy rápido.
const clip = (l, video, ini, dura, lento, y, tapa, color) => { const nota = 'crop=480:667:0:' + y; ff('-ss', ini, '-t', dura, '-i', video, '-filter_complex',
  `[0:v]${nota}${tapa ? `,split[u][w];[w]crop=${tapa},boxblur=9:3[z];[u][z]overlay=${tapa.split(':').slice(2).join(':')}` : ''},setpts=${lento}*(PTS-STARTPTS),minterpolate=fps=30:mi_mode=mci,hqdn3d=1.5:1.5:4:4,scale=1080:1500:flags=lanczos,${color},unsharp=5:5:.8`, '-q:v', '2', l + '%03d.jpg'); };
if (ANO) { clip('i', 'iveco.mp4', '0', '1.1', 2, 0, '90:70:0:402', 'eq=contrast=1.06:saturation=1.12'); 
  // Género al por mayor, con las etiquetas de otras marcas tapadas: champi.jpg = IMG-20261222-WA0011, tropical.jpg = IMG-20261205-WA0029, mandarinas.jpg = IMG-20261222-WA0010.
  const tapa = (de, a, zonas) => ej('convert', [de, ...zonas.flatMap(z => ['-region', z, '-blur', '0x9']), '+region', '-quality', '95', a], { cwd: S });
  tapa('champi.jpg', 'champi2.jpg', ['72x50+552+183', '122x40+373+673', '110x42+392+737', '130x56+858+551', '120x52+852+660', '96x50+840+757', '102x34+423+820', '104x44+862+840']);
  tapa('tropical.jpg', 'tropical2.jpg', ['140x80+172+918', '85x55+468+845', '150x85+348+1232', '100x75+616+1113', '120x40+640+810', '100x45+800+800', '60x50+850+930', '60x50+850+1040']); }
if (ANO) clip('j', 'iveco-calle.mp4', '6.35', '0.7', 2, 0, '90:66:390-125*t:398', 'eq=contrast=1.05:saturation=1.1');
if (ANO) {
  // La flota de noche, con las dos matrículas tapadas; la nave de noche (carga.mp4 = VID-20261231-WA0043) y la patata partida.
  ej('convert', [path.join(RAIZ, 'web/fotos/catalogo/42-furgonetas-refrigeradas.jpg'), '-region', '92x42+210+683', '-blur', '0x9', '-region', '62x26+727+590', '-blur', '0x7', '+region', '-gravity', 'north', '-crop', '960x620+0+190', '+repage', '-quality', '95', path.join(S, 'noche.jpg')]);
  clip('n', 'carga.mp4', '0.7', '1.7', 1.2, 10, '', 'eq=gamma=1.2:contrast=1.08:saturation=1.15');
  ff('-ss', '7.9', '-t', '3.6', '-i', path.join(RAIZ, 'web/fotos/2026/12/novedad-2026-12-29-video-patata-agria-para-freir.mp4'), '-vf', 'crop=720:808:0:340,setpts=1.25*PTS,scale=1080:1212:flags=lanczos,unsharp=5:5:.5,fps=30', '-q:v', '2', 'p%03d.jpg');
  ff('-t', '6', '-i', path.join(RAIZ, 'marca/navidad/Ferjusanz-Feliz-Navidad-video.mp4'), '-vf', 'crop=1080:778:0:462,fps=30', '-q:v', '2', 'r%03d.jpg');
} else {
ff('-ss', '3.95', '-t', '2.55', '-i', 'uvas.mp4', '-vf', 'crop=512:574:264:0,setpts=1.8*(PTS-STARTPTS),minterpolate=fps=30:mi_mode=mci,' + limpia, '-q:v', '2', 'a%03d.jpg');
ej('python3', ['-I', path.join(AQUI, 'quita-reflejo.py'), S]);
}
// El almacén salió oscuro: se aclaran las sombras.
ej('convert', ['almacen.jpg', '-gamma', '1.22', '-sigmoidal-contrast', '2.5x45%', '-modulate', '100,112', '-quality', '95', 'almacen2.jpg'], { cwd: S });
const cuenta = l => fs.readdirSync(S).filter(f => new RegExp(`^${l}\\d{3}\\.jpg$`).test(f)).length;
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = u.startsWith('/material/') ? path.join(S, path.basename(u)) : path.join(RAIZ, path.normalize(u));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' }[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
await once(srv, 'listening');
const nav = await chromium.launch(), url = `http://127.0.0.1:${srv.address().port}/redes/videos/nochevieja/video.html${ANO ? '?ano' : ''}`;
const abre = async () => { const p = await nav.newPage({ viewport: { width: 1080, height: 1920 } }); await p.goto(url); await p.evaluate(([b, a, c, m]) => prepara(b, a, c, m), [beats, ANO ? 0 : cuenta('a'), ANO ? cuenta('r') : 0, (ANO ? ['i', 'j', 'n', 'p'] : []).map(l => [l, cuenta(l)])]); return p; };
const foto = async (p, t) => Buffer.from(await p.evaluate(t => { pinta(t); return document.getElementById('c').toDataURL('image/jpeg', .95).split(',')[1]; }, t), 'base64');
if (sueltos) { const p = await abre(); for (const t of sueltos) fs.writeFileSync(path.join(S, `cap_${t.toFixed(2).padStart(5, '0')}.jpg`), await foto(p, t)); }
else {
  const N = Math.round(DUR * FPS), K = 4;
  await Promise.all([...Array(K)].map(async (_, k) => { const p = await abre(), a = Math.floor(N * k / K), z = Math.floor(N * (k + 1) / K);
    const f = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-r', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-crf', '14', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', `parte${k}.mp4`], { cwd: S, stdio: ['pipe', 'inherit', 'inherit'] });
    for (let i = a; i < z; i++) if (!f.stdin.write(await foto(p, i / FPS))) await once(f.stdin, 'drain');
    f.stdin.end(); const [c] = await once(f, 'close'); if (c) throw new Error('ffmpeg ' + c); }));
  fs.writeFileSync(path.join(S, 'lista.txt'), [...Array(K)].map((_, k) => `file 'parte${k}.mp4'`).join('\n'));
  const baja = (f, u) => fs.existsSync(path.join(S, f)) || ej('curl', ['-fsSL', '-o', path.join(S, f), 'https://archive.org/download/freepd/upbeat/' + u]);
  const video = ['-map', '0:v', '-map', '[a]', '-c:v', 'libx264', '-crf', '22', '-preset', 'fast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-map_metadata', '-1', '-movflags', '+faststart', '-t', String(DUR), SALE];
  if (ANO) { baja('celebration.mp3', 'Celebration.mp3');
    ff('-f', 'concat', '-safe', '0', '-i', 'lista.txt', '-i', 'celebration.mp3', '-filter_complex', `[1:a]aresample=48000,asplit[x][y];[x]atrim=0:46.56,asetpts=PTS-STARTPTS[i];[y]atrim=132.5:142.6,asetpts=PTS-STARTPTS[z];[i][z]acrossfade=d=0.06,loudnorm=I=-17:TP=-2,aresample=48000,afade=out:st=${DUR - 1}:d=1[a]`, ...video);
  } else {
  baja('musica.mp3', 'Inventing%20Flight.mp3');
  const camp = beats.slice(28, 40), campana = "aevalsrc='" + [[1, .5, 2.2], [2, .28, 3], [2.4, .2, 3.6], [3, .13, 5], [4.2, .08, 7]].map(([m, v, d]) => `${v}*sin(2*PI*329.63*${m}*t)*exp(-${d}*t)`).join('+') + "':d=1.6:s=48000,afade=in:d=0.004";
  ff('-f', 'concat', '-safe', '0', '-i', 'lista.txt', '-ss', String(INI), '-t', String(DUR), '-i', 'musica.mp3', '-filter_complex',
    `[1:a]aresample=48000,loudnorm=I=-15:TP=-2,aresample=48000,afade=in:d=0.03,afade=out:st=${DUR - 1.8}:d=1.8[m];${campana},volume=0.32,asplit=12${camp.map((_, i) => `[c${i}]`).join('')};` + camp.map((t, i) => `[c${i}]adelay=${Math.round(t * 1000)}:all=1[d${i}];`).join('') + `[m]${camp.map((_, i) => `[d${i}]`).join('')}amix=inputs=13:normalize=0:duration=first,alimiter=limit=0.84:level=0[a]`,
    ...video);
  }
}
await nav.close(); srv.close();
