import { Link } from "react-router-dom";
export default function Footer() {
  return (
    <footer
      className="site-footer"
      role="contentinfo"
      aria-label="Pie de página"
    >
      <div className="footer-inner">
        <div className="footer-grid">
          <div className="footer-col footer-col--brand">
            <div className="footer-logo" aria-label="CPC Turismo">
              <div className="logo-mark" aria-hidden="true">
                <img
                  src="/imagenes/cpc_logo_sello.webp"
                  alt="CPC Turismo"
                  width="256"
                  height="256"
                />
              </div>

              <div className="logo-info">
                <span className="logo-text">CPC Turismo</span>
                <span className="logo-tagline">
                  Explora Colombia con nosotros
                </span>
              </div>
            </div>
            <p className="footer-about">
              Explorando Colombia con pasión desde 2010. Tu agencia de viajes de
              confianza.
            </p>
            <address className="footer-contact">
              <a
                href="mailto:info@cpcturismo.com"
                className="footer-contact-item"
              >
                caminates.col@gmail.com
              </a>
              <a href="tel:+57 3222323442" className="footer-contact-item">
                +57 322 2323442
              </a>
            </address>
          </div>

          <div className="footer-col">
            <div className="footer-col-title">Navegación</div>
            <nav aria-label="Navegación del pie de página">
              <a href="#inicio" className="footer-link">
                Inicio
              </a>
              <a href="#informacion" className="footer-link">
                Información
              </a>
              <a href="#planes" className="footer-link">
                Planes Destacados
              </a>
              <a href="#contacto" className="footer-link">
                Contacto
              </a>
            </nav>
          </div>

          <div className="footer-col">
            <div className="footer-col-title">Destinos populares</div>
            <nav aria-label="Destinos populares">
              <a href="#destinos" className="footer-link">
                San Andrés Islas
              </a>
              <a href="#destinos" className="footer-link">
                Leticia, Amazonas
              </a>
              <a href="#destinos" className="footer-link">
                Buenaventura
              </a>
              <a href="#destinos" className="footer-link">
                Llanos Orientales
              </a>
              <a href="#destinos" className="footer-link">
                Cartagena de Indias
              </a>
              <a href="#destinos" className="footer-link">
                Medellín
              </a>
            </nav>
          </div>

          <div className="footer-col">
            <div className="footer-col-title">Redes sociales</div>
            <div className="footer-social footer-social--enhanced" role="list">
              <a
                href="#"
                className="social-btn social-btn--facebook"
                role="listitem"
                aria-label="Facebook de CPC Turismo"
                target="_blank"
                rel="noopener"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path>
                </svg>
              </a>

              <a
                href="#"
                className="social-btn social-btn--instagram"
                role="listitem"
                aria-label="Instagram de CPC Turismo"
                target="_blank"
                rel="noopener"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
                </svg>
              </a>

              <a
                href="https://w.app/k0myt7"
                className="social-btn social-btn--whatsapp"
                role="listitem"
                aria-label="WhatsApp de CPC Turismo"
                target="_blank"
                rel="noopener"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"></path>
                </svg>
              </a>

              <a
                href="#"
                className="social-btn social-btn--tiktok"
                role="listitem"
                aria-label="TikTok de CPC Turismo"
                target="_blank"
                rel="noopener"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.75a4.85 4.85 0 0 1-1.01-.06Z"></path>
                </svg>
              </a>

              <a
                href="#"
                className="social-btn social-btn--linkedin"
                role="listitem"
                aria-label="LinkedIn de CPC Turismo"
                target="_blank"
                rel="noopener"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path>
                  <rect x="2" y="9" width="4" height="12"></rect>
                  <circle cx="4" cy="4" r="2"></circle>
                </svg>
              </a>
            </div>

            <div className="footer-col-title" style={{ marginTop: "1.25rem" }}>
              Legal
            </div>
            <nav aria-label="Legal">
              <Link to="/politica-de-privacidad" className="footer-link">
                Política de privacidad
              </Link>
              <Link to="/terminos-y-condiciones" className="footer-link">
                Términos y condiciones
              </Link>
              <Link
                to="/politica-de-privacidad#cookies"
                className="footer-link"
              >
                Política de cookies
              </Link>
            </nav>
          </div>
        </div>

        <div className="footer-bottom">
          <p className="footer-copy">
            © 2025 CPC Turismo. Todos los derechos reservados. 3406013
          </p>
          <p className="footer-made">Hecho en Colombia</p>
          <a
            href="https://w.app/k0myt7"
            className="footer-wa-btn"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Contactar CPC Turismo por WhatsApp"
          >
            <i className="ti ti-brand-whatsapp" aria-hidden="true"></i>
            WhatsApp
          </a>
        </div>
      </div>
    </footer>
  );
}
