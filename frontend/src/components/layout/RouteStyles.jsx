import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
// Mismo orden de hojas de estilo que cada HTML original. No mezclar CSS de otras páginas.
const files = {
  home: ["main", "style", "tutorial", "cpc-account", "legal", "theme"],
  login: ["main", "login", "cpc-account", "legal", "theme"],
  catalogo: ["main", "style", "catalogo", "viajes", "cpc-account", "theme"],
  viaje: ["main", "style", "viajes", "cpc-account", "theme"],
  portal: ["main", "style", "admin", "cpc-account", "portal", "theme"],
  admin: ["main", "admin", "admin-upload", "theme"],
};
export function styleGroup(path) {
  const first = path.split("/")[1]?.replace(".html", "");
  return first === "login" ||
    first === "recuperar-contrasena" ||
    first === "restablecer-contrasena"
    ? "login"
    : first === "admin"
      ? "admin"
      : first === "catalogo"
        ? "catalogo"
        : ["plan", "armar-plan", "reservar"].includes(first)
          ? "viaje"
          : ["mi-cuenta", "mi-viaje"].includes(first)
            ? "portal"
            : "home";
}
const bodyClass = {
  login: "page-login",
  admin: "admin-body",
  portal: "admin-body mv-body",
  home: "page-home",
};
function hrefsFor(group) {
  return [
    ...files[group].map((name) => "/css/" + name + ".css"),
    ...(group !== "login" && group !== "admin" ? ["/css/cart.css"] : []),
    group === "login" ? "/css/react-login.css" : "/css/react.css",
  ];
}
// Espera a que las hojas del grupo estén cargadas antes de mostrar la página,
// y solo entonces retira las del grupo anterior. Así nunca se ve la página "sin estilos".
export default function RouteStyles({ children }) {
  const { pathname } = useLocation();
  const group = styleGroup(pathname);
  const [ready, setReady] = useState("");
  useEffect(() => {
    let cancelled = false;
    const previous = [...document.querySelectorAll("link[data-cpc-page-style]")];
    const links = hrefsFor(group).map((href) => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      link.dataset.cpcPageStyle = group;
      document.head.appendChild(link);
      return new Promise((resolve) => {
        link.onload = link.onerror = resolve;
      });
    });
    const finish = () => {
      if (cancelled) return;
      previous
        .filter((link) => link.dataset.cpcPageStyle !== group)
        .forEach((link) => link.remove());
      document.body.className = bodyClass[group] || "";
      setReady(group);
    };
    // Si una hoja tarda demasiado, se muestra igual para no dejar la pantalla en blanco.
    Promise.race([
      Promise.all(links),
      new Promise((resolve) => setTimeout(resolve, 4000)),
    ]).then(finish);
    return () => {
      cancelled = true;
    };
  }, [group]);
  return ready === group ? (
    children
  ) : (
    <div className="cpc-boot" role="status" aria-label="Cargando">
      <span className="cpc-boot-spinner" />
    </div>
  );
}
