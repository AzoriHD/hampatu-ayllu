import { useEffect, useRef } from "react";

/* Sapo vivo: vive en el borde de arriba de una caja (portada y pie). Pasea a ratos, se para, respira,
   parpadea, a veces mira a quien está delante de la pantalla y caza moscas. Reacciona como un sapo de verdad:
   si lo tocas, te mira o caza una mosca; si le tocas el ojo, lo cierra de golpe y se encoge; si tocas delante,
   se acerca deprisa y lanza la lengua (como a un bicho); si tocas detrás, se da la vuelta andando; si le
   insistes, se aparta. Con el ratón cerca se queda quieto, alerta. Con «reducir movimiento» se queda sentado.
   Dibujos: andar (webp animado), andar deprisa (sapo-<color>-corre.webp, el mismo paso más rápido, se carga
   al primer toque), sentado, mirando al frente (sapo-<color>-mira.webp, dibujo de Héctor), la hoja de la caza
   (sapo-<color>-caza.webp, 4×2; de ella sale también el lengüetazo), la mosca (mosca.webp) y los párpados
   (sapo-<color>-ojos.webp: medio cerrado y cerrado, sentado y mirando al frente; se pintan encima del ojo). */
const PASO = 80, ALAS = [1, 2, 3, 2], ALETEO = 55;
const FW = 293, FH = 188, OY = 40, CW = 358, CH = 228;
const MW = 40, MH = 32, AX = 18.6, AY = 13.2;
const VEL = 0.143;        // anda: anchos de sapo por segundo (lo que pide el paso del webp, 2,4 s)
const VEL_CORRE = 0.47;   // anda deprisa: el mismo paso en 0,72 s
const PUNTA = 0.96;       // hasta dónde llega la punta de la lengua, desde la cola (fracción del ancho)
const EJE = 0.4454;       // centro del cuerpo sentado: gira sobre él, así no se mueve al darse la vuelta
/* Dónde tiene el ojo (fracción del dibujo, mirando a la derecha), sentado y mirando al frente */
const OJOS = { verde: { sienta: [0.64, 0.268], mira: [0.546, 0.172] }, amarillo: { sienta: [0.641, 0.265], mira: [0.566, 0.229] } };
/* Por frame: [frame del sapo, x de la mosca, y de la mosca, alas (9 = volando, 3 = pegadas, -1 = no hay mosca), opacidad] */
const CAZA = {"amarillo":[[0,333.8,29.6,9,0.2],[0,334.2,27.5,9,0.4],[0,334.2,20.0,9,0.6],[0,318.5,29.0,3,0.8],[0,316.7,37.8,9,1],[0,329.9,27.4,9,1],[0,329.6,36.2,9,1],[0,327.9,51.4,9,1],[0,308.1,47.2,9,1],[0,310.1,50.6,3,1],[0,317.9,66.9,9,1],[0,316.1,69.7,9,1],[0,311.5,70.3,9,1],[0,296.0,83.6,9,1],[0,299.7,91.4,9,1],[0,302.8,92.0,3,1],[0,300.7,100.8,9,1],[0,295.3,110.2,9,1],[0,285.6,112.1,9,1],[0,289.2,116.6,9,1],[0,290.0,124.5,9,1],[0,288.6,127.3,3,1],[0,284.4,128.5,9,1],[0,279.4,132.9,9,1],[0,283.4,135.1,9,1],[0,284.5,133.4,9,1],[1,280.8,139.0,9,1],[2,278.8,140.8,3,1],[3,277.2,142.0,3,1],[3,277.2,142.0,3,1],[4,259.5,129.3,3,1],[5,241.7,116.6,3,1],[1,-12.5,15.0,-1,0],[0,-12.5,15.0,-1,0],[0,-12.5,15.0,-1,0],[6,-12.5,15.0,-1,0],[6,-12.5,15.0,-1,0],[7,-12.5,15.0,-1,0],[7,-12.5,15.0,-1,0],[7,-12.5,15.0,-1,0],[6,-12.5,15.0,-1,0],[0,-12.5,15.0,-1,0],[0,-12.5,15.0,-1,0],[0,-12.5,15.0,-1,0]],"verde":[[0,333.8,29.6,9,0.2],[0,334.2,27.5,9,0.4],[0,334.2,20.0,9,0.6],[0,318.5,29.0,3,0.8],[0,316.7,37.8,9,1],[0,329.9,27.4,9,1],[0,329.7,36.1,9,1],[0,327.9,51.4,9,1],[0,308.2,47.1,9,1],[0,310.2,50.5,3,1],[0,318.0,66.8,9,1],[0,316.2,69.6,9,1],[0,311.6,70.2,9,1],[0,296.2,83.5,9,1],[0,299.8,91.3,9,1],[0,303.0,91.9,3,1],[0,300.9,100.6,9,1],[0,295.5,110.0,9,1],[0,285.8,111.9,9,1],[0,289.4,116.4,9,1],[0,290.2,124.3,9,1],[0,288.9,127.1,3,1],[0,284.7,128.2,9,1],[0,279.7,132.7,9,1],[0,283.7,134.9,9,1],[0,284.8,133.2,9,1],[1,281.0,138.8,9,1],[2,279.0,140.5,3,1],[3,277.5,141.8,3,1],[3,277.5,141.8,3,1],[4,259.6,129.3,3,1],[5,241.7,116.8,3,1],[1,-12.5,15.0,-1,0],[0,-12.5,15.0,-1,0],[0,-12.5,15.0,-1,0],[6,-12.5,15.0,-1,0],[6,-12.5,15.0,-1,0],[7,-12.5,15.0,-1,0],[7,-12.5,15.0,-1,0],[7,-12.5,15.0,-1,0],[6,-12.5,15.0,-1,0],[0,-12.5,15.0,-1,0],[0,-12.5,15.0,-1,0],[0,-12.5,15.0,-1,0]]};
const LENGUA = [1, 2, 3, 3, 4, 5, 1, 0].map((f) => [f, 0, 0, -1, 0]);
/* Párpados: 1 = medio cerrado, 2 = cerrado */
const PARPADEO = [1, 2, 2, 1], DOBLE = [1, 2, 2, 1, 0, 0, 1, 2, 2, 1];
const REFLEJO = [2, 2, 2, 2, 2, 2, 2, 2, 1, 1];  // le han tocado el ojo: lo cierra de golpe y lo abre despacio
const QUIETO = new Set(["sentar", "mirar", "atento", "ojo"]);
const ALERTA = [{ scale: "1 1" }, { scale: "1.03 1.07" }, { scale: "1 1" }];
const ENCOGE = [{ scale: "1 1" }, { scale: "1.025 0.93", offset: 0.2 }, { scale: "1 1" }];
const SALTO = [{ translate: "0 0" }, { translate: "0 -14%" }, { translate: "0 0" }];
const PASITOS = [{ translate: "0 0" }, { translate: "0 -3.5%", offset: 0.22 }, { translate: "0 0", offset: 0.45 }, { translate: "0 -3.5%", offset: 0.68 }, { translate: "0 0", offset: 0.9 }, { translate: "0 0" }];
const azar = (a, b) => a + Math.random() * (b - a);

