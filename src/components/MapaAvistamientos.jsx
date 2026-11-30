/* Mapa de avistamientos (solo coordinación).
   Pone en el mapa los avistamientos que llegaron con coordenadas, en su punto exacto. Los datos son
   los mismos que ya lee la coordinación en «Avistamientos recibidos»: la base de datos solo se los da a ella.
   Mapas de fondo gratis y sin claves: OpenTopoMap (relieve), OpenStreetMap (calles) y Esri (satélite). */
import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useApp } from "../AppContext.jsx";
import { ES } from "../data/constants.js";
import { avistamientosCargados, cargarAvistamientos, ESTADOS, useAvistamientos } from "../lib/avistamientos.js";
import { cuandoTexto } from "../lib/utils.js";
import { useL } from "./Kit.jsx";

const COLOR = { nuevo: "#e0951a", revisado: "#7a5fb0", confirmado: "#2f7d46", descartado: "#8c8070" };
const OSM = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
/* [dirección, créditos, último zoom con imágenes reales]. Se puede acercar hasta ZOOM_MAX en todos los fondos:
   pasado el último zoom real, Leaflet agranda ese mosaico en vez de mostrar «Map data not yet available». */
const FONDOS = {
  relieve: ["https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", OSM + ', <a href="https://opentopomap.org">OpenTopoMap</a>', 15],
  calles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png", OSM, 18],
  satelite: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", "Imágenes &copy; Esri", 16],
};
const ZOOM_MAX = 21;
const ZOOM_MIN = 5;
/* Vista por defecto: Cordillera Blanca y alrededores (Áncash), donde está el Huascarán */
const REGION = [[-10.2, -78.3], [-8.4, -76.9]];
const ZOOM_PUNTO = 13;
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const icono = (c, sel) => L.divIcon({ className: "mapa-pin-w", html: '<span class="mapa-pin' + (sel ? " sel" : "") + '" style="--c:' + c + '"></span>', iconSize: [26, 26], iconAnchor: [13, 13], popupAnchor: [0, -12] });
const fechaCorta = (f, lang) => { const d = new Date(f + "T12:00:00"); return isNaN(d) ? "" : d.toLocaleDateString(lang === "en" ? "en-GB" : "es-PE", { day: "numeric", month: "short", year: "numeric" }); };

