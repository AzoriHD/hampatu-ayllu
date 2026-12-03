import { Fragment, memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useApp } from "../AppContext.jsx";
import { SIMB } from "../data/constants.js";
import "./historia.css";

/*
 * «El sapo que volvió» (#historia): la historia de Atelopus peruensis contada al bajar por la página.
 * Va entre la portada y «Quiénes somos», solo en esa sección (App.jsx).
 *
 * Un escenario fijo (un paisaje andino dibujado aquí mismo en SVG, sin imágenes) cambia de luz según el
 * capítulo, y los textos pasan por encima. Al bajar: los sapos de los años 90 desaparecen uno a uno, los años
 * corren, cae el sello de la Lista Roja, aparece el sapo de 2026, el mapa, la linterna para buscarlo y los
 * 50 que quedan. Al final amanece.
 *
 * En pantalla ancha los textos van a la izquierda y lo que se ve, a la derecha. En el móvil la tarjeta del
 * capítulo va arriba y lo demás debajo, sin taparse: cada capítulo empieza cuando su tarjeta llega arriba.
 * Va en su propio archivo (App.jsx la carga aparte) para no engordar la carga del resto de la web.
 *
 * Los datos son los de «La especie» (Species.jsx), con las mismas fuentes. Nunca se da el sitio exacto:
 * el mapa marca solo la región, con un halo grande.
 */

/* ---------- Capítulos ---------- */
/* luz: noche, dia, ocaso, madrugada, lampara (la búsqueda) y alba. anos: años que corren mientras se baja */
const CAPS = [
  { id: "inicio", luz: "noche", alto: 100 },
  { id: "1985", luz: "dia", alto: 115, anos: [1985, 1985] },
  { id: "90", luz: "dia", alto: 115, anos: [1990, 1998] },
  { id: "1999", luz: "ocaso", alto: 165, anos: [1999, 2000] },
  { id: "silencio", luz: "noche", alto: 165, anos: [2001, 2023] },
  { id: "2024", luz: "madrugada", alto: 115, anos: [2024, 2024] },
  { id: "2026", luz: "madrugada", alto: 115, anos: [2026, 2026] },
  { id: "mapa", luz: "madrugada", alto: 115 },
  { id: "busca", luz: "lampara", alto: 175 },
  { id: "cincuenta", luz: "noche", alto: 150 },
  { id: "final", luz: "alba", alto: 105 },
];
const I = Object.fromEntries(CAPS.map((c, i) => [c.id, i]));

/* Textos de cada capítulo: [antetítulo, título, texto] */
const TXT = {
  "1985": {
    es: ["1985", "Un sapo con nombre propio", <>Gray y Cannatella describieron <i>Atelopus peruensis</i> a partir de un ejemplar recogido en 1979 a 3.200 metros, en las alturas de Cajamarca. Solo existe en el Perú.</>],
    en: ["1985", "A toad gets its name", <>Gray and Cannatella described <i>Atelopus peruensis</i> from a specimen collected in 1979 at 3,200 metres, in the highlands of Cajamarca. It lives nowhere but Peru.</>],
  },
  "90": {
    es: ["Años 90", "Era común", "Se le veía en las quebradas y los pajonales de la jalca de Cajamarca, activo de día y caminando más que saltando."],
    en: ["The 1990s", "It was common", "People saw it by the streams and in the high grasslands of Cajamarca, out by day and walking more than hopping."],
  },
  "1999": {
    es: ["1999 – 2000", "Y de pronto, desapareció", "En muy poco tiempo dejó de verse. El hongo quitridio, que ataca la piel de los anfibios, ha hecho desaparecer a muchas especies de sapos arlequín."],
    en: ["1999 – 2000", "Then, suddenly, it vanished", "Within a very short time it was gone. The chytrid fungus, which attacks amphibian skin, has wiped out many harlequin toad species."],
  },
  silencio: {
    es: ["2001 – 2023", "Años de silencio", "Lo buscaron y no lo encontraron. En 2018, la Lista Roja de la UICN lo clasificó En Peligro Crítico, posiblemente extinto."],
    en: ["2001 – 2023", "Years of silence", "People searched and did not find it. In 2018 the IUCN Red List classed it as Critically Endangered, possibly extinct."],
  },
  "2024": {
    es: ["Noviembre de 2024", "Una señal junto al canal", "En Áncash, junto a un canal de riego y entre chacras, a unos 2.900 metros, apareció un sapo arlequín peruano."],
    en: ["November 2024", "A sign by the canal", "In Áncash, beside an irrigation canal among small farm plots, at about 2,900 metres, a Peruvian harlequin toad turned up."],
  },
  "2026": {
    es: ["Enero de 2026", "Y otro más", "Un segundo individuo confirmó la noticia: es el primer registro confirmado en la región en más de 12 años (Vilca-Alzamora y otros, Salamandra, 2026)."],
    en: ["January 2026", "And another", "A second individual confirmed the news: the first confirmed record in the region in more than 12 years (Vilca-Alzamora et al., Salamandra, 2026)."],
  },
  mapa: {
    es: ["A 220 kilómetros", "Lejos de donde se describió", "Apareció a unos 220 km al sureste del lugar donde se describió la especie, en Cajamarca. Puede haber más poblaciones que nadie ha encontrado todavía."],
    en: ["220 kilometres away", "Far from where it was described", "It turned up about 220 km south-east of the place in Cajamarca where the species was described. There may be more populations that nobody has found yet."],
  },
  cincuenta: {
    es: ["Hoy", "Menos de 50", "Es lo que calcula la Lista Roja: menos de 50 adultos en libertad. Caben todos en esta pantalla."],
    en: ["Today", "Fewer than 50", "That is the Red List estimate: fewer than 50 adults in the wild. They would all fit on this screen."],
  },
};

