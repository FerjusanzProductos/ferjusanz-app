// Recordatorio semanal «Hacer el pedido a Ferjusanz» para el calendario del cliente (Tito, 11/12/2026).
// /recordatorio/?c=<código>       → cliente de la lista (días, nombre y lo que suele pedir en recordatorios.generado.json,
//                                    lo genera scripts/recordatorios-html.mjs).
// /recordatorio/?d=lu,ju&n=Nombre  → sin lista. d y a también cambian los de un código (formulario de la página).
// /recordatorio.ics?...            → mismo aviso en archivo de calendario (iPhone y cualquier calendario).
// Aviso la víspera de cada reparto a las 12:00, 16:00 y 19:00 (a=1: solo 12:00). Para el lunes: viernes 12:00 y domingo 19:00.
// Pedido antes de las 21:00: se compra a las 4 de la mañana y a las 21:00 ya se está durmiendo (Tito, 11/12/2026).
// Quien pide patata pelada (m en el JSON): antes de las 12:00, que hay que encargarla. Avisos a las 9:00 y 11:00
// (a=1: solo 11:00); para el lunes, viernes 11:00 y sábado 9:00.
import LISTA from "./recordatorios.generado.json";

const DIAS = ["lu", "ma", "mi", "ju", "vi", "sa", "do"];
const RRULE = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];
const NOMBRE = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
const TITULO = "Hacer el pedido a Ferjusanz";
const WHATSAPP = "34609100690"; // el del almacén; un cliente puede llevar otro (w en el JSON, p. ej. Casa Miguel → Tito)
export const HORAS = [12, 16, 19], HORAS_PELADA = [9, 11];

export function datos(url, lista = LISTA) {
  const c = url.searchParams.get("c") || "", fijo = Object.hasOwn(lista, c) ? lista[c] : null;
  const pedidos = url.searchParams.getAll("d").join(",").toLowerCase().split(",").map(s => DIAS.indexOf(s.trim().slice(0, 2))).filter(i => i >= 0 && i <= 5);
  const reparto = [...new Set(pedidos.length || !fijo ? pedidos : fijo.d)].sort();
  const a = url.searchParams.get("a") || String(fijo?.a ?? 3);
  return { c: fijo ? c : "", reparto, tres: a !== "1", nombre: (fijo?.n || url.searchParams.get("n") || "").slice(0, 60), productos: fijo?.p || [], w: fijo?.w || WHATSAPP, pelada: !!fijo?.m };
}

// [[hora, [días de aviso, 0 = lunes]], …]
export function avisos(reparto, tres, pelada) {
  const porHora = {};
  const poner = (hora, dia) => (porHora[hora] ||= new Set()).add(dia);
  for (const r of reparto) {
    if (r === 0) { if (pelada) { poner(11, 4); poner(9, 5); } else { poner(12, 4); poner(19, 6); } continue; }
    for (const h of pelada ? (tres ? HORAS_PELADA : [11]) : (tres ? HORAS : [12])) poner(h, r - 1);
  }
  return Object.entries(porHora).map(([h, s]) => [Number(h), [...s].sort()]);
}

export function enlacePedido({ nombre, productos, w = WHATSAPP }) {
  const texto = `Pedido${nombre ? " de " + nombre : ""} para mañana:\n` + productos.map(p => p + ": ").join("\n");
  return `https://wa.me/${w}?text=${encodeURIComponent(texto)}`;
}

const plazo = d => d.pelada
  ? "Mándanos el pedido antes de las 12:00, que la patata pelada hay que encargarla." + (d.reparto.includes(0) ? " El del lunes, el sábado antes de las 12:00." : "")
  : "Mándanos el pedido antes de las 21:00, que compramos de madrugada.";

function nota(d) {
  return (d.productos.length ? "Lo que sueles pedir: " + d.productos.join(", ") + "\n\n" : "") +
    plazo(d) + "\nPedir por WhatsApp: " + enlacePedido(d) + (d.w === WHATSAPP ? "\nTeléfono: 91 763 21 86" : "");
}

// Próxima fecha (en Madrid, AAAAMMDD) que cae en uno de esos días, para que el inicio encaje con la regla semanal.
function primeraFecha(dias) {
  const hoy = new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Madrid" }));
  for (let i = 0; i < 7; i++) {
    const f = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + i);
    if (dias.includes((f.getDay() + 6) % 7)) return f.getFullYear() + String(f.getMonth() + 1).padStart(2, "0") + String(f.getDate()).padStart(2, "0");
  }
}
const hhmm = h => String(h).padStart(2, "0") + "0000";
const regla = dias => "RRULE:FREQ=WEEKLY;BYDAY=" + dias.map(d => RRULE[d]).join(",");

export function enlaceGoogle(hora, dias, d) {
  const f = primeraFecha(dias);
  return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(TITULO) +
    "&dates=" + f + "T" + hhmm(hora) + "/" + f + "T" + String(hora).padStart(2, "0") + "1000" +
    "&ctz=Europe/Madrid&recur=" + encodeURIComponent(regla(dias)) + "&details=" + encodeURIComponent(nota(d));
}

// Texto de calendario: escapar y partir las líneas largas (RFC 5545).
const txt = s => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
const partir = l => new TextEncoder().encode(l).length <= 75 ? l : [...l].reduce((a, ch, i) => a + (i && i % 36 === 0 ? "\r\n " : "") + ch, "");

