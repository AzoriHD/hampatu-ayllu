/*
 * Modo sin conexión (fase 2): lo que se publica sin cobertura espera en el móvil y se envía solo.
 *
 * Avisos, respuestas, avistamientos y mensajes: si no hay conexión (o la red falla al enviarlos),
 * se guardan en una cola en el móvil (IndexedDB, con sus fotos) y se enseñan ya, marcados como
 * «Pendiente de enviar». En cuanto vuelve la cobertura se mandan en orden, sin que nadie haga nada.
 *
 * Cada tipo lo registra su módulo (store.js, avistamientos.js, mensajes.js) con:
 *   enviar(item)  → lo manda de verdad (y quita lo que se enseñaba como pendiente)
 *   mostrar(item) → lo enseña como pendiente (al publicar y al volver a abrir la app)
 *   quitar(item)  → deja de enseñarlo (si se descarta)
 * Si la base de datos lo rechaza (no por la red), se queda en la cola con el motivo, para
 * reintentarlo o descartarlo desde el aviso de arriba (SinConexion.jsx).
 */
import { useSyncExternalStore } from "react";
import { alCambiarConexion, colaPoner, colaQuitar, colaTodos, esDeRed, redFallo, sinRed } from "./sinconexion.js";

const tipos = {};
let items = [];
let enviados = 0; // cuántos se mandaron en la última tanda (para avisar)
let tEnviados = null;
let snap = { items, enviados };
const subs = new Set();
function emit() { snap = { items: items.slice(), enviados }; subs.forEach((f) => f()); }
export function usePendientes() {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => snap);
}
export const pendientesDe = (tipo) => items.filter((i) => i.tipo === tipo);

let cargada = null;
function cargar() {
  if (!cargada) {
    cargada = colaTodos().then((l) => {
      items = l.sort((a, b) => a.creado - b.creado);
      items.forEach((i) => { if (tipos[i.tipo]) tipos[i.tipo].mostrar(i); });
      emit();
    });
  }
  return cargada;
}

/* Cada módulo dice cómo enviar, enseñar y quitar lo suyo */
export function registrarTipo(tipo, fns) {
  tipos[tipo] = fns;
  cargar().then(() => items.forEach((i) => { if (i.tipo === tipo) fns.mostrar(i); }));
}

let n = 0;
/* Guarda en la cola y lo enseña. Devuelve el elemento (con su id) */
export async function encolar(tipo, uid, datos, fotos = []) {
  await cargar();
  const item = { id: datos.id || "p" + Date.now().toString(36) + (++n), tipo, uid, datos, fotos, creado: Date.now(), error: "" };
  await colaPoner(item);
  items.push(item);
  if (tipos[tipo]) tipos[tipo].mostrar(item);
  emit();
  return item;
}

/* ¿Se envía ya o va a la cola? Sin conexión, a la cola; con conexión se intenta y, si la red falla, a la cola */
export async function enviarOEncolar(tipo, uid, datos, fotos, ahora, espera = 0) {
  if (!navigator.onLine || sinRed()) {
    await encolar(tipo, uid, datos, fotos);
    procesar();
    return { pendiente: true };
  }
  try {
    /* Lo que se puede repetir sin duplicarse (avisos y respuestas, con su id) no espera más de «espera» ms */
    let tm;
    const lento = espera ? new Promise((ok, mal) => { tm = setTimeout(() => mal({ code: "sin_conexion" }), espera); }) : null;
    await (lento ? Promise.race([ahora(), lento]).finally(() => clearTimeout(tm)) : ahora());
    return {};
  } catch (e) {
    if (!esDeRed(e)) throw e;
    redFallo();
    await encolar(tipo, uid, datos, fotos);
    return { pendiente: true };
  }
}

/* Manda lo que haya en la cola, en orden. Para en el primer fallo de red y lo vuelve a intentar luego */
let enMarcha = false, cuenta = () => null;
export function cuentaDeCola(f) { cuenta = f; }
export async function procesar() {
  if (enMarcha || !navigator.onLine) return;
  enMarcha = true;
  try {
    await cargar();
    const uid = cuenta();
    for (const item of items.slice()) {
      if (item.error || !tipos[item.tipo] || item.uid !== uid) continue;
      try {
        await tipos[item.tipo].enviar(item);
      } catch (e) {
        if (esDeRed(e) || (e && e.code === "cuenta")) break; // sin red o sin sesión todavía: luego
        item.error = String((e && e.message) || (e && e.code) || "error").slice(0, 200);
        item.codigo = String((e && e.code) || "");
        await colaPoner(item).catch(() => {});
        emit();
        continue;
      }
      await colaQuitar(item.id);
      items = items.filter((i) => i.id !== item.id);
      enviados++;
      clearTimeout(tEnviados);
      tEnviados = setTimeout(() => { enviados = 0; emit(); }, 6000);
      emit();
    }
  } finally { enMarcha = false; }
}

/* Volver a intentar uno que falló, o descartarlo */
export async function reintentar(id) {
  const item = items.find((i) => i.id === id);
  if (!item) return;
  item.error = "";
  await colaPoner(item).catch(() => {});
  emit();
  procesar();
}
export async function descartar(id) {
  const item = items.find((i) => i.id === id);
  if (!item) return;
  await colaQuitar(id);
  items = items.filter((i) => i.id !== id);
  if (tipos[item.tipo] && tipos[item.tipo].quitar) tipos[item.tipo].quitar(item);
  emit();
}

/* Cuándo se intenta: al abrir, al volver la cobertura y cada medio minuto mientras quede algo */
if (typeof window !== "undefined") {
  window.addEventListener("online", () => setTimeout(procesar, 1500));
  let antes = sinRed();
  alCambiarConexion(() => { const ahora = sinRed(); if (antes && !ahora) procesar(); antes = ahora; });
  setInterval(() => { if (items.some((i) => !i.error)) procesar(); }, 30000);
  setTimeout(procesar, 3000);
}