/* ---------- Paisaje (se calcula una vez) ---------- */
function azar(semilla) {
  let s = semilla >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
const r1 = (n) => Math.round(n * 10) / 10;
const linea = (pts) => pts.map(([x, y], i) => (i ? "L" : "M") + r1(x) + " " + r1(y)).join("");
const cerrar = (pts) => linea(pts) + "L1660 1010L-60 1010Z";

/* Cresta de montaña: puntos de control y desplazamiento del punto medio, para que parezca natural */
function cresta(semilla, ctrl, rugo, niveles) {
  const r = azar(semilla);
  let p = ctrl, d = rugo;
  for (let n = 0; n < niveles; n++) {
    const q = [p[0]];
    for (let i = 1; i < p.length; i++) {
      const [ax, ay] = p[i - 1], [bx, by] = p[i];
      q.push([(ax + bx) / 2 + (r() - 0.5) * (bx - ax) * 0.2, (ay + by) / 2 + (r() - 0.5) * d], [bx, by]);
    }
    p = q; d *= 0.52;
  }
  return p;
}

/* Cordillera nevada (con dos cumbres gemelas), cerros del medio, lomas cercanas y suelo */
const LEJOS = cerrar(cresta(7, [[-60, 520], [60, 455], [170, 500], [280, 395], [370, 455], [470, 420], [560, 470], [640, 355], [720, 430], [800, 468], [880, 405], [960, 330], [1010, 262], [1045, 300], [1085, 250], [1150, 345], [1230, 420], [1300, 375], [1390, 445], [1480, 395], [1560, 450], [1660, 430]], 34, 4));
const NIEVE = (() => {
  const r = azar(21), pts = [];
  for (let x = -60; x <= 1660; x += 22) {
    const macizo = Math.max(0, 1 - Math.abs(x - 1050) / 190);
    pts.push([x, 430 + macizo * 50 + (r() - 0.5) * (22 + macizo * 34)]);
  }
  return "M-60 -20L1660 -20" + pts.reverse().map(([x, y]) => "L" + r1(x) + " " + r1(y)).join("") + "Z";
})();
const MEDIO = cerrar(cresta(11, [[-60, 600], [110, 560], [260, 590], [400, 545], [540, 585], [660, 560], [760, 612], [840, 630], [930, 600], [1060, 555], [1200, 590], [1330, 545], [1460, 585], [1560, 560], [1660, 590]], 22, 4));
const CERCA = cerrar(cresta(5, [[-60, 700], [120, 665], [300, 690], [470, 668], [630, 692], [735, 712], [790, 722], [850, 720], [920, 700], [1080, 672], [1250, 690], [1420, 665], [1560, 690], [1660, 675]], 14, 4));
const SUELO = cerrar(cresta(3, [[-60, 792], [200, 776], [420, 790], [640, 777], [860, 786], [1080, 772], [1300, 788], [1500, 776], [1660, 790]], 8, 3));

/* Curva suave que pasa cerca de los puntos (orillas de la quebrada) */
const suave = (pts, ini = "M") => {
  let d = ini + r1(pts[0][0]) + " " + r1(pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i], [nx, ny] = pts[i + 1];
    d += "Q" + r1(x) + " " + r1(y) + " " + r1((x + nx) / 2) + " " + r1((y + ny) / 2);
  }
  const [lx, ly] = pts[pts.length - 1];
  return d + "L" + r1(lx) + " " + r1(ly);
};
const banda = (a, b) => suave(a) + suave(b.slice().reverse(), "L") + "Z";

/* La quebrada: baja serpenteando de entre las lomas y se ensancha hacia delante, con orillas irregulares,
   un borde de tierra mojada y el reflejo del cielo pegado a una orilla */
const N_RIO = 64;
const RIO = (() => {
  const r = azar(9), izq = [], der = [], izq2 = [], der2 = [], ri = [], rd = [], centro = [];
  let a = 0, b = 0;
  for (let i = 0; i <= N_RIO; i++) {
    const t = i / N_RIO, y = 712 + t * 304;
    const x = 802 - 56 * t + 182 * Math.sin(t * Math.PI * 2.45 - 0.2) * Math.pow(t, 0.85);
    const w = 3 + 318 * Math.pow(t, 2.05) * (1 + 0.14 * Math.sin(t * 21 + 1));
    a = a * 0.55 + (r() - 0.5) * 0.5; b = b * 0.55 + (r() - 0.5) * 0.5;
    const L = x - w / 2 + a * w * 0.13, R = x + w / 2 + b * w * 0.13, m = 1 + 9 * t * t, an = R - L;
    izq.push([L, y]); der.push([R, y]); izq2.push([L - m, y]); der2.push([R + m * 0.8, y]);
    ri.push([L + an * 0.14, y]); rd.push([L + an * (0.14 + 0.2 * Math.min(1, t * 1.6)), y]);
    centro.push([(L + R) / 2, y, an]);
  }
  return { agua: banda(izq, der), orilla: banda(izq2, der2), reflejo: banda(ri.slice(12), rd.slice(12)), centro };
})();
const enRio = (y) => RIO.centro[Math.max(0, Math.min(N_RIO, Math.round(((y - 712) / 304) * N_RIO)))];

/* Ondas: medias lunas cortas y horizontales que brillan a destiempo (tres grupos), más grandes cuanto más cerca */
const ONDAS = (() => {
  const r = azar(19), g = ["", "", ""];
  for (let k = 0; k < 60; k++) {
    const [cx, y, w] = RIO.centro[Math.round((0.16 + 0.84 * Math.pow(r(), 0.6)) * N_RIO)];
    const u = (r() - 0.5) * 0.7, x = cx + u * w;
    const L = Math.min(w * (0.07 + r() * 0.17), (0.5 - Math.abs(u)) * w * 1.6);
    if (L < 3) continue;
    const h = 1.2 + L * 0.12;
    g[k % 3] += "M" + r1(x - L / 2) + " " + r1(y) + "q" + r1(L / 2) + " " + r1(-h) + " " + r1(L) + " 0q" + r1(-L / 2) + " " + r1(-h * 0.35) + " " + r1(-L) + " 0Z";
  }
  return g;
})();

/* Piedras dentro del agua, con un poco de espuma por encima */
const PIEDRAS_AGUA = (() => {
  const r = azar(27);
  let p = "", e = "";
  for (const [t, u] of [[0.46, 0.2], [0.6, -0.22], [0.72, 0.27], [0.83, -0.14], [0.93, 0.3], [0.98, -0.3]]) {
    const [cx, y, w] = RIO.centro[Math.round(t * N_RIO)], x = cx + u * w, rx = 3 + t * t * 20 * (0.8 + r() * 0.5), ry = rx * 0.55;
    p += "M" + r1(x - rx) + " " + r1(y) + "a" + r1(rx) + " " + r1(ry) + " 0 0 1 " + r1(rx * 2) + " 0a" + r1(rx) + " " + r1(ry * 0.45) + " 0 0 1 " + r1(-rx * 2) + " 0Z";
    e += "M" + r1(x - rx * 1.6) + " " + r1(y - ry * 0.05) + "q" + r1(rx * 1.6) + " " + r1(-ry * 1.7) + " " + r1(rx * 3.2) + " 0";
  }
  return { p, e };
})();

