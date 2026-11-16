import { formatCOP, formatDateTime } from "../../utils/format";
function Stat({ tone, icon, value, label }) {
  return (
    <div className="stat-card">
      <div className={"stat-icon stat-icon--" + tone}>
        <i className={"ti " + icon}></i>
      </div>
      <div>
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
      </div>
    </div>
  );
}
// Panel general: indicadores, últimas ventas y usuarios recientes.
export default function AdminDashboard({ DB, model }) {
  const d = model.dashboard();
  return (
    <>
      <div className="stats-grid">
        <Stat
          tone="blue"
          icon="ti-map-pin"
          value={DB.destinos.length}
          label="Destinos activos"
        />
        <Stat
          tone="yellow"
          icon="ti-category"
          value={DB.catalogo_items.length}
          label="Servicios en catálogo"
        />
        <Stat
          tone="green"
          icon="ti-users"
          value={d.activeUsers}
          label="Usuarios activos"
        />
        <Stat
          tone="blue"
          icon="ti-file-invoice"
          value={d.openQuotes}
          label="Cotizaciones abiertas"
        />
        <Stat
          tone="green"
          icon="ti-cash"
          value={formatCOP(d.confirmedTotal)}
          label="Total en ventas confirmadas"
        />
        <Stat
          tone="red"
          icon="ti-receipt"
          value={DB.ventas.length}
          label="Ventas registradas"
        />
      </div>

      <div className="dash-grid">
        <div className="panel-card">
          <div className="panel-header">
            <h2>Últimas ventas</h2>
          </div>
          <div style={{ padding: "1rem 1.35rem" }}>
            <div className="mini-list">
              {d.lastSales.length ? (
                d.lastSales.map((v) => {
                  const estado = model.fkLabel(
                    "estados_ventas",
                    v.id_estado_venta,
                  );
                  return (
                    <div className="mini-row" key={v.id_venta}>
                      <div>
                        <strong>Venta #{v.id_venta}</strong> —{" "}
                        {model.fkLabel("usuarios", v.id_usuario_venta) || "N/A"}
                        <div className="muted">
                          {formatDateTime(v.fecha_venta)}
                        </div>
                      </div>
                      <span
                        className={
                          "badge badge--" + (estado || "").toLowerCase()
                        }
                      >
                        {estado || "—"}
                      </span>
                    </div>
                  );
                })
              ) : (
                <p className="cell-muted">Aún no hay ventas registradas.</p>
              )}
            </div>
          </div>
        </div>

        <div className="panel-card">
          <div className="panel-header">
            <h2>Usuarios recientes</h2>
          </div>
          <div style={{ padding: "1rem 1.35rem" }}>
            <div className="mini-list">
              {d.lastUsers.map((u) => (
                <div className="mini-row" key={u.id_usuario}>
                  <div>
                    <strong>{u.nombres_usuario}</strong>
                    <div className="muted">{u.correo_usuario}</div>
                  </div>
                  <span
                    className={
                      "badge badge--" +
                      (Number(u.id_estado_usuario) === 1
                        ? "activo"
                        : "inactivo")
                    }
                  >
                    {model.fkLabel("estados_usuario", u.id_estado_usuario) ||
                      "—"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
