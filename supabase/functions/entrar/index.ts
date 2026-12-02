// Entrar en la app SIN contraseña con el enlace personal de cada uno (Tito, 2/12/2026: «quiero que Dani, Cristian y Carmen
// puedan meterse sin poner contraseña… somos 7»). El enlace lleva ?entrar=<clave>; aquí se busca la clave (guardada solo
// como huella SHA-256 en enlaces_entrada) y se devuelve un pase de un solo uso de Supabase para abrir la sesión en ese móvil.
// - Se llama SIN haber entrado (verify_jwt = false). No manda correos.
// - Solo usuarios con perfil activo y enlace activo. Para quitar un enlace: enlaces_entrada.activo = false.
import { createClient } from "npm:@supabase/supabase-js@2";
import postgres from "npm:postgres@3.4.5";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 2 });
const NO_VALE = { error: "Este enlace ya no vale. Pide uno nuevo a Tito." };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const b = await req.json().catch(() => ({}));
    const t = String(b.t || "");
    if (!/^[A-Za-z0-9_-]{24,80}$/.test(t)) return json(NO_VALE, 400);
    const huella = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))).map((x) => x.toString(16).padStart(2, "0")).join("");
    const [u] = await sql`select u.email from public.enlaces_entrada e join auth.users u on u.id = e.user_id
      join public.perfiles p on p.id = e.user_id where e.token_hash = ${huella} and e.activo and p.activo is not false`;
    if (!u) return json(NO_VALE, 403);
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email: u.email });
    if (error || !data?.properties?.hashed_token) throw error || new Error("Sin pase");
    await sql`update public.enlaces_entrada set usado = now() where token_hash = ${huella}`;
    return json({ token_hash: data.properties.hashed_token });
  } catch (e) {
    console.error(e);
    return json({ error: "No se ha podido entrar. Prueba otra vez en un momento." }, 500);
  }
});
