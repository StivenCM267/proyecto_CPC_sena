import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { asset } from "../../utils/format";
export default function InformationModal({ data, onClose }) {
  const ref = useRef(null),
    navigate = useNavigate();
  useEffect(() => {
    const previous = document.activeElement,
      overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.querySelector("button")?.focus();
    const key = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab") {
        const items = ref.current.querySelectorAll("button,a[href]");
        const first = items[0],
          last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", key);
      previous?.focus();
    };
  }, []);
  return (
    <div
      className="info-modal-overlay"
      id="infoModal"
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-labelledby="infoModalTitle"
      style={{ opacity: 1 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="info-modal-box">
        <button
          className="info-modal-close"
          type="button"
          onClick={onClose}
          aria-label="Cerrar modal de información"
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
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
        <div
          className={"info-modal-img " + data.imgClass}
          style={{ backgroundImage: `url('${asset(data.img)}')` }}
        />
        <div className="info-modal-content">
          <span className="info-modal-tag">{data.tag}</span>
          <h3 className="info-modal-title" id="infoModalTitle">
            {data.title}
          </h3>
          <p className="info-modal-desc">{data.desc}</p>
          <div className="info-modal-facts">
            {data.facts.map((f) => (
              <div className="info-fact" key={f.label}>
                <div className="info-fact-icon">
                  <i className={"ti " + f.icon} aria-hidden="true" />
                </div>
                <div className="info-fact-text">
                  <strong>{f.label}</strong>
                  <span>{f.sub}</span>
                </div>
              </div>
            ))}
          </div>
          <button
            className="info-modal-cta"
            type="button"
            onClick={() => {
              onClose();
              navigate("/#contacto");
            }}
          >
            Contáctanos ahora
          </button>
        </div>
      </div>
    </div>
  );
}
