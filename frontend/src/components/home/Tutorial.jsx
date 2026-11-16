import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
const MASCOT_STATES = {
  wave: "mascota/mascota_saludando.png",
  jump: "mascota/mascota_saltando.png",
  point: "mascota/mascota_senalando.png",
  think: "mascota/mascota_pensando.png",
  celebrate: "mascota/mascota_celebrando.png",
  surprise: "mascota/mascota_sorprendido.png",
  bye: "mascota/mascota_despedida.png",
  idle: "imagenes/Mascota_CPC.webp",
};

/**
 * Pasos del tutorial.
 * targetId    → ID del elemento a resaltar (null = sin spotlight/flecha)
 * arrowLabel  → texto que aparece en la flecha apuntadora
 * arrowSide   → 'top'|'bottom'|'left'|'right' — desde dónde apunta la flecha
 * message     → texto de la burbuja (admite HTML básico)
 * mascotState → animación de la mascota
 * scrollTo    → true = hace scroll al elemento antes de mostrarlo
 * spotPadding → px de margen alrededor del spotlight
 */
const STEPS = [
  {
    targetId: "siteHeader",
    arrowLabel: "¡Menú principal!",
    arrowSide: "bottom",
    message: (
      <>
        ¡Bienvenido! 🗺️ Esta es la <strong>barra de navegación</strong>. Desde
        aquí puedes ir a{" "}
        <strong>
          Inicio, Información, Nuestro Catalogo de planes y Contacto
        </strong>
        . También están los botones para iniciar sesión o registrarte.
      </>
    ),
    mascotState: "wave",
    scrollTo: false,
    spotPadding: 0,
  },
  {
    targetId: "informacion",
    arrowLabel: "¡Servicios aquí!",
    arrowSide: "top",
    message: (
      <>
        En la sección de <strong>Información</strong> encontrarás todos nuestros
        servicios turísticos 🏔️. Excursiones, deportes extremos y los mejores
        destinos de Colombia al alcance de un clic.
      </>
    ),
    mascotState: "point",
    scrollTo: true,
    spotPadding: 16,
  },
  {
    targetId: "planes",
    arrowLabel: "¡Planes destacados!",
    arrowSide: "top",
    message: (
      <>
        Aquí están nuestros <strong>Planes Destacados</strong> 🎒. Puedes
        filtrarlos por categoría, ver los detalles de cada plan y calcular el
        precio según el número de viajeros. ¡Hay planes para todos!
      </>
    ),
    mascotState: "think",
    scrollTo: true,
    spotPadding: 16,
  },
  {
    targetId: "contacto",
    arrowLabel: "¡Escríbenos aquí!",
    arrowSide: "top",
    message: (
      <>
        ¿Tienes preguntas o quieres reservar?{" "}
        <strong>Contáctanos directamente</strong> 📬 usando este formulario.
        Nuestro equipo te responderá lo antes posible. ¡Estamos para ti!
      </>
    ),
    mascotState: "point",
    scrollTo: true,
    spotPadding: 16,
  },
  {
    targetId: "leoWrapper",
    arrowLabel: "¡Soy Leo, pregúntame!",
    arrowSide: "top",
    message: (
      <>
        ¿Ves este botón aquí abajo? 🦁 ¡Soy <strong>Leo</strong>, tu asistente
        virtual! Puedes preguntarme sobre destinos, precios, planes y todo lo
        que necesites de <strong>CPC Turismo</strong>.
      </>
    ),
    mascotState: "celebrate",
    scrollTo: false,
    spotPadding: 10,
  },
  {
    targetId: null,
    arrowLabel: null,
    arrowSide: null,
    message: (
      <>
        Y no olvides seguirnos en <strong>redes sociales</strong> 📱 para
        enterarte de ofertas exclusivas, nuevos destinos y aventuras increíbles.
        ¡Nos encontrarás en Instagram, Facebook, TikTok y WhatsApp! 🌟
      </>
    ),
    mascotState: "wave",
    scrollTo: false,
    spotPadding: 12,
  },
];