/* Piedras en las orillas: medias cúpulas apoyadas en el suelo */
const PIEDRAS = (() => {
  const r = azar(33);
  const sitios = [[0.42, -1], [0.52, 1], [0.66, -1], [0.74, 1], [0.84, -1], [0.92, 1], [0.6, 1.7], [0.8, -1.8], [0.97, -1.4], [0.9, 2.1], [0.7, -2.6], [0.95, 2.6]];
  return sitios.map(([t, lado]) => {
    const [x, y, w] = RIO.centro[Math.round(t * N_RIO)];
    const cx = x + lado * (w / 2 + 8 + r() * 18), cy = y + 3;
    const rad = 5 + t * t * 34 * (0.7 + r() * 0.6);
    const pts = [];
    for (let k = 0; k <= 8; k++) {
      const a = Math.PI + (k / 8) * Math.PI, rr = rad * (0.78 + r() * 0.32);
      pts.push([cx + Math.cos(a) * rr * 1.3, cy + Math.sin(a) * rr * 0.82]);
    }
    return linea(pts) + "Z";
  }).join("");
})();

/* Matas de ichu: hojas finas en abanico, más grandes cuanto más cerca */
function matas(semilla, n, y0, y1) {
  const r = azar(semilla);
  let d = "";
  for (let i = 0; i < n; i++) {
    const y = y0 + r() * (y1 - y0);
    let x = -40 + r() * 1680;
    const c = enRio(y);
    if (y > 714 && Math.abs(x - c[0]) < c[2] / 2 + 14) x += (x < c[0] ? -1 : 1) * (c[2] / 2 + 26);
    const k = 0.35 + (y - 700) / 280, hojas = 7 + Math.floor(r() * 5);
    for (let j = 0; j < hojas; j++) {
      const a = (-0.5 + j / (hojas - 1)) * 1.7 + (r() - 0.5) * 0.3, L = (34 + r() * 32) * k;
      d += "M" + r1(x + (r() - 0.5) * 7 * k) + " " + r1(y) + "Q" + r1(x + Math.sin(a) * L * 0.25) + " " + r1(y - L * 0.72) + " " + r1(x + Math.sin(a) * L) + " " + r1(y - Math.cos(a) * L);
    }
  }
  return d;
}
const MATAS_ATRAS = matas(41, 46, 736, 860);
const MATAS_DELANTE = matas(42, 22, 885, 1000);

/* Estrellas en tres grupos que titilan a destiempo */
const ESTRELLAS = (() => {
  const r = azar(77), g = ["", "", ""];
  for (let i = 0; i < 120; i++) {
    const x = r() * 1600, y = r() * 540 * (0.25 + 0.75 * r()), rad = r() < 0.07 ? 2.3 : 0.6 + r() * 1.1;
    g[i % 3] += "M" + r1(x - rad) + " " + r1(y) + "a" + rad + " " + rad + " 0 1 0 " + r1(rad * 2) + " 0a" + rad + " " + rad + " 0 1 0 " + r1(-rad * 2) + " 0";
  }
  return g;
})();

const CIELOS = {
  noche: ["#02040b", "#0a1330", "#1c2b52"],
  dia: ["#3d8ed0", "#8fc6ea", "#f2efd2"],
  ocaso: ["#1c1330", "#6e2c3c", "#ec7b3b"],
  madrugada: ["#040817", "#14234d", "#5b4f78"],
  alba: ["#1b2552", "#8c4f6b", "#f7b656"],
};

/* El paisaje no cambia nunca: solo sus colores (por CSS, según la luz) */
const Paisaje = memo(function Paisaje({ anoRef }) {
  return (
    <svg className="hs-paisaje" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <defs>
        {Object.entries(CIELOS).map(([k, [a, b, c]]) => (
          <linearGradient key={k} id={"hs-cielo-" + k} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={a} /><stop offset=".55" stopColor={b} /><stop offset="1" stopColor={c} />
          </linearGradient>
        ))}
        <radialGradient id="hs-g-luna"><stop offset="0" stopColor="#f6f1df" stopOpacity=".42" /><stop offset="1" stopColor="#f6f1df" stopOpacity="0" /></radialGradient>
        <radialGradient id="hs-g-sol"><stop offset="0" stopColor="#ffe7b0" stopOpacity=".75" /><stop offset=".35" stopColor="#ffc46a" stopOpacity=".32" /><stop offset="1" stopColor="#ffb04a" stopOpacity="0" /></radialGradient>
        <radialGradient id="hs-g-bruma"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <linearGradient id="hs-g-arriba" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".16" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <clipPath id="hs-nieve"><path d={NIEVE} /></clipPath>
      </defs>

      {Object.keys(CIELOS).map((k) => <rect key={k} className={"hs-cielo hs-cielo-" + k} x="-60" y="-20" width="1720" height="1040" fill={`url(#hs-cielo-${k})`} />)}
      <g className="hs-estrellas">{ESTRELLAS.map((d, i) => <path key={i} className={"hs-titila hs-titila-" + i} d={d} />)}</g>
      <g className="hs-luna"><circle cx="1250" cy="170" r="130" fill="url(#hs-g-luna)" /><circle cx="1250" cy="170" r="30" className="hs-luna-disco" /></g>
      <g className="hs-sol"><circle r="300" fill="url(#hs-g-sol)" /><circle r="58" className="hs-sol-disco" /></g>

      <path className="hs-c-lejos" d={LEJOS} />
      <path className="hs-c-nieve" d={LEJOS} clipPath="url(#hs-nieve)" />
      <path d={LEJOS} fill="url(#hs-g-arriba)" />
      {/* El año, enorme, delante de la cordillera y detrás de los cerros */}
      <text className="hs-ano" x="1040" y="600" textAnchor="middle" ref={anoRef} />
      <ellipse className="hs-bruma hs-bruma-1" cx="560" cy="560" rx="560" ry="46" fill="url(#hs-g-bruma)" />
      <path className="hs-c-medio" d={MEDIO} />
      <path d={MEDIO} fill="url(#hs-g-arriba)" opacity=".7" />
      <ellipse className="hs-bruma hs-bruma-2" cx="1100" cy="650" rx="620" ry="42" fill="url(#hs-g-bruma)" />
      <path className="hs-c-cerca" d={CERCA} />
      <path className="hs-c-suelo" d={SUELO} />
      <path className="hs-matas hs-matas-atras" d={MATAS_ATRAS} />
      <path className="hs-c-orilla" d={RIO.orilla} />
      <path className="hs-c-agua" d={RIO.agua} />
      <path className="hs-reflejo" d={RIO.reflejo} />
      <g className="hs-ondas">{ONDAS.map((d, i) => <path key={i} className={"hs-onda-" + i} d={d} />)}</g>
      <path className="hs-espuma" d={PIEDRAS_AGUA.e} />
      <path className="hs-c-piedra" d={PIEDRAS + PIEDRAS_AGUA.p} />
      <path className="hs-matas hs-matas-delante" d={MATAS_DELANTE} />
      <ellipse className="hs-bruma hs-bruma-3" cx="700" cy="760" rx="760" ry="38" fill="url(#hs-g-bruma)" />
    </svg>
  );
});

