import { useEffect, useRef, useState } from "react";
import { useApp } from "../AppContext.jsx";

/* Logo de la portada que se dibuja solo: todas las piezas (Perú, corazón, comunero y sapo) se trazan a la
   vez, se rellenan y el logo se queda quieto (unos 3 segundos).
   - Es un vídeo WebM con transparencia, pequeño (≈330 KB), que se reproduce una sola vez.
   - Safari (Mac y todos los navegadores del iPhone/iPad) no enseña la transparencia de esos vídeos: ahí,
     igual que si el vídeo no arranca o si se pide «menos movimiento», se ve directamente el logo terminado.
   - Prueba: ?logo=verde (por defecto), ?logo=amarillo, ?logo=blanco o ?logo=fijo (el logo de antes). */
const VARIANTES = ["verde", "amarillo", "blanco"];

function variante() {
  try {
    const v = new URLSearchParams(window.location.search).get("logo");
    if (v === "fijo" || VARIANTES.includes(v)) return v;
  } catch { /* sin window */ }
  return "verde";
}

function puedeAnimar() {
  try {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    const ua = navigator.userAgent;
    const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const safari = /^((?!chrome|chromium|android|crios|fxios|edg).)*safari/i.test(ua);
    if (ios || safari) return false;
    return !!document.createElement("video").canPlayType('video/webm; codecs="vp9"');
  } catch { return false; }
}

export default function LogoAnimado() {
  const { en } = useApp();
  const [v] = useState(variante);
  const [anima, setAnima] = useState(null); /* null hasta saber si el navegador puede (evita un parpadeo) */
  const [fin, setFin] = useState(false);
  const vid = useRef(null);
  const alt = en
    ? "Hampatu Ayllu logo: a heart with the map of Peru, holding a villager and a harlequin toad back to back"
    : "Logo de Hampatu Ayllu: un corazón con el mapa de Perú, y dentro un comunero y un sapo arlequín espalda con espalda";

  useEffect(() => { setAnima(puedeAnimar()); }, []);
  useEffect(() => {
    if (!anima || !vid.current) return;
    const p = vid.current.play();
    if (p && p.catch) p.catch(() => setFin(true)); /* ahorro de batería, etc.: logo quieto */
  }, [anima]);

  if (v === "fijo") return (
    <>
      <img className="manta-logo logo-tema logo-claro" src="/img/logo-claro.svg?v=12" width="789" height="843" alt={alt} />
      <img className="manta-logo logo-tema logo-noche" src="/img/logo-noche.svg?v=12" width="789" height="843" alt={alt} />
    </>
  );
  const base = "/img/logo-animado/logo-" + v;
  const quieto = anima === false || fin;
  return (
    <div className="manta-logo logo-anim">
      <img src={base + "-fin.webp?v=1"} width="600" height="638" alt={alt} draggable="false"
        className={quieto ? "visible" : ""} />
      {anima && !fin && (
        <video ref={vid} src={base + ".webm?v=1"} muted playsInline preload="auto" aria-hidden="true"
          disablePictureInPicture onEnded={() => setFin(true)} onError={() => setFin(true)} />
      )}
    </div>
  );
}