export default function MapaAvistamientos() {
  const { en, t, lang, meta, abrirVisto } = useApp();
  const Lx = useL();
  const lista = useAvistamientos();
  const [filtro, setFiltro] = useState("");
  const [fondo, setFondo] = useState("relieve");
  const [sel, setSel] = useState("");
  const caja = useRef(null);
  const mapa = useRef(null);
  const capa = useRef(null);
  const base = useRef(null);
  const marcas = useRef({});
  const encuadrado = useRef(false);

  useEffect(() => { if (!avistamientosCargados()) cargarAvistamientos(meta.uid, meta.admin).catch(() => {}); }, [meta.uid, meta.admin]);

  const conPunto = useMemo(() => lista.filter((a) => a.data && Number.isFinite(+a.data.lat) && Number.isFinite(+a.data.lng)), [lista]);
  const sinPunto = lista.length - conPunto.length;
  const vis = useMemo(() => (filtro ? conPunto.filter((a) => a.estado === filtro) : conPunto), [conPunto, filtro]);
  const n = (e) => conPunto.filter((a) => a.estado === e).length;

  const encuadrar = () => {
    const m = mapa.current; if (!m) return;
    if (!vis.length) { m.fitBounds(REGION, { padding: [20, 20] }); return; }
    const pts = vis.map((a) => [+a.data.lat, +a.data.lng]);
    if (pts.length === 1) m.setView(pts[0], ZOOM_PUNTO); else m.fitBounds(pts, { padding: [40, 40], maxZoom: ZOOM_PUNTO });
  };
  const encuadrarRef = useRef(encuadrar); encuadrarRef.current = encuadrar;

  /* crear el mapa una vez */
  useEffect(() => {
    const m = L.map(caja.current, { minZoom: ZOOM_MIN, maxZoom: ZOOM_MAX, scrollWheelZoom: true, wheelPxPerZoomLevel: 90, zoomControl: false, attributionControl: false });
    m.fitBounds(REGION, { padding: [20, 20] });
    L.control.zoom({ position: "bottomright", zoomInTitle: Lx("Acercar", "Zoom in"), zoomOutTitle: Lx("Alejar", "Zoom out") }).addTo(m);
    const Todo = L.Control.extend({
      onAdd() {
        const b = L.DomUtil.create("button", "mapa-btn-todo");
        b.type = "button"; b.title = Lx("Ver todos los puntos", "Fit all points"); b.setAttribute("aria-label", b.title);
        b.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        L.DomEvent.disableClickPropagation(b);
        L.DomEvent.on(b, "click", () => encuadrarRef.current());
        return b;
      },
    });
    new Todo({ position: "bottomright" }).addTo(m);
    L.control.scale({ imperial: false, position: "bottomleft" }).addTo(m);
    L.control.attribution({ prefix: '<a href="https://leafletjs.com">Leaflet</a>', position: "bottomleft" }).addTo(m);
    m.on("popupclose", () => setSel(""));
    capa.current = L.layerGroup().addTo(m);
    mapa.current = m;
    const ro = new ResizeObserver(() => m.invalidateSize());
    ro.observe(caja.current);
    return () => { ro.disconnect(); m.remove(); mapa.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* mapa de fondo */
  useEffect(() => {
    const m = mapa.current; if (!m) return;
    if (base.current) base.current.remove();
    const [url, attribution, maxNativeZoom] = FONDOS[fondo];
    base.current = L.tileLayer(url, { attribution, maxNativeZoom, maxZoom: ZOOM_MAX, minZoom: ZOOM_MIN }).addTo(m);
    caja.current.dataset.fondo = fondo;
  }, [fondo]);

  /* los puntos */
  useEffect(() => {
    const m = mapa.current, g = capa.current; if (!m || !g) return;
    g.clearLayers(); marcas.current = {};
    for (const a of vis) {
      const d = a.data, est = ESTADOS[a.estado] ? a.estado : "nuevo", c = COLOR[est];
      const quien = [d.firma, d.cuantos > 1 ? d.cuantos + (en ? " toads" : " sapos") : "", ES[d.estado] ? t(ES[d.estado]) : ""].filter(Boolean).join(" · ");
      const fila = (k, v) => '<div class="mp-fila"><dt>' + esc(k) + "</dt><dd>" + v + "</dd></div>";
      const html = '<article class="mp">'
        + '<header class="mp-cab"><span class="mp-est" style="--c:' + c + '">' + esc(ESTADOS[est][en ? 1 : 0]) + "</span>"
        + '<h4 class="mp-tit">' + esc(d.lugar || Lx("Sin nombre de lugar", "No place name")) + "</h4>"
        + '<p class="mp-fecha">' + esc(cuandoTexto(d.fecha, d.hora, lang)) + "</p></header>"
        + '<dl class="mp-datos">'
        + (quien ? fila(Lx("Enviado por", "Sent by"), esc(quien)) : "")
        + fila(Lx("Coordenadas", "Coordinates"), '<span class="mp-num">' + esc((+d.lat).toFixed(5) + ", " + (+d.lng).toFixed(5)) + "</span>" + (d.prec ? ' <span class="mp-prec">± ' + esc(d.prec) + " m</span>" : ""))
        + (d.gps ? fila(Lx("Origen", "Source"), esc(Lx("GPS del móvil", "Phone GPS"))) : "")
        + "</dl></article>";
      const mk = L.marker([+d.lat, +d.lng], { icon: icono(c, false), riseOnHover: true, keyboard: true, title: d.lugar || "" })
        .bindPopup(html, { maxWidth: 340, minWidth: 290, className: "mapa-popup", autoPanPaddingTopLeft: [24, 76], autoPanPaddingBottomRight: [24, 24] })
        .on("click", () => setSel(a.id))
        .addTo(g);
      marcas.current[a.id] = { mk, c };
    }
    if (vis.length && !encuadrado.current) { encuadrado.current = true; encuadrar(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vis, en, lang, t]);

  /* resaltar el elegido */
  useEffect(() => {
    for (const [id, { mk, c }] of Object.entries(marcas.current)) { mk.setIcon(icono(c, id === sel)); mk.setZIndexOffset(id === sel ? 1000 : 0); }
  }, [sel, vis]);

  const elegir = (a) => {
    const o = marcas.current[a.id], m = mapa.current; if (!o || !m) return;
    setSel(a.id);
    m.flyTo([+a.data.lat, +a.data.lng], Math.max(m.getZoom(), 12), { duration: 0.6 });
    m.once("moveend", () => o.mk.openPopup());
  };

  const filtros = [["", Lx("Todos", "All"), conPunto.length, ""], ...Object.keys(ESTADOS).map((e) => [e, ESTADOS[e][en ? 1 : 0], n(e), COLOR[e]])];
  const fondos = [["relieve", Lx("Relieve", "Terrain")], ["calles", Lx("Calles", "Streets")], ["satelite", Lx("Satélite", "Satellite")]];
  return (
    <section className="caja mapa-avist" aria-labelledby="h-mapa">
      <header className="mapa-cab">
        <div>
          <h3 className="sub" id="h-mapa">{Lx("Mapa de avistamientos", "Sightings map")}</h3>
          <p className="mapa-resumen">
            <b>{conPunto.length}</b> {conPunto.length === 1 ? Lx("avistamiento con ubicación", "sighting with a location") : Lx("avistamientos con ubicación", "sightings with a location")}
            {sinPunto > 0 && <> · {sinPunto} {Lx("sin coordenadas", "without coordinates")}</>}
          </p>
        </div>
        <button type="button" className="btn-mini claro" onClick={abrirVisto}>{Lx("Abrir la lista", "Open the list")}</button>
      </header>

      <div className="mapa-cuerpo">
        <div className="mapa-marco">
          <div className="mapa-w" ref={caja} role="region" aria-label={Lx("Mapa", "Map")} />
          <div className="mapa-fondos" role="group" aria-label={Lx("Mapa de fondo", "Base map")}>
            {fondos.map(([k, txt]) => <button key={k} type="button" aria-pressed={fondo === k} onClick={() => setFondo(k)}>{txt}</button>)}
          </div>
          <p className="mapa-privado">
            <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" /></svg>
            {Lx("Solo coordinación", "Coordination only")}
          </p>
        </div>

        <aside className="mapa-lado" aria-label={Lx("Avistamientos", "Sightings")}>
          <div className="mapa-filtros" role="group" aria-label={Lx("Filtrar por estado", "Filter by status")}>
            {filtros.map(([k, txt, num, c]) => (
              <button key={k || "todos"} type="button" aria-pressed={filtro === k} onClick={() => { setFiltro(k); setSel(""); mapa.current?.closePopup(); encuadrado.current = false; }}>
                {c ? <span className="mapa-punto" style={{ "--c": c }} aria-hidden="true" /> : null}
                <span className="mapa-f-txt">{txt}</span><span className="mapa-f-n">{num}</span>
              </button>
            ))}
          </div>
          {vis.length ? (
            <ol className="mapa-lista">
              {vis.map((a) => {
                const d = a.data, est = ESTADOS[a.estado] ? a.estado : "nuevo";
                return (
                  <li key={a.id}>
                    <button type="button" className={sel === a.id ? "sel" : ""} aria-current={sel === a.id ? "true" : undefined} onClick={() => elegir(a)}>
                      <span className="mapa-punto" style={{ "--c": COLOR[est] }} aria-hidden="true" />
                      <span className="mapa-l-txt">
                        <span className="mapa-l-lugar">{d.lugar || Lx("Sin nombre de lugar", "No place name")}</span>
                        <span className="mapa-l-meta">{[fechaCorta(d.fecha, lang), d.firma].filter(Boolean).join(" · ")}</span>
                      </span>
                      <span className="mapa-l-est">{ESTADOS[est][en ? 1 : 0]}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          ) : <p className="mapa-vacio">{lista.length ? Lx("Ningún avistamiento con este estado.", "No sightings with this status.") : Lx("Todavía no ha llegado ningún avistamiento.", "No sightings have arrived yet.")}</p>}
          <p className="mapa-nota">{Lx("No hagas capturas ni compartas este mapa: los traficantes de fauna buscan estos sitios.", "Don't screenshot or share this map: wildlife traffickers look for these spots.")}</p>
        </aside>
      </div>
    </section>
  );
}
