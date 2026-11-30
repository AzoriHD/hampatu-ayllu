import { useApp } from "../AppContext.jsx";
import { SECCIONES } from "./Topbar.jsx";
import { Svg } from "./Shared.jsx";
import "./about.css";

/*
 * Quiénes somos (#nosotros): la página que explica qué es Hampatu Ayllu.
 * Es lo primero que ve quien entra por primera vez a la web sin un enlace a otra sección (ver App.jsx).
 * Texto fijo en dos idiomas; no lee datos.
 */

const CIFRAS = [
  { n: "<50", es: "adultos estimados en libertad", en: "adults estimated in the wild" },
  { n: "CR", es: "En Peligro Crítico según la UICN", en: "Critically Endangered (IUCN)" },
  { n: "1", es: "país en el mundo donde vive: el Perú", en: "country where it lives: Peru" },
  { n: "4", es: "regiones con registros en el norte del Perú", en: "regions with records in northern Peru" },
];

/* Dónde se ha registrado: [región, texto es, texto en] */
const REGIONES = [
  ["Cajamarca", "Zonas andinas como los alrededores de Celendín, Abra Comulica, San Miguel de Pallaques y la provincia de Hualgayoc.", "Andean areas such as the surroundings of Celendín, Abra Comulica, San Miguel de Pallaques and the province of Hualgayoc."],
  ["Áncash", "Registros históricos y hallazgos recientes en un valle interandino, a unos 220 km de su localidad tipo y a menos de 6 km del Parque Nacional Huascarán.", "Historical records and recent finds in an inter-Andean valley, about 220 km from its type locality and less than 6 km from Huascarán National Park."],
  ["La Libertad", "Asociada a áreas protegidas como la Reserva Nacional de Calipuy y el Santuario Nacional de Calipuy.", "Linked to protected areas such as Calipuy National Reserve and Calipuy National Sanctuary."],
  ["Piura", "Mencionada entre sus registros o áreas de distribución en el norte del país.", "Mentioned among its records or distribution areas in the north of the country."],
];
const IC_PIN = '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>';

const PORQUE = [
  {
    es: ["Un hongo lo amenaza", "El hongo quitridio ha hecho desaparecer a muchas especies de Atelopus. Una sola bota sucia puede llevarlo de una quebrada a otra."],
    en: ["A fungus threatens it", "The chytrid fungus has wiped out many Atelopus species. A single dirty boot can carry it from one stream to another."],
  },
  {
    es: ["Su hogar cambia", "Vive en pajonales y quebradas de altura que se secan, se contaminan o se transforman."],
    en: ["Its home is changing", "It lives in high grasslands and streams that are drying up, getting polluted or being transformed."],
  },
  {
    es: ["Sabemos muy poco", "Hay muy pocos datos de dónde vive hoy. Buscarlo es el primer paso para protegerlo."],
    en: ["We know very little", "There is very little data on where it lives today. Finding it is the first step to protecting it."],
  },
];

const HACEMOS = [
  {
    img: "med-rana-v2", es: ["Lo buscamos", "Recorremos las quebradas donde podría vivir, con método y en grupos pequeños, para saber dónde sigue y cuántos quedan."],
    en: ["We look for it", "We walk the streams where it could live, with a method and in small groups, to learn where it survives and how many remain."],
  },
  {
    img: "med-laguna", es: ["Cuidamos el agua", "Seguimos un protocolo estricto de desinfección contra el quitridio y no publicamos nunca el sitio exacto de un sapo."],
    en: ["We look after the water", "We follow a strict disinfection protocol against chytrid and never publish the exact spot where a toad lives."],
  },
  {
    img: "med-quenua", es: ["Con las comunidades", "Quien conoce las quebradas es quien vive junto a ellas. Los comuneros participan con jornal justo, seguro y acuerdos en asamblea."],
    en: ["With the communities", "Those who know the streams are those who live beside them. Villagers take part with a fair wage, insurance and agreements made in assembly."],
  },
  {
    img: "med-lupino", es: ["Que cuidar valga la pena", "Recompensas por avistamientos verificados, artesanía con el sapo y proyectos que dejan algo bueno en cada pueblo."],
    en: ["Making care worth it", "Rewards for verified sightings, toad-themed crafts and projects that leave something good in every village."],
  },
];

