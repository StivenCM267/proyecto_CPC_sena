import { useEffect } from "react";
import { Link } from "react-router-dom";
import { LEGAL, RUTAS_LEGALES } from "../data/legal";
import LegalDocument from "../components/legal/LegalDocument";

// Página completa de un documento legal: /terminos-y-condiciones y /politica-de-privacidad
export default function LegalPage({ doc }) {
  const documento = LEGAL[doc];
  useEffect(() => {
    const anterior = document.title;
    document.title = documento.titulo + " | CPC Turismo";
    return () => {
      document.title = anterior;
    };
  }, [documento]);
  return (
    <main className="legal-page">
      <div className="legal-page-inner">
        <nav className="legal-switch" aria-label="Documentos legales">
          {Object.values(LEGAL).map((d) => (
            <Link
              key={d.clave}
              to={RUTAS_LEGALES[d.clave]}
              className={"legal-tab" + (doc === d.clave ? " active" : "")}
              aria-current={doc === d.clave ? "page" : undefined}
            >
              {d.titulo}
            </Link>
          ))}
        </nav>
        <h1>{documento.titulo}</h1>
        <p className="legal-lead">{documento.resumen}</p>
        <LegalDocument doc={doc} />
      </div>
    </main>
  );
}
