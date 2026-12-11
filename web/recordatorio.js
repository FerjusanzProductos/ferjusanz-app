// Recordatorio semanal «Hacer el pedido a Ferjusanz» para el calendario del cliente (Tito, 11/12/2026).
// /recordatorio/?d=lu,ju&n=Nombre  → página con los botones (Google Calendar y iPhone/otros).
// /recordatorio.ics?d=lu,ju&a=3    → archivo de calendario (iPhone y cualquier calendario).
// El aviso salta la víspera de cada día de reparto: 12:00, 16:00 y 20:00 (a=1: solo 12:00).
// Para el lunes, más suave: viernes 12:00 y domingo 20:00.

const DIAS = ["lu", "ma", "mi", "ju", "vi", "sa", "do"];
const RRULE = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];
const NOMBRE = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
const TITULO = "Hacer el pedido a Ferjusanz";
const NOTA = "Pedido para mañana. WhatsApp: https://wa.me/34609100690 · Teléfono: 91 763 21 86";

export function diasDeReparto(url) {
  return [...new Set(url.searchParams.getAll("d").join(",").toLowerCase().split(",").map(s => DIAS.indexOf(s.trim().slice(0, 2))))]
    .filter(i => i >= 0 && i <= 5).sort();
}

// { hora: [días de aviso, 0 = lunes] }
export function avisos(reparto, tres) {
  const porHora = {};
  const poner = (hora, dia) => (porHora[hora] ||= new Set()).add(dia);
  for (const r of reparto) {
    if (r === 0) { poner(12, 4); poner(20, 6); continue; }
    for (const h of tres ? [12, 16, 20] : [12]) poner(h, r - 1);
  }
  return Object.entries(porHora).map(([h, s]) => [Number(h), [...s].sort()]);
}

// Próxima fecha (en Madrid, AAAAMMDD) que cae en uno de esos días, para que DTSTART encaje con la regla.
function primeraFecha(dias) {
  const hoy = new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Madrid" }));
  for (let i = 0; i < 7; i++) {
    const f = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + i);
    if (dias.includes((f.getDay() + 6) % 7)) return f.getFullYear() + String(f.getMonth() + 1).padStart(2, "0") + String(f.getDate()).padStart(2, "0");
  }
}

const hhmm = h => String(h).padStart(2, "0") + "0000";
const regla = dias => "RRULE:FREQ=WEEKLY;BYDAY=" + dias.map(d => RRULE[d]).join(",");

export function enlaceGoogle(hora, dias) {
  const f = primeraFecha(dias);
  return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(TITULO) +
    "&dates=" + f + "T" + hhmm(hora) + "/" + f + "T" + String(hora).padStart(2, "0") + "1000" +
    "&ctz=Europe/Madrid&recur=" + encodeURIComponent(regla(dias)) + "&details=" + encodeURIComponent(NOTA);
}

export function ics(lista) {
  const ahora = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const ev = lista.map(([hora, dias]) => {
    const f = primeraFecha(dias);
    return ["BEGIN:VEVENT", `UID:ferjusanz-pedido-${hora}-${dias.join("")}@ferjusanz-frutas-verduras.es`, "DTSTAMP:" + ahora,
      `DTSTART;TZID=Europe/Madrid:${f}T${hhmm(hora)}`, "DURATION:PT10M", regla(dias), "SUMMARY:" + TITULO,
      "DESCRIPTION:" + NOTA.replace(/,/g, "\\,"), "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + TITULO, "TRIGGER:PT0M", "END:VALARM", "END:VEVENT"];
  }).flat();
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Ferjusanz//Recordatorio//ES", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VTIMEZONE", "TZID:Europe/Madrid",
    "BEGIN:DAYLIGHT", "TZOFFSETFROM:+0100", "TZOFFSETTO:+0200", "TZNAME:CEST", "DTSTART:19700329T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU", "END:DAYLIGHT",
    "BEGIN:STANDARD", "TZOFFSETFROM:+0200", "TZOFFSETTO:+0100", "TZNAME:CET", "DTSTART:19701025T030000", "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU", "END:STANDARD",
    "END:VTIMEZONE", ...ev, "END:VCALENDAR"].join("\r\n") + "\r\n";
}

