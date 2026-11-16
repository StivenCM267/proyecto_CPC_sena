import { Link } from "react-router-dom";
import { useState, useEffect } from "react";
export default function Hero() {
  const [slide, setSlide] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setSlide((s) => (s + 1) % 4), 9000);
    return () => clearInterval(id);
  }, []);
  return (
    <>
      <section className="hero-section" id="inicio" aria-label="Hero principal">
        <div className="hero-slides" id="heroSlides" aria-live="polite">
          <div
            className={"hero-slide" + (slide === 0 ? " active" : "")}
            aria-hidden={slide !== 0}
          >
            {slide === 0 && (
              <video
                className="slide-video"
                src="/imagenes/video2.mp4"
                poster="/imagenes/poster-video2.jpg"
                autoPlay
                muted
                loop
                playsInline
              />
            )}
          </div>
          <div
            className={"hero-slide" + (slide === 1 ? " active" : "")}
            aria-hidden={slide !== 1}
          >
            {slide === 1 && (
              <video
                className="slide-video"
                src="/imagenes/video3.mp4"
                poster="/imagenes/poster-video3.jpg"
                autoPlay
                muted
                loop
                playsInline
              />
            )}
          </div>
          <div
            className={"hero-slide" + (slide === 2 ? " active" : "")}
            aria-hidden={slide !== 2}
          >
            {slide === 2 && (
              <video
                className="slide-video"
                src="/imagenes/video4.mp4"
                poster="/imagenes/poster-video4.jpg"
                autoPlay
                muted
                loop
                playsInline
              />
            )}
          </div>
          <div
            className={"hero-slide" + (slide === 3 ? " active" : "")}
            aria-hidden={slide !== 3}
          >
            {slide === 3 && (
              <video
                className="slide-video"
                src="/imagenes/video1.mp4"
                poster="/imagenes/poster-video1.jpg"
                autoPlay
                muted
                loop
                playsInline
              />
            )}
          </div>
        </div>
        <div className="hero-overlay" aria-hidden="true"></div>
        <div className="hero-container">
          <div className="hero-content">
            <span className="hero-badge">
              <span id="heroBadgeText">
                {
                  ["Valledupar", "Cartagena", "Barranquilla", "Santa Marta"][
                    slide
                  ]
                }
              </span>
            </span>
            <h1 className="hero-title">
              Momentos Unicos <span className="hero-accent">RECUERDOS</span>
              <br />
              PASIEMPRE
            </h1>
            <p className="hero-sub">
              Experiencias inolvidables, planes memorables
              <br />y aventuras que duran toda la vida.
            </p>

            <div
              className="hero-counters"
              role="region"
              aria-label="Estadísticas"
            >
              <div className="counter">
                <div
                  className="counter-num"
                  data-target="12000"
                  data-suffix="k+"
                >
                  12k+
                </div>
                <div className="counter-label">Excursionistas</div>
              </div>
              <div className="counter">
                <div className="counter-num" data-target="48">
                  48
                </div>
                <div className="counter-label">Destinos</div>
              </div>
              <div className="counter">
                <div className="counter-num" data-target="20">
                  20
                </div>
                <div className="counter-label">Años</div>
              </div>
            </div>
          </div>

          <div
            className="hero-thumbs"
            role="tablist"
            aria-label="Seleccionar destino del carrusel"
          >
            <button
              data-slide="0"
              role="tab"
              aria-controls="heroSlides"
              onClick={() => setSlide(0)}
              className={"slide-thumb" + (slide === 0 ? " active" : "")}
              aria-selected={slide === 0}
            >
              <span>Valledupar</span>
            </button>
            <button
              data-slide="1"
              role="tab"
              aria-controls="heroSlides"
              onClick={() => setSlide(1)}
              className={"slide-thumb" + (slide === 1 ? " active" : "")}
              aria-selected={slide === 1}
            >
              <span>Cartagena</span>
            </button>
            <button
              data-slide="2"
              role="tab"
              aria-controls="heroSlides"
              onClick={() => setSlide(2)}
              className={"slide-thumb" + (slide === 2 ? " active" : "")}
              aria-selected={slide === 2}
            >
              <span>Barranquilla</span>
            </button>
            <button
              data-slide="3"
              role="tab"
              aria-controls="heroSlides"
              onClick={() => setSlide(3)}
              className={"slide-thumb" + (slide === 3 ? " active" : "")}
              aria-selected={slide === 3}
            >
              <span>Santa Marta</span>
            </button>
          </div>
        </div>

        <div className="scroll-down-hint" aria-hidden="true">
          <div className="scroll-dot"></div>
        </div>
      </section>
    </>
  );
}
