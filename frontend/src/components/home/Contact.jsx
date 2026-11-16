import { Link } from "react-router-dom";
import { useState } from "react";
import { api } from "../../services/api";
import { Feedback } from "../common/Feedback";
export default function Contact() {
  const [faq, setFaq] = useState(null),
    [contactError, setContactError] = useState(""),
    [contactMessage, setContactMessage] = useState(""),
    [newsError, setNewsError] = useState(""),
    [newsMessage, setNewsMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [newsBusy, setNewsBusy] = useState(false);
  async function sendContact(e) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setContactError("");
    setContactMessage("");
    try {
      const r = await api("/contact", {
        method: "POST",
        body: Object.fromEntries(new FormData(form)),
      });
      setContactMessage(r.message);
      form.reset();
    } catch (e) {
      setContactError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function subscribe(e) {
    e.preventDefault();
    const form = e.currentTarget;
    setNewsBusy(true);
    setNewsError("");
    setNewsMessage("");
    try {
      const r = await api("/newsletter", {
        method: "POST",
        body: Object.fromEntries(new FormData(form)),
      });
      setNewsMessage(r.message);
      form.reset();
    } catch (e) {
      setNewsError(e.message);
    } finally {
      setNewsBusy(false);
    }
  }
  return (
    <>
      <section
        className="section contact-section"
        id="contacto"
        aria-labelledby="contact-heading"
      >
        <div className="container">
          <div className="section-header">
            <h2 className="section-title" id="contact-heading">
              Hablemos de tu próxima aventura
            </h2>
            <p className="section-sub">
              Estamos listos para ayudarte a planear la experiencia perfecta.
              Escríbenos, llámanos o visítanos.
            </p>
          </div>

          <div className="contact-main-grid">
            <div className="contact-form-card">
              <div className="form-card-header">
                <div>
                  <div className="form-title">Envíanos un mensaje</div>
                  <p className="form-subtitle">
                    Te respondemos en menos de 24 horas
                  </p>
                </div>
              </div>
              <form
                className="contact-form"
                id="contactForm"
                aria-label="Formulario de contacto"
                onSubmit={sendContact}
              >
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" htmlFor="contactNombre">
                      Nombre completo{" "}
                      <span className="form-required" aria-hidden="true">
                        *
                      </span>
                    </label>
                    <div className="form-input-wrap">
                      <input
                        className="form-input"
                        id="contactNombre"
                        type="text"
                        placeholder="Ej: María García López"
                        required={true}
                        autoComplete="name"
                        aria-required="true"
                        name="name"
                      />
                      <i
                        className="ti ti-check form-input-check"
                        aria-hidden="true"
                      ></i>
                    </div>
                    <span
                      className="form-error"
                      id="nombreError"
                      role="alert"
                      aria-live="polite"
                    ></span>
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="contactEmail">
                      Correo electrónico{" "}
                      <span className="form-required" aria-hidden="true">
                        *
                      </span>
                    </label>
                    <div className="form-input-wrap">
                      <input
                        className="form-input"
                        id="contactEmail"
                        type="email"
                        placeholder="tu@correo.com"
                        required={true}
                        autoComplete="email"
                        aria-required="true"
                        name="email"
                      />
                      <i
                        className="ti ti-check form-input-check"
                        aria-hidden="true"
                      ></i>
                    </div>
                    <span
                      className="form-error"
                      id="emailError"
                      role="alert"
                      aria-live="polite"
                    ></span>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="contactAsunto">
                    Asunto{" "}
                    <span className="form-required" aria-hidden="true">
                      *
                    </span>
                  </label>
                  <div className="form-input-wrap">
                    <select
                      className="form-input form-select"
                      id="contactAsunto"
                      required={true}
                      aria-required="true"
                      name="subject"
                    >
                      <option value="" disabled={true}>
                        Selecciona el motivo de contacto
                      </option>
                      <option value="cotizacion">
                        💰 Solicitar cotización de plan
                      </option>
                      <option value="prom11">🎓 Información Prom 11</option>
                      <option value="excursion">
                        🏔️ Excursiones y aventura
                      </option>
                      <option value="grupos">👥 Planes para grupos</option>
                      <option value="otro">💬 Otro motivo</option>
                    </select>
                    <i
                      className="ti ti-chevron-down form-select-arrow"
                      aria-hidden="true"
                    ></i>
                  </div>
                  <span
                    className="form-error"
                    id="asuntoError"
                    role="alert"
                    aria-live="polite"
                  ></span>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="contactMsg">
                    Mensaje{" "}
                    <span className="form-required" aria-hidden="true">
                      *
                    </span>
                  </label>
                  <div className="form-input-wrap form-textarea-wrap">
                    <textarea
                      className="form-input form-textarea"
                      id="contactMsg"
                      placeholder="Cuéntanos sobre tu viaje ideal: destino, fechas, número de personas, presupuesto…"
                      required={true}
                      rows="4"
                      aria-required="true"
                      maxLength="600"
                      name="message"
                      minLength="10"
                    ></textarea>
                  </div>
                  <span
                    className="form-error"
                    id="msgError"
                    role="alert"
                    aria-live="polite"
                  ></span>
                </div>
                <button
                  className="btn-send"
                  type="submit"
                  id="btnSend"
                  aria-label="Enviar mensaje de contacto"
                  disabled={busy}
                >
                  Enviar mensaje
                  <span className="btn-send-shimmer" aria-hidden="true"></span>
                </button>

                <Feedback error={contactError} message={contactMessage} />
              </form>
            </div>

            <aside
              className="contact-aside"
              aria-labelledby="contact-aside-title"
            >
              <div>
                <h3 className="contact-aside-title" id="contact-aside-title">
                  Canales de atención
                </h3>
                <p className="contact-aside-sub">
                  Elige el canal que prefieras. Te respondemos en menos de 24
                  horas.
                </p>
              </div>
              <div className="contact-info-strip">
                <a
                  href="mailto:caminates.col@gmail.com"
                  className="cinfo-card"
                  aria-label="Enviar correo electrónico"
                >
                  <div className="cinfo-icon cinfo-icon--blue">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="2" y="4" width="20" height="16" rx="2"></rect>
                      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path>
                    </svg>
                  </div>
                  <div className="cinfo-body">
                    <span className="cinfo-label">Correo electrónico</span>
                    <span className="cinfo-value">caminates.col@gmail.com</span>
                  </div>
                </a>

                <a
                  href="https://w.app/k0myt7"
                  className="cinfo-card"
                  target="_blank"
                  rel="noopener"
                  aria-label="Contactar por WhatsApp"
                >
                  <div className="cinfo-icon cinfo-icon--green">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"></path>
                    </svg>
                  </div>
                  <div className="cinfo-body">
                    <span className="cinfo-label">Teléfono / WhatsApp</span>
                    <span className="cinfo-value">+57 319 3288672</span>
                  </div>
                </a>

                <div
                  className="cinfo-card cinfo-card--static"
                  aria-label="Dirección de oficina"
                >
                  <div className="cinfo-icon cinfo-icon--yellow">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z"></path>
                      <circle cx="12" cy="10" r="3"></circle>
                    </svg>
                  </div>
                  <div className="cinfo-body">
                    <span className="cinfo-label">Dirección</span>
                    <span className="cinfo-value">Bogotá, Colombia</span>
                  </div>
                </div>

                <div
                  className="cinfo-card cinfo-card--static"
                  aria-label="Horario de atención"
                >
                  <div className="cinfo-icon cinfo-icon--red">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <circle cx="12" cy="12" r="10"></circle>
                      <polyline points="12 6 12 12 16 14"></polyline>
                    </svg>
                  </div>
                  <div className="cinfo-body">
                    <span className="cinfo-label">Horario de atención</span>
                    <span className="cinfo-value">Lun–Dom · 7am – 9pm</span>
                  </div>
                  <span
                    className="cinfo-badge-live"
                    aria-label="Disponible ahora"
                  >
                    En línea
                  </span>
                </div>
              </div>

              <a
                href="https://w.app/k0myt7"
                className="whatsapp-card"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Chatear con CPC Turismo en WhatsApp"
              >
                <div className="wa-pulse-ring" aria-hidden="true"></div>
                <div className="wa-icon" aria-hidden="true">
                  <svg
                    width="26"
                    height="26"
                    viewBox="0 0 24 24"
                    fill="#25D366"
                    aria-hidden="true"
                  >
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"></path>
                  </svg>
                </div>
                <div className="wa-text">
                  <div className="wa-title">Chat en WhatsApp</div>
                  <div className="wa-sub">
                    Respuesta inmediata · Lun–Dom 7am–9pm
                  </div>
                </div>
                <div className="wa-cta-badge" aria-hidden="true">
                  Abrir chat
                </div>
              </a>
            </aside>
          </div>

          <div className="faq-card" role="region" aria-labelledby="faq-heading">
            <div className="faq-title" id="faq-heading">
              Preguntas frecuentes
            </div>
            <div className="faq-grid">
              <div className="faq-pair">
                <div
                  className="faq-item"
                  data-faq="0"
                  tabIndex="0"
                  role="button"
                  aria-controls="faqAnswer0"
                  onClick={() => setFaq(faq === 0 ? null : 0)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setFaq(faq === 0 ? null : 0);
                    }
                  }}
                  aria-expanded={faq === 0}
                >
                  <span className="faq-q">¿Qué incluye el plan padrino?</span>
                  <svg
                    className="faq-icon"
                    xmlns="http://www.w3.org/2000/svg"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </div>
                <div className="faq-answer" id="faqAnswer0" hidden={faq !== 0}>
                  El Plan Padrino incluye financiación en cuotas, coordinador
                  exclusivo, seguro viajero, transporte y alojamiento en hoteles
                  seleccionados.
                </div>
              </div>
              <div className="faq-pair">
                <div
                  className="faq-item"
                  data-faq="1"
                  tabIndex="0"
                  role="button"
                  aria-controls="faqAnswer1"
                  onClick={() => setFaq(faq === 1 ? null : 1)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setFaq(faq === 1 ? null : 1);
                    }
                  }}
                  aria-expanded={faq === 1}
                >
                  <span className="faq-q">¿Puedo cancelar mi reserva?</span>
                  <svg
                    className="faq-icon"
                    xmlns="http://www.w3.org/2000/svg"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </div>
                <div className="faq-answer" id="faqAnswer1" hidden={faq !== 1}>
                  Sí, puedes cancelar hasta 15 días antes del viaje con
                  reembolso del 80%. Menos de 15 días aplica política especial
                  según el plan.
                </div>
              </div>
              <div className="faq-pair">
                <div
                  className="faq-item"
                  data-faq="2"
                  tabIndex="0"
                  role="button"
                  aria-controls="faqAnswer2"
                  onClick={() => setFaq(faq === 2 ? null : 2)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setFaq(faq === 2 ? null : 2);
                    }
                  }}
                  aria-expanded={faq === 2}
                >
                  <span className="faq-q">¿Qué documentos necesito?</span>
                  <svg
                    className="faq-icon"
                    xmlns="http://www.w3.org/2000/svg"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </div>
                <div className="faq-answer" id="faqAnswer2" hidden={faq !== 2}>
                  Cédula de ciudadanía o tarjeta de identidad vigente, y para
                  San Andrés tarjeta de turismo disponible en el aeropuerto.
                </div>
              </div>
              <div className="faq-pair">
                <div
                  className="faq-item faq-item--last"
                  data-faq="3"
                  tabIndex="0"
                  role="button"
                  aria-controls="faqAnswer3"
                  onClick={() => setFaq(faq === 3 ? null : 3)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setFaq(faq === 3 ? null : 3);
                    }
                  }}
                  aria-expanded={faq === 3}
                >
                  <span className="faq-q">
                    ¿Hay planes para grupos grandes?
                  </span>
                  <svg
                    className="faq-icon"
                    xmlns="http://www.w3.org/2000/svg"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </div>
                <div
                  className="faq-answer faq-answer--last"
                  id="faqAnswer3"
                  hidden={faq !== 3}
                >
                  ¡Claro! Tenemos planes especiales para grupos de 20 a 200
                  personas con descuentos exclusivos y coordinador dedicado.
                </div>
              </div>
            </div>
          </div>

          <div
            className="newsletter-section"
            role="region"
            aria-labelledby="nl-heading"
          >
            <div className="newsletter-deco" aria-hidden="true">
              <div className="nl-deco-icon nl-deco-icon--1" aria-hidden="true">
                ✈️
              </div>
              <div className="nl-deco-icon nl-deco-icon--2" aria-hidden="true">
                🗺️
              </div>
              <div className="nl-deco-icon nl-deco-icon--3" aria-hidden="true">
                ⛰️
              </div>
            </div>
            <div className="newsletter-inner">
              <div className="nl-copy">
                <span className="nl-eyebrow">Newsletter CPC Turismo</span>
                <h3 className="nl-title" id="nl-heading">
                  Recibe los mejores destinos
                  <br />
                  <span className="nl-title-accent">
                    directamente en tu bandeja
                  </span>
                </h3>
                <p className="nl-desc">
                  Únete a más de <strong>1.000 viajeros</strong> que ya reciben
                  nuestras novedades cada semana.
                </p>
                <ul
                  className="nl-benefits"
                  aria-label="Beneficios de suscripción"
                >
                  <li className="nl-benefit">
                    <span>
                      Promociones y descuentos exclusivos para suscriptores
                    </span>
                  </li>
                  <li className="nl-benefit">
                    <span>Nuevos destinos y planes antes que nadie</span>
                  </li>
                  <li className="nl-benefit">
                    <span>Fotos, guías y contenido especial de viajes</span>
                  </li>
                  <li className="nl-benefit">
                    <span>Novedades del sitio y actualizaciones de planes</span>
                  </li>
                </ul>
                <p className="nl-privacy">
                  Sin spam. Puedes darte de baja en cualquier momento.
                </p>
              </div>

              <div className="nl-form-block">
                <div className="nl-form-card">
                  <div className="nl-form-header" aria-hidden="true">
                    <span>¡Suscríbete gratis!</span>
                  </div>
                  <form
                    className="nl-form"
                    id="nlForm"
                    aria-label="Formulario de suscripción al newsletter"
                    onSubmit={subscribe}
                  >
                    <div className="nl-field-group">
                      <label className="nl-field-label" htmlFor="nlNombre">
                        Tu nombre
                      </label>
                      <input
                        className="nl-input"
                        id="nlNombre"
                        type="text"
                        placeholder="Ej: Juan Pérez"
                        autoComplete="given-name"
                        aria-label="Nombre para newsletter"
                        name="name"
                      />
                    </div>
                    <div className="nl-field-group">
                      <label className="nl-field-label" htmlFor="nlEmail">
                        Correo electrónico <span aria-hidden="true">*</span>
                      </label>
                      <input
                        className="nl-input"
                        id="nlEmail"
                        type="email"
                        placeholder="tu@correo.com"
                        required={true}
                        autoComplete="email"
                        aria-label="Correo electrónico para newsletter"
                        aria-required="true"
                        name="email"
                      />
                      <span
                        className="nl-input-error"
                        id="nlEmailError"
                        role="alert"
                        aria-live="polite"
                      ></span>
                    </div>
                    <button
                      className="nl-btn"
                      type="submit"
                      aria-label="Suscribirse al newsletter"
                      disabled={newsBusy}
                    >
                      Suscribirme ahora
                      <span className="nl-btn-shine" aria-hidden="true"></span>
                    </button>
                    <p className="nl-form-note">
                      Más de 1.000 viajeros ya están suscritos
                    </p>
                    <Feedback error={newsError} message={newsMessage} />
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
