import { useEffect, useRef, useState } from "react";
import { LEGAL, RUTAS_LEGALES } from "../../data/legal";
import LegalDocument from "./LegalDocument";

// Ventana para leer los términos y la política SIN salir de la página (así no se pierde lo que ya
// escribiste en el registro). Con `onAccept` muestra además el botón "Aceptar y continuar".
export default function LegalModal({ initial = "terminos", onClose, onAccept }) {
  const [doc, setDoc] = useState(initial);
  const cuerpo = useRef(null);
  const cerrar = useRef(null);

  useEffect(() => {
    const anterior = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    cerrar.current?.focus();
    const alTeclear = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", alTeclear);
    return () => {
      document.removeEventListener("keydown", alTeclear);
      document.body.style.overflow = overflow;
      anterior?.focus?.();
    };
  }, [onClose]);

  const elegir = (clave) => {
    setDoc(clave);
    cuerpo.current?.scrollTo({ top: 0 });
  };

  return (
    <div
      className="legal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legalModalTitle"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="legal-modal">
        <div className="legal-modal-head">
          <h2 id="legalModalTitle">{LEGAL[doc].titulo}</h2>
          <button
            ref={cerrar}
            type="button"
            className="legal-close"
            aria-label="Cerrar"
            onClick={onClose}
          >
            ×
          </button>
        </div>
        <div className="legal-tabs" role="tablist">
          {Object.values(LEGAL).map((d) => (
            <button
              key={d.clave}
              type="button"
              role="tab"
              aria-selected={doc === d.clave}
              className={"legal-tab" + (doc === d.clave ? " active" : "")}
              onClick={() => elegir(d.clave)}
            >
              {d.titulo}
            </button>
          ))}
        </div>
        <div className="legal-modal-body" ref={cuerpo}>
          <LegalDocument doc={doc} />
        </div>
        <div className="legal-modal-foot">
          <a
            className="legal-full"
            href={RUTAS_LEGALES[doc]}
            target="_blank"
            rel="noopener noreferrer"
          >
            Abrir en una página
          </a>
          <div className="legal-actions">
            <button type="button" className="legal-btn" onClick={onClose}>
              Cerrar
            </button>
            {onAccept && (
              <button
                type="button"
                className="legal-btn legal-btn--primary"
                onClick={onAccept}
              >
                Aceptar y continuar
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
