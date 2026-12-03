import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { preguntarALeo } from "../../services/leoService";
import "./leo.css";

const MASCOTA = "/imagenes/Mascota_CPC.webp";
// Poses disponibles en /public/mascota (mascota_<pose>.png). Cualquier otra cosa usa la imagen normal.
const POSES = ["saludando", "senalando", "pensando", "celebrando", "despedida", "sorprendido", "saltando"];
const avatarDe = (animo) => (POSES.includes(animo) ? `/mascota/mascota_${animo}.png` : MASCOTA);
const ENLACES_EXTERNOS = ["https://w.app/"]; // solo se abren enlaces externos conocidos

export default function Leo() {
  const navigate = useNavigate(),
    bodyRef = useRef(null),
    inputRef = useRef(null),
    [open, setOpen] = useState(false),
    [question, setQuestion] = useState(""),
    [loading, setLoading] = useState(false),
    [messages, setMessages] = useState([
      { role: "bot", text: "¡Hola! Soy Leo. ¿A dónde quieres viajar hoy?" },
    ]);

  // Siempre mostrar el último mensaje
  useEffect(() => {
    const body = bodyRef.current;
    if (body) body.scrollTop = body.scrollHeight;
  }, [messages, loading]);

  // Al abrir el chat, el cursor queda en la caja de texto; Escape lo cierra
  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const alTeclear = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", alTeclear);
    return () => document.removeEventListener("keydown", alTeclear);
  }, [open]);

  async function send(text) {
    const mensaje = text.trim();
    if (!mensaje || loading) return;
    // Últimos mensajes para que Leo entienda "¿y para 3 personas?"
    const historial = messages
      .slice(-6)
      .map((m) => ({ rol: m.role === "bot" ? "bot" : "usuario", texto: m.text.slice(0, 500) }));
    setMessages((m) => [...m, { role: "usuario", text: mensaje }]);
    setQuestion("");
    setLoading(true);
    try {
      const r = await preguntarALeo(mensaje, historial);
      setMessages((m) => [
        ...m,
        { role: "bot", text: r.respuesta, acciones: r.acciones || [], animo: r.animo },
      ]);
    } catch (error) {
      setMessages((m) => [
        ...m,
        {
          role: "bot",
          animo: "sorprendido",
          text:
            error.status === 429
              ? error.message
              : "Ups, no pude responderte en este momento. Inténtalo de nuevo o escríbele a la agencia desde Contacto.",
          acciones: [{ etiqueta: "📬 Contacto", ruta: "/#contacto" }],
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function usarAccion(a) {
    if (a.url && ENLACES_EXTERNOS.some((p) => a.url.startsWith(p))) {
      window.open(a.url, "_blank", "noopener,noreferrer");
    } else if (a.ruta?.startsWith("/")) {
      navigate(a.ruta);
      setOpen(false);
    }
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
          <img src={MASCOTA} alt="Leo, mascota de CPC Turismo" draggable="false" />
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
          <div className="leo-avatar-mini" id="leoAvatarMini" aria-hidden="true">
            <img src={MASCOTA} alt="" />
          </div>
          <div className="leo-panel-info">
            <div className="leo-panel-nombre">Leo — Asistente CPC 🦁</div>
            <div className="leo-panel-estado">
              <div className="leo-dot" aria-hidden="true"></div>
              <span className="leo-estado-texto">En línea · responde al instante</span>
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
          {[
            ["🗺️ Destinos", "¿Cuáles son sus destinos?"],
            ["💰 Precios", "¿Cuánto cuestan los planes?"],
            ["🎓 Prom 11", "Información de Prom 11"],
            ["📞 Contacto", "¿Cómo los contacto?"],
          ].map(([etiqueta, pregunta]) => (
            <button
              key={pregunta}
              className="leo-chip"
              type="button"
              data-msg={pregunta}
              role="listitem"
              disabled={loading}
              onClick={() => send(pregunta)}
            >
              {etiqueta}
            </button>
          ))}
        </div>
        <div className="leo-body" id="leoBody" role="log" aria-live="polite" ref={bodyRef}>
          {messages.map((m, i) => (
            <div key={i} className={"leo-msg " + m.role}>
              {m.role === "bot" && (
                <div className="leo-msg-avatar">
                  <img src={avatarDe(m.animo)} alt="" />
                </div>
              )}
              {m.acciones?.length ? (
                <div className="leo-msg-col">
                  <div className="leo-bubble">{m.text}</div>
                  <div className="leo-acciones">
                    {m.acciones.map((a) => (
                      <button key={a.etiqueta} type="button" className="leo-accion" onClick={() => usarAccion(a)}>
                        {a.etiqueta}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="leo-bubble">{m.text}</div>
              )}
            </div>
          ))}
          {loading && (
            <div className="leo-msg bot" aria-label="Leo está escribiendo">
              <div className="leo-msg-avatar">
                <img src={avatarDe("pensando")} alt="" />
              </div>
              <div className="leo-bubble leo-typing">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          )}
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
            ref={inputRef}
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
            disabled={loading || !question.trim()}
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
