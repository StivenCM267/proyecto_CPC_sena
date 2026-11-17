import { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
export default function AccountMenu({ mobile = false }) {
  const { user, logout } = useAuth(),
    navigate = useNavigate(),
    location = useLocation(),
    ref = useRef(null);
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [location]);
  useEffect(() => {
    const close = (e) => {
      if (!ref.current?.contains(e.target) || e.key === "Escape")
        setOpen(false);
    };
    document.addEventListener("click", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", close);
    };
  }, []);
  async function exit() {
    await logout();
    navigate("/");
  }
  if (!user)
    return (
      <button
        type="button"
        className={mobile ? "btn-ghost-lg" : "account-btn"}
        onClick={() => navigate("/login")}
      >
        <span>Mi cuenta</span>
      </button>
    );
  const initials = user.name
      .split(" ")
      .slice(0, 2)
      .map((s) => s[0])
      .join(""),
    role =
      user.role === "admin"
        ? "Administrador"
        : user.role === "empleado"
          ? "Empleado"
          : user.role === "estudiante"
            ? "Estudiante"
            : "Cliente";
  const links =
    user.role === "admin" || user.role === "empleado"
      ? [
          [
            "/admin",
            "Panel de administración",
            user.role === "admin"
              ? "Gestiona destinos, catálogo y ventas"
              : "Gestiona cotizaciones, ventas y reservas",
          ],
        ]
      : user.role === "estudiante"
        ? [["/mi-viaje", "Mi plan y mis boletas", "Consulta tu viaje de grado"]]
        : [
            [
              "/mi-cuenta",
              "Mi perfil e historial",
              "Consulta tus cotizaciones y reservas",
            ],
          ];
  if (mobile)
    return (
      <>
        <div className="mobile-account-card">
          <div className="account-menu-avatar">{initials}</div>
          <div>
            <div className="mobile-account-name">{user.name}</div>
            <div className="mobile-account-email">{user.email}</div>
            <span
              className={"account-role-badge account-role-badge--" + user.role}
            >
              {role}
            </span>
          </div>
        </div>
        {links.map(([to, label]) => (
          <button
            className="mobile-account-link"
            key={to}
            onClick={() => navigate(to)}
          >
            {label}
          </button>
        ))}
        <button className="mobile-account-link danger" onClick={exit}>
          Cerrar sesión
        </button>
      </>
    );
  return (
    <div className="account-chip-wrap" ref={ref}>
      <button
        type="button"
        className={"account-chip" + (open ? " open" : "")}
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span className="account-chip-avatar">{initials}</span>
        <span className="account-chip-text">
          <span className="account-chip-name">{user.name.split(" ")[0]}</span>
          <span className="account-chip-role">{role}</span>
        </span>
        <i className="ti ti-chevron-down chip-caret" />
      </button>
      <div className={"account-menu" + (open ? " open" : "")} role="menu">
        <div className="account-menu-head">
          <div className="account-menu-avatar">{initials}</div>
          <div>
            <div className="account-menu-name">{user.name}</div>
            <div className="account-menu-email">{user.email}</div>
            <span
              className={"account-role-badge account-role-badge--" + user.role}
            >
              {role}
            </span>
          </div>
        </div>
        {links.map(([to, label, sub]) => (
          <Link key={to} className="account-menu-item" to={to}>
            <span>
              {label}
              <span className="item-sub">{sub}</span>
            </span>
          </Link>
        ))}
        <div className="account-menu-sep" />
        <button className="account-menu-item danger" onClick={exit}>
          Cerrar sesión
        </button>
      </div>
    </div>
  );
}