export function ics(d) {
  const ahora = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const ev = avisos(d.reparto, d.tres, d.pelada).map(([hora, dias]) => ["BEGIN:VEVENT",
    `UID:ferjusanz-pedido-${d.c || "x"}-${hora}-${dias.join("")}@ferjusanz-frutas-verduras.es`, "DTSTAMP:" + ahora,
    `DTSTART;TZID=Europe/Madrid:${primeraFecha(dias)}T${hhmm(hora)}`, "DURATION:PT10M", regla(dias), "SUMMARY:" + TITULO,
    "DESCRIPTION:" + txt(nota(d)), "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + TITULO, "TRIGGER:PT0M", "END:VALARM", "END:VEVENT"]).flat();
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Ferjusanz//Recordatorio//ES", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VTIMEZONE", "TZID:Europe/Madrid",
    "BEGIN:DAYLIGHT", "TZOFFSETFROM:+0100", "TZOFFSETTO:+0200", "TZNAME:CEST", "DTSTART:19700329T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU", "END:DAYLIGHT",
    "BEGIN:STANDARD", "TZOFFSETFROM:+0200", "TZOFFSETTO:+0100", "TZNAME:CET", "DTSTART:19701025T030000", "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU", "END:STANDARD",
    "END:VTIMEZONE", ...ev, "END:VCALENDAR"].map(partir).join("\r\n") + "\r\n";
}

const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const y = l => l.join(", ").replace(/, ([^,]*)$/, " y $1");

export function pagina(url, lista = LISTA) {
  const d = datos(url, lista), av = avisos(d.reparto, d.tres, d.pelada);
  const casillas = DIAS.slice(0, 6).map((x, i) => `<label><input type="checkbox" name="d" value="${x}"${d.reparto.includes(i) ? " checked" : ""}> ${NOMBRE[i]}</label>`).join("");
  const pedir = `<a class="b w" href="${esc(enlacePedido(d))}">Hacer el pedido por WhatsApp</a>`;
  let cuerpo;
  if (!d.reparto.length) cuerpo = `<p>Marca los días que te llevamos el pedido y dale a «Ver mis avisos».</p>`;
  else {
    const q = new URLSearchParams(d.c ? { c: d.c } : { n: d.nombre });
    q.set("d", d.reparto.map(i => DIAS[i]).join(",")); q.set("a", d.tres ? "3" : "1");
    const detalle = [0, 1, 2, 3, 4, 5, 6].map(i => [i, av.filter(([, ds]) => ds.includes(i)).map(([h]) => h + ":00")]).filter(([, hs]) => hs.length)
      .map(([i, hs]) => `<li>${NOMBRE[i][0].toUpperCase() + NOMBRE[i].slice(1)}: ${y(hs)}</li>`).join("");
    const google = av.map(([h, ds], i) => `<a class="b" href="${esc(enlaceGoogle(h, ds, d))}" target="_blank" rel="noopener">${av.length > 1 ? `${i + 1}. ` : ""}Aviso de las ${h}:00</a>`).join("");
    cuerpo = `<p>Días de reparto: <b>${y(d.reparto.map(i => NOMBRE[i]))}</b>. Te avisamos el día antes. ${plazo(d)}</p><ul>${detalle}</ul>
<h2>En Android</h2><p>${av.length > 1 ? "Dale a cada botón y luego a Guardar." : "Dale al botón y luego a Guardar."}</p>${google}
<h2>En iPhone</h2><p>Dale al botón y luego a Añadir todo.</p><a class="b" href="/recordatorio.ics?${esc(q)}">Añadir al calendario</a>`;
  }
  const suele = d.productos.length ? `<h2>Lo que sueles pedir</h2><p>${esc(d.productos.join(", "))}</p><p class="s">El botón de abajo te abre el WhatsApp con esta lista. Pon las cantidades y lo mandas.</p>${pedir}` : "";
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Recordatorio del pedido · Ferjusanz</title><link rel="icon" href="/marca/icono-32.png">
<style>body{font:17px/1.5 system-ui,sans-serif;margin:0;background:#0f1a2e;color:#f3f4f6}main{max-width:480px;margin:auto;padding:20px}
h1{font-size:1.4em;margin:.2em 0}h2{font-size:1.1em;margin:1.4em 0 .3em}.b{display:block;text-align:center;background:#f28c28;color:#111;font-weight:700;padding:14px;border-radius:12px;margin:10px 0;text-decoration:none}
.w{background:#25d366}.s{color:#c9ccd6;font-size:.92em}form{background:#1b2740;border-radius:12px;padding:12px;margin-top:24px}label{display:inline-block;margin:4px 12px 4px 0}
button{font:inherit;font-weight:700;padding:10px 16px;border-radius:10px;border:0;background:#f3f4f6;margin-top:8px}small{color:#aab}</style></head>
<body><main><img src="/marca/icono-32.png" alt="" width="32" height="32"><h1>Recordatorio del pedido${d.nombre ? " · " + esc(d.nombre) : ""}</h1>${cuerpo}${suele}
<form action="/recordatorio/"><b>¿Otros días o menos avisos?</b><br>${casillas}<br>
<label><input type="radio" name="a" value="3"${d.tres ? " checked" : ""}> ${d.pelada ? "9:00 y 11:00" : "12:00, 16:00 y 19:00"}</label><label><input type="radio" name="a" value="1"${d.tres ? "" : " checked"}> solo a las ${d.pelada ? "11:00" : "12:00"}</label>
${d.c ? `<input type="hidden" name="c" value="${esc(d.c)}">` : d.nombre ? `<input type="hidden" name="n" value="${esc(d.nombre)}">` : ""}<br><button>Ver mis avisos</button></form>
<p><small>Ferjusanz · 91 763 21 86. Si ya no quieres los avisos, bórralos del calendario.</small></p></main></body></html>`;
}
