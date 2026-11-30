/*
 * Aviso de «sin conexión» debajo de la barra de arriba (va pegado a ella, así se ve siempre).
 * Dice que lo que se ve es lo guardado en el móvil y desde cuándo, y que para publicar
 * o responder hace falta cobertura. Al volver la conexión avisa un momento y se va.
 */
import { useEffect, useState } from "react";
import { useApp } from "../AppContext.jsx";
import { useConexion } from "../lib/sinconexion.js";
import { REMOTE } from "../lib/store.js";
import { Svg } from "./Shared.jsx";
import "./SinConexion.css";

const NUBE_TACHADA = '<path d="M3 3l18 18"/><path d="M8.5 6.6A6 6 0 0 1 17.3 10H18a4 4 0 0 1 2.2 7.3"/><path d="M17 19H7a5 5 0 0 1-1.9-9.6"/>';
const NUBE_OK = '<path d="M17 19H7a5 5 0 1 1 1.4-9.8A6 6 0 0 1 17.3 10H18a4.5 4.5 0 0 1-1 9z"/><path d="M9 14.5l2 2 4-4"/>';

export default function SinConexion() {
  const { en, ago } = useApp();
  const cuando = (ts) => (Date.now() - ts < 60000 ? (en ? "a moment ago" : "hace un momento") : ago(ts));
  const { sinRed, copia, volvio } = useConexion();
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
          <span className="sin-red-mas">{en ? "To post or reply you need signal." : "Para publicar o responder hace falta cobertura."}</span>
        </p>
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
