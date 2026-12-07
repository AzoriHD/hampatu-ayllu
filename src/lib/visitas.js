/*
 * Contador de visitas de la web (supabase.sql, bloque 21).
 *
 * - Cada navegador cuenta una vez al día, de medianoche a medianoche en hora de Perú: quien entra cinco veces hoy
 *   es una visita; si vuelve mañana, otra. También se sabe si es la primera vez que entra desde ese navegador
 *   («personas distintas», aproximado: el móvil y el ordenador de la misma persona cuentan como dos).
 * - No se guarda quién entra: ni cuenta, ni IP, ni ningún identificador. En el navegador solo queda el día de la
 *   primera y de la última visita contada; a la base de datos solo llega «una visita más hoy».
 * - No cuentan los robots (buscadores y similares), las cuentas de coordinación (lo comprueba la base de datos)
 *   ni las versiones de prueba: las de Vercel que no son la publicada y la del ordenador de quien programa.
 * - Las cifras las ve la coordinación (Coordinación → Visitas). El total sale en el pie de la web solo si la
 *   coordinación lo activa.
 * - Sin Supabase (demostración) se cuenta y se guarda todo en este navegador.
 */
import { useEffect, useSyncExternalStore } from "react";
import { cuentaActual, REMOTE, sb } from "./store.js";
import { conCopia } from "./sinconexion.js";
import { avisar } from "./tablas.js";

/* global __CONTAR__ */
const PUBLICADA = typeof __CONTAR__ === "boolean" ? __CONTAR__ : true; /* false en las versiones de prueba de Vercel */
const PROD = !!(import.meta.env && import.meta.env.PROD);
const MARCA = "hampatu-visita", DEMO = "hampatu-visitas-demo";
const DIA = 86400000;

/* Cifras del contador: miles con punto en español, también con cuatro cifras (1.814); en inglés, con coma (1,814) */
export const cifra = (n, en) => String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, en ? "," : ".");

/* Día en Perú (UTC−5 todo el año, sin horario de verano), como «2026-12-02» */
export const diaPeru = (ms = Date.now()) => new Date(ms - 5 * 3600000).toISOString().slice(0, 10);
export const masDias = (dia, n) => new Date(Date.parse(dia + "T00:00:00Z") + n * DIA).toISOString().slice(0, 10);

/* Robots: buscadores, vistas previas y navegadores manejados por programas. No son personas. */
const ROBOT = /bot[/;]|crawl|spider|slurp|headless|lighthouse|pagespeed|https?:\/\//i;
export const esRobot = (ua, automatico) => !!automatico || ROBOT.test(String(ua || ""));

/* Qué hacer en esta visita según lo que recuerda el navegador ({primera, ultima}) */
export function decidir(marca, hoy) {
  if (marca && marca.ultima === hoy) return { contar: false, nueva: false };
  return { contar: true, nueva: !(marca && marca.primera) };
}

/* ---------- contar ---------- */
let contada = null;

/* Se llama una vez al abrir la web (main.jsx). Cuenta cuando la página está a la vista, sin estorbar a la carga. */
export function contarVisita() {
  if (contada) return contada;
  contada = new Promise((fin) => {
    if (esRobot(navigator.userAgent, navigator.webdriver)) return fin(false);
    if (REMOTE && (!PROD || !PUBLICADA || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname))) return fin(false);
    let marca;
    try { marca = JSON.parse(localStorage.getItem(MARCA) || "null"); } catch (e) { return fin(false); } /* sin almacenamiento no se sabe si ya contó hoy */
    const intentar = () => {
      const hoy = diaPeru(), d = decidir(marca, hoy);
      if (!d.contar) return fin(false);
      sumar(d.nueva).then(() => {
        marca = { primera: (marca && marca.primera) || hoy, ultima: hoy };
        try { localStorage.setItem(MARCA, JSON.stringify(marca)); } catch (e) { /* ignore */ }
        fin(true);
      }, () => {
        /* sin conexión (o sin activar en la base de datos): se vuelve a intentar al volver la cobertura o en la próxima visita */
        window.addEventListener("online", () => setTimeout(intentar, 2000), { once: true });
        fin(false);
      });
    };
    cuandoSeVea(() => setTimeout(intentar, 2500));
  });
  return contada;
}

/* Una pestaña abierta de fondo (o preparada por el navegador por si acaso) no es una visita hasta que se mira */
function cuandoSeVea(fn) {
  const aLaVista = () => document.visibilityState === "visible" && !document.prerendering;
  if (aLaVista()) { fn(); return; }
  const f = () => {
    if (!aLaVista()) return;
    document.removeEventListener("visibilitychange", f);
    document.removeEventListener("prerenderingchange", f);
    fn();
  };
  document.addEventListener("visibilitychange", f);
  document.addEventListener("prerenderingchange", f);
}

async function sumar(nueva) {
  if (REMOTE) {
    const { error } = await sb.rpc("contar_visita", { nueva });
    if (error) throw error;
    return;
  }
  const d = leerDemo(), hoy = diaPeru(), x = d.dias[hoy] || { visitas: 0, nuevas: 0 };
  d.dias[hoy] = { visitas: x.visitas + 1, nuevas: x.nuevas + (nueva ? 1 : 0) };
  guardarDemo(d);
}

