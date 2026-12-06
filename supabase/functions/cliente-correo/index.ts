// Manda al cliente, por correo y con el PDF adjunto, el mismo texto que va por WhatsApp (lo que debe, sus facturas, el IBAN y su enlace).
// Tito, 6/12/2026: «Quiero que se envíe justo al cliente tanto por WhatsApp Business como por correo con la factura adjunta. No en 2 veces».
// - Lo llama la app al pulsar «📤 Mandárselo» (una persona; nunca sale solo). Solo oficina y admin.
// - La dirección se saca de la ficha del cliente en la base, no de lo que mande la app.
// - Sale del Gmail de la empresa (GMAIL_USER / GMAIL_APP_PASSWORD, los mismos que el albarán por correo).
// - En la base de PRUEBAS nunca se escribe a clientes: va al propio Gmail de la empresa.
// Cuerpo: { cliente_id, asunto, texto, pdf (base64), nombre_pdf }
import { createClient } from "npm:@supabase/supabase-js@2";
import postgres from "npm:postgres@3.4.5";
import nodemailer from "npm:nodemailer@6.9.16";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 2 });
const EMPRESA = "FERJUSANZ PRODUCTOS HORTOFRUTÍCOLAS S.L.";
const PRUEBAS = (Deno.env.get("SUPABASE_URL") || "").includes("pbeuxbwbpmlanbhhnpgy");
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
// Texto → HTML con los enlaces pinchables
const aHtml = (t: string) => `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#111827;max-width:600px">${
  esc(t).replace(/https?:\/\/[^\s<]+/g, (u) => `<a href="${u}" style="color:#166534;font-weight:bold">${u}</a>`).replace(/\n/g, "<br>")}</div>`;

async function usuario(req: Request) {
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") || "" } } });
  const { data } = await sb.auth.getUser(); if (!data?.user) return null;
  const [p] = await sql`select activo, rol from public.perfiles where id = ${data.user.id}`;
  return p && p.activo !== false ? { id: data.user.id, rol: p.rol as string } : null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ ok: false, motivo: "metodo" }, 405);
  const u = await usuario(req).catch(() => null);
  if (!u || !["oficina", "admin"].includes(u.rol)) return json({ ok: false, motivo: "sin_permiso" }, 403);
  const b = await req.json().catch(() => ({}));
  const texto = String(b.texto || "").slice(0, 6000), asunto = String(b.asunto || "Ferjusanz").slice(0, 150);
  if (!b.cliente_id || !texto.trim()) return json({ ok: false, motivo: "datos" }, 400);
  const pdf = typeof b.pdf === "string" && b.pdf.length < 7_000_000 ? b.pdf : null;   // ~5 MB
  // A clientes solo de lunes a sábado, de 8:00 a 20:00 (hora de Madrid): nunca de noche (REGLAS_INTERNAS)
  const ahora = new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Madrid" }));
  if (ahora.getDay() === 0 || ahora.getHours() < 8 || ahora.getHours() >= 20) return json({ ok: false, motivo: "noche" });
  let c: any = null;
  try { [c] = await sql`select coalesce(nullif(trim(nombre_comercial), ''), nombre) as nombre, nullif(trim(email), '') as email from public.clientes where id = ${b.cliente_id}`; }
  catch { return json({ ok: false, motivo: "datos" }, 400); }
  if (!c) return json({ ok: false, motivo: "cliente" }, 404);
  if (!c.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) return json({ ok: false, motivo: "sin_correo" });
  const pass = Deno.env.get("GMAIL_APP_PASSWORD"), user = (Deno.env.get("GMAIL_USER") || "").trim();
  if (!pass || !user) return json({ ok: false, motivo: "sin_configurar" });
  const para = PRUEBAS ? user : c.email;
  const tr = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user, pass: pass.replace(/\s+/g, "") } });
  try {
    await tr.sendMail({ from: `"${EMPRESA}" <${user}>`, replyTo: user, to: para, subject: (PRUEBAS ? "[PRUEBAS · iría a " + c.email + "] " : "") + asunto,
      text: texto, html: aHtml(texto),
      attachments: pdf ? [{ filename: String(b.nombre_pdf || "Facturas-Ferjusanz.pdf").replace(/[^\w.\-]/g, "_").slice(0, 80), content: pdf, encoding: "base64", contentType: "application/pdf" }] : [] });
  } catch (e) { console.error("correo", e); return json({ ok: false, motivo: "envio" }, 502); }
  return json({ ok: true, a: c.email, pruebas: PRUEBAS, pdf: !!pdf });
});
