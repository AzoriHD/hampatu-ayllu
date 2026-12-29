/* Pruebas de la tarea que mantiene activa la base de datos (api/latido.js), con Supabase simulado. Ejecuta: npm test */
import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

let creado = null, hechas = [], fallo = null;
const consulta = (n) => { hechas.push(n); return Promise.resolve({ data: [], error: fallo }); };
mock.module("@supabase/supabase-js", { namedExports: { createClient: (url, clave) => {
  creado = { url, clave };
  return { from: (t) => ({ select: () => ({ limit: () => consulta(t) }) }), rpc: consulta };
} } });
for (const k of Object.keys(process.env)) if (/SUPABASE/.test(k)) delete process.env[k];
const { GET } = await import("../api/latido.js");

test("sin configurar responde error y no consulta nada", async () => {
  assert.equal((await GET()).status, 500);
  assert.equal(creado, null);
});

test("consulta la base de datos con la clave pública, nunca con la secreta", async () => {
  Object.assign(process.env, { SUPABASE_URL: "https://x.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "secreta", SUPABASE_SECRET_KEY: "secreta", NEXT_PUBLIC_SUPABASE_ANON_KEY: "publica" });
  const r = await GET();
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { ok: true, consultas: 3 });
  assert.deepEqual(creado, { url: "https://x.supabase.co", clave: "publica" });
  assert.equal(hechas.length, 3);
});

test("si la base de datos falla, la tarea sale como fallida", async () => {
  fallo = { message: "caída" };
  assert.equal((await GET()).status, 502);
});

test("cada tarea programada se ejecuta como mucho una vez al día (límite del plan gratuito de Vercel)", () => {
  const { crons } = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
  assert.ok(crons.length >= 3);
  crons.forEach((c) => { assert.equal(c.path, "/api/latido"); assert.match(c.schedule, /^\d+ \d+ \* \* \*$/); });
});
