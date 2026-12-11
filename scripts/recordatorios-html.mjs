// Recordatorios de pedido (Tito, 11/12/2026). Saca de Golden:
//  - Días habituales de cada cliente, solo con las semanas enteras del último mes (lunes a sábado trabajados,
//    sin puentes ni festivos; un día cuenta como trabajado si tiene al menos el 60 % de los clientes normales de ese día).
//    Habitual = lo ha recibido en al menos el 75 % de esas semanas. «A veces» = al menos la mitad.
//  - Lo que suele pedir: productos que salen en al menos el 30 % de sus albaranes de las últimas 8 semanas (máx. 12).
// Escribe web/recordatorios.generado.json (lo usa la web en /recordatorio/?c=<código>) y docs/recordatorios.html
// (lista para Tito con móviles: fuera de git). Después hay que publicar la web.
// Uso: NODE_USE_ENV_PROXY=1 node --no-warnings scripts/recordatorios-html.mjs
import { writeFileSync, readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";

const WEB = "https://www.ferjusanz-frutas-verduras.es/recordatorio/";
const JSON_WEB = "web/recordatorios.generado.json";
const NOMBRE = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

async function q(query) {
  const r = await fetch("https://api.supabase.com/v1/projects/hvydnjaswdexttogsyen/database/query", {
    method: "POST", headers: { Authorization: "Bearer proxy-injected", "Content-Type": "application/json" }, body: JSON.stringify({ query }) });
  if (!r.ok) throw new Error("Supabase " + r.status + " " + await r.text());
  return r.json();
}

// 1. Semanas enteras del último mes.
const dias = await q(`select fecha::text f, extract(isodow from fecha)::int dw, count(distinct cliente_codigo)::int n
  from golden_albaranes where fecha >= current_date - 56 and fecha < current_date group by 1,2`);
const mediana = dw => { const v = dias.filter(x => x.dw === dw).map(x => x.n).sort((a, b) => a - b); return v[Math.floor(v.length / 2)] || 0; };
const normal = new Set(dias.filter(x => x.dw <= 6 && x.n >= 0.6 * mediana(x.dw)).map(x => x.f));
const iso = d => d.toISOString().slice(0, 10);
const hoy = new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Madrid" }));
const semanas = [];
for (let i = 0; i < 6; i++) {
  const lunes = new Date(Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - ((hoy.getDay() + 6) % 7) - 7 * i));
  if (lunes < Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - 31)) break;
  const seis = [0, 1, 2, 3, 4, 5].map(k => iso(new Date(lunes.getTime() + k * 864e5)));
  if (seis.every(f => normal.has(f))) semanas.push(seis);
}
if (semanas.length < 2) throw new Error("Menos de 2 semanas enteras en el último mes: no hay datos fiables.");
const fechas = semanas.flat();

// Nombres de Golden en mayúsculas o minúsculas → «Parrilla las Brasas».
const bonito = n => { n = n.trim().replace(/\s+/g, " "); if (n !== n.toUpperCase() && n !== n.toLowerCase()) return n;
  return n.toLowerCase().split(" ").map((w, i) => i && /^(de|del|la|las|el|los|y|e|en)$/.test(w) ? w : (/^(i|ii|iii|iv|pvp)$/.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1))).join(" "); };

// 2. Días por cliente en esas semanas.
const filas = await q(`select a.cliente_codigo c, extract(isodow from a.fecha)::int dw, count(distinct a.fecha)::int n,
  coalesce(nullif(cl.nombre_comercial,''), cl.nombre) nombre, cl.telefono, cl.saludo
  from golden_albaranes a join clientes cl on cl.codigo::text = a.cliente_codigo::text and cl.activo
  where a.fecha in (${fechas.map(f => `'${f}'`).join(",")}) group by 1,2,4,5,6`);
