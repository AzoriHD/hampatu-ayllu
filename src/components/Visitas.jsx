/* Coordinación → Visitas: cuántas veces se entra en la web y el interruptor para enseñar (o no) el total en el pie.
   Cómo se cuenta: src/lib/visitas.js y bloque 21 de supabase.sql. */
import { useEffect, useMemo, useState } from "react";
import { useApp } from "../AppContext.jsx";
import { useCarga } from "../lib/tablas.js";
import { cambiarPublico, cargarVisitas, cifra, diaPeru, porDias, porMeses, resumen, sinActivar } from "../lib/visitas.js";
import { Contador } from "./Agreements.jsx";
import { Columnas } from "./Impact.jsx";
import { Aviso, Cargando, ErrorCarga, fechaCorta, Pestanas, useEnviar, useL } from "./Kit.jsx";

export default function TabVisitas() {
  const { en } = useApp();
  const L = useL();
  const { datos, error, cargando } = useCarga(cargarVisitas);
  const [vista, setVista] = useState("dias");
  const loc = en ? "en-GB" : "es-PE";
  const hoy = diaPeru();
  const dias = datos ? datos.dias : null;
  const serieDias = useMemo(() => porDias(dias || [], hoy).map((x) => {
    const f = new Date(x.dia + "T12:00:00");
    return { k: x.dia, etiqueta: f.toLocaleDateString(loc, { day: "numeric", month: "short" }), titulo: f.toLocaleDateString(loc, { weekday: "long", day: "numeric", month: "long" }), valor: x.visitas };
  }), [dias, hoy, loc]);
  const serieMeses = useMemo(() => porMeses(dias || [], hoy).map((x) => {
    const f = new Date(x.mes + "-15T12:00:00");
    return { k: x.mes, etiqueta: f.toLocaleDateString(loc, { month: "short" }), titulo: f.toLocaleDateString(loc, { month: "long", year: "numeric" }), valor: x.visitas };
  }), [dias, hoy, loc]);

  if (sinActivar(error)) return <SinActivar />;
  if (!datos) return <div className="caja">{cargando ? <Cargando /> : <ErrorCarga error={error} />}</div>;

  const r = resumen(datos.dias, hoy);
  const num = (n) => cifra(n, en);
  const fmt = (v) => num(v) + " " + (v === 1 ? L("visita", "visit") : L("visitas", "visits"));
  /* Un solo estilo en cada eje: abreviado («12,5 mil») solo si el gráfico llega a 10.000 */
  const corto = new Intl.NumberFormat(en ? "en-GB" : "es-ES", { notation: "compact", maximumFractionDigits: 1 });
  const ejeDe = (serie) => (Math.max(0, ...serie.map((d) => d.valor)) >= 10000 ? (v) => corto.format(v) : num);
  const conMeses = serieMeses.length >= 2;
  const v = conMeses && vista === "meses" ? "meses" : "dias";
  const tiles = [
    ["hoy", L("Hoy", "Today"), r.hoy, L("hora de Perú", "Peru time")],
    ["semana", L("Últimos 7 días", "Last 7 days"), r.semana, L("con hoy", "including today")],
    ["mes", L("Últimos 30 días", "Last 30 days"), r.mes, L("con hoy", "including today")],
    ["total", L("En total", "In total"), r.total, r.desde ? L("desde el ", "since ") + fechaCorta(r.desde, en) : ""],
    ["personas", L("Personas distintas", "Different people"), r.personas, L("aproximado", "approximate")],
  ];
  return (
    <>
      <EnLaWeb publico={datos.publico} total={r.total} desde={r.desde} />

      <div className="caja">
        <h3 className="sub">{L("Visitas a la web", "Website visits")}</h3>
        {r.total === 0 ? (
          <p className="meta">{L("Todavía no hay visitas contadas. Se cuentan desde que se activó el contador; las de las cuentas de coordinación, como la tuya, no cuentan.", "No visits counted yet. They are counted from the moment the counter was turned on; visits from coordination accounts, like yours, are not counted.")}</p>
        ) : (
          <>
            <div className="tiles tiles-visitas">
              {tiles.map(([k, et, n, sub]) => (
                <div className="tile" key={k}><p className="tile-n">{num(n)}</p><p className="tile-l">{et}</p>{sub && <p className="meta">{sub}</p>}</div>
              ))}
            </div>
            <div className="graficos">
              {conMeses && <Pestanas etiqueta={L("Ver", "View")} valor={v} onCambio={setVista} opciones={[["dias", L("Cada día", "Each day")], ["meses", L("Cada mes", "Each month")]]} />}
              {v === "meses" ? (
                <Columnas key="meses" titulo={L("Visitas por mes", "Visits per month")} sub={serieMeses.length >= 12 ? L("Últimos 12 meses", "Last 12 months") : L("Desde que se cuenta", "Since counting began")} datos={serieMeses} fmt={fmt} eje={ejeDe(serieMeses)} cab={[L("Mes", "Month"), L("Visitas", "Visits")]} />
              ) : serieDias.length >= 2 ? (
                <Columnas key="dias" titulo={L("Visitas por día", "Visits per day")} sub={serieDias.length >= 30 ? L("Últimos 30 días", "Last 30 days") : L("Desde que se cuenta", "Since counting began")} datos={serieDias} fmt={fmt} eje={ejeDe(serieDias)} cab={[L("Día", "Day"), L("Visitas", "Visits")]} anchoEtiqueta={52} />
              ) : (
                <p className="hint">{L("El gráfico de cada día aparecerá mañana, cuando haya visitas de más de un día.", "The daily chart will appear tomorrow, once there are visits from more than one day.")}</p>
              )}
            </div>
          </>
        )}
      </div>

      <details className="caja como-se-calcula">
        <summary>{L("Cómo se cuentan las visitas", "How visits are counted")}</summary>
        <ul className="lista-puntos">
          <li>{L("Cada persona cuenta una vez al día, aunque entre muchas veces. Si vuelve otro día, es otra visita.", "Each person counts once a day, however many times they come in. If they come back another day, that is another visit.")}</li>
          <li>{L("«Personas distintas» es aproximado: quien entra desde el móvil y desde el ordenador cuenta como dos, y también quien borra los datos de su navegador.", "“Different people” is approximate: someone who visits from their phone and their computer counts as two, and so does someone who clears their browser data.")}</li>
          <li>{L("No cuentan los buscadores ni otros robots, ni quien entra con una cuenta de coordinación.", "Search engines and other robots are not counted, and neither are coordination accounts.")}</li>
          <li>{L("Para comprobar que cuenta: abre la web en otro navegador o en una ventana de incógnito, sin entrar con tu cuenta, y quédate unos segundos. Al volver aquí verás una visita más en «Hoy».", "To check that it counts: open the website in another browser or a private window, without signing in, and stay a few seconds. Back here you will see one more visit under “Today”.")}</li>
          <li>{L("No se guarda quién entra (ni su cuenta, ni su dirección IP): solo cuántas visitas hay cada día.", "Nothing about who visits is stored (not their account, not their IP address): only how many visits there are each day.")}</li>
          <li>{L("Los días van de medianoche a medianoche, en hora de Perú.", "Days run from midnight to midnight, Peru time.")}</li>
        </ul>
      </details>
    </>
  );
}

