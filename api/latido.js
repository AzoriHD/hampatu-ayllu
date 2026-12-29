/*
 * GET /api/latido
 * Mantiene activa la base de datos: el plan gratuito de Supabase la pausa si pasa unos 7 días casi sin consultas.
 * Vercel llama aquí varias veces al día (vercel.json → crons; el plan Hobby admite cada tarea una vez al día,
 * por eso hay varias a distintas horas). Solo lee datos que ya son públicos, con la clave pública de la web,
 * y no devuelve ninguno: no necesita contraseña.
 */
import { createClient } from "@supabase/supabase-js";

const responder = (datos, status = 200) => new Response(JSON.stringify(datos), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
});

/* La integración de Vercel crea las variables con distintos prefijos. Nunca usa la clave secreta. */
function buscar(finales) {
  const env = process.env;
  for (const f of finales) {
    const k = Object.keys(env).sort((a, b) => a.length - b.length).find((n) => n.endsWith(f) && !/SERVICE|SECRET/.test(n) && env[n]);
    if (k) return env[k];
  }
  return "";
}

export async function GET() {
  const url = buscar(["SUPABASE_URL"]);
  const clave = buscar(["SUPABASE_PUBLISHABLE_KEY", "SUPABASE_ANON_KEY"]);
  if (!url || !clave) {
    console.error("Latido: faltan las variables de Supabase");
    return responder({ ok: false, error: "configuracion" }, 500);
  }
  const sb = createClient(url, clave, { auth: { persistSession: false, autoRefreshToken: false } });
  try {
    const consultas = await Promise.all([
      sb.from("docs").select("id").limit(1),
      sb.from("proyectos").select("id").limit(1),
      sb.rpc("cifras_publicas"),
    ]);
    const fallos = consultas.filter((r) => r.error);
    fallos.forEach((r) => console.error("Latido:", r.error.message));
    return responder({ ok: !fallos.length, consultas: consultas.length - fallos.length }, fallos.length ? 502 : 200);
  } catch (e) {
    console.error("Latido:", e && e.message);
    return responder({ ok: false, error: "base_de_datos" }, 502);
  }
}
