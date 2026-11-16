import { Link } from "react-router-dom";
import { useState, useRef, useEffect } from "react";
import InformationModal from "./InformationModal";
import { infoData } from "../../data/information";
export default function Information() {
  const [selected, setSelected] = useState(null);
  const track = useRef(null),
    viewport = useRef(null),
    drag = useRef(null);
  const [current, setCurrent] = useState(0),
    [width, setWidth] = useState(window.innerWidth),
    [viewportWidth, setViewportWidth] = useState(0);
  const visible = width <= 600 ? 1 : width <= 900 ? 2 : 3,
    maxIndex = 6 - visible;
  const go = (i) => setCurrent(Math.max(0, Math.min(i, maxIndex)));
  useEffect(() => {
    const resize = () => {
      setWidth(window.innerWidth);
      setViewportWidth(viewport.current?.offsetWidth || 0);
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  useEffect(() => {
    setCurrent((i) => Math.min(i, maxIndex));
  }, [maxIndex]);
  return (
    <>
      <section
        className="section info-section"
        id="informacion"
        aria-labelledby="info-heading"
      >
        <div className="container">
          <div className="section-header">
            <h2 className="section-title" id="info-heading">
              Conoce las mejores Excursiones, Deportes Extremos y Destinos de
              Colombia
            </h2>
            <p className="section-sub">
              Conoce nuestra historia, y vive la adrenalina al maximo
            </p>
          </div>
        </div>

        <div
          className="info-carousel-wrapper"
          aria-label="Carrusel de información"
        >
          <button
            className="info-carousel-btn info-carousel-btn--prev"
            id="infoCarouselPrev"
            type="button"
            aria-label="Tarjeta anterior"
            onClick={() => go(current - 1)}
            disabled={current === 0}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
          </button>

          <div
            className="info-carousel-viewport"
            id="infoCarouselViewport"
            ref={viewport}
            onPointerDown={(e) => {
              drag.current = e.clientX;
            }}
            onPointerUp={(e) => {
              if (
                drag.current !== null &&
                Math.abs(e.clientX - drag.current) > 40
              )
                go(current + (e.clientX < drag.current ? 1 : -1));
              drag.current = null;
            }}
            onDragStart={(e) => e.preventDefault()}
          >
            <div
              className="info-photo-grid info-carousel-track"
              id="infoCarouselTrack"
              ref={track}
              style={{
                transform: `translateX(-${current * ((viewportWidth - 32 * (visible - 1)) / visible + 32)}px)`,
              }}
            >
              <div
                className="info-photo-card"
                data-info="historia"
                role="button"
                tabIndex="0"
                aria-label="Ver información sobre nuestra historia"
                onClick={() => setSelected(infoData.historia)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelected(infoData.historia);
                  }
                }}
              >
                <div className="ipc-photo">
                  <img
                    src="/imagenes/historia.webp"
                    alt="Foto Historia CPC Turismo"
                    className="ipc-img"
                  />
                </div>
                <div className="ipc-tear" aria-hidden="true">
                  <svg
                    viewBox="0 0 400 60"
                    preserveAspectRatio="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M0,30 C30,5 60,55 100,25 C140,-5 170,50 210,20 C250,-10 280,45 320,15 C355,-10 380,40 400,20 L400,60 L0,60 Z"
                      fill="#0C1E3E"
                    ></path>
                  </svg>
                </div>
                <div className="ipc-body">
                  <h3 className="ipc-title">Nuestra Historia</h3>
                  <p className="ipc-desc">
                    20 años explorando Colombia con pasión, llevando miles de
                    viajeros a descubrir sus rincones más mágicos.
                  </p>
                  <button className="ipc-btn" type="button">
                    Ver más
                  </button>
                </div>
              </div>

              <div
                className="info-photo-card"
                data-info="mision"
                role="button"
                tabIndex="0"
                aria-label="Ver información sobre nuestra misión"
                onClick={() => setSelected(infoData.mision)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelected(infoData.mision);
                  }
                }}
              >
                <div className="ipc-photo">
                  <img
                    src="/imagenes/mision.webp"
                    alt="Foto Misión CPC Turismo"
                    className="ipc-img"
                  />
                </div>
                <div className="ipc-tear" aria-hidden="true">
                  <svg
                    viewBox="0 0 400 60"
                    preserveAspectRatio="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M0,20 C40,50 70,0 110,35 C145,60 175,10 215,40 C255,65 285,5 325,30 C360,52 385,15 400,30 L400,60 L0,60 Z"
                      fill="#0C1E3E"
                    ></path>
                  </svg>
                </div>
                <div className="ipc-body">
                  <h3 className="ipc-title">Nuestra Misión</h3>
                  <p className="ipc-desc">
                    Crear experiencias únicas que conecten a las personas con la
                    riqueza natural y cultural de Colombia.
                  </p>
                  <button className="ipc-btn" type="button">
                    Ver más
                  </button>
                </div>
              </div>

              <div
                className="info-photo-card"
                data-info="equipo"
                role="button"
                tabIndex="0"
                aria-label="Ver información sobre nuestro equipo"
                onClick={() => setSelected(infoData.equipo)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelected(infoData.equipo);
                  }
                }}
              >
                <div className="ipc-photo">
                  <img
                    src="/imagenes/equipo.webp"
                    alt="Foto Equipo CPC Turismo"
                    className="ipc-img"
                  />
                </div>
                <div className="ipc-tear" aria-hidden="true">
                  <svg
                    viewBox="0 0 400 60"
                    preserveAspectRatio="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M0,40 C35,10 65,55 105,20 C140,-5 165,45 205,15 C245,-10 275,50 315,22 C350,-2 378,42 400,18 L400,60 L0,60 Z"
                      fill="#0C1E3E"
                    ></path>
                  </svg>
                </div>
                <div className="ipc-body">
                  <h3 className="ipc-title">Nuestro Equipo</h3>
                  <p className="ipc-desc">
                    Guías certificados, expertos en logística y apasionados por
                    el turismo que harán tu viaje perfecto.
                  </p>
                  <button className="ipc-btn" type="button">
                    Ver más
                  </button>
                </div>
              </div>

              <div
                className="info-photo-card"
                data-info="valores"
                role="button"
                tabIndex="0"
                aria-label="Ver información sobre nuestros valores"
                onClick={() => setSelected(infoData.valores)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelected(infoData.valores);
                  }
                }}
              >
                <div className="ipc-photo">
                  <img
                    src="/imagenes/valores.webp"
                    alt="Foto Valores CPC Turismo"
                    className="ipc-img"
                  />
                </div>
                <div className="ipc-tear" aria-hidden="true">
                  <svg
                    viewBox="0 0 400 60"
                    preserveAspectRatio="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M0,25 C25,50 55,5 95,35 C130,60 160,8 200,32 C240,56 270,10 310,28 C345,44 375,12 400,22 L400,60 L0,60 Z"
                      fill="#0C1E3E"
                    ></path>
                  </svg>
                </div>
                <div className="ipc-body">
                  <h3 className="ipc-title">Nuestros Valores</h3>
                  <p className="ipc-desc">
                    Responsabilidad, respeto por la naturaleza, autenticidad y
                    compromiso con cada viajero que confía en nosotros.
                  </p>
                  <button className="ipc-btn" type="button">
                    Ver más
                  </button>
                </div>
              </div>

              <div
                className="info-photo-card"
                data-info="alianzas"
                role="button"
                tabIndex="0"
                aria-label="Ver información sobre nuestras alianzas"
                onClick={() => setSelected(infoData.alianzas)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelected(infoData.alianzas);
                  }
                }}
              >
                <div className="ipc-photo">
                  <img
                    src="/imagenes/alianza.webp"
                    alt="Foto Alianzas CPC Turismo"
                    className="ipc-img"
                  />
                </div>
                <div className="ipc-tear" aria-hidden="true">
                  <svg
                    viewBox="0 0 400 60"
                    preserveAspectRatio="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M0,35 C30,8 60,50 100,18 C135,-8 165,42 205,12 C245,-14 278,48 318,20 C352,-4 380,38 400,15 L400,60 L0,60 Z"
                      fill="#0C1E3E"
                    ></path>
                  </svg>
                </div>
                <div className="ipc-body">
                  <h3 className="ipc-title">Nuestras Alianzas</h3>
                  <p className="ipc-desc">
                    Más de 280 colegios e instituciones educativas confían en
                    CPC Turismo para sus excursiones y viajes escolares.
                  </p>
                  <button className="ipc-btn" type="button">
                    Ver más
                  </button>
                </div>
              </div>

              <div
                className="info-photo-card"
                data-info="sostenibilidad"
                role="button"
                tabIndex="0"
                aria-label="Ver información sobre sostenibilidad"
                onClick={() => setSelected(infoData.sostenibilidad)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelected(infoData.sostenibilidad);
                  }
                }}
              >
                <div className="ipc-photo">
                  <img
                    src="/imagenes/sostenible.webp"
                    alt="Foto Sostenibilidad CPC Turismo"
                    className="ipc-img"
                  />
                </div>
                <div className="ipc-tear" aria-hidden="true">
                  <svg
                    viewBox="0 0 400 60"
                    preserveAspectRatio="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M0,15 C35,42 65,2 105,30 C140,55 172,5 212,28 C252,50 282,8 322,34 C357,56 382,18 400,28 L400,60 L0,60 Z"
                      fill="#0C1E3E"
                    ></path>
                  </svg>
                </div>
                <div className="ipc-body">
                  <h3 className="ipc-title">Turismo Sostenible</h3>
                  <p className="ipc-desc">
                    Cada plan que diseñamos incluye prácticas de turismo
                    responsable que preservan los ecosistemas únicos de
                    Colombia.
                  </p>
                  <button className="ipc-btn" type="button">
                    Ver más
                  </button>
                </div>
              </div>
            </div>
          </div>

          <button
            className="info-carousel-btn info-carousel-btn--next"
            id="infoCarouselNext"
            type="button"
            aria-label="Tarjeta siguiente"
            onClick={() => go(current + 1)}
            disabled={current === maxIndex}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
          </button>
          <div
            className="info-carousel-dots"
            id="infoCarouselDots"
            role="tablist"
            aria-label="Páginas del carrusel"
          >
            {Array.from({ length: Math.ceil(6 / visible) }, (_, i) => (
              <button
                key={i}
                type="button"
                className={
                  "info-carousel-dot" +
                  (i === Math.round(current / visible) ? " active" : "")
                }
                role="tab"
                aria-label={`Página ${i + 1} de ${Math.ceil(6 / visible)}`}
                aria-selected={i === Math.round(current / visible)}
                onClick={() => go(i * visible)}
              />
            ))}
          </div>
        </div>
        {selected && (
          <InformationModal data={selected} onClose={() => setSelected(null)} />
        )}
      </section>
    </>
  );
}
