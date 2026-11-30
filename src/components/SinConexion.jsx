/*
 * Aviso de «sin conexión» debajo de la barra de arriba (va pegado a ella, así se ve siempre).
 * Dice que lo que se ve es lo guardado en el móvil y desde cuándo, y que para publicar
 * Dice también cuántos envíos esperan en el móvil (fase 2) y, si la base de datos rechazó alguno,
 * deja reintentarlo o descartarlo. Al volver la conexión avisa un momento y se va.
 */
import { useEffect, useState } from "react";
import { useApp } from "../AppContext.jsx";
import { useConexion } from "../lib/sinconexion.js";
import { descartar, reintentar, usePendientes } from "../lib/pendientes.js";
import { REMOTE } from "../lib/store.js";
import { errTexto } from "../lib/tablas.js";
import { Svg } from "./Shared.jsx";
import "./SinConexion.css";

const NUBE_TACHADA = '<path d="M3 3l18 18"/><path d="M8.5 6.6A6 6 0 0 1 17.3 10H18a4 4 0 0 1 2.2 7.3"/><path d="M17 19H7a5 5 0 0 1-1.9-9.6"/>';
const NUBE_OK = '<path d="M17 19H7a5 5 0 1 1 1.4-9.8A6 6 0 0 1 17.3 10H18a4.5 4.5 0 0 1-1 9z"/><path d="M9 14.5l2 2 4-4"/>';

/* Qué era, en pocas palabras */
function resumen(i) {
  const d = (i.datos && (i.datos.d || i.datos.fila)) || {};
  return String(d.titulo || d.texto || d.lugar || d.nota || "").slice(0, 60);
}

export default function SinConexion() {
  const { en, ago } = useApp();
  const cuando = (ts) => (Date.now() - ts < 60000 ? (en ? "a moment ago" : "hace un momento") : ago(ts));
  const { sinRed, copia, volvio } = useConexion();
  const { items, enviados } = usePendientes();
  const { uid } = useApp();
  const mios = items.filter((i) => i.uid === uid);
  const esperan = mios.filter((i) => !i.error), fallidos = mios.filter((i) => i.error);
  const nEsperan = esperan.length;
  const cola = nEsperan > 0 && (
    <span className="sin-red-cola">
      {en
        ? (nEsperan === 1 ? "1 thing you sent is waiting on this phone" : nEsperan + " things you sent are waiting on this phone") + ": it will go out by itself when there is signal."
        : (nEsperan === 1 ? "1 envío espera en este móvil" : nEsperan + " envíos esperan en este móvil") + ": se mandará" + (nEsperan === 1 ? "" : "n") + " solo" + (nEsperan === 1 ? "" : "s") + " cuando haya cobertura."}
    </span>
  );
  /* «hace X min» se pone al día solo */
  const [, tic] = useState(0);
  useEffect(() => {
    if (!sinRed) return undefined;
    const i = setInterval(() => tic((n) => n + 1), 60000);
    return () => clearInterval(i);
  }, [sinRed]);
  if (!REMOTE) return null;

  if (sinRed) {
    return (
      <div className="sin-red" role="status" id="sin-red">
        <Svg width="2.2" d={NUBE_TACHADA} />
        <p>
          <strong>{en ? "No connection." : "Sin conexión."}</strong>{" "}
          {copia
            ? (en ? "You're seeing what was saved on this phone " + cuando(copia) + "." : "Estás viendo lo que se guardó en este móvil " + cuando(copia) + ".")
            : (en ? "You're seeing what was saved on this phone." : "Estás viendo lo guardado en este móvil.")}{" "}
          {cola || <span className="sin-red-mas">{en ? "What you post or reply will be sent when there is signal." : "Lo que publiques o respondas se enviará cuando haya cobertura."}</span>}
        </p>
      </div>
    );
  }
  if (fallidos.length) {
    return (
      <div className="sin-red fallo" role="alert" id="sin-red">
        <Svg width="2.2" d={NUBE_TACHADA} />
        <div>
          {fallidos.map((i) => (
            <p key={i.id}>
              <strong>{en ? "Could not be sent: " : "No se pudo enviar: "}</strong>«{resumen(i)}». {errTexto({ code: i.codigo, message: i.error }, en)}{" "}
              <button type="button" className="linkbtn" onClick={() => reintentar(i.id)}>{en ? "Try again" : "Reintentar"}</button>{" · "}
              <button type="button" className="linkbtn" onClick={() => descartar(i.id)}>{en ? "Discard" : "Descartar"}</button>
            </p>
          ))}
        </div>
      </div>
    );
  }
  if (nEsperan) {
    return (
      <div className="sin-red" role="status" id="sin-red">
        <Svg width="2.2" d={NUBE_TACHADA} />
        <p>{en ? "Sending what was waiting…" : "Enviando lo que esperaba…"} {cola}</p>
      </div>
    );
  }
  if (enviados) {
    return (
      <div className="sin-red volvio" role="status" id="sin-red">
        <Svg width="2.2" d={NUBE_OK} />
        <p><strong>{en ? "Sent." : "Enviado."}</strong> {en
          ? (enviados === 1 ? "What was waiting on this phone has been sent." : "The " + enviados + " things waiting on this phone have been sent.")
          : (enviados === 1 ? "Ya se mandó lo que esperaba en este móvil." : "Ya se mandaron los " + enviados + " envíos que esperaban en este móvil.")}</p>
      </div>
    );
  }
  if (volvio) {
    return (
      <div className="sin-red volvio" role="status" id="sin-red">
        <Svg width="2.2" d={NUBE_OK} />
        <p><strong>{en ? "Back online." : "Conexión recuperada."}</strong> {en ? "Bringing in what's new." : "Ya llega lo nuevo."}</p>
      </div>
    );
  }
  return null;
}
