import { Fragment } from "react";
import { Link } from "react-router-dom";
import { ENTITIES, NAV_GROUPS } from "../../data/adminSchema";
// Menú lateral del panel: secciones por grupo, usuario y acciones de sesión.
export default function AdminSidebar({
  db,
  user,
  section,
  open,
  onSection,
  onLogout,
  onReset,
  can = () => true, // can(sección, acción): permisos del usuario
}) {
  return (
    <aside
      className={"admin-sidebar" + (open ? " open" : "")}
      id="adminSidebar"
    >
      <div className="admin-sidebar-brand">
        <img
          src="/imagenes/cpc_logo_sello.webp"
          alt=""
          width="256"
          height="256"
        />
        <div className="admin-sidebar-brand-text">
          CPC TURISMO<span>Panel de administración</span>
        </div>
      </div>
      <nav className="admin-sidebar-nav" aria-label="Secciones del panel">
        <button
          className={"nav-item " + (section === "dashboard" ? "active" : "")}
          onClick={() => onSection("dashboard")}
        >
          <i className="ti ti-layout-dashboard" /> Panel general
        </button>
        {NAV_GROUPS.map((group) => {
          // Solo las secciones que el rol puede ver; sin secciones, no hay grupo
          const items = Object.entries(ENTITIES).filter(
            ([key, c]) => c.group === group && !c.hidden && can(key, "ver"),
          );
          if (!items.length) return null;
          return (
            <Fragment key={group}>
              <div className="nav-group-title">{group}</div>
              {items.map(([key, c]) => (
                <button
                  key={key}
                  className={"nav-item " + (section === key ? "active" : "")}
                  onClick={() => onSection(key)}
                >
                  <i className={"ti " + c.icon} /> {c.label}
                  <span className="nav-badge">{db?.[key]?.length || 0}</span>
                </button>
              ))}
            </Fragment>
          );
        })}
      </nav>
      <div className="admin-sidebar-foot">
        <div className="admin-user-chip">
          <div className="admin-user-avatar">{user.name[0]}</div>
          <div className="admin-user-info">
            <div className="admin-user-name">{user.name}</div>
            <div className="admin-user-role">
              {user.role === "empleado" ? "Empleado" : "Administrador"}
            </div>
          </div>
        </div>
        <Link className="btn-logout btn-goto-app" to="/">
          Ir al aplicativo
        </Link>
        <button className="btn-logout" onClick={onLogout}>
          Cerrar sesión
        </button>
        {onReset && (
          <button
            className="btn-logout"
            style={{ marginTop: ".5rem" }}
            onClick={onReset}
          >
            Restablecer datos
          </button>
        )}
      </div>
    </aside>
  );
}