/* ---------- demostración: en este navegador ---------- */
function leerDemo() {
  try {
    const d = JSON.parse(localStorage.getItem(DEMO) || "null");
    if (d && typeof d === "object" && d.dias && typeof d.dias === "object") return d;
  } catch (e) { /* ignore */ }
  return { dias: {}, publico: false };
}
function guardarDemo(d) { try { localStorage.setItem(DEMO, JSON.stringify(d)); } catch (e) { /* ignore */ } }
const diasDemo = (d) => Object.keys(d.dias).sort().map((dia) => ({ dia, visitas: d.dias[dia].visitas || 0, nuevas: d.dias[dia].nuevas || 0 }));

/* ---------- cifras (coordinación) ---------- */
/* La base de datos todavía no tiene el bloque 21 de supabase.sql */
export const sinActivar = (e) => !!e && (["PGRST202", "PGRST205", "42P01", "42883"].includes(e.code) || /schema cache|does not exist/i.test(String(e.message || "")));

/* Todos los días contados, del más antiguo al más reciente, y si el total se enseña en la web */
export async function cargarVisitas() {
  if (!REMOTE) { const d = leerDemo(); return { dias: diasDemo(d), publico: !!d.publico }; }
  return conCopia(cuentaActual() + "|visitas", async () => {
    const dias = [];
    for (let desde = 0; ; desde += 1000) {
      const { data, error } = await sb.from("visitas").select("dia,visitas,nuevas").order("dia").range(desde, desde + 999);
      if (error) throw error;
      dias.push(...(data || []));
      if (!data || data.length < 1000) break;
    }
    const { data, error } = await sb.from("visitas_ajustes").select("publico").maybeSingle();
    if (error) throw error;
    return { dias, publico: !!(data && data.publico) };
  });
}

/* Hoy, últimos 7 y 30 días (hoy incluido), total, personas distintas y desde cuándo se cuenta */
export function resumen(dias, hoy) {
  const r = { hoy: 0, semana: 0, mes: 0, total: 0, personas: 0, desde: "" };
  const d7 = masDias(hoy, -6), d30 = masDias(hoy, -29);
  for (const x of dias) {
    r.total += x.visitas; r.personas += x.nuevas;
    if (!r.desde || x.dia < r.desde) r.desde = x.dia;
    if (x.dia > hoy) continue;
    if (x.dia === hoy) r.hoy += x.visitas;
    if (x.dia >= d7) r.semana += x.visitas;
    if (x.dia >= d30) r.mes += x.visitas;
  }
  return r;
}

/* Visitas de cada día de los últimos n (o desde que se cuenta, si es menos), con los días sin visitas a cero */
export function porDias(dias, hoy, n = 30) {
  const r = resumen(dias, hoy);
  if (!r.desde) return [];
  const m = {};
  dias.forEach((x) => { m[x.dia] = (m[x.dia] || 0) + x.visitas; });
  const out = [];
  for (let d = r.desde > masDias(hoy, 1 - n) ? r.desde : masDias(hoy, 1 - n); d <= hoy; d = masDias(d, 1)) out.push({ dia: d, visitas: m[d] || 0 });
  return out;
}

/* Lo mismo por meses («2026-12») */
export function porMeses(dias, hoy, n = 12) {
  const r = resumen(dias, hoy);
  if (!r.desde) return [];
  const m = {};
  dias.forEach((x) => { const k = x.dia.slice(0, 7); m[k] = (m[k] || 0) + x.visitas; });
  const [a, b] = hoy.slice(0, 7).split("-").map(Number), out = [];
  for (let i = n - 1; i >= 0; i--) {
    const f = new Date(Date.UTC(a, b - 1 - i, 1)), k = f.toISOString().slice(0, 7);
    if (k >= r.desde.slice(0, 7)) out.push({ mes: k, visitas: m[k] || 0 });
  }
  return out;
}

/* Enseñar (o no) el total en el pie de la web. Solo la coordinación; la base de datos lo comprueba.
   Devuelve lo que ha quedado guardado (y falla si no es lo que se pidió). */
export async function cambiarPublico(publico) {
  const quiere = !!publico;
  let guardado;
  if (REMOTE) {
    const { data, error } = await sb.from("visitas_ajustes").update({ publico: quiere }).eq("id", true).select("publico");
    if (error) throw error;
    if (!data || !data.length) throw { code: "42501" }; /* sin permiso: la base de datos no cambia nada */
    guardado = !!data[0].publico;
  } else {
    const d = leerDemo();
    d.publico = quiere;
    guardarDemo(d);
    guardado = !!leerDemo().publico;
  }
  if (guardado !== quiere) throw { code: "no_guardado" };
  avisar();
  pedirPublicas();
  return guardado;
}

/* ---------- el total en el pie de la web (solo si la coordinación lo enseña) ---------- */
export async function visitasPublicas() {
  if (REMOTE) {
    const { data, error } = await sb.rpc("visitas_publicas");
    if (error) throw error;
    return data || null;
  }
  const d = leerDemo();
  if (!d.publico) return null;
  const r = resumen(diasDemo(d), diaPeru());
  return { total: r.total, personas: r.personas, desde: r.desde || null };
}

let publicas = { datos: null }, pedidas = false;
const subs = new Set();
function pedirPublicas() {
  return visitasPublicas().then((datos) => { publicas = { datos }; subs.forEach((f) => f()); }, () => { /* sin conexión o sin activar: no se enseña */ });
}
export function useVisitasPublicas() {
  const p = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => publicas);
  /* después de contar la visita de ahora, para que ya entre en el total */
  useEffect(() => { if (!pedidas) { pedidas = true; (contada || Promise.resolve()).finally(pedirPublicas); } }, []);
  return p.datos;
}