/* ---------- Sapos de los años 90: [izquierda %, abajo %, ancho px, color, anda, segundos de paseo, recorrido vw, orden en que desaparecen] ---------- */
const SAPOS = [
  [6, 12, 74, "verde", true, 34, 16, 4],
  [24, 4, 104, "verde", false, 0, 0, 7],
  [33, 17, 58, "amarillo", true, 40, 12, 1],
  [47, 9, 84, "verde", true, 30, 14, 9],
  [58, 19, 52, "verde", false, 0, 0, 2],
  [64, 3, 96, "amarillo", false, 0, 0, 5],
  [72, 14, 66, "verde", true, 38, 13, 0],
  [84, 7, 80, "verde", false, 0, 0, 8],
  [12, 21, 48, "amarillo", false, 0, 0, 3],
  [90, 18, 56, "verde", true, 28, 7, 6],
];

/* ---------- Mapa: contorno del Perú (Natural Earth, dominio público) ---------- */
const PERU = "M689 266 688 270 683 272 679 269 673 270 663 261 639 262 629 273 614 275 597 280 577 282 547 299 540 306 527 316 516 319 510 350 495 378 501 393 501 400 499 404 495 406 490 407 479 413 464 426 461 437 466 451 465 452 452 455 452 462 450 465 461 476 466 479 466 485 463 486 463 488 471 496 473 503 476 510 476 513 488 521 488 526 491 531 497 535 511 552 511 559 497 577 520 577 546 583 549 585 553 593 553 598 558 603 557 612 592 612 613 610 621 603 629 598 634 592 649 581 655 578 652 585 651 589 653 594 649 601 649 673 655 669 663 676 670 676 689 668 712 669 764 762 760 768 760 773 754 777 747 785 747 822 741 833 745 839 747 851 752 858 754 862 753 864 746 868 745 875 732 888 729 897 725 900 724 910 736 926 728 936 721 950 733 981 738 985 743 985 751 988 755 992 745 998 744 1001 745 1011 734 1018 720 1037 716 1038 709 1044 708 1047 709 1050 715 1055 716 1062 705 1071 698 1072 695 1074 698 1086 698 1091 696 1098 691 1104 676 1111 662 1113 638 1095 631 1088 608 1073 604 1057 602 1054 596 1050 582 1044 570 1036 562 1032 547 1018 541 1015 521 1009 485 990 466 984 441 967 428 962 417 954 384 937 379 931 374 923 367 918 359 906 347 899 335 890 321 866 314 860 314 849 309 844 316 840 321 823 318 814 302 791 299 781 287 764 282 753 270 742 268 738 263 736 263 727 259 712 254 704 235 689 233 673 229 662 202 617 187 574 174 550 168 536 168 529 158 516 153 505 131 482 119 457 117 450 109 436 88 411 47 389 27 375 25 369 26 365 30 361 36 364 40 362 42 358 43 350 39 340 26 322 29 314 16 292 19 271 22 266 42 245 48 236 56 230 65 222 75 215 79 217 82 229 81 236 84 245 77 252 69 251 66 253 65 256 66 262 68 264 74 265 66 276 66 278 72 280 77 277 83 271 87 270 107 281 116 279 123 284 124 292 134 308 149 311 152 310 155 304 159 304 159 295 172 286 175 279 173 275 173 272 180 251 183 249 185 243 188 239 193 216 196 216 200 221 204 220 202 215 202 213 217 195 221 191 291 166 326 140 357 104 367 67 370 70 376 69 374 54 375 47 375 45 365 37 362 27 353 21 354 19 362 21 371 21 377 14 380 14 383 15 394 23 402 24 405 30 413 34 422 43 425 47 430 61 430 63 435 70 447 74 458 84 466 85 470 87 475 96 478 99 480 104 478 110 480 114 488 119 496 119 497 122 502 137 499 144 500 149 510 152 512 156 520 156 531 153 545 158 555 156 560 155 565 151 569 152 580 142 583 141 594 145 604 152 616 151 621 147 629 144 632 145 645 152 648 156 653 157 669 165 672 168 681 172 683 174 682 177 643 239 655 244 667 241 673 245 677 255 686 262 689 266Z";

function Mapa({ en, movil }) {
  /* Halos de región (no son puntos exactos): Cajamarca, donde se describió, y Áncash, donde ha vuelto.
     En el móvil se ve más de cerca (el norte y el centro) y los nombres van dentro del país, para que se lean */
  const k = movil ? "m" : "d";
  const t = {
    caj: en ? "described, 1985" : "se describe, 1985",
    anc: en ? "found, 2024 and 2026" : "reaparece, 2024 y 2026",
  };
  return (
    <svg className={"hs-mapa-svg hs-mapa-" + k} viewBox={movil ? "-40 150 840 760" : "-300 -10 1100 1140"} aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={"hs-g-caj-" + k}><stop offset="0" stopColor="#a9d68f" stopOpacity=".95" /><stop offset=".4" stopColor="#a9d68f" stopOpacity=".35" /><stop offset="1" stopColor="#a9d68f" stopOpacity="0" /></radialGradient>
        <radialGradient id={"hs-g-anc-" + k}><stop offset="0" stopColor="#ffc24d" stopOpacity="1" /><stop offset=".4" stopColor="#ffb02e" stopOpacity=".42" /><stop offset="1" stopColor="#ffb02e" stopOpacity="0" /></radialGradient>
      </defs>
      <text className="hs-mapa-mar" x={movil ? 112 : -120} y={movil ? 790 : 900} textAnchor="middle">{en ? "Pacific Ocean" : "Océano Pacífico"}</text>
      <path className="hs-mapa-peru" d={PERU} pathLength="1" />
      <text className="hs-mapa-pais" x={movil ? 530 : 470} y={movil ? 850 : 640} textAnchor="middle">{en ? "PERU" : "PERÚ"}</text>
      <g className="hs-mapa-lima"><circle cx="271" cy="735" r="7" /><text x="290" y="747">Lima</text></g>
      <circle className="hs-mapa-halo hs-mapa-caj" cx="200" cy="432" r="74" fill={`url(#hs-g-caj-${k})`} />
      <circle className="hs-mapa-halo hs-mapa-anc" cx="246" cy="560" r="80" fill={`url(#hs-g-anc-${k})`} />
      <path className="hs-mapa-arco" d="M212 446Q330 470 258 548" pathLength="1" />
      <text className="hs-mapa-km" x={movil ? 150 : 318} y={movil ? 514 : 500} textAnchor={movil ? "end" : "start"}>≈ 220 km</text>
      {movil ? (
        <>
          <g className="hs-mapa-et hs-mapa-et-caj">
            <path d="M238 404H358" />
            <text x="370" y="420">Cajamarca</text>
            <text className="hs-mapa-ano" x="370" y="458">{t.caj}</text>
          </g>
          <g className="hs-mapa-et hs-mapa-et-anc">
            <path d="M284 584H358" />
            <text x="370" y="600">Áncash</text>
            <text className="hs-mapa-ano" x="370" y="638">{t.anc}</text>
          </g>
        </>
      ) : (
        <>
          <g className="hs-mapa-et hs-mapa-et-caj">
            <path d="M150 418H40" />
            <text x="30" y="414" textAnchor="end">Cajamarca</text>
            <text className="hs-mapa-ano" x="30" y="456" textAnchor="end">{t.caj}</text>
          </g>
          <g className="hs-mapa-et hs-mapa-et-anc">
            <path d="M186 580H90" />
            <text x="80" y="576" textAnchor="end">Áncash</text>
            <text className="hs-mapa-ano" x="80" y="618" textAnchor="end">{t.anc}</text>
          </g>
        </>
      )}
    </svg>
  );
}

