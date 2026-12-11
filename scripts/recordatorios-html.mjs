// Lista para Tito: cada cliente con su enlace de recordatorio de pedido y botón de WhatsApp (11/12/2026).
// Días fijos = los que ha recibido al menos 4 de las últimas 8 semanas en Golden.
// Uso: NODE_USE_ENV_PROXY=1 node scripts/recordatorios-html.mjs  → docs/recordatorios.html
import { writeFileSync } from "node:fs";

const WEB = "https://www.ferjusanz-frutas-verduras.es/recordatorio/";
const DIAS = ["", "lu", "ma", "mi", "ju", "vi", "sa"];
const NOMBRE = ["", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const SQL = `with a as (select cliente_codigo, fecha, extract(isodow from fecha)::int dw from golden_albaranes
  where fecha >= current_date - 56 and fecha < current_date group by 1,2),
s as (select cliente_codigo, count(*) n, array_agg(dw) dws from a group by 1)
select (select array_agg(d order by d) from (select dw d from unnest(s.dws) dw group by dw having count(*) >= 4) x) fijos,
  coalesce(nullif(c.nombre_comercial,''), c.nombre) nombre, c.telefono, c.saludo
from s join clientes c on c.codigo::text = s.cliente_codigo::text where c.activo order by nombre`;

const r = await fetch("https://api.supabase.com/v1/projects/hvydnjaswdexttogsyen/database/query", {
  method: "POST", headers: { Authorization: "Bearer proxy-injected", "Content-Type": "application/json" }, body: JSON.stringify({ query: SQL }) });
if (!r.ok) throw new Error("Supabase " + r.status + " " + await r.text());
const filas = (await r.json()).filter(f => f.fijos?.length && f.fijos.every(d => d <= 6));

export const movil = t => (String(t || "").replace(/[.\s]/g, "").replace(/\+34/g, "").match(/(?<!\d)[67]\d{8}(?!\d)/) || [])[0];
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const y = l => l.join(", ").replace(/, ([^,]*)$/, " y $1");

const filasHtml = filas.map(f => {
  // 4 días o más: un solo aviso a las 12:00, para no cansar (Tito, 11/12/2026).
  const enlace = WEB + "?d=" + f.fijos.map(d => DIAS[d]).join(",") + (f.fijos.length >= 4 ? "&a=1" : "");
  const texto = `Hola${f.saludo ? ", " + f.saludo : ""}. Para que no se le pase el pedido, le he preparado un recordatorio para el móvil: le avisa la víspera de cada día que le llevamos el género. Solo tiene que abrir el enlace y pulsar «Guardar»:\n${enlace}\nSi prefiere otros días o menos avisos, lo puede cambiar ahí mismo.\nUn saludo,\nFernando Sanz – Ferjusanz`;
  const m = movil(f.telefono);
  const boton = m ? `<a class="b" href="https://wa.me/34${m}?text=${encodeURIComponent(texto)}">WhatsApp ${m}</a>` : `<span class="no">Sin móvil</span>`;
  return `<tr><td><b>${esc(f.nombre)}</b><br><small>${y(f.fijos.map(d => NOMBRE[d]))}${f.fijos.length >= 4 ? " · 1 aviso" : " · 3 avisos"}</small></td><td>${boton}<br><a href="${esc(enlace)}">ver enlace</a></td></tr>`;
}).join("\n");

writeFileSync("docs/recordatorios.html", `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Recordatorios de pedido</title><meta name="claude:search" content="Lista de clientes con su enlace de recordatorio semanal del pedido y un botón para enviarlo por WhatsApp. Se pulsa el botón de cada cliente, se revisa el mensaje y se envía."><style>body{font:16px/1.4 system-ui,sans-serif;margin:0;padding:12px;background:#fff;color:#111}
table{width:100%;border-collapse:collapse}td{border-bottom:1px solid #ddd;padding:10px 4px;vertical-align:top}small{color:#555}
.b{display:inline-block;background:#25d366;color:#fff;font-weight:700;padding:8px 12px;border-radius:8px;text-decoration:none;white-space:nowrap}.no{color:#a00}</style></head>
<body><h1>Recordatorios de pedido</h1><p>${filas.length} clientes con días fijos (los que han recibido al menos 4 de las últimas 8 semanas en Golden). Pulsa «WhatsApp», revisa el mensaje y envíalo. Con 4 días o más, solo un aviso a las 12:00.</p>
<table>${filasHtml}</table><p><small>Hecho el ${new Date().toLocaleDateString("es-ES", { timeZone: "Europe/Madrid" })} · scripts/recordatorios-html.mjs</small></p></body></html>`);
console.log(filas.length, "clientes;", filas.filter(f => !movil(f.telefono)).length, "sin móvil");
