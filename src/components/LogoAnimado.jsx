import { useEffect, useRef, useState } from "react";
import { useApp } from "../AppContext.jsx";

/* Logo que se dibuja solo: Perú, corazón, comunero y sapo se trazan a la vez, se rellenan casi enseguida
   (2 s) y al final pasa un destello de izquierda a derecha; luego el logo se queda quieto.
   - Portada: sapo amarillo con el tema claro y sapo verde con el de noche.
   - Dentro de la app instalada: sapo blanco.
   - Es un vídeo WebM con transparencia (≈500 KB) que se reproduce una sola vez. Safari (Mac y todos los
     navegadores del iPhone/iPad) no enseña esa transparencia: ahí va una imagen WebP animada.
   - Si no puede arrancar o se pide «menos movimiento», se ve el logo terminado. Tocarlo lo vuelve a dibujar.
   - Pruebas: ?logo=verde|amarillo|blanco fuerza un color; ?logo=fijo enseña el logo de antes;
     ?app=1 enseña el logo de la app (blanco) aunque no sea la app instalada. */
const VARIANTES = ["verde", "amarillo", "blanco"];
const V = "?v=5";

function param(n) {
  try { return new URLSearchParams(window.location.search).get(n); } catch { return null; }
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

const altDe = (en) => en
  ? "Hampatu Ayllu logo: a heart with the map of Peru, holding a villager and a harlequin toad back to back"
  : "Logo de Hampatu Ayllu: un corazón con el mapa de Perú, y dentro un comunero y un sapo arlequín espalda con espalda";

/* El reproductor: dibuja el logo del color dado una vez y avisa al terminar (onFin) */
export function LogoQueSeDibuja({ color, className = "", onFin, alt }) {
  const [anima] = useState(comoAnimar); /* se decide en el primer pintado: así el vídeo empieza a cargar enseguida */
  const [fin, setFin] = useState(false);
  const [vuelta, setVuelta] = useState(0);
  const vid = useRef(null);
  const base = "/img/logo-animado/logo-" + color;
  const terminar = () => { setFin(true); onFin && onFin(); };

  useEffect(() => { if (!anima) onFin && onFin(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (anima !== "video" || fin || !vid.current) return;
    const p = vid.current.play();
    if (p && p.catch) p.catch(terminar); /* ahorro de batería, etc.: logo quieto */
  }, [anima, fin, vuelta]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (anima !== "imagen") return undefined;
    const t = setTimeout(terminar, 3300); /* lo que dura la imagen animada */
    return () => clearTimeout(t);
  }, [anima, vuelta]); // eslint-disable-line react-hooks/exhaustive-deps
  const otraVez = () => { if (!anima) return; setFin(false); setVuelta((n) => n + 1); };

  const quieto = anima === false || (anima === "video" && fin);
  return (
    <div className={"logo-anim " + className} onClick={otraVez}>
      <img src={base + "-fin.webp" + V} width="600" height="638" alt={alt} draggable="false" className={quieto ? "visible" : ""} />
      {anima === "video" && !fin && (
        <video key={vuelta} ref={vid} src={base + ".webm" + V} muted autoPlay playsInline preload="auto" aria-hidden="true"
          disablePictureInPicture onEnded={terminar} onError={terminar} />
      )}
      {anima === "imagen" && (
        <img key={vuelta} src={base + ".webp" + V + "&r=" + vuelta} width="480" height="510" alt="" aria-hidden="true" draggable="false" className="visible" />
      )}
    </div>
  );
}

/* Logo de la portada: en la app instalada, blanco; en la web, amarillo de día y verde de noche
   (si se cambia el tema, se vuelve a dibujar en el otro color) */
export default function LogoAnimado() {
  const { en, oscuro, esApp } = useApp();
  const alt = altDe(en);
  const p = param("logo");
  if (p === "fijo") return (
    <>
      <img className="manta-logo logo-tema logo-claro" src="/img/logo-claro.svg?v=12" width="789" height="843" alt={alt} />
      <img className="manta-logo logo-tema logo-noche" src="/img/logo-noche.svg?v=12" width="789" height="843" alt={alt} />
    </>
  );
  const color = VARIANTES.includes(p) ? p : esApp || param("app") === "1" ? "blanco" : oscuro ? "verde" : "amarillo";
  return <LogoQueSeDibuja key={color} color={color} className="manta-logo" alt={alt} />;
}