/* Dibujo del sapo de la sección «Comunidades», para la cuenta de los 50 */
const ICONO_SAPO = SIMB.sapo[2];

/* Sitio del sapo escondido, en coordenadas del paisaje: en una orilla de la quebrada, dentro de la franja
   que se ve siempre (en el móvil solo se ve el centro del dibujo; en pantalla ancha, la tarjeta tapa la izquierda) */
function escondite() {
  const y = 805 + Math.random() * 135, [cx, , w] = enRio(y), lejos = w / 2 + 38 + Math.random() * 70;
  let x = cx + (Math.random() < 0.5 ? -1 : 1) * lejos;
  if (x < 690 || x > 1020) x = cx + (x < cx ? 1 : -1) * lejos;
  x = Math.max(690, Math.min(1020, x));
  return { x: Math.round(x), y: Math.round(y), w: Math.round(48 + (y - 780) * 0.2) };
}

const IC_FLECHA_ABAJO = '<path d="M12 4v15M6 13l6 6 6-6"/>';
const IC_CORAZON = '<path d="M12 20.3s-7.8-4.6-7.8-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.8 2.5c0 5.6-7.8 10.2-7.8 10.2z"/>';
const IC_OJO = '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>';
function Ico({ d }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: d }} />;
}

const quieto = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/* ---------- La historia ---------- */
export default function Historia() {
  const { en, abrirVisto, canPost, pedirCuenta } = useApp();
  const L = (o) => (en ? o.en : o.es);
  const raiz = useRef(null), escena = useRef(null), barra = useRef(null), anoSvg = useRef(null), anoVivo = useRef(null);
  const pasos = useRef([]), sapos = useRef([]), unos = useRef([]), cuenta = useRef(null);
  const oscuro = useRef(null), oculto = useRef(null), ojo = useRef(null);
  const lamp = useRef({ x: 0, y: 0, tx: 0, ty: 0, tocado: false, t0: 0, puesto: false });
  const [cap, setCap] = useState(0);
  const [hallado, setHallado] = useState(null); /* {seg} al encontrarlo, {visto: true} si se pidió verlo */
  const [tactil, setTactil] = useState(false);
  const [sitio] = useState(escondite);
  const c = CAPS[cap];
  const luz = c.id === "busca" && hallado ? "madrugada" : c.luz;

  /* Al bajar: qué capítulo se ve y cuánto se ha avanzado en él. Lo que cambia en cada fotograma
     (años, sapos que se van, la cuenta de los 50, la barra) se toca directamente, sin repintar React. */
  useEffect(() => {
    const el = raiz.current, esc = escena.current;
    if (!el || !esc) return undefined;
    let raf = 0, visible = false, capActual = -1, anoActual = null, idosActual = -1, nActual = -1, selloActual = null;
    const orden = SAPOS.map((s, i) => [s[7], i]).sort((a, b) => a[0] - b[0]).map(([, i]) => i);
    const estrecho = window.matchMedia("(max-width: 819px)");
    const tick = () => {
      raf = 0;
      /* En pantalla ancha, un capítulo empieza cuando su texto pasa del 62% de la pantalla. En el móvil, cuando
         su tarjeta llega arriba, para que nunca tape lo que se ve debajo (el final, que no tiene tarjeta, como en ancha) */
      const vh = window.innerHeight, ps = pasos.current, arriba = esc.getBoundingClientRect().top + 11;
      const raya = (k) => (estrecho.matches && k !== I.final ? arriba : vh * 0.62);
      let i = 0;
      for (let k = 0; k < ps.length; k++) if (ps[k] && ps[k].getBoundingClientRect().top <= raya(k)) i = k;
      const r = ps[i].getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (raya(i) - r.top) / r.height));
      const rr = el.getBoundingClientRect(), alto = esc.clientHeight;
      const total = Math.min(1, Math.max(0, -rr.top / Math.max(1, rr.height - alto)));
      if (barra.current) barra.current.style.transform = "scaleX(" + total.toFixed(4) + ")";
      if (i !== capActual) { capActual = i; setCap(i); }
      const cc = CAPS[i];
      /* El año corre mientras se baja (algo más rápido que el capítulo, para que llegue al final con el texto aún a la vista) */
      const ano = cc.anos ? String(Math.round(cc.anos[0] + (cc.anos[1] - cc.anos[0]) * Math.min(1, p * 1.35))) : "";
      if (ano !== anoActual) {
        anoActual = ano;
        if (anoSvg.current) anoSvg.current.textContent = ano;
        if (anoVivo.current && cc.id === "silencio") anoVivo.current.textContent = ano;
      }
      /* El sello de la Lista Roja cae cuando los años llegan a 2018 */
      const sello = i > I.silencio || (i === I.silencio && Number(ano) >= 2018);
      /* (Atributos y no clases: React rehace la clase de la escena y se las llevaría) */
      if (sello !== selloActual) { selloActual = sello; esc.toggleAttribute("data-sellado", sello); }
      /* Sapos que se van, uno a uno, mientras se baja por 1999-2000 */
      const idos = i < I["1999"] ? 0 : i > I["1999"] ? SAPOS.length : Math.min(SAPOS.length, Math.floor(Math.min(1, p * 1.45) * (SAPOS.length + 0.99)));
      if (idos !== idosActual) {
        idosActual = idos;
        orden.forEach((k, j) => sapos.current[k]?.classList.toggle("ido", j < idos));
      }
      /* Los 50 que quedan se encienden uno a uno */
      const n = i < I.cincuenta ? 0 : i > I.cincuenta ? 50 : Math.min(50, Math.round(Math.min(1, p * 1.8) * 50));
      if (n !== nActual) {
        nActual = n;
        unos.current.forEach((u, j) => u?.classList.toggle("vivo", j < n));
        if (cuenta.current) cuenta.current.textContent = n >= 50 ? "< 50" : String(n);
      }
    };
    const pedir = () => { if (visible && !raf) raf = requestAnimationFrame(tick); };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      el.classList.toggle("hs-visible", visible);
      if (visible) pedir();
    }, { rootMargin: "120px 0px" });
    io.observe(el);
    window.addEventListener("scroll", pedir, { passive: true });
    window.addEventListener("resize", pedir);
    return () => { io.disconnect(); cancelAnimationFrame(raf); window.removeEventListener("scroll", pedir); window.removeEventListener("resize", pedir); };
  }, []);

  /* En el móvil la tarjeta del capítulo va arriba: lo que se ve en cada capítulo se coloca debajo de ella */
  useLayoutEffect(() => {
    const esc = escena.current, carta = pasos.current[cap]?.querySelector(".hs-carta");
    if (!esc) return undefined;
    const medir = () => esc.style.setProperty("--carta-h", (carta ? carta.offsetHeight : 0) + "px");
    medir();
    window.addEventListener("resize", medir);
    return () => window.removeEventListener("resize", medir);
  }, [cap, en, hallado]);

  /* Entrar con #historia: baja hasta aquí */
  useEffect(() => {
    if (window.location.hash === "#historia") requestAnimationFrame(() => raiz.current?.scrollIntoView({ block: "start" }));
  }, []);

  /* La búsqueda con linterna: la luz sigue al ratón, o va adonde se toca, hasta dar con el sapo */
  useEffect(() => {
    if (cap !== I.busca || hallado) return undefined;
    const esc = escena.current, L0 = lamp.current;
    if (!esc || !oscuro.current || !oculto.current) return undefined;
    let raf = 0, cerca = 0, ultimo = performance.now();
    if (!L0.t0) L0.t0 = performance.now();
    const ancho = () => window.matchMedia("(min-width: 820px)").matches;
    const medidas = () => {
      const b = esc.getBoundingClientRect(), s = oculto.current.getBoundingClientRect();
      return { b, sx: s.left - b.left + s.width / 2, sy: s.top - b.top + s.height / 2 };
    };
    let m = medidas();
    /* Sin tocar nada, la luz recorre sola la quebrada (en coordenadas del dibujo), para que se entienda el juego.
       En pantalla ancha no se mete debajo de la tarjeta */
    const ronda = (seg) => {
      const w = m.b.width, h = m.b.height, s = Math.max(w / 1600, h / 1000), ox = (w - 1600 * s) / 2, oy = h - 1000 * s;
      const vy = 850 + 85 * Math.sin(seg * 0.7 + 1), vx = enRio(vy)[0] + 40 + 170 * Math.sin(seg * 0.45);
      const tope = ancho() ? Math.min(Math.max(16, w * 0.05), 80) + Math.min(470, w * 0.38) + 70 : 24;
      return [Math.min(w - 24, Math.max(tope, ox + vx * s)), oy + vy * s];
    };
    if (!L0.puesto) { [L0.x, L0.y] = ronda(0); L0.tx = L0.x; L0.ty = L0.y; L0.puesto = true; }
    /* El sapo no está hasta que la persona empieza a buscar (si no, la luz que da vueltas sola lo delataría) */
    const ir = (e) => { const b = esc.getBoundingClientRect(); L0.tx = e.clientX - b.left; L0.ty = e.clientY - b.top; L0.tocado = true; esc.setAttribute("data-tocado", ""); };
    const mover = (e) => { if (e.pointerType === "mouse") ir(e); };
    const tocar = (e) => { if (e.pointerType && e.pointerType !== "mouse") setTactil(true); ir(e); };
    const clic = (e) => ir(e);
    const redimensionar = () => { m = medidas(); };
    const parado = quieto();
    const paso = (now) => {
      const dt = Math.min(64, now - ultimo); ultimo = now;
      if (!L0.tocado && !parado) [L0.tx, L0.ty] = ronda((now - L0.t0) / 1000);
      const k = 1 - Math.pow(0.82, dt / 16.7);
      L0.x += (L0.tx - L0.x) * k; L0.y += (L0.ty - L0.y) * k;
      if (oscuro.current) { oscuro.current.style.setProperty("--lx", L0.x.toFixed(1) + "px"); oscuro.current.style.setProperty("--ly", L0.y.toFixed(1) + "px"); }
      const d = Math.hypot(L0.x - m.sx, L0.y - m.sy);
      /* Cuando la luz pasa cerca, le brillan los ojos */
      if (ojo.current) ojo.current.style.opacity = L0.tocado ? Math.max(0, Math.min(1, 1 - (d - 50) / 170)).toFixed(2) : "0";
      if (L0.tocado && d < (tactil ? 80 : 62)) {
        cerca += dt;
        if (cerca > 280) { setHallado({ seg: Math.max(1, Math.round((now - L0.t0) / 1000)) }); return; }
      } else cerca = 0;
      raf = requestAnimationFrame(paso);
    };
    raf = requestAnimationFrame(paso);
    esc.addEventListener("pointermove", mover);
    esc.addEventListener("pointerdown", tocar);
    esc.addEventListener("click", clic);
    window.addEventListener("resize", redimensionar);
    return () => {
      cancelAnimationFrame(raf);
      esc.removeEventListener("pointermove", mover);
      esc.removeEventListener("pointerdown", tocar);
      esc.removeEventListener("click", clic);
      window.removeEventListener("resize", redimensionar);
    };
  }, [cap, hallado, tactil]);

  const mostrarSapo = () => {
    const L0 = lamp.current, esc = escena.current, s = oculto.current;
    if (esc && s) {
      const b = esc.getBoundingClientRect(), r = s.getBoundingClientRect();
      L0.x = L0.tx = r.left - b.left + r.width / 2; L0.y = L0.ty = r.top - b.top + r.height / 2;
    }
    setHallado({ visto: true });
  };
  const saltar = () => document.getElementById("hs-despues")?.scrollIntoView({ behavior: quieto() ? "auto" : "smooth", block: "start" });
  const unirse = (ev) => { ev.preventDefault(); pedirCuenta(en ? "Create your free account to join the ayllu: post, join a community and send sightings." : "Crea tu cuenta gratis para entrar al ayllu: publicar, unirte a una comunidad y mandar avistamientos."); };

  /* Texto que cambia JavaScript en cada fotograma (años, cuenta): React no le pone hijos, solo el valor inicial */
  const fijar = (ref, ini) => (e) => { ref.current = e; if (e && !e.textContent) e.textContent = ini; };
  /* Tarjeta de un capítulo (función y no componente, para que React no la rehaga en cada cambio) */
  const carta = (id, extra, vivo) => {
    const [cuando, titulo, texto] = L(TXT[id]);
    return (
      <div className="hs-carta">
        <p className="hs-cuando">{vivo ? <><span aria-hidden="true" ref={fijar(anoVivo, cuando.slice(0, 4))} /><span className="sr">{cuando}</span></> : cuando}</p>
        <h3>{titulo}</h3>
        <p>{texto}</p>
        {extra}
      </div>
    );
  };
  const paso = (id, contenido, clase = "") => (
    <div key={id} className={"hs-paso " + clase + (I[id] === cap ? " hs-activo" : "")} data-paso={id} style={{ "--alto": CAPS[I[id]].alto }} ref={(e) => (pasos.current[I[id]] = e)}>
      {contenido}
    </div>
  );

  return (
    <>
      <section id="historia" className="hs" ref={raiz} aria-labelledby="h-historia">
        <a className="hs-saltar-arriba sr-foco" href="#hs-despues" onClick={(e) => { e.preventDefault(); saltar(); }}>{en ? "Skip the story" : "Saltar la historia"}</a>

        {/* Escenario fijo */}
        <div className={"hs-escena" + (hallado ? " hs-encontrado" : "") + (tactil ? " hs-tactil" : "")} ref={escena} data-cap={c.id} data-luz={luz}>
          <Paisaje anoRef={anoSvg} />
          <div className="hs-progreso" aria-hidden="true"><span ref={barra} /></div>

          {/* Años 90: sapos que pasean por la jalca (y en 1999-2000 se van) */}
          <div className="hs-sapos" aria-hidden="true">
            {SAPOS.map(([x, y, w, color, anda, seg, dist], i) => (
              <div key={i} className="hs-sapo" ref={(e) => (sapos.current[i] = e)} style={{ left: x + "%", bottom: y + "%", "--w": w, "--seg": seg + "s", "--dist": dist + "vw", "--retraso": -i * 3.7 + "s" }}>
                <div className={anda ? "hs-sapo-anda" : "hs-sapo-quieto"}>
                  <img src={`/img/sapo-${color}-${anda ? "anda" : "sentado"}.webp`} width="293" height="188" alt="" draggable="false" />
                </div>
              </div>
            ))}
          </div>

          {/* Velo oscuro para que se lean el mapa y los 50, y otro suave detrás del texto final */}
          <div className="hs-velo" aria-hidden="true" />

          <div className="hs-zona" aria-hidden="true">
            {/* 1985: la lámina */}
            <figure className="hs-lamina">
              <img src="/img/morfo-verde-v2.webp" width="736" height="486" alt="" />
              <figcaption>
                <b><i>Atelopus peruensis</i> Gray &amp; Cannatella, 1985</b>
                <span>{en ? "Holotype KU 181540 · Cajamarca, Peru · 3,200 m · 1979" : "Holotipo KU 181540 · Cajamarca, Perú · 3.200 m · 1979"}</span>
                <small>{en ? "Green and black form (illustration)" : "Forma verde y negra (ilustración)"}</small>
              </figcaption>
            </figure>

            {/* 2001-2023 y 2024: la ficha de la Lista Roja, con sus sellos */}
            <div className="hs-ficha">
              <p className="hs-ficha-cab">{en ? "IUCN Red List" : "Lista Roja de la UICN"}</p>
              <p className="hs-ficha-nombre"><i>Atelopus peruensis</i></p>
              <dl>
                <div><dt>{en ? "Category" : "Categoría"}</dt><dd>{en ? "Critically Endangered (CR)" : "En Peligro Crítico (CR)"}</dd></div>
                <div><dt>{en ? "Note" : "Nota"}</dt><dd>{en ? "possibly extinct" : "posiblemente extinto"}</dd></div>
                <div><dt>{en ? "Assessed" : "Evaluación"}</dt><dd>2018</dd></div>
              </dl>
              <span className="hs-sello hs-sello-rojo">{en ? "Possibly extinct" : "Posiblemente extinto"}</span>
              <span className="hs-sello hs-sello-verde">{en ? "Seen · 2024" : "Visto · 2024"}</span>
            </div>

            {/* 2026: la foto */}
            <figure className="hs-foto">
              <div className="hs-foto-img"><img src="/img/morfo-amarillo-v2.webp" width="736" height="486" alt="" /></div>
              <figcaption>Áncash · 2026<small>{en ? "Photo: Carlos Vilca Alzamora (background removed, retouched with AI)" : "Foto: Carlos Vilca Alzamora (sin fondo, retocada con IA)"}</small></figcaption>
            </figure>

            {/* El mapa */}
            <div className="hs-mapa"><Mapa en={en} /><Mapa en={en} movil /></div>

            {/* Los 50 */}
            <div className="hs-cincuenta">
              <p className="hs-cuenta"><b ref={fijar(cuenta, "0")} /><span>{en ? "adults" : "adultos"}</span></p>
              <div className="hs-rejilla">
                {Array.from({ length: 50 }, (_, i) => (
                  <span key={i} className="hs-uno" ref={(e) => (unos.current[i] = e)} style={{ "--i": i }}>
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: ICONO_SAPO }} />
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* La búsqueda: el sapo escondido y la oscuridad con el agujero de la linterna */}
          <div className="hs-busca" aria-hidden="true">
            {/* Mismo encuadre que el paisaje, para que el sapo quede siempre en su orilla */}
            <svg className="hs-busca-svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice" focusable="false">
              <g transform={`translate(${sitio.x} ${sitio.y})`}>
                <g className="hs-oculto" ref={oculto}>
                  <ellipse className="hs-oculto-sombra" cx="0" cy={r1(sitio.w * 0.3)} rx={r1(sitio.w * 0.44)} ry={r1(sitio.w * 0.07)} />
                  <image href="/img/morfo-amarillo-v2.webp" x={r1(-sitio.w / 2)} y={r1(-sitio.w * 0.33)} width={sitio.w} height={r1(sitio.w * 0.66)} />
                  <circle className="hs-ojo" ref={ojo} cx={r1(-sitio.w * 0.285)} cy={r1(-sitio.w * 0.18)} r="2.4" />
                  <circle className="hs-aro" r={r1(sitio.w * 0.8)} />
                </g>
              </g>
            </svg>
            <div className="hs-oscuro" ref={oscuro} />
          </div>

          {/* Amanecer: un sapo cruza la quebrada */}
          <div className="hs-amanece" aria-hidden="true"><div className="hs-sapo-anda"><img src="/img/sapo-amarillo-anda.webp" width="293" height="188" alt="" draggable="false" /></div></div>

          <button type="button" className="hs-saltar" onClick={saltar}>{en ? "Skip the story" : "Saltar la historia"}<Ico d={IC_FLECHA_ABAJO} /></button>
        </div>

        {/* Los textos, que pasan por encima del escenario */}
        <div className="hs-pasos">
          {paso("inicio", (
            <div className="hs-inicio">
              <p className="hs-kicker"><i>Atelopus peruensis</i> · {en ? "Peruvian harlequin toad" : "sapo arlequín peruano"}</p>
              <h2 id="h-historia">{(en ? "The toad that came back" : "El sapo que volvió").split(" ").map((w, i) => <Fragment key={i}>{i > 0 && " "}<span style={{ "--i": i }}>{w}</span></Fragment>)}</h2>
              <p className="hs-inicio-txt">{en ? "For years it was feared gone forever. Scroll slowly: this is its story." : "Durante años se temió que hubiera desaparecido para siempre. Baja despacio: esta es su historia."}</p>
              <span className="hs-baja" aria-hidden="true"><Ico d={IC_FLECHA_ABAJO} /></span>
            </div>
          ), "hs-paso-inicio")}
          {paso("1985", carta("1985"))}
          {paso("90", carta("90"))}
          {paso("1999", carta("1999", <p className="hs-pista">{en ? "As you scroll, they disappear." : "Mientras bajas, van desapareciendo."}</p>))}
          {paso("silencio", carta("silencio", null, true))}
          {paso("2024", carta("2024"))}
          {paso("2026", carta("2026"))}
          {paso("mapa", carta("mapa"))}
          {paso("busca", (
            <div className="hs-carta" aria-live="polite">
              {hallado ? (
                <>
                  <p className="hs-cuando">{en ? "Your turn" : "Ahora, tú"}</p>
                  <h3>{hallado.visto ? (en ? "Here it was" : "Aquí estaba") : (en ? "There it is!" : "¡Ahí está!")}</h3>
                  <p>{hallado.visto
                    ? (en ? "It is not easy. In the field, finding one can take days: that is why we search with a method, in small groups and with the people who know every stream." : "No es fácil. En el campo, encontrar uno puede llevar días: por eso buscamos con método, en grupos pequeños y con quienes conocen cada quebrada.")
                    : (en ? `You found it in ${hallado.seg} ${hallado.seg === 1 ? "second" : "seconds"}. In the field it can take days: that is why we search with a method, in small groups and with the people who know every stream.` : `Lo encontraste en ${hallado.seg} ${hallado.seg === 1 ? "segundo" : "segundos"}. En el campo puede llevar días: por eso buscamos con método, en grupos pequeños y con quienes conocen cada quebrada.`)}</p>
                </>
              ) : (
                <>
                  <p className="hs-cuando">{en ? "Your turn" : "Ahora, tú"}</p>
                  <h3>{en ? "Find it" : "Encuéntralo"}</h3>
                  <p>{en ? "It is small, it hides among the stones and the grass, and very few are left. " : "Es pequeño, se esconde entre las piedras y el pajonal, y quedan muy pocos. "}
                    <b className="hs-instruccion">{tactil
                      ? (en ? "Tap the stream to shine your torch." : "Toca la quebrada para alumbrar con la linterna.")
                      : (en ? "Move your torch over the stream." : "Mueve la linterna por la quebrada.")}</b></p>
                  <button type="button" className="hs-mostrar" onClick={mostrarSapo}>{en ? "I can't see it, show me" : "No lo veo, muéstramelo"}</button>
                </>
              )}
            </div>
          ))}
          {paso("cincuenta", carta("cincuenta"))}
          {paso("final", (
            <div className="hs-fin">
              <img className="hs-fin-logo" src="/img/logo-noche.svg?v=12" width="789" height="843" alt="" />
              <p className="hs-kicker">Hampatu Ayllu</p>
              <h3>{en ? "Let it never disappear again" : "Que no vuelva a desaparecer"}</h3>
              <p>{en
                ? "We bring Andean communities, guides, schools and researchers together to search for it, look after its streams and make caring for it worthwhile for the people who live beside them."
                : "Unimos a comunidades andinas, guías, escuelas e investigadores para buscarlo, cuidar sus quebradas y que cuidarlo valga la pena para quienes viven junto a ellas."}</p>
              <div className="hs-fin-b">
                {canPost
                  ? <a className="btn-acc" href="#colabora">{en ? "Get involved" : "Colabora"}</a>
                  : <a className="btn-acc" href="#nosotros" onClick={unirse}>{en ? "Join the ayllu" : "Súmate al ayllu"}</a>}
                <a className="btn-linea" href="#apoya"><Ico d={IC_CORAZON} />{en ? "Support the cause" : "Apoya la causa"}</a>
                <button type="button" className="btn-linea" onClick={abrirVisto}><Ico d={IC_OJO} />{en ? "I saw the hampatu" : "He visto al hampatu"}</button>
              </div>
              <p className="hs-fuentes">{en ? "Sources: " : "Fuentes: "}Gray &amp; Cannatella (1985) · Lötters {en ? "et al." : "y otros"} (2005) · von May {en ? "et al." : "y otros"} (2008) · {en ? "IUCN Red List" : "Lista Roja de la UICN"} (2018) · Vilca-Alzamora {en ? "et al." : "y otros"} (2026). <a href="#especie">{en ? "More in The species" : "Más en La especie"}</a></p>
            </div>
          ), "hs-paso-final")}
        </div>
      </section>
      <div className="faja-ranas hs-faja" id="hs-despues" aria-hidden="true"></div>
    </>
  );
}
