/*
 * Avistamientos privados («He visto al hampatu»).
 *
 * El sitio exacto del sapo no puede salir en el tablón, que lo lee cualquiera.
 * Por eso estos avisos van a una tabla aparte (public.avistamientos) que solo
 * leen quien lo envió y la coordinación, y sus fotos a una carpeta privada
 * (bucket «avistamientos»), que se ve con enlaces temporales.
 *
 * Sin Supabase (demostración) se guardan en este navegador.
 */
import { useSyncExternalStore } from "react";
import { ensureUid, REMOTE, sb, uidCuenta } from "./store.js";
import { conCopia, esDeRed, guardarLuego } from "./sinconexion.js";
import { enviarOEncolar, pendientesDe, registrarTipo } from "./pendientes.js";

export const ESTADOS = {
  nuevo: ["Nuevo", "New"],
  revisado: ["En revisión", "Being checked"],
  confirmado: ["Confirmado", "Confirmed"],
  descartado: ["Descartado", "Discarded"],
};

const KEY = "hampatu-avistamientos";
let lista = [];
let cargado = false;
let ultima = "";
const copiaDe = (uid, admin) => (uid || "anon") + "|avistamientos|" + (admin ? "todos" : "mios");
/* Tras enviar, cambiar o borrar, lo guardado en el móvil se pone al día */
const guardarLista = () => { if (REMOTE && ultima) guardarLuego(ultima, () => lista.filter((a) => !a.pendiente), 500); };
const subs = new Set();
function emit() { lista = lista.slice(); subs.forEach((f) => f()); }
export function useAvistamientos() {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => lista);
}
export const avistamientosCargados = () => cargado;

function leerLocal() { try { return JSON.parse(localStorage.getItem(KEY) || "[]") || []; } catch (e) { return []; } }
function guardarLocal(l) {
  try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) { throw { code: "quota_exceeded" }; }
}

/* Quien envía ve los suyos; la coordinación, todos (lo decide la base de datos). */
export async function cargarAvistamientos(uid, admin) {
  if (!REMOTE) {
    const l = leerLocal();
    lista = admin ? l : l.filter((a) => a.by === uid);
  } else {
    /* Se guardan en el móvil para verlos sin conexión (las fotos privadas necesitan conexión) */
    lista = await conCopia(copiaDe(uid, admin), async () => {
      const { data, error } = await sb.from("avistamientos").select("id,by,created_at,estado,data")
        .order("created_at", { ascending: false }).limit(500);
      if (error) throw error;
      return data;
    });
    ultima = copiaDe(uid, admin);
    pendientesDe("avistamiento").forEach(mostrar);
  }
  cargado = true; emit();
}
export function vaciarAvistamientos() { lista = []; cargado = false; ultima = ""; emit(); }

function blobADataUrl(blob) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej({ code: "foto" }); r.readAsDataURL(blob); });
}

/* Las fotos ya llegan pasadas por shrink(): sin los datos de ubicación del móvil. */
/* Sin conexión se queda en el móvil (con sus fotos) y se envía solo al volver la cobertura (pendientes.js).
   Devuelve { pendiente: true } si quedó en la cola. */
function mostrar(item) {
  if (lista.some((a) => a.id === item.id)) return;
  const urls = (item.fotos || []).map((b) => URL.createObjectURL(b));
  const fila = { id: item.id, by: item.uid, created_at: new Date(item.creado).toISOString(), estado: "nuevo",
    data: { ...item.datos.d, fotos: [] }, fotosLocales: urls, pendiente: true };
  lista = [fila].concat(lista); emit();
}
function quitar(item) {
  const f = lista.find((a) => a.id === item.id);
  if (f) (f.fotosLocales || []).forEach((u) => URL.revokeObjectURL(u));
  lista = lista.filter((a) => a.id !== item.id); emit();
}
if (REMOTE) {
  registrarTipo("avistamiento", {
    mostrar,
    quitar,
    enviar: async (item) => { await enviarAhora(item.datos.d, item.fotos || []); quitar(item); },
  });
}
export async function enviarAvistamiento(d, blobs) {
  if (!REMOTE) return enviarAhora(d, blobs);
  const uid = uidCuenta();
  if (!uid) throw { code: "cuenta" };
  const fotos = blobs.slice(0, 3);
  return enviarOEncolar("avistamiento", uid, { d }, fotos, () => enviarAhora(d, fotos));
}
async function enviarAhora(d, blobs) {
  const uid = await ensureUid();
  const fotos = [];
  for (const b of blobs.slice(0, 3)) {
    if (!REMOTE) { fotos.push(await blobADataUrl(b)); continue; }
    const path = uid + "/" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) + ".jpg";
    const { error } = await sb.storage.from("avistamientos").upload(path, b, { contentType: "image/jpeg" });
    if (error) {
      if (fotos.length) sb.storage.from("avistamientos").remove(fotos).catch(() => {});
      throw esDeRed(error) ? error : { code: "foto" };
    }
    fotos.push(path);
  }
  const data = { ...d, fotos, by: uid };
  if (!REMOTE) {
    const fila = { id: "v" + Date.now().toString(36), by: uid, created_at: new Date().toISOString(), estado: "nuevo", data };
    const l = leerLocal(); l.unshift(fila); guardarLocal(l);
    lista = [fila].concat(lista); emit();
    return;
  }
  const { data: fila, error } = await sb.from("avistamientos").insert({ data }).select("id,by,created_at,estado,data").single();
  if (error) {
    if (fotos.length) sb.storage.from("avistamientos").remove(fotos).catch(() => {});
    throw error;
  }
  lista = [fila].concat(lista); emit(); guardarLista();
}

export async function cambiarEstado(id, estado) {
  if (!ESTADOS[estado]) return;
  if (!REMOTE) {
    const l = leerLocal(); const f = l.find((a) => a.id === id); if (f) f.estado = estado; guardarLocal(l);
  } else {
    await ensureUid();
    const { data, error } = await sb.from("avistamientos").update({ estado }).eq("id", id).select("id");
    if (error) throw error;
    if (!data.length) throw { code: "42501" };
  }
  lista = lista.map((a) => (a.id === id ? { ...a, estado } : a)); emit(); guardarLista();
}

export async function borrarAvistamiento(id) {
  const fila = lista.find((a) => a.id === id);
  if (!REMOTE) {
    guardarLocal(leerLocal().filter((a) => a.id !== id));
  } else {
    await ensureUid();
    const { data, error } = await sb.from("avistamientos").delete().eq("id", id).select("id");
    if (error) throw error;
    if (!data.length) throw { code: "42501" };
    const fotos = (fila && fila.data && fila.data.fotos) || [];
    if (fotos.length) sb.storage.from("avistamientos").remove(fotos).catch(() => {});
  }
  lista = lista.filter((a) => a.id !== id); emit(); guardarLista();
}

/* Enlaces temporales (1 hora) para ver las fotos privadas. */
const urls = {};
export async function urlFoto(path) {
  if (!REMOTE || /^data:/.test(path)) return path;
  const u = urls[path];
  if (u && u.hasta > Date.now()) return u.url;
  const { data, error } = await sb.storage.from("avistamientos").createSignedUrl(path, 3600);
  if (error) throw error;
  urls[path] = { url: data.signedUrl, hasta: Date.now() + 3300000 };
  return data.signedUrl;
}