const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const lista = d => d.map(i => NOMBRE[i]).join(", ").replace(/, ([^,]*)$/, " y $1");

export function pagina(url) {
  const reparto = diasDeReparto(url), tres = url.searchParams.get("a") !== "1", nombre = (url.searchParams.get("n") || "").slice(0, 60);
  const casillas = DIAS.slice(0, 6).map((d, i) => `<label><input type="checkbox" name="d" value="${d}"${reparto.includes(i) ? " checked" : ""}> ${NOMBRE[i]}</label>`).join("");
  let cuerpo;
  if (!reparto.length) cuerpo = `<p>Marque los días en los que le llevamos el pedido y pulse «Ver mis avisos».</p>`;
  else {
    const av = avisos(reparto, tres), q = new URLSearchParams({ d: reparto.map(i => DIAS[i]).join(","), a: tres ? "3" : "1" });
    const porDia = [0, 1, 2, 3, 4, 5, 6].map(d => [d, av.filter(([, ds]) => ds.includes(d)).map(([h]) => h + ":00")]).filter(([, hs]) => hs.length);
    const detalle = porDia.map(([d, hs]) => `<li>El ${NOMBRE[d]}: ${hs.join(", ").replace(/, ([^,]*)$/, " y $1")}</li>`).join("");
    const google = av.map(([h, d], i) => `<a class="b" href="${esc(enlaceGoogle(h, d))}" target="_blank" rel="noopener">${av.length > 1 ? `Paso ${i + 1}: ` : ""}aviso de las ${h}:00</a>`).join("");
    cuerpo = `<p>Le llevamos el pedido el <b>${lista(reparto)}</b>. Le avisaremos para que no se le pase:</p><ul>${detalle}</ul>
<h2>Android (Google Calendar)</h2>${av.length > 1 ? `<p>Pulse cada botón y después «Guardar».</p>` : `<p>Pulse el botón y después «Guardar».</p>`}${google}
<h2>iPhone u otro calendario</h2><p>Pulse el botón y después «Añadir todo».</p><a class="b" href="/recordatorio.ics?${q}">Añadir al calendario</a>`;
  }
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Recordatorio de pedido · Ferjusanz</title><link rel="icon" href="/marca/icono-32.png">
<style>body{font:17px/1.5 system-ui,sans-serif;margin:0;background:#0f1a2e;color:#f3f4f6}main{max-width:480px;margin:auto;padding:20px}
h1{font-size:1.4em;margin:.2em 0}h2{font-size:1.1em;margin:1.4em 0 .3em}.b{display:block;text-align:center;background:#f28c28;color:#111;font-weight:700;padding:14px;border-radius:12px;margin:10px 0;text-decoration:none}
form{background:#1b2740;border-radius:12px;padding:12px;margin-top:24px}label{display:inline-block;margin:4px 12px 4px 0}button{font:inherit;font-weight:700;padding:10px 16px;border-radius:10px;border:0;background:#f3f4f6;margin-top:8px}small{color:#aab}</style></head>
<body><main><img src="/marca/icono-32.png" alt="" width="32" height="32"><h1>${nombre ? esc(nombre) + ": r" : "R"}ecordatorio para hacer el pedido</h1>${cuerpo}
<form action="/recordatorio/"><b>¿Otros días o menos avisos?</b><br>${casillas}<br>
<label><input type="radio" name="a" value="3"${tres ? " checked" : ""}> 12:00, 16:00 y 20:00</label><label><input type="radio" name="a" value="1"${tres ? "" : " checked"}> solo a las 12:00</label>
${nombre ? `<input type="hidden" name="n" value="${esc(nombre)}">` : ""}<br><button>Ver mis avisos</button></form>
<p><small>FERJUSANZ PRODUCTOS HORTOFRUTÍCOLAS S.L. · 91 763 21 86. Para quitar los avisos, bórrelos de su calendario.</small></p></main></body></html>`;
}
