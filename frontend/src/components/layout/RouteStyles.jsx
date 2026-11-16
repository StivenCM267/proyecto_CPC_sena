import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";
// Mismo orden de hojas de estilo que cada HTML original. No mezclar CSS de otras páginas.
const files = {
  home: ["main", "style", "tutorial", "cpc-account", "theme"],
  login: ["main", "login", "cpc-account", "theme"],
  catalogo: ["main", "style", "catalogo", "viajes", "cpc-account", "theme"],
  viaje: ["main", "style", "viajes", "cpc-account", "theme"],
  portal: ["main", "style", "admin", "cpc-account", "portal", "theme"],
  admin: ["main", "admin", "theme"],
};
export function styleGroup(path) {
  const first = path.split("/")[1]?.replace(".html", "");
  return first === "login"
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
export default function RouteStyles() {
  const { pathname } = useLocation();
  const group = styleGroup(pathname);
  useLayoutEffect(() => {
    document.body.className =
      group === "login"
        ? "page-login"
        : group === "admin"
          ? "admin-body"
          : group === "portal"
            ? "admin-body mv-body"
            : group === "home"
              ? "page-home"
              : "";
    const links = [
      ...files[group].map((name) => "/css/" + name + ".css"),
      ...(group !== "login" && group !== "admin" ? ["/css/cart.css"] : []),
      group === "login" ? "/css/react-login.css" : "/css/react.css",
    ].map((href) => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      link.dataset.cpcPageStyle = group;
      document.head.appendChild(link);
      return link;
    });
    return () => links.forEach((link) => link.remove());
  }, [group]);
  return null;
}
