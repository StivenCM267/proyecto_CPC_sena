import { LEGAL, ACTUALIZADO, datosEmpresa } from "../../data/legal";

// Texto de un documento legal (términos o privacidad). Sin título: lo pone quien lo usa.
export default function LegalDocument({ doc }) {
  const documento = LEGAL[doc];
  return (
    <div className="legal-doc">
      <p className="legal-updated">Última actualización: {ACTUALIZADO}</p>
      {documento.secciones.map((s) => (
        <section key={s.id} id={s.id} className="legal-section">
          <h2>{s.titulo}</h2>
          {s.bloques.map((b, i) =>
            typeof b === "string" ? (
              <p key={i}>{b}</p>
            ) : b.lista ? (
              <ul key={i}>
                {b.lista.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : (
              <address key={i} className="legal-company">
                {datosEmpresa().map((linea) => (
                  <span key={linea}>{linea}</span>
                ))}
              </address>
            ),
          )}
        </section>
      ))}
    </div>
  );
}