/* El interruptor: enseñar (o no) el total de visitas abajo del todo en la web. Solo la coordinación;
   la base de datos lo comprueba. */
function EnLaWeb({ publico, total, desde }) {
  const L = useL();
  const env = useEnviar();
  /* Lo pulsado se ve al momento; cuando la base de datos responde (o al recargar), manda lo que ella dice */
  const [on, setOn] = useState(!!publico);
  useEffect(() => { setOn(!!publico); }, [publico]);
  const [hecho, setHecho] = useState("");
  const pulsar = () => {
    if (env.ocupado) return;
    /* El valor se decide aquí, al pulsar. (Leerlo después de la casilla, dentro de enviar, daba el valor
       de antes: React la devuelve a su estado en cuanto termina el clic, y por eso «no pasaba nada».) */
    const quiere = !on;
    setOn(quiere);
    setHecho("");
    env.enviar(
      () => cambiarPublico(quiere).catch((e) => { setOn(!!publico); throw e; }),
      () => setHecho(!quiere
        ? L("Hecho: el total de visitas ya no se ve en la web.", "Done: the total number of visits is no longer shown on the website.")
        : total > 0
          ? L("Hecho: desde ahora todo el mundo ve el total de visitas abajo del todo en la web.", "Done: from now on everyone sees the total number of visits at the very bottom of the website.")
          : L("Hecho: el total saldrá abajo del todo en la web en cuanto haya visitas.", "Done: the total will show at the very bottom of the website as soon as there are visits.")),
    );
  };
  return (
    <div className="caja visitas-ajuste">
      <h3 className="sub">{L("El contador en la web", "The counter on the website")}</h3>
      <button type="button" role="switch" aria-checked={on} className={"interruptor" + (on ? " encendido" : "")} disabled={env.ocupado} onClick={pulsar}>
        <span className="interruptor-txt">
          <b>{L("Mostrar el total de visitas en la web", "Show the total number of visits on the website")}</b>
          <span className="interruptor-estado">{on
            ? L("Sí: todo el mundo lo ve abajo del todo, en todas las páginas.", "Yes: everyone sees it at the very bottom of every page.")
            : L("No: ahora solo lo ve la coordinación.", "No: only coordination sees it now.")}</span>
        </span>
        <span className="interruptor-pista" aria-hidden="true">
          <span className="interruptor-si">{L("SÍ", "ON")}</span>
          <span className="interruptor-no">{L("NO", "OFF")}</span>
          <span className="interruptor-bola" />
        </span>
      </button>
      {env.ocupado && <p className="hint" role="status">{L("Guardando…", "Saving…")}</p>}
      <Aviso texto={hecho} tipo="ok" />
      <Aviso texto={env.msg} />
      <p className="hint">{total === 0
        ? L("Todavía no hay visitas contadas: el contador saldrá en cuanto llegue la primera.", "No visits counted yet: the counter will show as soon as the first one arrives.")
        : on
          ? L("Así se ve ahora abajo del todo en la web:", "This is how it looks now at the very bottom of the website:")
          : L("Si lo activas, se verá así abajo del todo en la web:", "If you turn it on, it will look like this at the very bottom of the website:")}</p>
      {total > 0 && <div className="visitas-muestra"><Contador total={total} desde={desde} /></div>}
    </div>
  );
}

