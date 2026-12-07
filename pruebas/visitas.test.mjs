/* Pruebas del contador de visitas en el navegador (src/lib/visitas.js), en modo demostración. Ejecuta: npm test */
import { test, mock } from "node:test";
import assert from "node:assert/strict";

mock.module("../src/lib/store.js", { namedExports: { REMOTE: false, sb: null, cuentaActual: () => "anon" } });
mock.module("../src/lib/sinconexion.js", { namedExports: { conCopia: (k, f) => f() } });
mock.module("../src/lib/tablas.js", { namedExports: { avisar: () => {} } });

/* Lo justo del navegador: almacenamiento, pestaña a la vista o de fondo, y quién es */
const almacen = new Map();
let ua = "Mozilla/5.0 (Linux; Android 10; CUBOT X30) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36";
let automatico = false, sinAlmacen = false;
const oyentes = {};
globalThis.localStorage = {
  getItem: (k) => { if (sinAlmacen) throw new Error("bloqueado"); return almacen.has(k) ? almacen.get(k) : null; },
  setItem: (k, v) => { if (sinAlmacen) throw new Error("bloqueado"); almacen.set(k, String(v)); },
  removeItem: (k) => almacen.delete(k),
};
Object.defineProperty(globalThis, "navigator", { configurable: true, get: () => ({ userAgent: ua, webdriver: automatico }) });
globalThis.document = {
  visibilityState: "visible", prerendering: false,
  addEventListener: (t, f) => { (oyentes[t] = oyentes[t] || new Set()).add(f); },
  removeEventListener: (t, f) => { if (oyentes[t]) oyentes[t].delete(f); },
};
globalThis.window = { addEventListener: () => {} };
globalThis.location = { hostname: "hampatuayllu.vercel.app" };

let n = 0;
const abrir = () => import("../src/lib/visitas.js?abrir=" + ++n); /* cada vez, como abrir la web de nuevo */
const L = await abrir();
const H = 3600000;

test("el día va por la hora de Perú (UTC−5)", () => {
  assert.equal(L.diaPeru(Date.parse("2026-12-03T04:59:59Z")), "2026-12-02");
  assert.equal(L.diaPeru(Date.parse("2026-12-03T05:00:00Z")), "2026-12-03");
  assert.equal(L.masDias("2026-12-31", 1), "2027-01-01");
  assert.equal(L.masDias("2026-03-01", -1), "2026-02-28");
});

test("las cifras llevan los miles con punto en español (también con cuatro cifras) y con coma en inglés", () => {
  assert.equal(L.cifra(0), "0");
  assert.equal(L.cifra(999), "999");
  assert.equal(L.cifra(1814), "1.814");
  assert.equal(L.cifra(12480), "12.480");
  assert.equal(L.cifra(1234567), "1.234.567");
  assert.equal(L.cifra(1814, true), "1,814");
});

test("una visita por navegador y día; la primera vez es una persona nueva", () => {
  assert.deepEqual(L.decidir(null, "2026-12-02"), { contar: true, nueva: true });
  assert.deepEqual(L.decidir({ primera: "2026-12-02", ultima: "2026-12-02" }, "2026-12-02"), { contar: false, nueva: false });
  assert.deepEqual(L.decidir({ primera: "2026-11-30", ultima: "2026-12-01" }, "2026-12-02"), { contar: true, nueva: false });
});

test("los robots y los navegadores manejados por programas no cuentan; las personas sí", () => {
  for (const r of [
    "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Googlebot/2.1; +http://www.google.com/bot.html) Chrome/131.0 Safari/537.36",
    "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/131.0 Safari/537.36",
    "Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36 Chrome-Lighthouse",
  ]) assert.equal(L.esRobot(r, false), true, r);
  assert.equal(L.esRobot("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0 Safari/537.36", true), true, "webdriver");
  for (const p of [
    ua,
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/490.0]",
    "Mozilla/5.0 (Linux; Android 14; SM-A145M) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36 Instagram 360.0",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0",
  ]) assert.equal(L.esRobot(p, false), false, p);
});

test("cifras: hoy, 7 y 30 días, total, personas y gráficos sin huecos", () => {
  const dias = [
    { dia: "2026-10-20", visitas: 5, nuevas: 5 },
    { dia: "2026-11-25", visitas: 4, nuevas: 2 },
    { dia: "2026-11-30", visitas: 3, nuevas: 1 },
    { dia: "2026-12-02", visitas: 2, nuevas: 0 },
  ];
  assert.deepEqual(L.resumen(dias, "2026-12-02"), { hoy: 2, semana: 5, mes: 9, total: 14, personas: 8, desde: "2026-10-20" });
  assert.deepEqual(L.resumen([], "2026-12-02"), { hoy: 0, semana: 0, mes: 0, total: 0, personas: 0, desde: "" });
  const d = L.porDias(dias, "2026-12-02");
  assert.equal(d.length, 30);
  assert.deepEqual(d[0], { dia: "2026-11-03", visitas: 0 });
  assert.deepEqual(d.at(-1), { dia: "2026-12-02", visitas: 2 });
  assert.equal(d.reduce((s, x) => s + x.visitas, 0), 9);
  assert.deepEqual(L.porDias(dias.slice(2), "2026-12-02").map((x) => x.visitas), [3, 0, 2], "empieza el día que se empezó a contar");
  assert.deepEqual(L.porMeses(dias, "2026-12-02"), [{ mes: "2026-10", visitas: 5 }, { mes: "2026-11", visitas: 7 }, { mes: "2026-12", visitas: 2 }]);
  assert.deepEqual(L.porMeses(dias, "2027-11-15").map((x) => x.mes), ["2026-12", "2027-01", "2027-02", "2027-03", "2027-04", "2027-05",
    "2027-06", "2027-07", "2027-08", "2027-09", "2027-10", "2027-11"], "los últimos 12 meses, también al cambiar de año");
});

