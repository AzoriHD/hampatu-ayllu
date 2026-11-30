/*
 * Modo sin conexión (fase 1: leer).
 *
 * En el campo casi no hay señal. Por eso todo lo que la app trae de la base de datos se guarda
 * también en este móvil (IndexedDB, que tiene mucho más sitio que localStorage). Si luego no hay
 * conexión, o la señal es tan débil que la respuesta no llega, se enseña lo guardado y un aviso
 * arriba dice desde cuándo es.
 *
 * Lo guardado va por cuenta (uid): cada persona ve solo lo que la base de datos le deja ver.
 * Al salir de la cuenta se borra lo suyo de este móvil.
 *
 * Fase 2: lo que se publica sin conexión (avisos, respuestas, avistamientos, mensajes) espera en una
 * cola en el móvil y se envía solo al volver la cobertura (pendientes.js).
 */
import { useSyncExternalStore } from "react";

/* ---------- estado de la conexión ---------- */
const enLinea = () => typeof navigator === "undefined" || navigator.onLine !== false;
let fallo = false; // la última petición falló por la red (aunque el móvil diga que tiene señal)
let estado = { sinRed: !enLinea(), copia: 0, volvio: false };
const subs = new Set();
let tVolvio = null;
function calcular(cambio) {
  const sinRed = !enLinea() || fallo;
  const n = { ...estado, ...cambio, sinRed };
  /* Al volver la conexión se avisa un momento */
  if (estado.sinRed && !sinRed) {
    n.volvio = true;
    clearTimeout(tVolvio);
    tVolvio = setTimeout(() => calcular({ volvio: false }), 5000);
  }
  if (sinRed) n.volvio = false;
  if (n.sinRed === estado.sinRed && n.copia === estado.copia && n.volvio === estado.volvio) return;
  estado = n;
  subs.forEach((f) => f());
}
export function useConexion() {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => estado);
}
export const sinRed = () => estado.sinRed;
/* Para quien quiera enterarse de los cambios de conexión (la cola de envíos) */
export function alCambiarConexion(f) { subs.add(f); return () => subs.delete(f); }

/* Una petición llegó bien: hay conexión (y, si es fresco, lo que se ve está al día) */
export function redOk(fresco) { fallo = false; calcular(fresco ? { copia: 0 } : {}); }
export function redFallo() { fallo = true; calcular({}); }
/* Se está enseñando algo guardado: t es cuándo se guardó (se enseña el más antiguo) */
export function usandoCopia(t) { if (t && (!estado.copia || t < estado.copia)) calcular({ copia: t }); }

if (typeof window !== "undefined") {
  window.addEventListener("offline", () => calcular({}));
  window.addEventListener("online", () => calcular({}));
}

/* ¿Es un fallo de red (sin señal, señal tan débil que no llega…) y no un «no tienes permiso»? */
export function esDeRed(e) {
  if (!enLinea()) return true;
  if (e && e.code === "sin_conexion") return true;
  const m = String((e && (e.message || e.details)) || e || "");
  return /failed to fetch|networkerror|network request failed|load failed|fetch failed|err_internet|err_network|timed? ?out/i.test(m);
}

/* ---------- lo guardado en el móvil (IndexedDB) ---------- */
const BD = "hampatu-sin-conexion", ALMACEN = "datos", COLA = "cola";
let bd = null;
function abrir() {
  if (!bd) {
    bd = new Promise((ok, mal) => {
      if (typeof indexedDB === "undefined") { mal(new Error("sin indexedDB")); return; }
      const r = indexedDB.open(BD, 2);
      r.onupgradeneeded = () => {
        const n = r.result.objectStoreNames;
        if (!n.contains(ALMACEN)) r.result.createObjectStore(ALMACEN);
        if (!n.contains(COLA)) r.result.createObjectStore(COLA, { keyPath: "id" });
      };
      r.onsuccess = () => ok(r.result);
      r.onerror = () => mal(r.error);
    }).catch(() => null);
  }
  return bd;
}
function pedir(modo, f, almacen = ALMACEN) {
  return abrir().then((db) => new Promise((ok) => {
    if (!db) { ok(undefined); return; }
    try {
      const tx = db.transaction(almacen, modo);
      const q = f(tx.objectStore(almacen));
      tx.oncomplete = () => ok(q && q.result);
      tx.onerror = tx.onabort = () => ok(undefined);
    } catch (e) { ok(undefined); }
  }));
}
/* Devuelve { t, d } (cuándo se guardó y los datos) o undefined */
export const leerCopia = (clave) => pedir("readonly", (s) => s.get(clave));
export const guardarCopia = (clave, d) => pedir("readwrite", (s) => s.put({ t: Date.now(), d }, clave));
const pendientes = {};
/* Borra lo guardado de una cuenta (al salir) */
export function borrarCopiasDe(uid) {
  if (!uid) return Promise.resolve();
  Object.keys(pendientes).forEach((k) => { if (k.startsWith(uid + "|")) { clearTimeout(pendientes[k]); delete pendientes[k]; } });
  return pedir("readwrite", (s) => s.delete(IDBKeyRange.bound(uid + "|", uid + "|￿")));
}

/* La cola de envíos pendientes (con sus fotos). Si no se puede guardar, falla: así quien publica lo sabe */
export const colaTodos = () => pedir("readonly", (s) => s.getAll(), COLA).then((l) => l || []);
export const colaQuitar = (id) => pedir("readwrite", (s) => s.delete(id), COLA);
export function colaPoner(item) {
  return abrir().then((db) => new Promise((ok, mal) => {
    if (!db) { mal({ code: "sin_cola" }); return; }
    try {
      const tx = db.transaction(COLA, "readwrite");
      tx.objectStore(COLA).put(item);
      tx.oncomplete = () => ok(item);
      tx.onerror = tx.onabort = () => mal({ code: "sin_cola" });
    } catch (e) { mal({ code: "sin_cola" }); }
  }));
}

/* Guardar sin prisa: si llegan muchos cambios seguidos, se guarda una vez */
export function guardarLuego(clave, dame, ms = 3000) {
  clearTimeout(pendientes[clave]);
  pendientes[clave] = setTimeout(() => { delete pendientes[clave]; guardarCopia(clave, dame()); }, ms);
}

/*
 * Pide a la red y guarda la respuesta. Sin conexión, o si tarda demasiado, devuelve lo guardado.
 * Si no hay nada guardado, falla con { code: "sin_conexion" }.
 */
/* Supabase reintenta solo varias veces (1 s, 2 s, 4 s) cuando la red falla: no se espera tanto para enseñar lo guardado */
const ESPERA = 5000;
export async function conCopia(clave, pide) {
  if (!enLinea()) {
    const g = await leerCopia(clave);
    if (g) { usandoCopia(g.t); return g.d; }
    throw { code: "sin_conexion" };
  }
  const p = Promise.resolve().then(pide);
  p.then((d) => { redOk(); guardarCopia(clave, d); }, () => {});
  let tm;
  const lento = new Promise((ok, mal) => { tm = setTimeout(() => mal({ code: "sin_conexion" }), ESPERA); });
  try {
    return await Promise.race([p, lento]);
  } catch (e) {
    if (!esDeRed(e)) throw e;
    redFallo();
    const g = await leerCopia(clave);
    if (g) { usandoCopia(g.t); return g.d; }
    throw { code: "sin_conexion" };
  } finally { clearTimeout(tm); }
}