const PASOS = [
  { es: ["Asamblea y permisos", "Presentamos el trabajo a cada comunidad y a la jefatura del parque, y acordamos juntos cómo se hace."], en: ["Assembly and permits", "We present the work to each community and to the park authority, and agree together how it will be done."] },
  { es: ["Formación", "Comuneros y equipo aprenden a reconocer al sapo, a registrarlo y a desinfectar botas y material."], en: ["Training", "Villagers and team learn to recognise the toad, record it and disinfect boots and gear."] },
  { es: ["Recorridos por tramos", "Cada quebrada se divide en tramos. En cada tramo camina un grupo pequeño, siempre con comuneros de la zona."], en: ["Walking in sections", "Each stream is split into sections. A small group walks each one, always with local villagers."] },
  { es: ["Resultados para todos", "Lo que encontramos vuelve primero a la comunidad, y luego a la ciencia y a las autoridades que pueden protegerlo."], en: ["Results for everyone", "What we find goes back to the community first, then to science and to the authorities who can protect it."] },
];

const QUIENES = [
  { img: "comunero", es: ["Comunidades y rondas", "Las familias que viven junto a las quebradas."], en: ["Communities and patrols", "The families who live beside the streams."] },
  { img: "comunera", es: ["Guías y escuelas", "Quien enseña, acompaña y cuenta lo que ve."], en: ["Guides and schools", "Those who teach, guide and report what they see."] },
  { img: "investigadora", es: ["Investigadores", "Para buscar con método y entender lo que se encuentra."], en: ["Researchers", "To search with method and understand what is found."] },
  { img: "abuela", es: ["Saberes de la zona", "Lo que los mayores recuerdan del sapo y de sus aguas."], en: ["Local knowledge", "What the elders remember about the toad and its waters."] },
];

/* Secciones de la web que se presentan al final, con su icono del menú */
const WEB = {
  tablon: ["Avisos, avistamientos y preguntas de toda la comunidad.", "Posts, sightings and questions from the whole community."],
  comunidades: ["Quién cuida cada quebrada y cómo contactar.", "Who looks after each stream and how to reach them."],
  especie: ["Todo lo que se sabe del hampatu, con fuentes.", "Everything known about the hampatu, with sources."],
  proyectos: ["Lo que queremos hacer y lo que hace falta.", "What we want to do and what is needed."],
  calendario: ["Faenas, talleres y reuniones.", "Work days, workshops and meetings."],
  artesania: ["Diseños con el sapo para hacer y vender.", "Toad designs to make and sell."],
};

const IC_FLECHA = '<path d="M5 12h14M13 6l6 6-6 6"/>';
const IC_OJO = '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>';
const IC_CORAZON = '<path d="M12 20.3s-7.8-4.6-7.8-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.8 2.5c0 5.6-7.8 10.2-7.8 10.2z"/>';

/* Dibujo de la prospección por tramos: una quebrada bajando del nevado, partida en tramos, con un grupo en cada uno */
function Tramos({ en }) {
  /* [x, y] del número sobre el agua y lado donde va el grupo (1 derecha, -1 izquierda) */
  const grupos = [[124, 100, 1], [176, 160, -1], [124, 220, 1], [176, 282, -1]];
  return (
    <svg className="tramos-svg" viewBox="0 0 300 330" role="img" aria-label={en ? "Drawing: a stream coming down from the snow peak, split into four sections, with a small group in each one" : "Dibujo: una quebrada que baja del nevado, partida en cuatro tramos, con un grupo pequeño en cada uno"}>
      <path className="t-cerro" d="M40 74 104 14l34 30 26-20 70 50z" />
      <path className="t-nieve" d="m92 26 12-12 14 13-8 4-6-5-5 5zM154 32l10-8 13 12-7 2-5-4z" />
      <path className="t-agua" d="M150 74C100 86 100 114 124 130S200 150 176 190 100 206 124 250 200 270 176 318" />
      <g className="t-cortes"><path d="M70 130h160M70 190h160M70 250h160" /></g>
      {grupos.map(([x, y, lado], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <circle className="t-punto" r="14" />
          <text className="t-num" y="5.5" textAnchor="middle">{i + 1}</text>
          <g className="t-gente" transform={`translate(${lado > 0 ? 24 : -46} -6)`}>
            <circle cx="0" cy="0" r="3.4" /><circle cx="11" cy="0" r="3.4" /><circle cx="22" cy="0" r="3.4" />
            <path d="M-5 13c0-5 2.3-7.5 5-7.5s5 2.5 5 7.5M6 13c0-5 2.3-7.5 5-7.5s5 2.5 5 7.5M17 13c0-5 2.3-7.5 5-7.5s5 2.5 5 7.5" />
          </g>
        </g>
      ))}
      <g className="t-rotulos">
        {[0, 1, 2, 3].map((i) => <text key={i} x="236" y={[106, 166, 226, 290][i]}>{(en ? "Section " : "Tramo ") + (i + 1)}</text>)}
      </g>
    </svg>
  );
}

