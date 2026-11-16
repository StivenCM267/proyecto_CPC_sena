import { useState } from "react";
export default function Leo() {
  const [open, setOpen] = useState(false),
    [question, setQuestion] = useState(""),
    [messages, setMessages] = useState([
      { role: "bot", text: "¡Hola! Soy Leo. ¿A dónde quieres viajar hoy?" },
    ]);
  function send(text) {
    if (!text.trim()) return;
    const q = text.toLowerCase();
    const answer =
      q.includes("pago") || q.includes("precio")
        ? "Puedes consultar los precios en Planes. Para coordinar abonos, escribe a la agencia."
        : q.includes("contacto")
          ? "Puedes escribirnos por WhatsApp desde la sección Contacto."
          : q.includes("prom")
            ? "Consulta con la agencia los planes de grado y las condiciones del Plan Padrino de tu colegio."
            : "Explora nuestros destinos en Planes o arma tu viaje a medida. Soy un asistente de respuestas básicas.";
    setMessages((m) => [
      ...m,
      { role: "usuario", text },
      { role: "bot", text: answer },
    ]);
    setQuestion("");
  }
  return (
    <>
      <div className="leo-wrapper" id="leoWrapper" aria-live="polite">
        <div className="leo-burbuja" id="leoBurbuja" aria-hidden="true">
          <span className="leo-burbuja-nombre">¡Soy Leo! 🦁</span>
          ¿A dónde quieres viajar hoy?
        </div>
        <div
          className="leo-figure"
          id="leoFigure"
          role="button"
          tabIndex="0"
          aria-label="Leo, asistente virtual de CPC Turismo"
          aria-controls="leoPanel"
          onClick={() => setOpen(!open)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setOpen(!open);
            }
          }}
          aria-expanded={open}
        >
          <div className="leo-pulse" id="leoPulse" aria-hidden="true"></div>
          <div className="leo-badge" id="leoBadge" aria-label="1 mensaje nuevo">
            1
          </div>
          <img
            src="/imagenes/Mascota_CPC.webp"
            alt="Leo, mascota de CPC Turismo"
            draggable="false"
          />
        </div>
      </div>
      <div
        id="leoPanel"
        role="dialog"
        aria-modal="true"
        aria-label="Chat con Leo"
        className={"leo-panel" + (open ? " abierto" : "")}
        inert={!open}
      >
        <div className="leo-panel-header">
          <div
            className="leo-avatar-mini"
            id="leoAvatarMini"
            aria-hidden="true"
          >
            <img src="/imagenes/Mascota_CPC.webp" alt="" />
          </div>
          <div className="leo-panel-info">
            <div className="leo-panel-nombre">Leo — Asistente CPC 🦁</div>
            <div className="leo-panel-estado">
              <div className="leo-dot" aria-hidden="true"></div>
              <span className="leo-estado-texto">
                En línea · responde al instante
              </span>
            </div>
          </div>
          <button
            className="leo-cerrar"
            id="leoCerrar"
            type="button"
            aria-label="Cerrar chat"
            onClick={() => setOpen(false)}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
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
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
        <div className="leo-sugerencias" id="leoSugerencias" role="list">
          <button
            className="leo-chip"
            type="button"
            data-msg="¿Cuáles son sus destinos?"
            role="listitem"
            onClick={() => send("¿Cuáles son sus destinos?")}
          >
            🗺️ Destinos
          </button>
          <button
            className="leo-chip"
            type="button"
            data-msg="¿Cuánto cuestan los planes?"
            role="listitem"
            onClick={() => send("¿Cuánto cuestan los planes?")}
          >
            💰 Precios
          </button>
          <button
            className="leo-chip"
            type="button"
            data-msg="Información de Prom 11"
            role="listitem"
            onClick={() => send("Información de Prom 11")}
          >
            🎓 Prom 11
          </button>
          <button
            className="leo-chip"
            type="button"
            data-msg="¿Cómo los contacto?"
            role="listitem"
            onClick={() => send("¿Cómo los contacto?")}
          >
            📞 Contacto
          </button>
        </div>
        <div className="leo-body" id="leoBody" role="log" aria-live="polite">
          {messages.map((m, i) => (
            <div key={i} className={"leo-msg " + m.role}>
              {m.role === "bot" && (
                <div className="leo-msg-avatar">
                  <img src="/imagenes/Mascota_CPC.webp" alt="" />
                </div>
              )}
              <div className="leo-bubble">{m.text}</div>
            </div>
          ))}
        </div>
        <div className="leo-input-row">
          <input
            className="leo-input"
            id="leoInput"
            type="text"
            placeholder="Escríbele a Leo..."
            maxLength="300"
            aria-label="Mensaje para Leo"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") send(question);
            }}
          />
          <button
            className="leo-send"
            id="leoSend"
            type="button"
            aria-label="Enviar mensaje"
            onClick={() => send(question)}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="22" y1="2" x2="11" y2="13"></line>
              <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
            </svg>
          </button>
        </div>
      </div>
    </>
  );
}