test("al abrir la web: cuenta una vez hoy, no otra vez hoy y sí mañana (sin ser nueva)", async () => {
  almacen.clear();
  mock.timers.enable({ apis: ["setTimeout", "Date"], now: Date.parse("2026-12-02T15:00:00Z") });
  try {
    const visita = async () => {
      const M = await abrir();
      const p = M.contarVisita();
      mock.timers.tick(3000);
      return { contó: await p, M };
    };
    assert.equal((await visita()).contó, true, "primera visita");
    assert.deepEqual((await L.cargarVisitas()).dias, [{ dia: "2026-12-02", visitas: 1, nuevas: 1 }]);
    assert.deepEqual(JSON.parse(almacen.get("hampatu-visita")), { primera: "2026-12-02", ultima: "2026-12-02" }, "en el navegador solo quedan dos fechas");

    assert.equal((await visita()).contó, false, "otra vez el mismo día");
    mock.timers.tick(10 * H); /* 2026-12-03 01:00 UTC: todavía día 2 en Perú */
    assert.equal((await visita()).contó, false, "por la noche en Perú sigue siendo el mismo día");
    mock.timers.tick(5 * H); /* 06:00 UTC: día 3 en Perú */
    assert.equal((await visita()).contó, true, "al día siguiente");
    assert.deepEqual((await L.cargarVisitas()).dias, [{ dia: "2026-12-02", visitas: 1, nuevas: 1 }, { dia: "2026-12-03", visitas: 1, nuevas: 0 }]);

    almacen.delete("hampatu-visita");
    const otro = await visita(); /* otro navegador (o datos borrados) */
    assert.equal(otro.contó, true);
    assert.deepEqual((await L.cargarVisitas()).dias.at(-1), { dia: "2026-12-03", visitas: 2, nuevas: 1 });

    almacen.delete("hampatu-visita");
    ua = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";
    assert.equal((await visita()).contó, false, "un robot no cuenta");
    ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0 Safari/537.36";
    automatico = true;
    assert.equal((await visita()).contó, false, "un navegador manejado por un programa no cuenta");
    automatico = false;
    sinAlmacen = true;
    assert.equal((await visita()).contó, false, "sin poder recordar el día no se cuenta (se contaría cada vez)");
    sinAlmacen = false;
    assert.equal((await L.cargarVisitas()).dias.at(-1).visitas, 2);

    /* Pestaña abierta de fondo: cuenta solo cuando se mira */
    document.visibilityState = "hidden";
    const M = await abrir();
    let hecho = null;
    M.contarVisita().then((x) => { hecho = x; });
    mock.timers.tick(60000);
    await new Promise((r) => setImmediate(r));
    assert.equal(hecho, null, "de fondo no cuenta");
    document.visibilityState = "visible";
    oyentes.visibilitychange.forEach((f) => f());
    mock.timers.tick(3000);
    await new Promise((r) => setImmediate(r));
    assert.equal(hecho, true, "al mirarla, sí");
    assert.deepEqual((await L.cargarVisitas()).dias.at(-1), { dia: "2026-12-03", visitas: 3, nuevas: 2 });
  } finally { mock.timers.reset(); }
});

test("si falta el bloque 21 en Supabase, Coordinación lo dice (y un «sin permiso» no se confunde con eso)", () => {
  assert.equal(L.sinActivar({ code: "PGRST205", message: "Could not find the table 'public.visitas' in the schema cache" }), true);
  assert.equal(L.sinActivar({ code: "PGRST202", message: "Could not find the function public.contar_visita(nueva) in the schema cache" }), true);
  assert.equal(L.sinActivar({ code: "42P01", message: "relation \"public.visitas\" does not exist" }), true);
  assert.equal(L.sinActivar({ code: "42501", message: "permission denied for table visitas" }), false);
  assert.equal(L.sinActivar({ message: "Failed to fetch" }), false);
  assert.equal(L.sinActivar(null), false);
});

test("el total solo sale en la web si la coordinación lo enseña", async () => {
  assert.equal(await L.visitasPublicas(), null);
  assert.equal(await L.cambiarPublico(true), true, "devuelve lo que ha quedado guardado");
  assert.deepEqual(await L.visitasPublicas(), { total: 4, personas: 3, desde: "2026-12-02" });
  assert.equal((await L.cargarVisitas()).publico, true);
  assert.equal(await L.cambiarPublico(false), false);
  assert.equal(await L.visitasPublicas(), null);
  assert.equal((await L.cargarVisitas()).publico, false);
  /* si no se puede guardar, falla (y Coordinación lo dice) en vez de hacer como si nada */
  sinAlmacen = true;
  await assert.rejects(L.cambiarPublico(true), { code: "no_guardado" });
  sinAlmacen = false;
  assert.equal((await L.cargarVisitas()).publico, false);
});