function SinActivar() {
  const L = useL();
  return (
    <div className="caja">
      <h3 className="sub">{L("Visitas a la web", "Website visits")}</h3>
      <p className="notice">{L("El contador todavía no está activado en la base de datos. Hay que pegar el bloque 21 de supabase.sql en Supabase → SQL Editor y pulsar Run; desde ese momento empieza a contar.", "The counter is not turned on in the database yet. Paste block 21 of supabase.sql into Supabase → SQL Editor and press Run; it starts counting from then on.")}</p>
    </div>
  );
}

/* Una línea para «Estado general» (Por hacer) */
export function VisitasResumen({ onVer }) {
  const { en } = useApp();
  const L = useL();
  const { datos, error } = useCarga(cargarVisitas);
  if (sinActivar(error)) return <li>{L("Visitas a la web: ", "Website visits: ")}<b>{L("sin activar", "not turned on")}</b> {L("(falta pegar el bloque 21 de supabase.sql en Supabase)", "(block 21 of supabase.sql still has to be pasted into Supabase)")}</li>;
  if (!datos) return null;
  const r = resumen(datos.dias, diaPeru());
  return (
    <li>{L("Visitas a la web: ", "Website visits: ")}<b>{cifra(r.hoy, en)}</b> {L("hoy", "today")} · <b>{cifra(r.semana, en)}</b> {L("en 7 días", "in 7 days")} · <b>{cifra(r.total, en)}</b> {L("en total", "in total")}
      {" · "}{datos.publico ? L("el total se ve en la web", "the total is shown on the website") : L("el total no se ve en la web", "the total is not shown on the website")}{" "}
      <button type="button" className="linkbtn" onClick={onVer}>{L("Ver más", "See more")}</button></li>
  );
}
