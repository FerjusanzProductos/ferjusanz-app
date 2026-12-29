# Vídeos de redes con HyperFrames

Vídeos cortos verticales (Reels, TikTok, Shorts y la web), hechos con HyperFrames (heygen-com/hyperframes, Apache-2.0): se escribe el vídeo como una página web y se convierte en MP4. Gratis y sin cuenta.

## Cómo se hace uno nuevo
1. Copiar `naranja-zumo/` con otro nombre y cambiar textos, fotos (`img/`) y tiempos en `index.html`.
2. Voz de Fernando: la graba con la Grabadora del Samsung y la guarda en su Google Drive; Claude la baja con el conector de Drive y la limpia con:
   `ffmpeg -i original.m4a -af "highpass=f=90,afftdn=nf=-25,loudnorm=I=-16:TP=-1.5" -ar 44100 -c:a aac -b:a 96k voz.m4a`
   Para cuadrar cada pantalla con la voz, pasar la voz a texto con Gemini (`gemini-flash-lite-latest`, clave ya puesta).
3. Comprobar: `npx -y hyperframes@0.9.58 lint` y `npx -y hyperframes@0.9.58 snapshot --at 2,6,13` (mirar la hoja de capturas).
4. Sacar el vídeo y aligerarlo:
   `npx -y hyperframes@0.9.58 render -o grande.mp4`
   - Redes (con voz): `ffmpeg -i grande.mp4 -vf scale=720:-2 -c:v libx264 -crf 28 -preset slow -pix_fmt yuv420p -c:a aac -b:a 96k -movflags +faststart redes.mp4`
   - Web (sin sonido): lo mismo con `-an` en vez de `-c:a aac -b:a 96k`.
5. Mandárselo a Fernando. Los MP4 no se suben al repo (salvo la copia de la web en `web/fotos/`).
6. Para la web: ver «Vídeos en Novedades» en `web/LEEME.md`.

## Voz de Tito copiada con IA (Chatterbox, gratis y en local)
Solo si Tito lo pide para ese vídeo. Ejemplo: `geriasa-2027/` (`guion.json` = lo que se lee; `guion_voz.json` = cómo se pronuncia, p. ej. «guasap»).
1. Referencia: el audio de `hosteleria.mp4` y `ex-hosteleria.mp4` (cubo `presentacion-video`), unos 10-15 s limpios en WAV. No se sube al repo.
2. `python3 -m venv v && v/bin/pip install chatterbox-tts`; luego `python voz.py <referencia.wav> t1` deja las frases en `out/` (tarda: unos 30-60 s por frase).
3. Pasar cada frase a texto (faster-whisper), quedarse con la que se entienda bien y repetir las malas con otra etiqueta (`t2`).
4. `python3 -I hacer.py <carpeta con 01a.wav…> [1080 1920]` hace `voz.m4a` (con música propia, sin derechos) e `index.html`; después, `lint` y `render`. El PDF: `node pdf.cjs salida.pdf`.

## Reglas
- La primera vez: `npx -y hyperframes@0.9.58 telemetry disable`.
- **Nunca** `npm run publish` ni `hyperframes publish` ni `cloud`: suben el vídeo a los servidores de HeyGen.
- Música: no hay gratis para empresa por IA (MusicGen es «no comercial»; Lyria de Gemini es de pago, 0,04 $ por 30 s, sin activar). Fernando la pone desde Instagram/TikTok al subir. Los efectos de sonido de `media-use` (Pixabay) sí se pueden usar.
- Precios y cifras, solo los que diga Fernando. Fotos: las reales de Fernando o las de `web/public/fotos`.
- Nada se publica en redes ni en la web sin su «sí».

## Grabadora para que Tito narre él mismo (29/12/2026)
`redes/videos/grabadora/`: página (Worker `ferjusanz-grabadora`) con el guion por partes y botón de grabar; se abre en Chrome del móvil (en la app de Claude el micrófono no va). Los audios se guardan 14 días en el almacén KV `AUDIOS` y solo se entra con la clave de la dirección.
Otro vídeo: cambiar `textos.json` y publicar desde esa carpeta con `npx -y wrangler@4 deploy --var CLAVE:<clave nueva al azar>` (la clave no se guarda en el repositorio). Los audios se bajan con `GET /<clave>/<parte>` o por la API de Cloudflare.
Con los audios bajados (`<parte>.bin` → `.wav`): `palabras.py` (qué dice y cuándo) → `limpia.py` (quita ruido) → `corta.py` (corta por frases y quita lapsus) → `python3 -I ../geriasa-2027/hacer.py <carpeta> [ancho alto]`. Poner en `guion.json` lo que Tito dijo de verdad, no lo que se le escribió. La voz no se guarda en el repositorio.
