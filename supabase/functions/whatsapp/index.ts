// 💬 Asistente de WhatsApp de Ferjusanz (función de Supabase «whatsapp»), conectado a 360dialog (22/11/2026).
// MODO SILENCIOSO: no contesta a nadie, salvo una cosa: a un número desconocido que manda un pedido le pide
// negocio, dirección y día (pedirDatos, una vez al día). Solo lee los mensajes que llegan al 609 100 690
// (WhatsApp Business del padre, en «Coexistence») y apunta los PEDIDOS como propuesta en whatsapp_pedidos.
// - Cliente conocido (su teléfono está en «clientes»): se guarda el mensaje y, si es pedido, la propuesta.
// - Reenviado desde un número de la casa (Tito): es el pedido de un cliente; el cliente sale del texto.
// - Desconocido: solo si el TEXTO es claramente un pedido. Audios y fotos de desconocidos se ignoran (familia).
// - Grupos, ecos de lo que manda el padre (smb_message_echoes), estados e historial: se ignoran.
// Nada se guarda de los mensajes personales.
//
// 360dialog no firma como Meta: al dar de alta el webhook se pone la cabecera secreta
// «x-ferjusanz-secreto» y aquí se comprueba. Se publica SIN comprobar JWT (--no-verify-jwt).
// Secretos: WHATSAPP_WEBHOOK_SECRET (obligatorio), D360_API_KEY (para bajar audios y fotos),
// ANTHROPIC_API_KEY o GEMINI_API_KEY (leer el pedido; el audio solo lo transcribe Gemini).
// Aviso al móvil de admin y oficina por cada pedido nuevo o cambiado (VAPID_PUBLIC/VAPID_PRIVATE, como recibir-factura).
// Opcionales: WHATSAPP_CASA (móviles de la casa, separados por comas), HARVEY_MODEL, GEMINI_MODEL, D360_BASE.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const env = (k: string) => Deno.env.get(k) || "";
const D360 = env("D360_BASE") || "https://waba-v2.360dialog.io";
const CASA = (env("WHATSAPP_CASA") || "609567354,616439157,609100690,917632186").split(",").map((t) => t.replace(/\D/g, "").slice(-9)).filter(Boolean);
const ultimos9 = (t: unknown) => String(t ?? "").replace(/\D/g, "").slice(-9);
const admin = () => createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));
type SB = ReturnType<typeof admin>;

