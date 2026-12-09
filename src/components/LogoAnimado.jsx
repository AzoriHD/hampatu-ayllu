import { useEffect, useRef, useState } from "react";
import { useApp } from "../AppContext.jsx";

/* Logo de la portada que se dibuja solo: todas las piezas (Perú, corazón, comunero y sapo) se trazan a la
   vez, se rellenan y el logo se queda quieto (unos 3 segundos).
   - Es un vídeo WebM con transparencia, pequeño (≈330 KB), que se reproduce una sola vez.
   - Safari (Mac y todos los navegadores del iPhone/iPad) no enseña la transparencia de esos vídeos: ahí va
     una imagen WebP animada (≈1,4 MB) que también se reproduce una sola vez.
   - Si el vídeo no arranca o se pide «menos movimiento», se ve directamente el logo terminado.
   - Al tocar el logo se vuelve a dibujar.
   - Prueba: ?logo=verde (por defecto), ?logo=amarillo, ?logo=blanco o ?logo=fijo (el logo de antes). */
const VARIANTES = ["verde", "amarillo", "blanco"];

function variante() {
  try {
    const v = new URLSearchParams(window.location.search).get("logo");
    if (v === "fijo" || VARIANTES.includes(v)) return v;
  } catch { /* sin window */ }
  return "verde";
}

/* "video", "imagen" (Safari/iPhone) o false (logo quieto) */
function comoAnimar() {
  try {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    const ua = navigator.userAgent;
    const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const safari = /^((?!chrome|chromium|android|crios|fxios|edg).)*safari/i.test(ua);
    if (ios || safari) return "imagen";
    return document.createElement("video").canPlayType('video/webm; codecs="vp9"') ? "video" : "imagen";
  } catch { return false; }
}

export default function LogoAnimado() {
  const { en } = useApp();
  const [v] = useState(variante);
  const [anima, setAnima] = useState(null); /* null hasta saber si el navegador puede (evita un parpadeo) */
  const [fin, setFin] = useState(false);
  const [vuelta, setVuelta] = useState(0); /* cada toque al logo lo vuelve a dibujar */
  const vid = useRef(null);
  const alt = en
    ? "Hampatu Ayllu logo: a heart with the map of Peru, holding a villager and a harlequin toad back to back"
    : "Logo de Hampatu Ayllu: un corazón con el mapa de Perú, y dentro un comunero y un sapo arlequín espalda con espalda";

  useEffect(() => { setAnima(comoAnimar()); }, []);
  useEffect(() => {
    if (anima !== "video" || fin || !vid.current) return;
    const p = vid.current.play();
    if (p && p.catch) p.catch(() => setFin(true)); /* ahorro de batería, etc.: logo quieto */
  }, [anima, fin, vuelta]);
  const otraVez = () => { if (!anima) return; setFin(false); setVuelta((n) => n + 1); };

  if (v === "fijo") return (
    <>
      <img className="manta-logo logo-tema logo-claro" src="/img/logo-claro.svg?v=12" width="789" height="843" alt={alt} />
      <img className="manta-logo logo-tema logo-noche" src="/img/logo-noche.svg?v=12" width="789" height="843" alt={alt} />
    </>
  );
  const base = "/img/logo-animado/logo-" + v;
  const quieto = anima === false || (anima === "video" && fin);
  return (
    <div className="manta-logo logo-anim" onClick={otraVez}>
      <img src={base + "-fin.webp?v=1"} width="600" height="638" alt={alt} draggable="false"
        className={quieto ? "visible" : ""} />
      {anima === "video" && !fin && (
        <video key={vuelta} ref={vid} src={base + ".webm?v=1"} muted playsInline preload="auto" aria-hidden="true"
          disablePictureInPicture onEnded={() => setFin(true)} onError={() => setFin(true)} />
      )}
      {anima === "imagen" && (
        <img key={vuelta} src={base + ".webp?v=2&r=" + vuelta} width="480" height="510" alt="" aria-hidden="true" draggable="false" className="visible" />
      )}
    </div>
  );
}