export default function Tutorial() {
  const [stage, setStage] = useState("closed"),
    [index, setIndex] = useState(0),
    [repeat, setRepeat] = useState(
      !!localStorage.getItem("cpc_tutorial_done_v2"),
    ),
    [rect, setRect] = useState(null);
  const step = STEPS[index],
    running = stage === "tour",
    visible = stage !== "closed";
  useEffect(() => {
    if (!localStorage.getItem("cpc_tutorial_done_v2")) {
      const timer = setTimeout(() => setStage("welcome"), 1800);
      return () => clearTimeout(timer);
    }
  }, []);
  useEffect(() => {
    if (!running) {
      setRect(null);
      return;
    }
    const target = document.getElementById(step.targetId);
    if (step.scrollTo)
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
    const position = () => setRect(target?.getBoundingClientRect() || null);
    position();
    window.addEventListener("scroll", position);
    window.addEventListener("resize", position);
    return () => {
      window.removeEventListener("scroll", position);
      window.removeEventListener("resize", position);
    };
  }, [running, index]);
  function done(finish = false) {
    localStorage.setItem("cpc_tutorial_done_v2", "done");
    setStage(finish ? "finish" : "closed");
    setRepeat(true);
  }
  useEffect(() => {
    const key = (e) => {
      if (e.key === "Escape" && visible) done();
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [visible]);
  const last = index === STEPS.length - 1;
  const next = () => (last ? done(true) : setIndex((i) => i + 1));
  const pad = step.spotPadding || 12;
  return createPortal(
    <>
      <div id="tutOverlay" className={visible ? "active" : ""} />
      <div
        id="tutSpotlight"
        className={running && rect ? "active" : ""}
        style={
          rect
            ? {
                top: rect.top - pad,
                left: rect.left - pad,
                width: rect.width + pad * 2,
                height: rect.height + pad * 2,
              }
            : undefined
        }
      />
      <div
        id="tutArrow"
        className={running && rect ? "active" : ""}
        style={
          rect
            ? {
                left: rect.left + rect.width / 2,
                top: Math.max(10, rect.top - pad - 60),
              }
            : undefined
        }
      >
        <>
          <div className="tut-arrow-label">{step.arrowLabel}</div>
          <div className="tut-arrow-shaft"></div>
          <div className="tut-arrow-head"></div>
        </>
      </div>
      <div
        id="tutMascot"
        className={visible ? "visible" : ""}
        aria-hidden="true"
      >
        <img
          src={
            "/" +
            MASCOT_STATES[
              stage === "welcome"
                ? "wave"
                : stage === "finish"
                  ? "celebrate"
                  : step.mascotState
            ]
          }
          alt="Leo, mascota de CPC Turismo"
          draggable={false}
        />
      </div>
      <div
        id="tutBubble"
        className={running ? "active" : ""}
        role="dialog"
        aria-label="Tutorial de CPC Turismo"
      >
        <>
          <div className="tut-bubble-header">
            <div className="tut-bubble-icon">🦁</div>
            <div className="tut-bubble-name">Leo — Tu guía CPC</div>
            <div className="tut-bubble-step">
              Paso {index + 1} de {STEPS.length}
            </div>
          </div>
          <div className="tut-progress-bar">
            <div
              className="tut-progress-fill"
              style={{ width: `${((index + 1) / STEPS.length) * 100}%` }}
            ></div>
          </div>
          <div className="tut-bubble-text">{step.message}</div>
          <div className="tut-controls">
            <button className="tut-btn tut-btn-skip" onClick={() => done()}>
              Omitir
            </button>
            <button
              className="tut-btn tut-btn-prev"
              disabled={index === 0}
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
            >
              ← Ant.
            </button>
            <button
              className={
                "tut-btn " + (last ? "tut-btn-finish" : "tut-btn-next")
              }
              onClick={next}
            >
              {last ? "¡Finalizar! 🎉" : "Siguiente →"}
            </button>
          </div>
        </>
      </div>
      <div id="tutWelcome" className={stage === "welcome" ? "active" : ""}>
        <div
          className="tut-welcome-card"
          role="dialog"
          aria-modal="true"
          aria-label="Bienvenida"
        >
          <div className="tut-welcome-mascot">
            <img src={"/" + MASCOT_STATES.wave} alt="Leo saluda" />
          </div>
          <div className="tut-welcome-title">
            ¡Hola! 👋 Soy <span>Leo</span>
          </div>
          <div className="tut-welcome-text">
            Bienvenido a <strong>CPC Turismo</strong>. Soy tu guía virtual y en
            menos de un minuto te mostraré todo lo que puedes hacer aquí. 🗺️🦁
          </div>
          <div className="tut-welcome-btns">
            <button
              className="tut-welcome-start"
              onClick={() => {
                setIndex(0);
                setStage("tour");
              }}
            >
              ¡Vamos! 🚀
            </button>
            <button className="tut-welcome-skip" onClick={() => done()}>
              Omitir tour
            </button>
          </div>
        </div>
      </div>
      <div id="tutFinish" className={stage === "finish" ? "active" : ""}>
        <div
          className="tut-finish-card"
          role="dialog"
          aria-modal="true"
          aria-label="Tutorial completado"
        >
          <span className="tut-finish-emoji">🎉</span>
          <div className="tut-finish-title">¡Ya eres todo un explorador!</div>
          <div className="tut-finish-text">
            Has completado el tour por <strong>CPC Turismo</strong>. Ahora estás
            listo para descubrir los mejores destinos de Colombia. ¡Nos vemos en
            la aventura! 🦁✈️
          </div>
          <button className="tut-finish-btn" onClick={() => done()}>
            ¡A explorar! 🗺️
          </button>
        </div>
      </div>
      <button
        id="tutRepeatBtn"
        className={repeat && !visible ? "tut-repeat-visible" : ""}
        aria-label="Repetir el tour guiado"
        onClick={() => {
          setRepeat(false);
          setStage("welcome");
        }}
      >
        <span className="tut-repeat-icon">🦁</span>
        Repetir tour
      </button>
    </>,
    document.body,
  );
}