const S = semanas.length, fijo = Math.ceil(0.75 * S), aveces = Math.ceil(0.5 * S);
const clientes = {};
for (const f of filas) {
  const c = clientes[f.c] ||= { codigo: f.c, nombre: bonito(f.nombre), telefono: f.telefono, saludo: f.saludo, fijos: [], aveces: [] };
  if (f.n >= fijo) c.fijos.push(f.dw - 1); else if (f.n >= aveces) c.aveces.push(f.dw - 1);
}
// Casos especiales que dice Tito. w = a qué WhatsApp llega el pedido.
// Casa Miguel (11/12/2026): pide más o menos una vez a la semana sin día fijo y quiere mandarle los pedidos a Tito
// porque al padre se le pasa. Reparto miércoles y viernes (Tito, 11/12/2026: «creo que es miércoles y viernes»).
const ESPECIALES = { MIGUEL: { d: [2, 4], w: "34609567354", texto: "Hola. Como me dijiste, a partir de ahora los pedidos me los mandas a mí. Te paso un enlace para que el móvil te avise el día antes; lo abres, le das a Guardar y desde ahí el pedido me llega directamente a mi WhatsApp." } };
for (const f of await q(`select codigo, coalesce(nullif(nombre_comercial,''), nombre) nombre, telefono, saludo from clientes where codigo in (${Object.keys(ESPECIALES).map(k => `'${k}'`).join(",")})`)) {
  const c = clientes[f.codigo] ||= { codigo: f.codigo, nombre: bonito(f.nombre), telefono: f.telefono, saludo: f.saludo, fijos: [], aveces: [] };
  Object.assign(c, { fijos: ESPECIALES[f.codigo].d, aveces: [], esp: ESPECIALES[f.codigo] });
}
const lista = Object.values(clientes).filter(c => c.fijos.length || c.aveces.length);
lista.forEach(c => { c.fijos.sort(); c.aveces.sort(); });

// 3. Lo que suele pedir.
const prod = await q(`with al as (select serie, numero, cliente_codigo c from golden_albaranes where fecha >= current_date - 56),
  t as (select c, count(*) n from al group by 1)
  select al.c, min(l.descripcion) d, count(distinct (al.serie, al.numero))::int veces, t.n
  from al join golden_albaran_lineas l using (serie, numero) join t using (c)
  where l.cantidad > 0 group by al.c, lower(trim(l.descripcion)), t.n
  having t.n >= 3 and count(distinct (al.serie, al.numero)) >= 0.3 * t.n order by al.c, 3 desc`);
for (const c of lista) c.productos = [...new Set(prod.filter(p => p.c === c.codigo).map(p => { const t = p.d.replace(/\s*-?\s*cal(ibre)?[\s:.-]*[\d-]+/i, "").replace(/\s+1ª/, "").replace(/\s+/g, " ").trim(); return t[0].toUpperCase() + t.slice(1); }))].slice(0, 12)

// Patata pelada (Tito, 11/12/2026): hay que encargarla, así que piden antes de las 12:00. Cuenta quien la ha llevado
// en al menos 2 albaranes de las últimas 8 semanas.
const pelada = new Set((await q(`select a.cliente_codigo c from golden_albaranes a join golden_albaran_lineas l using (serie, numero)
  where a.fecha >= current_date - 56 and l.descripcion ~* 'patat' and l.descripcion ~* 'pelad' and l.cantidad > 0
  group by 1 having count(distinct (a.serie, a.numero)) >= 2`)).map(x => x.c));
for (const c of lista) c.pelada = pelada.has(c.codigo);

// 4. JSON para la web (se conservan los códigos viejos para que sus enlaces sigan valiendo).
const codigo = c => createHash("sha256").update("ferjusanz-recordatorio:" + c).digest("hex").slice(0, 10);
const web = existsSync(JSON_WEB) ? JSON.parse(readFileSync(JSON_WEB, "utf8")) : {};
for (const c of lista.filter(c => c.fijos.length)) {
  c.token = codigo(c.codigo);
  web[c.token] = { n: c.nombre, d: c.fijos, p: c.productos, a: c.fijos.length >= 4 ? 1 : 3, ...(c.esp?.w ? { w: c.esp.w } : {}), ...(c.pelada ? { m: 1 } : {}) }; // 4 días o más: un aviso (no cansar)
}
writeFileSync(JSON_WEB, JSON.stringify(web, null, 1) + "\n");

// 5. Lista para Tito.
export const movil = t => (String(t || "").replace(/[.\s-]/g, "").replace(/\+34/g, "").match(/(?<!\d)[67]\d{8}(?!\d)/) || [])[0];
const esc = s => String(s ?? "").replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
const y = l => l.join(", ").replace(/, ([^,]*)$/, " y $1");
const fmt = f => new Date(f + "T12:00:00Z").toLocaleDateString("es-ES", { day: "numeric", month: "numeric", timeZone: "UTC" });
const conDias = lista.filter(c => c.fijos.length).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

