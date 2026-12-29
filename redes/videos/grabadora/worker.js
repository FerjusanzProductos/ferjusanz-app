// Grabadora de voz para los vídeos: enseña el guion y guarda cada audio 14 días en KV.
// Solo responde en /<CLAVE>/…; la clave se pone al publicar (--var), no se guarda en el repositorio.
import html from './pagina.html';
import textos from './textos.json';
const cab = { 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
const no = (t, s) => new Response(t, { status: s, headers: cab });
export default { async fetch(req, env) {
  const [, clave, n, extra] = new URL(req.url).pathname.split('/');
  if (!env.CLAVE || clave !== env.CLAVE || extra !== undefined) return no('No encontrado', 404);
  if (!n && req.method === 'GET') {
    const hechas = (await env.AUDIOS.list()).keys.map(k => k.name);
    return new Response(html.replace('/*DATOS*/', () => 'const TEXTOS=' + JSON.stringify(textos).replace(/</g, '\\u003c') + ',HECHAS=' + JSON.stringify(hechas) + ';'), { headers: { ...cab, 'Content-Type': 'text/html; charset=utf-8' } });
  }
  if (!textos.some(t => t[0] === n)) return no('No encontrado', 404);
  if (req.method === 'PUT') {
    const tipo = req.headers.get('Content-Type') || '', b = await req.arrayBuffer();
    if (!/^audio\/(webm|mp4|ogg)/.test(tipo) || b.byteLength < 1000 || b.byteLength > 15e6) return no('Audio no válido', 400);
    await env.AUDIOS.put(n, b, { expirationTtl: 14 * 86400, metadata: { tipo, cuando: Date.now() } });
    return no('ok', 200);
  }
  if (req.method === 'GET') { const a = await env.AUDIOS.getWithMetadata(n, 'arrayBuffer'); return a.value ? new Response(a.value, { headers: { ...cab, 'Content-Type': a.metadata.tipo } }) : no('No hay audio', 404); }
  return no('No permitido', 405);
} };