/* Toda la vida del sapo. Devuelve la función que lo para. */
function sapoVivo(raiz, color, derecha, ruta) {
  const andarin = raiz?.querySelector(".andarin"), giro = raiz?.querySelector(".giro");
  if (!andarin || !giro || matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  const sienta = raiz.querySelector(".sapo-sienta"), corre = raiz.querySelector(".sapo-corre");
  const ctx = sienta.querySelector("canvas").getContext("2d"), octx = raiz.querySelector(".parpado").getContext("2d");
  const caza = CAZA[color], ojo = OJOS[color];
  let S = 1, pista = 0, x = 0, cara = derecha ? 1 : -1;     // empieza en su punta, mirando hacia fuera
  let paso = null, cola = [], ultimo = "", paradas = 0, pendiente = null;
  let tocadas = 0, ultimoToque = -1e9, ultimaReaccion = "";
  let anim = null, parp = null, proximoParpadeo = 0, ojosPuestos = 0, poseDesde = 0;
  let px = -1e5, py = -1e5, raton = false, cerca = false;
  let hoja, mosca, ojos, hojaLista = false, ojosListos = false, correLista = false, pedida = false;
  let visible = true, raf = 0, antes = 0, vivo = true, xPuesta = NaN, caraPuesta = 0, posePuesta = "";

  const medir = () => {
    const alFondo = pista > 0 && x >= pista - 0.5;
    S = andarin.offsetWidth || 1;
    pista = Math.max(0, raiz.clientWidth - S);
    x = alFondo ? pista : Math.min(x, pista);
    if (paso && paso.t === "correr") paso.x = Math.min(paso.x, pista);
  };
  const cargar = () => {
    if (pedida) return;
    pedida = true;
    hoja = new Image(); hoja.src = `${ruta}sapo-${color}-caza.webp`;
    mosca = new Image(); mosca.src = `${ruta}mosca.webp`;
    Promise.all([hoja.decode(), mosca.decode()]).then(() => { hojaLista = true; }).catch(() => {});
  };
  const cargarCorre = () => {
    if (corre.getAttribute("src")) return;
    corre.src = `${ruta}sapo-${color}-corre.webp`;
    corre.decode().then(() => { correLista = true; }).catch(() => {});
  };
  const gesto = (k, ms, f) => { try { giro.animate(k, { duration: ms, easing: f }); } catch { /* sin Web Animations: sin gesto */ } };
  const radio = () => S * 0.5 + Math.max(56, S * 0.55);

  /* Los párpados se pintan en su propio lienzo, encima del ojo de la postura que se ve */
  const ojitos = (e) => {
    if (e === ojosPuestos) return;
    ojosPuestos = e;
    octx.clearRect(0, 0, FW, FH);
    if (e && ojosListos) octx.drawImage(ojos, ((posePuesta === "mira" ? 2 : 0) + e - 1) * FW, 0, FW, FH, 0, 0, FW, FH);
  };
  const parpadear = (sec, now, ms = 55) => { parp = { sec, ms, t0: now, pose: posePuesta }; proximoParpadeo = now + sec.length * ms + azar(2000, 6000); };
  const pose = (p, now) => {
    if (p === posePuesta) return;
    const previa = posePuesta;
    andarin.dataset.pose = p; posePuesta = p; poseDesde = now;
    parp = null; ojitos(0);
    if (p === "sienta" && (previa === "anda" || previa === "corre")) proximoParpadeo = now + (Math.random() < 0.45 ? azar(350, 800) : azar(1400, 4200));
  };

  /* La caza (con mosca) y el lengüetazo se dibujan en el lienzo de la postura sentada */
  const pintar = ([f, fx, fy, m, al], now) => {
    ctx.clearRect(0, 0, CW, CH);
    ctx.drawImage(hoja, (f % 4) * FW, Math.floor(f / 4) * FH, FW, FH, 0, OY, FW, FH);
    if (m >= 0) {
      const a = m === 9 ? ALAS[Math.floor(now / ALETEO) % ALAS.length] : m;
      ctx.globalAlpha = al; ctx.shadowColor = "rgb(255 248 232 / .9)"; ctx.shadowBlur = 5;
      ctx.drawImage(mosca, a * MW, 0, MW, MH, fx - AX, fy - AY, MW, MH);
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    }
  };
  const animar = (pasos, ms, now) => { anim = { pasos, ms, t0: now }; pintar(pasos[0], now); sienta.classList.add("cazando"); };
  const pararAnim = () => { anim = null; sienta.classList.remove("cazando"); };

  /* Cada cosa que hace es un paso: sentar, mirar, girar, andar, correr, cazar, lengua, ojo o atento */
  const iniciar = (p, now) => {
    paso = p; p.ini = now; andarin.dataset.paso = p.t;
    switch (p.t) {
      case "sentar": case "cazar": case "lengua": pose("sienta", now); break;
      case "mirar": pose("mira", now); if (p.guiño) proximoParpadeo = now + azar(450, 1100); break;
      case "andar": pose("anda", now); break;
      case "girar":
        /* si luego echa a andar, se levanta y se da la vuelta andando; si se queda, se gira sentado, a pasitos
           (si venía andando, gira andando y se sienta al acabar) */
        p.sentarse = !(cola[0] && (cola[0].t === "andar" || cola[0].t === "correr"));
        if (!p.sentarse) pose(p.rapido && correLista ? "corre" : "anda", now);
        else if (posePuesta === "mira") pose("sienta", now);
        break;
      case "correr": pose(correLista ? "corre" : "anda", now); if (p.salto) gesto(SALTO, 230, "cubic-bezier(.3,.8,.4,1)"); break;
      case "atento": pose("sienta", now); gesto(ALERTA, 260, "ease-out"); p.vistazo = Math.random() < 0.6 ? now + azar(500, 1100) : 0; cargar(); cargarCorre(); break;
      case "ojo": if (posePuesta !== "mira") pose("sienta", now); gesto(ENCOGE, 460, "ease-out"); parpadear(REFLEJO, now, 50); break;
    }
    if (p.t === "cazar") { if (hojaLista) animar(caza, PASO, now); else p.nada = true; }
    if (p.t === "lengua") { if (hojaLista) animar(LENGUA, 60, now); else p.nada = true; }
  };
  const terminado = (p, now, dt) => {
    const t = now - p.ini;
    switch (p.t) {
      case "sentar": return t >= p.ms && !anim;
      case "mirar": return t >= p.ms;
      case "cazar": case "lengua": return p.nada || !anim;
      case "ojo": return !parp;
      case "atento": {
        if (cerca) p.lejos = 0; else if (!p.lejos) p.lejos = now;
        if (p.vistazo && now >= p.vistazo && !anim) { pose("mira", now); p.vistazo = 0; p.vistazoFin = now + azar(1200, 2200); }
        if (p.vistazoFin && now >= p.vistazoFin) { pose("sienta", now); p.vistazoFin = 0; }
        if (p.lejos && now - p.lejos >= 1200 && !anim) { pose("sienta", now); return true; }
        return false;
      }
      case "girar": {
        /* se da la vuelta como un sapo: echa a andar, el cuerpo se va poniendo de frente (se estrecha)
           y sale hacia el otro lado; empieza y acaba despacio */
        const espera = p.rapido ? 30 : posePuesta === "sienta" ? 60 : 150, ms = p.rapido ? 380 : p.ms || 820;
        if (!p.volteado && t >= espera) {
          p.volteado = true;
          const d = cara;
          cara = -d; giro.style.transform = `scaleX(${cara})`; caraPuesta = cara;
          try {
            giro.animate([
              { transform: `scaleX(${d})`, easing: "cubic-bezier(.45,0,.75,.55)" },
              { transform: `scaleX(${0.36 * d})`, offset: 0.44, easing: "linear" },
              { transform: `scaleX(${-0.36 * d})`, offset: 0.56, easing: "cubic-bezier(.25,.45,.55,1)" },
              { transform: `scaleX(${-d})` },
            ], { duration: ms });
          } catch { /* sin Web Animations: se da la vuelta de golpe */ }
          if (posePuesta === "sienta") gesto(PASITOS, ms, "ease-in-out");
        }
        if (p.sentarse && posePuesta !== "sienta" && t >= espera + ms - 110) pose("sienta", now);
        return t >= espera + ms;
      }
      case "andar": {
        x += cara * VEL * S * Math.min(1, t / 260) * dt;
        if (x <= 0 || x >= pista) { x = Math.max(0, Math.min(x, pista)); return true; }
        return t >= p.ms;
      }
      case "correr": {
        const v = (correLista ? VEL_CORRE : VEL * 2.2) * S * Math.min(1, t / 120) * dt;
        if (Math.abs(p.x - x) <= v) { x = p.x; return true; }
        x += Math.sign(p.x - x) * v;
        return false;
      }
    }
    return true;
  };

  /* Lo que hace cuando nadie le molesta: anda a ratos, se para, a veces te mira o caza; en cada punta
     descansa un rato y se da la vuelta */
  const pensar = (now) => {
    if (cola.length) return iniciar(cola.shift(), now);
    const enPunta = cara > 0 ? x >= pista - 0.5 : x <= 0.5;
    if (enPunta) {
      if (ultimo !== "descanso") {
        paradas++;
        if (paradas > 1 && hojaLista && Math.random() < 0.4) {
          cola.push({ t: "cazar", libre: true }, { t: "sentar", ms: azar(1500, 2600), libre: true, descanso: true });
          return iniciar({ t: "sentar", ms: azar(800, 1800), libre: true }, now);
        }
        return iniciar({ t: "sentar", ms: paradas === 1 ? azar(2200, 3200) : azar(4200, 7000), libre: true, descanso: true }, now);
      }
      cola.push({ t: "andar", ms: azar(2600, 7000), libre: true });
      return iniciar({ t: "girar", ms: azar(780, 940) }, now);
    }
    if (ultimo === "andar") {
      const r = Math.random();
      if (r < 0.16) {
        cola.push({ t: "mirar", ms: azar(1100, 2000), libre: true, guiño: Math.random() < 0.5 }, { t: "sentar", ms: azar(400, 900), libre: true });
        return iniciar({ t: "sentar", ms: azar(250, 500), libre: true }, now);
      }
      if (r < 0.24 && hojaLista) {
        cola.push({ t: "cazar", libre: true }, { t: "sentar", ms: azar(600, 1200), libre: true });
        return iniciar({ t: "sentar", ms: azar(400, 900), libre: true }, now);
      }
      return iniciar({ t: "sentar", ms: azar(700, 2200), libre: true }, now);
    }
    return iniciar({ t: "andar", ms: azar(2600, 7000), libre: true }, now);
  };

  /* Lo que hace cuando le tocan */
  const reaccionar = (now, pasos) => {
    if (anim && (!paso || (paso.t !== "cazar" && paso.t !== "lengua"))) pararAnim();
    cola = pasos.slice(1);
    iniciar(pasos[0], now);
    arrancar();
  };
  const huir = (now, tx, cx) => {
    tocadas = 0;
    let lado = Math.abs(tx - cx) < S * 0.12 ? cara : tx < cx ? 1 : -1;   // se aparta del dedo
    const hueco = (l) => (l > 0 ? pista - x : x);
    if (hueco(lado) < S * 0.3) lado = -lado;
    if (hueco(lado) < 2) return reaccionar(now, [{ t: "sentar", ms: 100 }, { t: "mirar", ms: 1500 }, { t: "sentar", ms: 600 }]);
    const pasos = lado === cara ? [] : [{ t: "girar", rapido: true }];
    pasos.push({ t: "correr", x: x + lado * Math.min(S * 0.8, hueco(lado)), salto: lado === cara }, { t: "sentar", ms: azar(1600, 2800) });
    reaccionar(now, pasos);
  };
  const acechar = (now, tx) => {
    const base = raiz.getBoundingClientRect().left;
    const boca = (cara > 0 ? PUNTA : 2 * EJE - PUNTA) * S;    // dónde queda la punta de la lengua, desde x
    const meta = Math.max(0, Math.min(pista, tx - base - boca));
    const anda = (meta - x) * cara > 3;                        // solo se acerca hacia delante, nunca de culo
    const pasos = anda ? [{ t: "correr", x: meta }] : [];
    if (Math.abs(base + (anda ? meta : x) + boca - tx) < S * 0.3) pasos.push({ t: "sentar", ms: azar(200, 380) }, { t: "lengua" }, { t: "sentar", ms: azar(900, 1600) });
    else pasos.push({ t: "sentar", ms: azar(250, 450) }, { t: "mirar", ms: azar(1000, 1700) }, { t: "sentar", ms: 600 });
    reaccionar(now, pasos);
  };
  /* Un toque en (tx, ty): devuelve si ha hecho algo */
  const tocar = (tx, ty, now) => {
    const r = giro.getBoundingClientRect(), w = r.width, h = r.height;
    const enX = (f) => r.left + w * (cara > 0 ? f : 1 - f);     // de fracción del dibujo a la pantalla
    const cx = enX(EJE), cy = r.top + h / 2, m = Math.max(8, S * 0.07);
    const andando = posePuesta === "anda" || posePuesta === "corre";
    const delante = (tx - enX(andando ? 0.9 : 0.8)) * cara;     // pasada la frente ya es «delante»
    const detras = (enX(0.05) - tx) * cara;                     // pasada la cola
    const [ox, oy] = ojo[posePuesta === "mira" ? "mira" : "sienta"];
    const enOjo = Math.hypot(tx - enX(ox), ty - (r.top + h * oy)) < Math.max(11, S * 0.1);
    const encima = enOjo || (delante <= 0 && detras <= m && ty > r.top + h * 0.06 - m && ty < r.bottom + m);
    if (!encima && (Math.abs(ty - cy) > 1.3 * S || delante > 1.8 * S || detras > 1.8 * S)) return false;   // lejos: no va con él
    const ahora = paso ? paso.t : "";
    if (ahora === "cazar") {                        // cazando no se distrae, pero si le tocas el ojo lo cierra
      if (enOjo && !parp) parpadear(REFLEJO, now, 50);
      return true;
    }
    if (ahora === "girar" || ahora === "correr" || ahora === "lengua" || ahora === "ojo") {   // lo hará al acabar
      pendiente = { x: tx + scrollX, y: ty + scrollY };
      return true;
    }
    cargar(); cargarCorre();
    if (!encima) tocadas = 0;
    else {
      if (now - ultimoToque > 7000) tocadas = 0;
      ultimoToque = now;
      if (++tocadas >= 3) { huir(now, tx, cx); return true; }   // si le insistes, se aparta
    }
    if (enOjo) {
      reaccionar(now, [{ t: "ojo" }, posePuesta === "mira" ? { t: "mirar", ms: azar(700, 1300) } : { t: "sentar", ms: azar(1000, 1800) }, { t: "sentar", ms: azar(400, 900) }]);
    } else if (encima) {
      const pMirar = ultimaReaccion === "mirar" ? 0.3 : ultimaReaccion === "cazar" ? 0.75 : 0.55;
      const mira = !hojaLista || Math.random() < pMirar;
      ultimaReaccion = mira ? "mirar" : "cazar";
      gesto(ALERTA, 260, "ease-out");
      if (mira) reaccionar(now, [{ t: "sentar", ms: 90 }, { t: "mirar", ms: azar(1500, 2600), guiño: Math.random() < 0.6 }, { t: "sentar", ms: azar(500, 1100) }]);
      else reaccionar(now, [{ t: "sentar", ms: 140 }, { t: "cazar" }, { t: "sentar", ms: azar(700, 1400) }]);
    } else if (delante > 0) acechar(now, tx);                                             // como a un bicho
    else if (detras > m) reaccionar(now, [{ t: "girar", ms: azar(620, 720) }, { t: "sentar", ms: azar(900, 1700) }]);
    else reaccionar(now, [{ t: "sentar", ms: 100 }, { t: "mirar", ms: azar(1200, 2000) }, { t: "sentar", ms: azar(500, 1000) }]);
    return true;
  };
  const clic = (e) => {
    if (!paso || !visible || !e.detail) return;                     // detail 0: «clic» hecho con el teclado
    const el = e.target instanceof Element ? e.target : null;
    if (el && !andarin.contains(el)) {
      if (!(raiz.closest("section,footer") || document.body).contains(el)) return;   // la barra de arriba, la de abajo del móvil, ventanas…
      if (el.closest("a,button,input,select,textarea,summary,label,[role='button'],[role='dialog'],dialog")) return; // botones y enlaces van a lo suyo
      if (!getSelection()?.isCollapsed) return;                                       // estaba seleccionando texto
    }
    tocar(e.clientX, e.clientY, performance.now());
  };

  const bucle = (now) => {
    raf = 0;
    if (!vivo || !visible || document.hidden) return;
    raf = -1;   // mientras corre el bucle, arrancar() no pide otro
    const dt = Math.min(now - antes, 64) / 1000;
    antes = now;
    const r = giro.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    cerca = raton && px > -1e4 && Math.hypot(px - cx, py - cy) < radio() + (cerca ? 24 : 0);
    if (cerca && paso && paso.libre && (paso.t === "andar" || paso.t === "sentar" || paso.t === "mirar")) {
      cola = []; if (anim) pararAnim();
      iniciar({ t: "atento" }, now);
    }
    let e = 0;   // párpados: 0 abiertos, 1 medio, 2 cerrados
    if (anim) {
      const i = Math.floor((now - anim.t0) / anim.ms);
      if (i >= anim.pasos.length) { if (anim.pasos === LENGUA) proximoParpadeo = now + azar(90, 220); pararAnim(); }   // tras el lengüetazo, traga
      else {
        pintar(anim.pasos[i], now);
        const f = anim.pasos[i][0];
        if (f >= 6) { e = f === 7 ? 2 : 1; proximoParpadeo = now + azar(1800, 4200); }   // al tragar cierra los ojos
      }
    }
    if (parp) {
      const i = Math.floor((now - parp.t0) / parp.ms);
      if (i >= parp.sec.length || parp.pose !== posePuesta) parp = null; else e = Math.max(e, parp.sec[i]);
    } else if (!anim && ojosListos && (posePuesta === "sienta" || posePuesta === "mira") && now - poseDesde > 280 && paso && QUIETO.has(paso.t)
      && !(paso.ms && paso.ini + paso.ms - now < 300)) {   // no empieza un parpadeo que se quedaría a medias
      if (!proximoParpadeo) proximoParpadeo = now + azar(900, 3200);
      else if (now >= proximoParpadeo) {
        parpadear(Math.random() < 0.2 ? DOBLE : PARPADEO, now);
        e = parp.sec[0];
      }
    }
    ojitos(e);
    if (!paso || terminado(paso, now, dt)) {
      const fue = paso;
      if (fue) ultimo = fue.descanso ? "descanso" : fue.t;
      const q = pendiente;
      pendiente = null; paso = null;
      if (!q || !tocar(q.x - scrollX, q.y - scrollY, now)) pensar(now);
    }
    if (x !== xPuesta) { andarin.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`; xPuesta = x; }
    if (cara !== caraPuesta) { giro.style.transform = `scaleX(${cara})`; caraPuesta = cara; }
    raf = requestAnimationFrame(bucle);
  };
  const arrancar = () => {
    if (vivo && visible && !document.hidden && !raf) { antes = performance.now(); raf = requestAnimationFrame(bucle); }
  };

  const mover = (e) => { if (e.pointerType === "touch") return; raton = true; px = e.clientX; py = e.clientY; };
  const bajar = (e) => { if (e.pointerType === "touch") raton = false; };
  const fuera = (e) => { if (!e.relatedTarget && e.pointerType !== "touch") px = py = -1e5; };
  document.addEventListener("pointermove", mover, { passive: true });
  document.addEventListener("pointerdown", bajar, { passive: true, capture: true });
  document.addEventListener("pointerout", fuera, { passive: true });
  document.addEventListener("click", clic, true);
  document.addEventListener("visibilitychange", arrancar);
  const ro = new ResizeObserver(() => medir());
  ro.observe(raiz); ro.observe(andarin);
  const io = new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; arrancar(); }, { rootMargin: "120px 0px" });
  io.observe(raiz.parentElement || raiz);
  const espera = setTimeout(cargar, 2500);
  ojos = new Image(); ojos.src = `${ruta}sapo-${color}-ojos.webp`;
  ojos.decode().then(() => { ojosListos = true; }).catch(() => {});

  medir();
  x = derecha ? pista : 0;
  pose("sienta", performance.now()); pararAnim();
  andarin.style.transform = `translate3d(${x}px,0,0)`; xPuesta = x;
  giro.style.transform = `scaleX(${cara})`; caraPuesta = cara;
  const listo = requestAnimationFrame(() => andarin.classList.add("vivo"));
  arrancar();
  return () => {
    vivo = false;
    cancelAnimationFrame(raf); cancelAnimationFrame(listo); clearTimeout(espera);
    ro.disconnect(); io.disconnect();
    document.removeEventListener("pointermove", mover);
    document.removeEventListener("pointerdown", bajar, true);
    document.removeEventListener("pointerout", fuera);
    document.removeEventListener("click", clic, true);
    document.removeEventListener("visibilitychange", arrancar);
    andarin.classList.remove("vivo");
  };
}

export default function Paseo({ color = "amarillo", className = "", derecha = false }) {
  const raiz = useRef(null);
  useEffect(() => sapoVivo(raiz.current, color, derecha, "/img/"), [color, derecha]);
  return (
    <div className={"paseo " + className} ref={raiz} aria-hidden="true">
      <div className="andarin" data-pose="sienta"><div className="giro">
        <img className="sapo-anda" src={`/img/sapo-${color}-anda.webp`} width={FW} height={FH} alt="" draggable={false} />
        <img className="sapo-corre" width={FW} height={FH} alt="" draggable={false} />
        <img className="sapo-mira" src={`/img/sapo-${color}-mira.webp`} width={FW} height={FH} alt="" draggable={false} />
        <div className="sapo-sienta">
          <img src={`/img/sapo-${color}-sentado.webp`} width={FW} height={FH} alt="" draggable={false} />
          <canvas width={CW} height={CH} />
        </div>
        <canvas className="parpado" width={FW} height={FH} />
      </div></div>
    </div>
  );
}