export default function About() {
  const { en, abrirVisto, canPost, pedirCuenta } = useApp();
  const L = (o) => (en ? o.en : o.es);
  const secciones = SECCIONES.filter(([v]) => WEB[v]);
  const unirse = (ev) => { ev.preventDefault(); pedirCuenta(en ? "Create your free account to join the ayllu: post, join a community and send sightings." : "Crea tu cuenta gratis para entrar al ayllu: publicar, unirte a una comunidad y mandar avistamientos."); };

  return (
    <section id="v-nosotros" className="nosotros" aria-labelledby="h-nosotros">
      {/* 1. Qué es */}
      <div className="caja ns-intro">
        <div className="ns-intro-txt">
          <p className="ns-kicker">{en ? "About us" : "Quiénes somos"}</p>
          <h2 className="ns-h" id="h-nosotros">{en ? "A community so the hampatu does not disappear" : "Una comunidad para que el hampatu no desaparezca"}</h2>
          <p className="ns-lede">{en
            ? <><b>Hampatu</b> means «toad» in Quechua. An <b>ayllu</b> is the Andean community: families who work together and look after one another.</>
            : <><b>Hampatu</b> es «sapo» en quechua. El <b>ayllu</b> es la comunidad andina: las familias que trabajan juntas y se cuidan entre sí.</>}</p>
          <p>{en
            ? <>Hampatu Ayllu brings villages, guides, schools and researchers together to look after the Peruvian harlequin toad (<i>Atelopus peruensis</i>) and the streams where it lives. It is a critically endangered toad found only in the Andes of Peru.</>
            : <>Hampatu Ayllu une a pueblos, guías, escuelas e investigadores para cuidar al sapo arlequín peruano (<i>Atelopus peruensis</i>) y las quebradas donde vive. Es un sapo en peligro crítico que solo existe en los Andes del Perú.</>}</p>
          <div className="ns-botones">
            <a className="btn-acc" href="#especie">{en ? "Meet the hampatu" : "Conoce al hampatu"}<Svg width="2.2" d={IC_FLECHA} /></a>
            <button type="button" className="btn-linea" onClick={() => document.getElementById("ns-como")?.scrollIntoView({ behavior: "smooth", block: "start" })}>{en ? "How we work" : "Cómo trabajamos"}</button>
          </div>
        </div>
        <figure className="ns-sapo">
          {/* Foto de perfil del sapo: la amarilla de día y la verde de noche (el CSS enseña la que toca según el tema) */}
          <img className="logo-tema logo-claro" src="/img/morfo-amarillo-v2.webp" width="736" height="486" alt={en ? "Peruvian harlequin toad, yellow and brown form, side view" : "Sapo arlequín peruano de perfil, forma amarilla y marrón"} />
          <img className="logo-tema logo-noche" src="/img/morfo-verde-v2.webp" width="736" height="486" alt={en ? "Peruvian harlequin toad, green and black form, side view" : "Sapo arlequín peruano de perfil, forma verde y negra"} />
          <figcaption><i>Atelopus peruensis</i> · {en ? "Peruvian harlequin toad" : "sapo arlequín peruano"}</figcaption>
        </figure>
      </div>

      {/* 2. Cifras */}
      <ul className="ns-cifras" aria-label={en ? "Key facts" : "Datos clave"}>
        {CIFRAS.map((c) => (
          <li key={c.n}><b>{c.n}</b><span>{L(c)}</span></li>
        ))}
      </ul>

      {/* 2b. Dónde se ha registrado */}
      <div className="caja ns-donde">
        <h3 className="ns-donde-h">{en ? "Where it has been recorded" : "Dónde se ha registrado"}</h3>
        <ul>
          {REGIONES.map(([reg, es, enl]) => (
            <li key={reg}><span className="ns-pin"><Svg width="2" d={IC_PIN} /></span><div><b>{reg}</b><span>{en ? enl : es}</span></div></li>
          ))}
        </ul>
      </div>

      {/* 3. Por qué */}
      <div className="ns-bloque">
        <header className="ns-cabeza">
          <p className="ns-kicker">{en ? "Why it matters" : "Por qué hace falta"}</p>
          <h3 className="ns-h2">{en ? "The hampatu needs us now" : "El hampatu nos necesita ahora"}</h3>
        </header>
        <div className="ns-porque">
          {PORQUE.map((p, i) => {
            const [h, txt] = L(p);
            return <article key={i} className="ns-tarjeta"><span className="ns-rombo" aria-hidden="true"></span><h4>{h}</h4><p>{txt}</p></article>;
          })}
        </div>
      </div>

      {/* 4. Qué hacemos */}
      <div className="ns-bloque">
        <header className="ns-cabeza">
          <p className="ns-kicker">{en ? "What we do" : "Qué hacemos"}</p>
          <h3 className="ns-h2">{en ? "Four ways of looking after it" : "Cuatro formas de cuidarlo"}</h3>
        </header>
        <div className="ns-hacemos">
          {HACEMOS.map((p) => {
            const [h, txt] = L(p);
            return (
              <article key={p.img} className="ns-tarjeta ns-hace">
                <img src={`/img/${p.img}.webp`} width="176" height="229" alt="" loading="lazy" />
                <h4>{h}</h4><p>{txt}</p>
              </article>
            );
          })}
        </div>
      </div>

      {/* 5. Cómo trabajamos: la prospección */}
      <div className="caja ns-como" id="ns-como">
        <div className="ns-como-txt">
          <p className="ns-kicker">{en ? "Our first expedition · in preparation" : "Nuestra primera salida · en preparación"}</p>
          <h3 className="ns-h2">{en ? "Searching the streams of Huascarán" : "Buscarlo en las quebradas del Huascarán"}</h3>
          <p>{en
            ? "In 2024 and 2026 the hampatu turned up again in Áncash, after more than 12 years without records there. We will search for it in the streams of Huascarán National Park, together with the communities who live there."
            : "En 2024 y 2026 el hampatu volvió a aparecer en Áncash, tras más de 12 años sin registros allí. Vamos a buscarlo en las quebradas del Parque Nacional Huascarán, junto a las comunidades que viven en la zona."}</p>
          <ol className="ns-pasos">
            {PASOS.map((p, i) => { const [h, txt] = L(p); return <li key={i}><b>{h}</b><span>{txt}</span></li>; })}
          </ol>
        </div>
        <figure className="ns-tramos"><Tramos en={en} />
          <figcaption>{en ? "Several small groups, one per section: less trampling, more ground covered." : "Varios grupos pequeños, uno por tramo: se pisa menos y se recorre más."}</figcaption>
        </figure>
      </div>

      {/* 6. Quiénes */}
      <div className="ns-bloque">
        <header className="ns-cabeza">
          <p className="ns-kicker">{en ? "Who we are" : "Quiénes formamos el ayllu"}</p>
          <h3 className="ns-h2">{en ? "No one who looks after a stream is alone" : "Quien cuida una quebrada no está solo"}</h3>
        </header>
        <ul className="ns-quienes">
          {QUIENES.map((q) => { const [h, txt] = L(q); return <li key={q.img}><img src={`/img/avatares/${q.img}.webp`} width="200" height="200" alt="" loading="lazy" /><b>{h}</b><span>{txt}</span></li>; })}
        </ul>
        <p className="ns-nota">{en ? <>We also work with organisations that support the project. <a href="#entidades">See the partners</a>.</> : <>Además nos acompañan organizaciones que apoyan el proyecto. <a href="#entidades">Ver entidades colaboradoras</a>.</>}</p>
      </div>

      {/* 7. La web */}
      <div className="ns-bloque">
        <header className="ns-cabeza">
          <p className="ns-kicker">{en ? "This website" : "Esta web"}</p>
          <h3 className="ns-h2">{en ? "What you can do here" : "Qué puedes hacer aquí"}</h3>
        </header>
        <div className="ns-web">
          {secciones.map(([v, es, enl, d]) => (
            <a key={v} href={"#" + v} className="ns-web-a">
              <span className="ns-web-ic"><Svg width="1.9" d={d} /></span>
              <span><b>{en ? enl : es}</b><span>{WEB[v][en ? 1 : 0]}</span></span>
              <Svg width="2.2" d={IC_FLECHA} />
            </a>
          ))}
        </div>
      </div>

      {/* 8. Súmate */}
      <div className="ns-sumate">
        <div>
          <h3>{en ? "Join the ayllu" : "Súmate al ayllu"}</h3>
          <p>{en ? "Whether you live by a stream, teach, research or want to help from afar, there is a place for you." : "Vivas junto a una quebrada, enseñes, investigues o quieras ayudar desde lejos, aquí hay sitio para ti."}</p>
        </div>
        <div className="ns-sumate-b">
          {!canPost && <a className="btn-acc ns-b-osc" href="#nosotros" onClick={unirse}>{en ? "Create an account" : "Crear cuenta"}</a>}
          <a className="btn-linea" href="#colabora">{en ? "Get involved" : "Colabora"}</a>
          <a className="btn-linea" href="#apoya"><Svg width="2" d={IC_CORAZON} />{en ? "Donate" : "Donar"}</a>
          <button type="button" className="btn-linea" onClick={abrirVisto}><Svg width="2" d={IC_OJO} />{en ? "I saw the hampatu" : "He visto al hampatu"}</button>
        </div>
      </div>
    </section>
  );
}