// Por el día en que piden (la víspera; el lunes, el fin de semana), que es cuando salta el aviso.
const pide = i => i === 0 ? "el fin de semana" : "el " + NOMBRE[i - 1];
const porDia = [1, 2, 3, 4, 5, 0].map(i => {
  const fijos = conDias.filter(c => c.fijos.includes(i)).map(c => esc(c.nombre));
  const av = lista.filter(c => c.aveces.includes(i)).sort((a, b) => a.nombre.localeCompare(b.nombre, "es")).map(c => esc(c.nombre));
  return `<section><h3>Piden ${pide(i)}, para el ${NOMBRE[i]} <small>${fijos.length}</small></h3><p>${fijos.join(" · ") || "—"}</p>${av.length ? `<p class="g">A veces: ${av.join(" · ")}</p>` : ""}</section>`;
}).join("");

const enviar = conDias.map(c => {
  const enlace = WEB + "?c=" + c.token;
  const texto = (c.esp?.texto || `Hola${c.saludo ? ", " + c.saludo : ""}. Te mando un enlace para que el móvil te avise el día antes de cada pedido. Lo abres, le das a Guardar y ya te salta solo.`) + `\n${enlace}\nFernando Sanz – Ferjusanz`;
  const m = movil(c.telefono);
  const boton = m ? `<a class="b" href="https://wa.me/34${m}?text=${encodeURIComponent(texto)}">WhatsApp</a>` : `<span class="no">Sin móvil</span>`;
  return `<tr><td><b>${esc(c.nombre)}</b><br><small>Pide ${y(c.fijos.map(pide))} · ${c.esp?.w ? "el pedido te llega a ti · " : ""}${c.pelada ? "patata pelada: antes de las 12:00 · " + (c.fijos.length >= 4 ? "aviso a las 11:00" : "avisos a las 9:00 y 11:00") : c.fijos.length >= 4 ? "1 aviso" : "3 avisos"}${c.productos.length ? " · " + c.productos.length + " productos" : ""}</small></td>
<td class="r">${boton}<br><a href="${esc(enlace)}">ver</a></td></tr>`;
}).join("\n");

writeFileSync("docs/recordatorios.html", `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Recordatorios de pedido</title><meta name="claude:search" content="Clientes habituales por día de reparto y, para cada uno, su enlace de recordatorio semanal del pedido con un botón para mandarlo por WhatsApp.">
<style>body{font:16px/1.45 system-ui,sans-serif;margin:0;padding:14px;background:#fff;color:#111;max-width:760px}h1{font-size:24px;margin:0 0 6px}h2{font-size:19px;margin:26px 0 6px}
h3{font-size:16px;margin:14px 0 2px}h3 small{color:#777;font-weight:400}section p{margin:0}.g{color:#777;font-size:14px}table{width:100%;border-collapse:collapse}
td{border-bottom:1px solid #e3e3e3;padding:10px 4px;vertical-align:top}td.r{text-align:right;white-space:nowrap}small{color:#555}
.b{display:inline-block;background:#1f9d55;color:#fff;font-weight:700;padding:9px 14px;border-radius:8px;text-decoration:none}.no{color:#b00}</style></head>
<body><h1>Recordatorios de pedido</h1>
<p><small>Semanas enteras usadas: ${semanas.map(s => fmt(s[0]) + " al " + fmt(s[5])).join(", ")}. Habitual = ha recibido ese día ${fijo === S ? "todas las semanas" : `${fijo} de las ${S} semanas`}; «a veces» = ${aveces} de ${S} (no se les manda aviso ese día). Lo que suele pedir: lo que sale en al menos 3 de cada 10 albaranes de las últimas 8 semanas.</small></p>
<h2>Qué día pide cada uno</h2>${porDia}
<h2>Para mandar (${conDias.length})</h2><p><small>Pulsa «WhatsApp», mira el mensaje y envíalo. Avisos a las 12:00, 16:00 y 19:00 el día que piden (con 4 días o más, solo a las 12:00), y el pedido antes de las 21:00. Los de patata pelada, antes de las 12:00: avisos a las 9:00 y 11:00.</small></p>
<table>${enviar}</table><p><small>Hecho el ${hoy.toLocaleDateString("es-ES")} con scripts/recordatorios-html.mjs</small></p></body></html>`);
console.log("semanas:", semanas.map(s => s[0]).join(" "), "| con días fijos:", conDias.length, "| sin móvil:", conDias.filter(c => !movil(c.telefono)).length);
