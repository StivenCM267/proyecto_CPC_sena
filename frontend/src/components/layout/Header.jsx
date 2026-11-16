import CartButton from "./CartButton";
import { Link } from "react-router-dom";
import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import AccountMenu from "./AccountMenu";
export default function Header() {
  const [open, setOpen] = useState(false),
    [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  useEffect(() => {
    setOpen(false);
  }, [location]);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 30);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return (
    <>
      {" "}
      <header
        id="siteHeader"
        role="banner"
        className={"site-header" + (scrolled ? " scrolled" : "")}
      >
        <div className="header-inner">
          <Link
            to="/#inicio"
            className="header-logo"
            aria-label="CPC Turismo - Inicio"
          >
            <div className="logo-mark">
              <img
                src="/imagenes/cpc_logo_sello.webp"
                alt=""
                width="256"
                height="256"
              />
            </div>
            <div className="logo-info">
              <span className="logo-text">CAMINANTES POR COLOMBIA</span>
              <span className="logo-tagline">
                Explora Colombia con nosotros
              </span>
            </div>
          </Link>

          <nav
            className="header-nav"
            id="mainNav"
            role="navigation"
            aria-label="Navegación principal"
          >
            <Link
              to="/#inicio"
              className={
                "nav-link" +
                (location.pathname === "/" &&
                (!location.hash || location.hash === "#inicio")
                  ? " active"
                  : "")
              }
              data-section="inicio"
            >
              Inicio
            </Link>
            <Link
              to="/#informacion"
              className={
                "nav-link" +
                (location.pathname === "/" && location.hash === "#informacion"
                  ? " active"
                  : "")
              }
              data-section="informacion"
              id="navInfoBtn"
            >
              Información
            </Link>
            <Link
              to="/catalogo"
              className={
                "nav-link" +
                (["/catalogo", "/plan", "/armar-plan", "/reservar"].some((p) =>
                  location.pathname.startsWith(p),
                )
                  ? " active"
                  : "")
              }
              data-section="planes"
            >
              Planes
            </Link>
            <Link
              to="/#contacto"
              className={
                "nav-link" +
                (location.pathname === "/" && location.hash === "#contacto"
                  ? " active"
                  : "")
              }
              data-section="contacto"
            >
              Contacto
            </Link>
          </nav>

          <>
            <CartButton />
            <div className="header-actions" id="headerAccountArea">
              <AccountMenu />
            </div>
          </>

          <button
            id="hamburger"
            type="button"
            aria-label="Abrir menú"
            aria-controls="mobileMenu"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            className={"hamburger" + (open ? " open" : "")}
          >
            <span className="ham-line"></span>
            <span className="ham-line"></span>
            <span className="ham-line"></span>
          </button>
        </div>

        <div
          id="mobileMenu"
          role="dialog"
          aria-modal="true"
          aria-label="Menú de navegación"
          hidden={!open}
          className={"mobile-menu" + (open ? " open" : "")}
          onClick={(e) => {
            if (e.target.closest("a")) setOpen(false);
          }}
        >
          <nav className="mobile-nav" aria-label="Navegación móvil">
            <Link to="/#inicio" className="mobile-link" data-section="inicio">
              Inicio
            </Link>
            <Link
              to="/#informacion"
              className="mobile-link"
              data-section="informacion"
              id="mobileInfoBtn"
            >
              Información
            </Link>
            <Link to="/catalogo" className="mobile-link" data-section="planes">
              Planes
            </Link>
            <Link
              to="/#contacto"
              className="mobile-link"
              data-section="contacto"
            >
              Contacto
            </Link>
          </nav>
          <div className="mobile-actions" id="mobileAccountArea">
            <AccountMenu mobile />
          </div>
        </div>
      </header>
      <div
        className={"nav-overlay" + (open ? " visible" : "")}
        id="navOverlay"
        aria-hidden="true"
        onClick={() => setOpen(false)}
      />
    </>
  );
}