// ---------- Búsqueda tolerante de clientes (la misma que Harvey v2) ----------
const VACIAS = new Set(["el", "la", "los", "las", "de", "del", "y", "e", "en", "a", "sl", "sa", "slu", "s", "l", "cb", "sc", "rest", "restaurante", "bar", "cafeteria", "cafe", "meson", "asador", "taberna", "cerveceria", "hotel", "colegio", "residencia", "grupo", "hosteleria", "distrib", "comercial"]);
const norm = (t: unknown) => String(t ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ñ]+/g, " ").trim();
const tokens = (t: unknown) => norm(t).split(" ").filter((w) => w && !VACIAS.has(w));
function lev(a: string, b: string) {
  if (a === b) return 0; const m = a.length, n = b.length; if (!m || !n) return m || n;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
  return prev[n];
}
function simPalabra(q: string, c: string) {
  if (q === c) return 1;
  const c2 = c.replace(/\d+$/, "");
  if (c2 && c2 !== c && q === c2) return 0.97;
  if (q.length >= 3 && c.startsWith(q)) return 0.75 + 0.2 * (q.length / c.length);
  if (c.length >= 4 && q.startsWith(c)) return 0.8;
  const d = Math.min(lev(q, c), c2 ? lev(q, c2) + 0.5 : 99), l = Math.max(q.length, c.length);
  const r = 1 - d / l; return q.length <= 3 ? (d === 0 ? 1 : 0) : r;
}
// deno-lint-ignore no-explicit-any
function puntuar(q: string, c: any) {
  const qn = norm(q), cod = norm(c.codigo);
  if (!qn) return 0;
  if (qn === cod) return 1;
  const textos = [c.nombre_comercial, c.nombre, ...(c.alias || [])].filter(Boolean);
  let mejor = 0;
  for (const t of textos) {
    const tn = norm(t); if (tn === qn) return 0.98;
    let base = tn.includes(qn) && qn.length >= 4 ? 0.9 : 0;
    const qt = tokens(q), ct = tokens(t);
    if (qt.length && ct.length) base = Math.max(base, qt.reduce((s, w) => s + Math.max(...ct.map((x) => simPalabra(w, x))), 0) / qt.length * 0.95);
    mejor = Math.max(mejor, base);
  }
  if (cod && qn.replace(/ /g, "").length >= 3 && cod.startsWith(qn.replace(/ /g, ""))) mejor = Math.max(mejor, 0.85);
  if (cod && cod.length >= 3 && qn.split(" ").includes(cod)) mejor = Math.max(mejor, 0.92);
  return mejor;
}
// deno-lint-ignore no-explicit-any
let CLIENTES: any[] | null = null;
async function clientes(sb: SB) {
  if (CLIENTES) return CLIENTES;
  const todos = [];
  for (let desde = 0; desde < 20000; desde += 1000) {
    const { data, error } = await sb.from("clientes").select("id,codigo,nombre,nombre_comercial,alias,telefono,activo,notas").range(desde, desde + 999);
    if (error) throw error;
    todos.push(...(data || [])); if ((data || []).length < 1000) break;
  }
  return (CLIENTES = todos);
}
async function clientePorTelefono(sb: SB, tel: string) {
  const t = ultimos9(tel);
  if (t.length < 9) return null;
  return (await clientes(sb)).find((c) => String(c.telefono || "").split(/[\/,;]| y /).some((p) => ultimos9(p) === t)) || null;
}
const nomCli = (c: { nombre_comercial?: string; nombre: string; codigo: string }) => `${c.nombre_comercial || c.nombre} (${c.codigo})`;
// Tito 28/12/2026: «Frutería» encabezando la lista de Handyman salía como Frutería El Duende. Una palabra que solo dice qué es
// el pedido («frutería», «pedido fruta», «bar») o charla («vale», «pues eso») no es el nombre de nadie.
const GENERICAS = new Set(["pedido", "pedidos", "fruteria", "frutero", "frutas", "fruta", "verduras", "verdura", "para", "manana", "hoy", "gracias", "vale", "ok", "okey", "si", "no", "ya", "bien", "bueno", "pues", "eso", "venga", "perfecto", "hecho", "claro", "es", "son", "esto", "este", "ese", "pasado", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"]);
const nombraAlguien = (t: string) => tokens(t).some((w) => !GENERICAS.has(w));
// Devuelve el cliente si la coincidencia es clara; si no, null y las posibles para la nota.
async function clientePorNombre(sb: SB, texto: string, pedidos: string[] = []) {
  if (!nombraAlguien(texto) && !(await clientes(sb)).some((c) => puntuar(texto, c) >= 0.98)) return { cliente: null, posibles: [] as string[] };
  const res = (await clientes(sb)).map((c) => ({ c, p: puntuar(texto, c) * (c.activo === false ? 0.85 : 1) })).filter((x) => x.p >= 0.55).sort((x, y) => y.p - x.p).slice(0, 4);
  // Tito 3/12/2026 («¿quién suele pedir champiñón o seta?»): ante nombres parecidos, desempata Golden:
  // sube el que compra de verdad el último año y, más aún, el que suele llevar lo que pide.
  for (const x of res.filter((x) => x.p >= res[0].p - 0.12)) {
    const h = await habitual(sb, x.c.codigo).catch(() => []);
    if (h.length) x.p += 0.15 + 0.05 * Math.min(2, pedidos.filter((id) => h.some((y) => y.id === id)).length);
  }
  res.sort((x, y) => y.p - x.p);
  const clara = res.length > 0 && res[0].p >= 0.9 && (res.length === 1 || res[0].p - res[1].p >= 0.12);
  // Tito 2/12/2026: «ante la duda… que ponga que está en duda y ya se confirma después». Sin uno claro, se pone el más parecido marcado EN DUDA.
  const duda = !clara && res.length ? `⚠️ CLIENTE EN DUDA: he puesto ${nomCli(res[0].c)}${res.length > 1 ? "; podría ser " + res.slice(1).map((x) => nomCli(x.c)).join(" o ") : ""}. Confírmalo.` : null;
  return { cliente: clara ? res[0].c : res[0]?.c ?? null, duda, posibles: res.map((x) => nomCli(x.c)) };
}

// ---------- Productos (para que la IA devuelva el producto_id) ----------
let PRODUCTOS: { id: string; nombre: string; unidad_venta: string; alias: string[] | null }[] | null = null;
async function productos(sb: SB) {
  if (PRODUCTOS) return PRODUCTOS;
  const { data, error } = await sb.from("productos").select("id,nombre,unidad_venta,alias").eq("activo", true).order("nombre").limit(2000);
  if (error) throw error;
  return (PRODUCTOS = data || []);
}
// Desconocidos: antes de mandar nada a la IA, el texto tiene que nombrar un producto y llevar una cantidad.
// shortcut: comparación por palabras sueltas; si se cuelan o se pierden pedidos, cambiar por la búsqueda tolerante.
async function pareceProducto(sb: SB, texto: string) {
  if (!/\d|\b(una?|dos|tres|cuatro|cinco|seis|diez|media|medio|docena)\b/i.test(texto)) return false;
  return await nombraProducto(sb, texto);
}
async function nombraProducto(sb: SB, texto: string) {
  const palabras = new Set(norm(texto).split(" ").map((w) => w.replace(/(es|s)$/, "")));
  return (await productos(sb)).some((p) => [p.nombre, ...(p.alias || [])].some((n) => tokens(n).some((w) => w.length >= 4 && palabras.has(w.replace(/(es|s)$/, "")))));
}

// ---------- Medios (audio y foto) desde 360dialog ----------
async function bajarMedio(id: string) {
  const key = env("D360_API_KEY");
  if (!key || !id) return null;
  const r = await fetch(`${D360}/${encodeURIComponent(id)}`, { headers: { "D360-API-KEY": key } });
  if (!r.ok) throw new Error(`360dialog no da el archivo (${r.status})`);
  const m = await r.json();
  const url = String(m.url || "").replace(/^https:\/\/lookaside\.fbsbx\.com/, D360);
  if (!url.startsWith(D360)) throw new Error("dirección del archivo inesperada");
  const f = await fetch(url, { headers: { "D360-API-KEY": key } });
  if (!f.ok) throw new Error(`no se pudo bajar el archivo (${f.status})`);
  const bytes = new Uint8Array(await f.arrayBuffer());
  if (bytes.length > 15e6) throw new Error("archivo demasiado grande");
  let bin = ""; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return { mime: String(m.mime_type || f.headers.get("content-type") || "").split(";")[0], data: btoa(bin) };
}

// ---------- La IA lee el mensaje y devuelve el pedido ----------
const INSTRUCCIONES = `Lees mensajes de WhatsApp que llegan a FERJUSANZ, mayorista de frutas, verduras, patatas, huevos, setas y legumbres en Mercamadrid. NO contestas a nadie: solo apuntas pedidos para que la oficina los revise.
Devuelve SOLO un JSON así:
{"es_pedido": true|false, "cliente": "nombre del cliente si el mensaje lo dice, si no null", "fecha_entrega": "AAAA-MM-DD o null", "lineas": [{"producto_id": "id de la lista o null", "producto": "como lo dice el cliente", "cantidad": número o null, "unidad": "kg|caja|pieza|manojo|saco|docena|bandeja|… o null"}], "transcripcion": "si hay audio o foto, lo que dice o lo que pone, tal cual; si no, null", "nota": "dudas para la oficina en pocas palabras, o null"}
Reglas:
- es_pedido = true solo si pide género (aunque sea «lo de siempre» o una sola cosa). Saludos, charlas, fotos de familia, preguntas de precio o quejas: false (pon la duda en la nota si es de un cliente).
- No inventes cantidades ni productos. Si algo no está claro, cantidad null y explícalo en la nota.
- "cantidad" es SOLO un número o null (nunca «8 o 6» ni texto). Si un número está tachado o reescrito, pon el que se ve encima y avísalo en la nota.
- Letra difícil o palabra dudosa: elige entre lo que este cliente suele comprar (si te lo doy abajo) antes que otra cosa.
- producto_id: elige de la lista solo si es claramente ese producto; si dudas, null.
- «patata/patatas» o «patata de freír» sin variedad = Patata nueva esp. freír (general), salvo que lo que el cliente compra en Golden sea siempre Patata Agria: entonces la Agria.
- «mañana», «el lunes»…: calcula la fecha a partir de hoy. Si no dice fecha, null (se pone sola el siguiente día de reparto).
- Si te digo que ya hay un pedido apuntado y el mensaje lo amplía o lo corrige («ponme también…», «quita…», «mejor 3 cajas»), es_pedido = true, "cambia_pedido": true y en "lineas" el pedido COMPLETO ya corregido (lo de antes más lo nuevo). Si es otro pedido distinto, "cambia_pedido": false.`;

type Parte = { texto?: string; medio?: { mime: string; data: string } };
// deno-lint-ignore no-explicit-any
function sacarJSON(t: string): any {
  const i = t.indexOf("{"), j = t.lastIndexOf("}");
  if (i < 0 || j < i) throw new Error("la IA no devolvió el pedido");
  return JSON.parse(t.slice(i, j + 1));
}
async function conGemini(partes: Parte[]) {
  const cuerpo = JSON.stringify({ contents: [{ role: "user", parts: partes.map((p) => p.medio ? { inline_data: { mime_type: p.medio.mime, data: p.medio.data } } : { text: p.texto }) }], generationConfig: { responseMimeType: "application/json", temperature: 0 } });
  let fallo = "";
  // Cuota gratis (26/11/2026): el ligero primero; 429 = cupo agotado, se pasa al otro sin reintentar; 503/500: un reintento.
  for (const modelo of ["gemini-flash-lite-latest", env("GEMINI_MODEL") || "gemini-flash-latest"]) for (let i = 0; i < 2; i++) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, { method: "POST", headers: { "x-goog-api-key": env("GEMINI_API_KEY"), "Content-Type": "application/json" }, body: cuerpo, signal: AbortSignal.timeout(25000) }).catch((e) => new Response(JSON.stringify({ error: { message: String(e?.message || e) } }), { status: 503 }));
    const d = await r.json().catch(() => ({}));
    if (r.ok) return sacarJSON((d.candidates?.[0]?.content?.parts || []).map((p: { text?: string }) => p.text || "").join(""));
    fallo = "Gemini: " + String(d?.error?.message || r.status).slice(0, 200);
    if (![429, 500, 503].includes(r.status)) throw new Error(fallo);
    if (r.status === 429) break;
    await new Promise((ok) => setTimeout(ok, 2000));
  }
  throw new Error(fallo);
}
async function conClaude(partes: Parte[]) {
  const r = await fetch("https://api.anthropic.com/v1/messages", { signal: AbortSignal.timeout(90000),
    method: "POST", headers: { "x-api-key": env("ANTHROPIC_API_KEY"), "anthropic-version": "2023-06-01", "Content-Type": "application/json" },
    body: JSON.stringify({ model: env("WHATSAPP_MODEL") || "claude-haiku-5-5", max_tokens: 4000, output_config: { effort: "low" },
      messages: [{ role: "user", content: partes.map((p) => p.medio ? { type: p.medio.mime === "application/pdf" ? "document" : "image", source: { type: "base64", media_type: p.medio.mime, data: p.medio.data } } : { type: "text", text: p.texto }) }] }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error("Claude: " + String(d?.error?.message || r.status).slice(0, 200));
  return sacarJSON((d.content || []).filter((b: { type: string }) => b.type === "text").map((b: { text: string }) => b.text).join(""));
}
// Fotos y texto: Claude si está su clave (si no, Gemini). Audios: Gemini (Claude no oye).
async function interpretar(sb: SB, contexto: string, texto: string | null, medio: Parte["medio"] | null) {
  const lista = (await productos(sb)).map((p) => `${p.id}|${p.nombre}|${p.unidad_venta || ""}`).join("\n");
  const hoy = new Date().toLocaleDateString("es-ES", { weekday: "long", year: "numeric", month: "2-digit", day: "2-digit", timeZone: "Europe/Madrid" });
  const partes: Parte[] = [{ texto: `${INSTRUCCIONES}\n\nHoy es ${hoy}.\nProductos (id|nombre|unidad):\n${lista}\n\n${contexto}\nMensaje: ${texto || "(sin texto)"}` }];
  if (medio) partes.push({ medio });
  const audio = medio && !medio.mime.startsWith("image/") && medio.mime !== "application/pdf";
  // Si la primera IA falla o devuelve el JSON roto (29/11/2026, foto de La Figal), prueba la otra antes de dejarlo «sin leer».
  return await conIA(partes, !!audio);
}
// Ahorro (Tito, 5/12/2026: «eso es mucho dinero»): primero Gemini (gratis); Claude (Haiku, el barato) solo si Gemini falla.
// Lo que falle del todo lo vuelve a leer releer() cada 5 min. Audios: solo Gemini (Claude no oye).
async function conIA(partes: Parte[], audio = false) {
  const turnos = (env("GEMINI_API_KEY") ? [conGemini] : []).concat(!audio && env("ANTHROPIC_API_KEY") ? [conClaude] : []);
  if (!turnos.length) return null; // sin clave de IA: se apunta tal cual, sin leer
  const fallos: string[] = [];
  for (const leer of turnos) { try { return await leer(partes); } catch (e) { fallos.push(String((e as Error).message || e)); } }
  throw new Error(fallos.join(" · "));
}

// ---------- Memoria de Golden: lo que este cliente compra de verdad (variedad, calibre, cantidad) ----------
// Tito, 26/11/2026: «que tenga memoria en función de lo que ya hay en Golden… las variedades, los calibres, todo».
async function habitual(sb: SB, codigo: string) {
  const desde = new Date(Date.now() - 365 * 864e5).toISOString().slice(0, 10);
  const { data: fs } = await sb.from("golden_facturas").select("numero").eq("cliente_codigo", codigo).gte("fecha", desde).order("fecha", { ascending: false }).limit(100);
  const nums = (fs || []).map((f: { numero: string }) => f.numero);
  if (!nums.length) return [];
  const { data: ls } = await sb.from("golden_lineas").select("producto_codigo,cantidad").in("factura_numero", nums).limit(10000);
  const ag: Record<string, { veces: number; total: number }> = {};
  for (const l of ls || []) { if (!l.producto_codigo) continue; const a = ag[l.producto_codigo] ||= { veces: 0, total: 0 }; a.veces++; a.total += Number(l.cantidad) || 0; }
  const codigos = Object.keys(ag);
  if (!codigos.length) return [];
  const { data: ps } = await sb.from("productos").select("id,codigo,nombre,unidad_venta").in("codigo", codigos);
  return (ps || []).map((p: { id: string; codigo: string; nombre: string; unidad_venta: string | null }) => ({ id: p.id, nombre: p.nombre.replace(/\s+/g, " "), unidad: p.unidad_venta || "", veces: ag[p.codigo].veces, media: Math.round(ag[p.codigo].total / ag[p.codigo].veces * 10) / 10 }))
    .sort((a, b) => b.veces - a.veces).slice(0, 80);
}
type Linea = { producto_id: string | null; producto: string; cantidad: number | null; unidad: string | null; dijo?: string };
// Con el pedido ya leído y el cliente sabido, la IA elige de lo que suele comprar en Golden. No cambia cantidades.
async function afinar(sb: SB, cliente: { codigo: string; nombre: string; nombre_comercial?: string; notas?: string | null }, lineas: Linea[], texto: string | null, idsValidos: Set<string>) {
  const hab = await habitual(sb, cliente.codigo);
  if (!hab.length) return null;
  // La patata general (Yeli) va a todos aunque en Golden salga como agria. Cambio de temporada: 09-F → 01-F (REGLAS_INTERNAS).
  const { data: pg } = await sb.from("productos").select("id,nombre,unidad_venta").eq("codigo", "09-F").maybeSingle();
  if (pg && !hab.some((h) => h.id === pg.id)) hab.push({ id: pg.id, nombre: pg.nombre.replace(/\s+/g, " "), unidad: pg.unidad_venta || "", veces: 0, media: 0 });
  const prompt = `Eres de la oficina de FERJUSANZ (mayorista de fruta y verdura). Un cliente ha pedido por WhatsApp y ya está leído. Ayúdame a apuntarlo con lo que este cliente compra de verdad.
Cliente: ${cliente.nombre_comercial || cliente.nombre} (${cliente.codigo}).
${cliente.notas ? `Notas de la oficina sobre este cliente (mandan sobre lo de Golden): ${cliente.notas}\n` : ""}Lo que compra en Golden el último año (id|producto|unidad|veces|cantidad media):
${hab.map((h) => `${h.id}|${h.nombre}|${h.unidad}|${h.veces}|${h.media}`).join("\n")}
Mensaje: ${texto || "(sin texto)"}
Pedido leído (i|producto como lo dijo|cantidad|unidad|producto_id actual):
${lineas.map((l, i) => `${i}|${l.producto}|${l.cantidad ?? ""}|${l.unidad ?? ""}|${l.producto_id ?? ""}`).join("\n")}
Devuelve SOLO un JSON: {"lineas": [{"i": número, "producto_id": "id de SU lista o null"}], "nuevas": [{"producto_id": "id de su lista", "cantidad": número, "unidad": "…"}], "nota": "aviso corto para la oficina o null"}
Reglas:
- Para cada línea, si lo que pide es uno de sus productos de siempre, pon ese id: así sale la variedad y el calibre que se lleva (p. ej. «patatas» → la patata que compra; «canónigos» → maché; «naranja» → la naranja que suele llevar).
- Si pide claramente otra variedad que no está en su lista (p. ej. pide morada y él compra blanca), producto_id null y dilo en la nota.
- PATATA (Tito, 2/12/2026): si pide «patata/patatas» o «patata de freír» sin decir variedad, pon la Patata nueva esp. freír (general, 09-F). Solo si en su lista de Golden lo que compra siempre es Patata Agria (y no la general), pon la Agria. Si dice la variedad («agria», «roja», «lavada»…), esa.
- Si hay varias de su lista que encajan, la que más veces compra, y dilo en la nota.
- No cambies cantidades. Si una cantidad o unidad choca con lo de siempre (p. ej. pide 1 saco y suele llevar 35 kg), dilo en la nota.
- Si dice «lo de siempre» o «lo mismo que la otra vez» sin decir productos, pon en "nuevas" sus productos más habituales con la cantidad media y avisa en la nota de que es una propuesta. Si no, "nuevas" vacío.`;
  // deno-lint-ignore no-explicit-any
  let r: any;
  r = await conIA([{ texto: prompt }]);
  if (!r) return null;
  const porId = new Map(hab.map((h) => [h.id, h]));
  const cambios: string[] = [];
  const out = lineas.map((l) => ({ ...l }));
  for (const x of Array.isArray(r?.lineas) ? r.lineas : []) {
    const l = out[Number(x?.i)]; const h = porId.get(x?.producto_id);
    if (!l || !h || l.producto_id === h.id) continue;
    if (h.nombre.toLowerCase() !== l.producto.toLowerCase()) cambios.push(`${l.producto} → ${h.nombre}`);
    l.dijo = l.dijo || l.producto; l.producto = h.nombre; l.producto_id = h.id;
  }
  for (const x of Array.isArray(r?.nuevas) ? r.nuevas.slice(0, 40) : []) {
    const h = porId.get(x?.producto_id); if (!h) continue;
    out.push({ producto_id: h.id, producto: h.nombre, cantidad: Number.isFinite(Number(x?.cantidad)) ? Number(x.cantidad) : null, unidad: x?.unidad ? String(x.unidad).slice(0, 30) : (h.unidad || null), dijo: "lo de siempre" });
  }
  for (const l of out) if (l.producto_id && !idsValidos.has(l.producto_id) && !porId.has(l.producto_id)) l.producto_id = null;
  const nota = ["🧠 Según lo que compra en Golden" + (cambios.length ? ": " + cambios.join("; ") : ": sin cambios"), r?.nota].filter(Boolean).join("\n");
  return { lineas: out, nota };
}

// ---------- Sobrante que reenvía la casa ----------
// Tito 3/12/2026: «Sobrante de Dani hoy…» reenviado salía como pedido de un cliente (O'Refugio de Daniel, La Escondida…).
// Si lo manda la casa y dice «sobrante», va a la tabla sobrante con la fecha de hoy y el repartidor que nombre.
const esSobrante = (t: string | null) => !!t && /\bsobrantes?\b/i.test(t);
const UNI: Record<string, string> = { kg: "kg", k: "kg", kilo: "kg", kl: "kg", caja: "caja", saco: "saco", pieza: "pieza", bola: "pieza", unidad: "pieza", unidade: "pieza", ud: "pieza", bolsa: "bolsa", manojo: "manojo", bandeja: "bandeja", docena: "docena" };
// deno-lint-ignore no-explicit-any
async function apuntarSobrante(sb: SB, m: any, texto: string, tel: string, nombre: string) {
  const { data: ya } = await sb.from("whatsapp_mensajes").select("id").eq("wa_id", m.id).maybeSingle();
  if (ya) return "repetido";
  await sb.from("whatsapp_mensajes").insert({ telefono: tel, nombre_contacto: nombre || null, direccion: "entra", texto: texto.slice(0, 4000), tipo: "text", wa_id: m.id });
  const hoy = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Madrid" });
  // Repartidor: el nombre de pila que salga en el texto («de Dani» → Daniel). Si no sale o salen varios, sin repartidor.
  const { data: gente } = await sb.from("perfiles").select("id,nombre").eq("activo", true);
  const palabras = norm(texto).split(" ").filter((w) => w.length >= 4);
  const reps = (gente || []).filter((p: { nombre: string }) => { const n = norm(p.nombre).split(" ")[0]; return n.length >= 3 && palabras.some((w) => n.startsWith(w) || w.startsWith(n)); });
  const rep = reps.length === 1 ? reps[0] : null;
  // deno-lint-ignore no-explicit-any
  let ia: any = null, error: string | null = null;
  try { ia = await interpretar(sb, "Este mensaje NO es un pedido: es el SOBRANTE de hoy de un repartidor (lo que le ha sobrado en la furgoneta), reenviado por la casa. Apunta cada producto en \"lineas\" igual que un pedido y pon es_pedido = true. «malo» o «negativo» = el de 2ª si está en la lista; «bueno» = el extra o de 1ª.", texto, null); }
  catch (e) { error = String((e as Error).message || e); }
  const prods = new Map((await productos(sb)).map((p) => [p.id, p]));
  const filas: Record<string, unknown>[] = [], faltan: Linea[] = [];
  for (const l of Array.isArray(ia?.lineas) ? ia.lineas.slice(0, 80) : []) {
    const p = prods.get(l?.producto_id), c = Number(l?.cantidad);
    const dijo = String(l?.producto || "").slice(0, 120);
    if (!p || !(c > 0)) { faltan.push({ producto_id: p ? p.id : null, producto: dijo, cantidad: c > 0 ? c : null, unidad: l?.unidad ? String(l.unidad).slice(0, 30) : null }); continue; }
    const u = UNI[norm(l?.unidad).replace(/s$/, "")] || p.unidad_venta || "kg";
    filas.push({ fecha: hoy, producto_id: p.id, cantidad: c, unidad: u, nota: dijo && norm(dijo) !== norm(p.nombre) ? dijo : null, repartidor_id: rep?.id || null });
  }
  if (filas.length) { const { error: e } = await sb.from("sobrante").insert(filas); if (e) throw e; }
  // Lo que no se ha podido apuntar no se pierde: tarjeta en «Pedidos entrantes» que dice que es sobrante.
  if (error || faltan.length || !filas.length) {
    await sb.from("whatsapp_pedidos").insert({ wa_id: m.id, telefono: tel, nombre_contacto: nombre || null, reenviado: true, cliente_id: null, cliente_texto: null, fecha_entrega: null, lineas: faltan, tipo: "text", texto_original: texto.slice(0, 4000),
      nota: [`♻️ ES SOBRANTE${rep ? " de " + rep.nombre : ""}, NO un pedido.`, filas.length ? `Ya apuntado en Sobrante: ${filas.length} productos.` : null, `Falta apuntar a mano en Sobrante: ${faltan.length ? faltan.map((l) => l.producto).join(", ") : "todo (no se pudo leer)"}. Después, «Descartar» esta tarjeta.`].filter(Boolean).join("\n").slice(0, 2000),
      error: error ? error.slice(0, 500) : null });
  }
  await avisarPedido(sb, (rep?.nombre || "sin repartidor") + (faltan.length || error ? " · falta algo, mira Pedidos entrantes" : ""), "♻️ Sobrante apuntado", filas.length);
  return `sobrante ${filas.length}/${filas.length + faltan.length}`;
}

// Siguiente día de reparto: mañana; si cae en domingo, el lunes.
function siguienteReparto(desde = new Date()) {
  const d = new Date(desde.toLocaleString("en-US", { timeZone: "Europe/Madrid" }));
  d.setDate(d.getDate() + (d.getDay() === 6 ? 2 : 1));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// deno-lint-ignore no-explicit-any
const aLineas = (ia: any, ids: Set<string>): Linea[] => (Array.isArray(ia?.lineas) ? ia.lineas : []).slice(0, 80).map((l: any) => ({
  producto_id: ids.has(l?.producto_id) ? l.producto_id : null, producto: String(l?.producto || "").slice(0, 120),
  cantidad: Number.isFinite(Number(l?.cantidad)) && l?.cantidad !== null ? Number(l.cantidad) : null, unidad: l?.unidad ? String(l.unidad).slice(0, 30) : null,
}));
// Notas de la ficha y lo que compra en Golden, para que la IA descifre con su historial.
async function sobreCliente(sb: SB, cli: { codigo?: string; notas?: string | null } | null) {
  return (cli?.notas ? `\nNotas de la oficina sobre cómo pide este cliente (mandan): ${cli.notas}` : "")
    + (cli?.codigo ? await habitual(sb, cli.codigo).then((h) => h.length ? `\nLo que este cliente compra en Golden el último año (producto|unidad|veces), úsalo para descifrar: ${h.map((x) => `${x.nombre}|${x.unidad}|${x.veces}`).join("; ")}` : "").catch(() => "") : "");
}

// ---------- Volver a leer lo que quedó «sin leer» ----------
// Tito, 5/12/2026: la foto de La Figal del 4/12 quedó sin leer (sin saldo en Claude y Gemini saturado).
// pg_cron llama cada 5 min con x-jarvis-cron: se vuelve a leer UNA tarjeta sin leer de los 2 últimos días (hasta 12 intentos).
async function releer(sb: SB) {
  const { data: p } = await sb.from("whatsapp_pedidos").select("id,created_at,tipo,texto_original,medio_id,intentos,reenviado,cliente_id,fecha_entrega,nota")
    .eq("estado", "nuevo").not("error", "is", null).eq("lineas", "[]").lt("intentos", 12).or("tipo.eq.text,medio_id.not.is.null")
    .gte("created_at", new Date(Date.now() - 2 * 864e5).toISOString()).order("intentos").order("created_at").limit(1).maybeSingle();
  if (!p) return "nada";
  const intentos = (p.intentos || 0) + 1;
  try {
    const medio = p.tipo !== "text" ? await bajarMedio(p.medio_id) : null;
    let cli = p.cliente_id ? (await sb.from("clientes").select("id,codigo,nombre,nombre_comercial,notas").eq("id", p.cliente_id).maybeSingle()).data : null;
    const contexto = (p.reenviado ? "Este mensaje lo ha REENVIADO alguien de la casa: es el pedido de un cliente. El nombre del cliente puede venir en el texto."
      : cli ? `Lo manda el cliente ${cli.nombre_comercial || cli.nombre} (código ${cli.codigo}).` : "Lo manda un número que no está en nuestra lista de clientes.") + await sobreCliente(sb, cli);
    // deno-lint-ignore no-explicit-any
    const ia: any = await interpretar(sb, contexto, p.texto_original, medio);
    if (!ia) throw new Error("Falta la clave de la IA");
    const ids = new Set((await productos(sb)).map((x) => x.id));
    let lineas = aLineas(ia, ids), nota = ia.nota || null;
    if (!cli && ia.cliente) { const r = await clientePorNombre(sb, String(ia.cliente), lineas.map((l) => l.producto_id).filter(Boolean) as string[]);
      if (r.duda || !r.cliente) nota = [r.duda, r.cliente ? null : r.posibles.length ? "¿Qué cliente es? Posibles: " + r.posibles.join(", ") : `No encuentro el cliente «${ia.cliente}»`, nota].filter(Boolean).join("\n");
      cli = r.cliente; }
    if (cli?.codigo && lineas.length) { const af = await afinar(sb, cli, lineas, p.texto_original || ia.transcripcion || null, ids).catch(() => null); if (af) { lineas = af.lineas; nota = [nota, af.nota].filter(Boolean).join("\n"); } }
    const fecha = /^\d{4}-\d{2}-\d{2}$/.test(String(ia.fecha_entrega || "")) ? ia.fecha_entrega : p.fecha_entrega || siguienteReparto(new Date(p.created_at));
    const { error } = await sb.from("whatsapp_pedidos").update({ lineas, fecha_entrega: fecha, error: null, intentos, cliente_id: cli?.id || null,
      transcripcion: ia.transcripcion ? String(ia.transcripcion).slice(0, 4000) : null, cliente_texto: !p.cliente_id && ia.cliente ? String(ia.cliente).slice(0, 200) : undefined,
      nota: [`🔁 Leído más tarde (intento ${intentos}): al llegar la IA no respondía.`, ia.es_pedido ? null : "⚠️ La IA dice que no parece un pedido.", nota].filter(Boolean).join("\n").slice(0, 2000),
    }).eq("id", p.id).eq("estado", "nuevo");
    if (error) throw error;
    await avisarPedido(sb, cli?.nombre_comercial || cli?.nombre || ia.cliente || "WhatsApp", "📥 Pedido leído (estaba sin leer)", lineas.length);
    return `leído ${p.id}`;
  } catch (e) {
    await sb.from("whatsapp_pedidos").update({ intentos, error: String((e as Error).message || e).slice(0, 500),
      nota: intentos >= 12 ? "Sin leer tras 12 intentos: mira el mensaje original." : p.nota }).eq("id", p.id);
    return `falla ${p.id} (${intentos})`;
  }
}

// ---------- «Es de Handyman» debajo del pedido ----------
// Hora a la que se mandó el mensaje (no a la que se terminó de leer): así la nota va al pedido que tiene justo encima.
const horaDe = (m: { timestamp?: string }) => new Date(Number(m.timestamp) > 0 ? Number(m.timestamp) * 1000 : Date.now()).toISOString();
const COLS = "id,created_at,cliente_id,nota,lineas,texto_original,transcripcion,fecha_entrega,error";
// deno-lint-ignore no-explicit-any
async function ultimaTarjeta(sb: SB, tel: string, hasta: string, minutos: number): Promise<any> {
  return (await sb.from("whatsapp_pedidos").select(COLS).eq("telefono", tel).eq("estado", "nuevo")
    .gte("created_at", new Date(Date.parse(hasta) - minutos * 60000).toISOString()).lte("created_at", hasta).order("created_at", { ascending: false }).order("id", { ascending: false }).limit(1).maybeSingle()).data;
}
// El pedido de justo encima puede estar aún leyéndose: si no hay ninguno, se espera hasta 60 s (Tito 8/12/2026, «Vicens»);
// si ya hay uno, 20 s, por si el bueno es otro más nuevo (Tito 28/12/2026).
// shortcut: si la IA tarda más de 20 s y hay otro pedido reciente, la nota va a ese; entonces, marcar los que se están leyendo.
async function tarjetaDeEncima(sb: SB, tel: string, hasta: string, minutos: number) {
  const espera = (s: number) => new Promise((r) => setTimeout(r, s * 1000));
  const primera = await ultimaTarjeta(sb, tel, hasta, minutos);
  if (!primera) { for (let i = 0; i < 12; i++) { await espera(5); const t = await ultimaTarjeta(sb, tel, hasta, minutos); if (t) return t; } return null; }
  await espera(20);
  const t = await ultimaTarjeta(sb, tel, hasta, minutos);
  return t && t.created_at >= primera.created_at ? t : null; // si la oficina ya la revisó, no saltar a otra más vieja
}
// El cliente que dice una nota: tal cual o quitando lo que sobra («Es de Handyman», «Para Handyman mañana»).
// «exacto»: dice el nombre, alias o código enteros; solo así cambia a un cliente puesto en duda («Dani» no es O'Refugio de Daniel).
async function clientePorNota(sb: SB, texto: string) {
  const limpio = norm(texto).split(" ").filter((w) => !GENERICAS.has(w)).join(" ").replace(/^((de|del|el|la|los|las) )+/, "");
  for (const t of [texto, limpio]) { const r = await clientePorNombre(sb, t); if (r.cliente && !r.duda && puntuar(t, r.cliente) >= 0.95) return { ...r, exacto: true }; }
  const r = await clientePorNombre(sb, texto);
  return { ...(r.cliente ? r : await clientePorNombre(sb, limpio)), exacto: false };
}
// Guarda los cambios solo si nadie ha tocado la tarjeta mientras la IA leía; si la han tocado, se calculan otra vez con lo nuevo.
// deno-lint-ignore no-explicit-any
async function cambiarTarjeta(sb: SB, id: number, calcular: (p: any) => Promise<Record<string, unknown>>) {
  const leer = async () => (await sb.from("whatsapp_pedidos").select(COLS).eq("id", id).eq("estado", "nuevo").maybeSingle()).data;
  let p = await leer();
  for (let i = 0; i < 3 && p; i++) {
    const cambios = await calcular(p), ahora = await leer();
    if (JSON.stringify(ahora) !== JSON.stringify(p)) { p = ahora; continue; }
    const { error } = await sb.from("whatsapp_pedidos").update(cambios).eq("id", id).eq("estado", "nuevo");
    if (error) throw error;
    return;
  }
  console.error("tarjeta sin cambiar: ya revisada o cambiando", id);
}
// ¿El cliente que tiene la tarjeta lo puso la app dudando? Si alguien lo cambió a mano, ya no coincide con el de la duda.
// deno-lint-ignore no-explicit-any
async function sigueEnDuda(sb: SB, p: any) {
  const c = p?.cliente_id && (await clientes(sb)).find((x) => x.id === p.cliente_id);
  return !!c && String(p.nota || "").includes(`CLIENTE EN DUDA: he puesto ${nomCli(c)}`);
}
// Cambios para poner en la tarjeta «p» el cliente que se ha dicho después: fuera la duda y lo adivinado con el Golden del otro
// (lo corregido a mano en la app se queda).
// deno-lint-ignore no-explicit-any
async function ponerCliente(sb: SB, p: any, cliente: any, dicho: string, duda?: string | null) {
  const sobra = ["⚠️ CLIENTE EN DUDA", "Puede ser de (por", "¿Qué cliente es?", "No encuentro el cliente «"];
  const otro = p.cliente_id !== cliente.id, vieja = String(p.nota || "");
  if (otro) sobra.push("🧠 Según lo que compra en Golden");
  const nota = vieja.split("\n").filter((l) => !sobra.some((x) => l.startsWith(x))).join("\n");
  let lineas: Linea[] = Array.isArray(p.lineas) ? p.lineas : [], extra: string | null = null;
  if (otro) {
    if (p.cliente_id) {
      const quedan = lineas.filter((l) => l.dijo !== "lo de siempre");
      if (quedan.length < lineas.length) extra = "⚠️ Pidió «lo de siempre»: quitado lo del cliente que estaba en duda, revisa las líneas.";
      lineas = quedan.map((l) => l.dijo && vieja.includes(`${l.dijo} → ${l.producto}`) ? { ...l, producto: l.dijo, producto_id: null, dijo: undefined } : l);
    }
    try { const af = await afinar(sb, cliente, lineas, p.texto_original || p.transcripcion, new Set((await productos(sb)).map((x) => x.id)));
      if (af) { lineas = af.lineas; extra = [extra, af.nota].filter(Boolean).join("\n"); } } catch (e) { console.error("afinar", e); }
  }
  return { cliente_id: cliente.id, cliente_texto: dicho.slice(0, 200), lineas, nota: [duda, nota, extra].filter(Boolean).join("\n").slice(0, 2000) };
}

// ---------- Un mensaje ----------
// deno-lint-ignore no-explicit-any
async function procesar(sb: SB, m: any, nombre: string) {
  const tel = String(m.from || "");
  if (!tel || m.group_id || /@g\.us|-/.test(tel)) return "grupo";
  const casa = CASA.includes(ultimos9(tel));
  const reenviado = !!(m.context?.forwarded || m.context?.frequently_forwarded);
  const texto: string | null = m.type === "text" ? m.text?.body : m.type === "button" ? m.button?.text : m.type === "interactive" ? (m.interactive?.button_reply?.title || m.interactive?.list_reply?.title) : (m[m.type]?.caption || null);
  const tipo = ["audio", "voice", "image"].includes(m.type) ? (m.type === "voice" ? "audio" : m.type) : "text";
  if (!["text", "button", "interactive", "audio", "voice", "image"].includes(m.type)) return "tipo ignorado";
  if (casa && tipo === "text" && texto && esSobrante(texto)) return await apuntarSobrante(sb, m, texto, tel, nombre);

  if (casa && !reenviado) {
    // Nota de Tito justo después de reenviar («es de Donde Valentín»): completa la última propuesta suya.
    if (!texto) return "casa";
    // Corto y sin saltos de línea = nota para el último pedido; si no, es un pedido escrito a mano (abajo).
    const corto = texto.length <= 60 && !texto.includes("\n");
    // Tito 8/12/2026: reenvió una lista y escribió «Vicens» debajo; la IA aún la leía y la nota se perdió: se espera a su tarjeta.
    let ult = corto ? await tarjetaDeEncima(sb, tel, horaDe(m), 15) : null;
    if (!ult && corto) ult = await ultimaTarjeta(sb, tel, new Date().toISOString(), 2); // escribió el nombre antes de reenviar la lista
    // Tito 2/12/2026: «Para mañana Bar Salónica: 2 s agria…» escrito a mano no entraba. Sin pedido reciente o si es largo, sigue como pedido de la casa.
    if (ult) {
      const r = await clientePorNota(sb, texto);
      await cambiarTarjeta(sb, ult.id, async (p) => {
        const nota = [p.nota, "Nota de la casa: " + texto].filter(Boolean).join("\n");
        // Sin cliente: vale el más parecido (marcado en duda). Con uno puesto en duda: solo lo cambia un nombre claro. Con uno seguro: no se toca.
        return r.cliente && (p.cliente_id ? r.exacto && await sigueEnDuda(sb, p) : true) ? await ponerCliente(sb, { ...p, nota }, r.cliente, texto, r.duda) : { nota: nota.slice(0, 2000) };
      });
      return "nota";
    }
  }
  const escritoCasa = casa && !reenviado; // pedido de un cliente escrito a mano por la casa
  // Lo de la casa lo decide siempre la IA (Tito 2/12/2026: el de Papi Chicken no entraba con el filtro de palabras); si no es pedido, no se guarda.
  const cli = casa ? null : await clientePorTelefono(sb, tel);
  if (!cli && !casa) {
    // Desconocido (familia, amigos o cliente con otro móvil): solo texto que parezca pedido; si no, ni se guarda.
    if (tipo !== "text" || !texto || !(await pareceProducto(sb, texto))) return "personal";
  }
  // Si ya está (360dialog reintenta), no se repite.
  const { data: ya } = await sb.from("whatsapp_mensajes").select("id").eq("wa_id", m.id).maybeSingle();
  if (ya) return "repetido";
  // Ahorro: «ok», «gracias», «oído»… de un cliente no se mandan a la IA (sin números, sin productos y sin «lo de siempre»).
  if (cli && tipo === "text" && texto && !/\d/.test(texto) && !/siempre|lo mismo|otra vez|repite|igual que/i.test(texto) && !(await nombraProducto(sb, texto))) {
    await sb.from("whatsapp_mensajes").insert({ telefono: tel, nombre_contacto: nombre || null, cliente_id: cli.id, direccion: "entra", texto: texto.slice(0, 4000), tipo, wa_id: m.id });
    return "mensaje de cliente";
  }
  // ¿Ya hay un pedido suyo de las últimas 12 horas? Lo que mande ahora puede ser un añadido o un cambio.
  const abierto = async (clienteId: string) => (await sb.from("whatsapp_pedidos").select("id,estado,lineas,fecha_entrega,texto_original,transcripcion,nota").eq("cliente_id", clienteId).in("estado", ["nuevo", "revisado"]).gte("created_at", new Date(Date.now() - 12 * 3600000).toISOString()).order("created_at", { ascending: false }).limit(1).maybeSingle()).data;
  const previo = cli ? await abierto(cli.id) : null;

  let medio = null, error: string | null = null;
  if (m.adjunto) medio = m.adjunto; // PDF de un pedido por correo (ver «Pedidos por correo»)
  else if (tipo !== "text") { try { medio = await bajarMedio(m[m.type]?.id); } catch (e) { error = String((e as Error).message || e); } if (!medio && !error) error = "Falta la clave de 360dialog para bajar " + (tipo === "audio" ? "el audio" : "la foto"); }
  const contexto = (escritoCasa ? "Este mensaje lo ha ESCRITO alguien de la casa (Tito o su padre) para apuntar el pedido de un cliente; el nombre del cliente viene en el texto. Aunque traiga también los datos del cliente (NIF, cuenta del banco, direcciones, forma de pago), si trae una lista de productos con cantidades ES un pedido: los datos van a la nota. Si pone precios (p. ej. «a 0,70»), ponlos en la nota. Si no es un pedido de un cliente, es_pedido = false."
    : casa ? "Este mensaje lo ha REENVIADO alguien de la casa: es el pedido de un cliente. El nombre del cliente puede venir en el texto."
    : cli ? `Lo manda el cliente ${cli.nombre_comercial || cli.nombre} (código ${cli.codigo}).` : `Lo manda un número que no está en nuestra lista de clientes (nombre en WhatsApp: ${nombre || "sin nombre"}).`)
    + await sobreCliente(sb, cli)
    + (previo ? `\nYa hay un pedido suyo apuntado hace poco${previo.fecha_entrega ? " para el " + previo.fecha_entrega : ""}: ${JSON.stringify(previo.lineas)}` : "");
  // deno-lint-ignore no-explicit-any
  let ia: any = null;
  try { ia = await interpretar(sb, contexto, texto, medio); } catch (e) { error = [error, String((e as Error).message || e)].filter(Boolean).join(" · "); }
  if (!ia && !error && !env("ANTHROPIC_API_KEY") && !env("GEMINI_API_KEY")) error = "Falta la clave de la IA";
  // Tito 2/12/2026: el de Sueños Mágicos (datos del cliente + lista larga) se perdía. Si lo escribe la casa con varias líneas de productos, se guarda para revisar.
  const listaCasa = !!m.adjunto || escritoCasa && !!texto && texto.split("\n").filter((x) => /\d/.test(x)).length >= 3 && await pareceProducto(sb, texto);
  if (ia && !ia.es_pedido && listaCasa) ia.nota = ["⚠️ La IA dudaba de que fuera un pedido: revísalo.", ia.nota].filter(Boolean).join("\n");
  if (ia && !ia.es_pedido && !(casa && reenviado) && !listaCasa) {
    if (escritoCasa) return "casa";
    if (!cli) return "personal";
    // Cliente que escribe algo que no es pedido: se guarda el mensaje (sin propuesta).
    await sb.from("whatsapp_mensajes").insert({ telefono: tel, nombre_contacto: nombre || null, cliente_id: cli.id, direccion: "entra", texto: (texto || ia.transcripcion || null)?.slice(0, 4000), tipo, wa_id: m.id });
    return "mensaje de cliente";
  }

  let cliente = cli, nota = ia?.nota || null, enDuda = false;
  // «Las Tejas y se le deben 5 kilos…»: el nombre va delante, aunque la IA no lo vea.
  const delante = casa && reenviado && texto && !texto.includes("\n") ? texto.match(/^(.+?)\s+(?:y\s+)?se l[ea]s? deben?\b/i)?.[1] : null;
  const seLeDebe = delante && (await clientePorNota(sb, delante)).exacto ? delante : null; // «también se le deben…» no nombra a nadie
  const cliTexto = ia?.cliente || seLeDebe ? String(ia?.cliente || seLeDebe).slice(0, 200) : null;
  if (!cliente && cliTexto) {
    const r = await clientePorNombre(sb, cliTexto, (Array.isArray(ia?.lineas) ? ia.lineas : []).map((l: { producto_id?: string }) => l?.producto_id).filter(Boolean));
    cliente = r.cliente;
    if (r.duda) { enDuda = true; nota = [r.duda, nota].filter(Boolean).join("\n"); }
    if (!cliente) nota = [nota, r.posibles.length ? "¿Qué cliente es? Posibles: " + r.posibles.join(", ") : `No encuentro el cliente «${cliTexto}»`].filter(Boolean).join("\n");
  }
  const ids = new Set((await productos(sb)).map((p) => p.id));
  let lineas = aLineas(ia, ids);
  // Lo mismo, pero reenviado: «Las Tejas» o «Las Tejas y se le deben 5 kilos…» justo debajo de una lista sin nombre es de esa lista.
  if (casa && reenviado && tipo === "text" && texto && !texto.includes("\n") && cliente && !enDuda && (seLeDebe || !lineas.length && tokens(texto).length <= 4)) {
    const encima = await tarjetaDeEncima(sb, tel, horaDe(m), 10);
    if (encima && (!encima.cliente_id || await sigueEnDuda(sb, encima))) {
      await cambiarTarjeta(sb, encima.id, async (p) => {
        const nota = [p.nota, "Nota de la casa: " + texto].filter(Boolean).join("\n");
        if (p.cliente_id && !(await sigueEnDuda(sb, p))) return { nota: nota.slice(0, 2000) };
        // Con «error» está sin leer: no se le suman líneas, que si no releer() ya no la coge (lo que se debe queda en la nota).
        const c = await ponerCliente(sb, { ...p, nota, lineas: p.error ? p.lineas : [...(p.lineas || []), ...lineas], texto_original: [p.texto_original || p.transcripcion, texto].filter(Boolean).join("\n") }, cliente, cliTexto || texto);
        return /^\d{4}-\d{2}-\d{2}$/.test(String(ia?.fecha_entrega || "")) ? { ...c, fecha_entrega: ia.fecha_entrega } : c;
      });
      await sb.from("whatsapp_mensajes").insert({ telefono: tel, nombre_contacto: nombre || null, cliente_id: cliente.id, direccion: "entra", texto: texto.slice(0, 4000), tipo, wa_id: m.id });
      return "nota";
    }
  }
  if (cliente?.codigo && (lineas.length || ia?.es_pedido)) {
    try { const af = await afinar(sb, cliente, lineas, texto || ia?.transcripcion || null, ids); if (af) { lineas = af.lineas; nota = [nota, af.nota].filter(Boolean).join("\n"); if (ia) ia.nota = [ia.nota, af.nota].filter(Boolean).join("\n"); } }
    catch (e) { console.error("afinar", e); }
  }
  // Sin fecha: es para el siguiente día de reparto (Tito, 26/11/2026: «normalmente es para el día siguiente»).
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(String(ia?.fecha_entrega || "")) ? ia.fecha_entrega : null;
  // Tito 8/12/2026: lo que su padre reenvía justo después sin nombre («y una bolsa de ajos», «no hago más pedido») es del
  // mismo cliente: va a la última tarjeta suya de hace 10 minutos. Una lista entera (3 líneas o más) sigue siendo pedido aparte.
  const pegado = casa && reenviado && !cliente && !cliTexto && !enDuda && ia && !error && tipo === "text" && lineas.length <= 2 ? (await sb.from("whatsapp_pedidos").select("id,estado,lineas,fecha_entrega,texto_original,transcripcion,nota,cliente_id").eq("telefono", tel).eq("estado", "nuevo").gte("created_at", new Date(Date.now() - 10 * 60000).toISOString()).order("created_at", { ascending: false }).limit(1).maybeSingle()).data : null;
  // Sin cliente y con lista: quién la suele comprar en Golden (solo sugerencia, no se asigna).
  if (!cliente && !pegado && lineas.length >= 3) {
    try { const { data: pos } = await sb.rpc("clientes_por_productos", { p_ids: lineas.map((l) => l.producto_id).filter(Boolean) });
      if (pos?.length) nota = [nota, "Puede ser de (por lo que compra en Golden): " + pos.slice(0, 3).map((x: { nombre: string; codigo: string }) => x.nombre || x.codigo).join(", ")].filter(Boolean).join("\n"); }
    catch (e) { console.error("golden", e); }
  }
  await sb.from("whatsapp_mensajes").insert({ telefono: tel, nombre_contacto: nombre || null, cliente_id: cliente?.id || null, direccion: "entra", texto: (texto || ia?.transcripcion || null)?.slice(0, 4000), tipo, wa_id: m.id });
  // Añadido o cambio de un pedido que ya estaba: se junta en la misma tarjeta y vuelve a «Por revisar».
  // Del cliente: la IA devuelve el pedido completo corregido. Reenviado por la casa: se suman las líneas.
  const anterior = previo ? (ia?.cambia_pedido ? previo : null) : pegado || (casa && cliente && !enDuda ? await abierto(cliente.id) : null); // en duda: tarjeta aparte, nunca se junta con el de otro
  if (anterior) {
    const hora = new Date().toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });
    const junta = (a: unknown, b: unknown) => [a, b ? `— ${hora}: ${b}` : null].filter(Boolean).join("\n").slice(0, 4000) || null;
    const { error: e3 } = await sb.from("whatsapp_pedidos").update({
      lineas: previo ? (lineas.length ? lineas : anterior.lineas) : [...(anterior.lineas || []), ...lineas],
      fecha_entrega: fecha || anterior.fecha_entrega, estado: "nuevo",
      texto_original: junta(anterior.texto_original, texto), transcripcion: junta(anterior.transcripcion, ia?.transcripcion),
      nota: [anterior.nota, `🔄 ${previo ? "Cambiado" : "Añadido"} a las ${hora}${anterior.estado === "revisado" ? " (después de revisarlo)" : ""}${pegado ? " (reenviado justo después, sin nombre: mira que sea del mismo cliente)" : ""}`, ia?.nota].filter(Boolean).join("\n").slice(0, 2000),
    }).eq("id", anterior.id);
    if (e3) throw e3;
    await avisarPedido(sb, cliente?.nombre_comercial || cliente?.nombre || cliTexto || nombre || tel, previo ? "🔄 Pedido cambiado" : "➕ Añadido a un pedido", lineas.length);
    return "añadido";
  }
  const { error: e2 } = await sb.from("whatsapp_pedidos").insert({
    created_at: horaDe(m), wa_id: m.id, medio_id: tipo !== "text" ? m[m.type]?.id || null : null, telefono: tel, nombre_contacto: nombre || null, reenviado: casa, cliente_id: cliente?.id || null, cliente_texto: cliTexto,
    fecha_entrega: fecha || (ia?.es_pedido || listaCasa ? siguienteReparto() : null), lineas, tipo, texto_original: texto ? texto.slice(0, 4000) : null, transcripcion: ia?.transcripcion ? String(ia.transcripcion).slice(0, 4000) : null,
    nota: nota ? String(nota).slice(0, 2000) : (ia ? null : m.adjunto ? "Sin leer: abre el PDF en el Gmail de facturas y apúntalo a mano." : "Sin leer: mira el mensaje original."), error: error ? error.slice(0, 500) : null,
  });
  if (e2 && !/duplicate/i.test(e2.message)) throw e2;
  if (!e2) await avisarPedido(sb, cliente?.nombre_comercial || cliente?.nombre || cliTexto || nombre || tel, "📥 Pedido nuevo", lineas.length);
  if (!casa && !cli && ia?.es_pedido) return "pedido · " + await pedirDatos(sb, m.from, tel);
  return "pedido";
}

// Aviso al móvil (Tito, 27/11/2026: «notificaciones cada vez que entra un pedido… también mi padre»): a los
// móviles de admin y oficina que activaron «🔔 Avisos al móvil» en la app. Si falla, el pedido ya está guardado.
async function avisarPedido(sb: SB, quien: string, titulo: string, nLineas: number) {
  try {
    const pub = env("VAPID_PUBLIC"), priv = env("VAPID_PRIVATE");
    if (!pub || !priv) return;
    webpush.setVapidDetails(env("VAPID_SUBJECT") || "mailto:ferjusanzfacturas@gmail.com", pub, priv);
    const { data: subs } = await sb.from("push_suscripciones").select("id,endpoint,p256dh,auth,usuario_id");
    if (!subs?.length) return;
    const { data: perf } = await sb.from("perfiles").select("id,rol,activo").in("id", [...new Set(subs.map((x) => x.usuario_id))]);
    const ok = new Set((perf ?? []).filter((x) => x.activo !== false && ["admin", "oficina"].includes(x.rol)).map((x) => x.id));
    const carga = JSON.stringify({ titulo, cuerpo: String(quien).slice(0, 80) + (nLineas ? ` · ${nLineas} producto${nLineas === 1 ? "" : "s"}` : ""), tag: "pedido-" + Date.now(), ir: "pedidos" });
    for (const x of subs.filter((y) => ok.has(y.usuario_id))) {
      try { await webpush.sendNotification({ endpoint: x.endpoint, keys: { p256dh: x.p256dh, auth: x.auth } }, carga, { TTL: 86400 }); }
      // deno-lint-ignore no-explicit-any
      catch (e: any) { if (e?.statusCode === 404 || e?.statusCode === 410) await sb.from("push_suscripciones").delete().eq("id", x.id); }
    }
  } catch (e) { console.error("avisarPedido", e); }
}

// Única respuesta automática (Tito, 26/11/2026: «Sí. Ese mismo mensaje»): a un número que no es de ningún cliente
// y manda un pedido, se le piden negocio, dirección y día. Como mucho una vez cada 24 h por número.
const PIDE_DATOS = "Gracias, hemos recibido tu pedido. Para que vaya todo bien anotado, es importante que nos digas: nombre del negocio, dirección de entrega y día que lo quieres. — Ferjusanz Productos";
async function pedirDatos(sb: SB, para: string, tel: string) {
  const key = env("D360_API_KEY");
  if (!key) return "sin clave para contestar";
  const { data: ya } = await sb.from("whatsapp_mensajes").select("id").eq("telefono", tel).eq("direccion", "sale").gte("created_at", new Date(Date.now() - 24 * 3600000).toISOString()).limit(1).maybeSingle();
  if (ya) return "ya se le pidió hoy";
  const r = await fetch(`${D360}/messages`, {
    method: "POST", headers: { "D360-API-KEY": key, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to: String(para).replace(/\D/g, ""), type: "text", text: { body: PIDE_DATOS } }),
  }).catch((e) => new Response(String(e?.message || e), { status: 599 }));
  const error = r.ok ? null : `360dialog ${r.status}: ${(await r.text()).slice(0, 300)}`;
  await sb.from("whatsapp_mensajes").insert({ telefono: tel, direccion: "sale", texto: PIDE_DATOS, tipo: "text", estado: error ? "error" : "enviado", error });
  return error ? "error al pedir datos" : "datos pedidos";
}

function iguales(a: string, b: string) {
  if (!a || a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("no", { status: 405 });
  const cron = req.headers.get("x-jarvis-cron");
  if (cron) { // reintento de pg_cron, con el mismo secreto que la reunión de las 7
    const sb = admin();
    const { data: a } = await sb.from("jarvis_ajustes").select("valor").eq("clave", "cron_secreto").maybeSingle();
    if (!a?.valor || !iguales(cron, String(a.valor))) return new Response("no", { status: 401 });
    // pg_net no espera la respuesta: se contesta ya y se sigue leyendo (como con 360dialog). En pruebas, x-esperar: 1.
    const t = releer(sb).then((r) => { console.log("wa releer", r); return r; });
    // deno-lint-ignore no-explicit-any
    const er = (globalThis as any).EdgeRuntime;
    if (er?.waitUntil && req.headers.get("x-esperar") !== "1") { er.waitUntil(t); return new Response("ok"); }
    return new Response(JSON.stringify(await t), { headers: { "Content-Type": "application/json" } });
  }
  const secreto = env("WHATSAPP_WEBHOOK_SECRET");
  if (!secreto || !iguales(req.headers.get("x-ferjusanz-secreto") || "", secreto)) return new Response("no", { status: 401 });
  // deno-lint-ignore no-explicit-any
  let datos: any;
  try { datos = await req.json(); } catch { return new Response("ok"); }
  const sb = admin();
  // ---------- Pedidos por correo ----------
  // Tito 27/12/2026: el Pardo de Aravaca pide siempre por correo con un PDF. Lo pasa «recibir-factura» (Gmail de facturas)
  // y entra como si lo mandara el cliente desde su móvil: misma lectura, su historial de Golden y sin repetirse.
  if (datos?.correo) {
    const { codigo, id, asunto, base64 } = datos.correo;
    const c = (await clientes(sb)).find((x) => x.codigo === codigo);
    const tel = c && (await Promise.all(String(c.telefono || "").split(/[\/,;]| y /).map(async (t) => ultimos9(t).length === 9 && (await clientePorTelefono(sb, t))?.id === c.id ? ultimos9(t) : ""))).find(Boolean);
    if (!tel) return new Response("cliente sin teléfono", { status: 422 });
    const r = await procesar(sb, { id: "correo-" + id, from: "34" + tel, type: "image", image: { caption: "📧 " + asunto }, adjunto: { mime: "application/pdf", data: base64 } }, "por correo");
    return new Response(JSON.stringify([r]), { headers: { "Content-Type": "application/json" } });
  }
  const resultados: string[] = [];
  const tarea = (async () => {
    // Registro corto para saber qué llega y qué se decide (sin texto ni teléfono completo).
    for (const e of datos?.entry || []) for (const ch of e?.changes || []) { const v = ch?.value || {};
      console.log("wa entra", JSON.stringify({ field: ch?.field, msgs: (v.messages || []).map((m: any) => ({ t: m.type, de: ultimos9(m.from).slice(-4), fw: !!(m.context?.forwarded || m.context?.frequently_forwarded) })), echoes: (v.message_echoes || []).length, est: (v.statuses || []).length })); }
    for (const e of datos?.entry || []) for (const ch of e?.changes || []) {
      if (ch?.field && ch.field !== "messages") { resultados.push("ignorado: " + ch.field); continue; } // ecos, historial, estados de la app
      const v = ch?.value || {};
      const nombres: Record<string, string> = {};
      for (const c of v.contacts || []) nombres[c.wa_id] = c?.profile?.name || "";
      for (const m of v.messages || []) {
        try { resultados.push(await procesar(sb, m, nombres[m.from] || "")); } catch (err) { console.error("whatsapp", m?.id, err); resultados.push("error"); }
      }
    }
  })();
  // Contestar a 360dialog al momento y seguir trabajando después (si no, reintenta). En pruebas se puede esperar.
  // deno-lint-ignore no-explicit-any
  const er = (globalThis as any).EdgeRuntime;
  const conRegistro = tarea.then(() => console.log("wa resultado", JSON.stringify(resultados)));
  if (er?.waitUntil && req.headers.get("x-esperar") !== "1") { er.waitUntil(conRegistro); return new Response("ok"); }
  await tarea;
  return new Response(JSON.stringify(resultados), { headers: { "Content-Type": "application/json" } });
});
