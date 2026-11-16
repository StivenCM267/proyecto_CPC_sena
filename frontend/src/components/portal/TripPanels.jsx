import { Link } from "react-router-dom";
import { asset, formatCOP, formatDate } from "../../utils/format";
import { imagenDestino } from "../../utils/portalModel";
const Stat = ({ value, label }) => (
  <div className="pt-stat">
    <div className="pt-stat-num">{value}</div>
    <div className="pt-stat-label">{label}</div>
  </div>
);
const Empty = ({ icon, margin, children }) => (
  <div
    className="mv-empty"
    style={{ border: 0, ...(margin && { marginTop: ".5rem" }) }}
  >
    <i className={"ti " + icon} aria-hidden="true"></i>
    {children}
  </div>
);
// Datos de portada: curso y porcentaje pagado.
export function SchoolStats({ trip }) {
  return (
    <>
      <Stat value={trip.curso ? trip.curso.nombre_curso : "—"} label="Curso" />
      <Stat value={`${trip.pct}%`} label="Pagado" />
    </>
  );
}
// Tarjeta "Mi perfil" de la columna lateral.
export function ProfileCard({ user, trip }) {
  const documento =
    `${user.tipo_documento_usuario || ""} ${user.numero_documento_usuario || ""}`.trim() ||
    "—";
  const rows = [
    ["Colegio", trip.colegioTxt],
    ["Correo", user.correo_usuario],
    ["Teléfono", user.telefono_usuario || "—"],
    ["Documento", documento],
  ];
  return (
    <div className="pt-card pt-rail-card">
      <div className="pt-rail-title">Mi perfil</div>
      <dl className="pt-dl">
        {rows.map(([term, value]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
// Pestaña "Resumen del viaje".
export function TripSummary({ trip }) {
  const {
    cotizacion,
    boletas,
    pct,
    total,
    saldo,
    totalAbonado,
    fechaInicio,
    fechaFin,
  } = trip;
  const rango = fechaInicio
    ? `${formatDate(fechaInicio)} – ${formatDate(fechaFin)}`
    : "Fechas por definir";
  const etapas = [
    [
      "ti-clipboard-check",
      "Inscripción",
      cotizacion ? `Cotización #${cotizacion.id_cotizacion}` : "Pendiente",
    ],
    [
      "ti-credit-card",
      "Pagos",
      total > 0 ? `${pct}% pagado` : "Sin abonos aún",
    ],
    [
      "ti-ticket",
      "Boleta",
      boletas.length
        ? `${boletas.length} registrada${boletas.length > 1 ? "s" : ""}`
        : "Sin registrar",
    ],
    [
      "ti-plane-departure",
      "Viaje",
      fechaInicio ? formatDate(fechaInicio) : "Por definir",
    ],
  ];
  const estado = trip.estadoVenta
    ? trip.estadoVenta.descripcion_estado
    : cotizacion
      ? cotizacion.estado_cotizacion
      : "Sin cotización";
  return (
    <>
      <div
        className="pt-trip"
        style={{
          backgroundImage: `url('${asset(imagenDestino(trip.nombreDestino))}')`,
        }}
      >
        <span className="pt-trip-eyebrow">Tu viaje de grado</span>
        <h2>{trip.nombreDestino}</h2>
        <div className="pt-trip-meta">
          <span>{rango}</span>
          <span>{estado}</span>
          <span>{trip.colegioTxt}</span>
        </div>
      </div>

      {!cotizacion && (
        <div className="pt-card">
          <Empty icon="ti-map-off">
            <p>
              Aún no tienes un plan de viaje cotizado. Cuando tu colegio
              confirme el viaje de grado, aquí verás todos los detalles.
            </p>
            <Link to="/catalogo" className="btn-primary">
              Ver planes disponibles
            </Link>
          </Empty>
        </div>
      )}

      <div className="pt-card">
        <div className="pt-panel-head">
          <h2>Etapas de tu viaje</h2>
          <p>Así vas avanzando desde la inscripción hasta el día del viaje.</p>
        </div>
        <ol className="pt-steps">
          {etapas.map(([icon, title, sub], i) => {
            const done = trip.hecho[i];
            const current = i === trip.actual;
            return (
              <li
                key={title}
                className={
                  "pt-step " + (done ? "done" : current ? "current" : "")
                }
                aria-current={current ? "step" : undefined}
              >
                <span className="pt-step-dot">
                  <i
                    className={"ti " + (done ? "ti-check" : icon)}
                    aria-hidden="true"
                  ></i>
                </span>
                <span className="pt-step-title">{title}</span>
                <span className="pt-step-sub">{sub}</span>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="pt-card">
        <div className="pt-panel-head">
          <h2>Estado de pagos</h2>
          <p>Resumen de tus abonos frente al valor total del plan.</p>
        </div>
        <div className="pt-pay">
          <div className="pt-pay-grid">
            <PayTile label="Abonado" value={formatCOP(totalAbonado)} />
            <PayTile label="Total del plan" value={formatCOP(total)} />
            <PayTile
              label="Saldo pendiente"
              value={formatCOP(saldo)}
              tone={saldo > 0 ? "is-debt" : total > 0 ? "is-ok" : ""}
            />
          </div>
          <div className="mv-progress-labels">
            <span>Avance de pago</span>
            <span>
              <strong>{pct}%</strong>
            </span>
          </div>
          <div
            className="mv-progress-bar"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin="0"
            aria-valuemax="100"
          >
            <div
              className="mv-progress-fill"
              style={{ width: pct + "%" }}
            ></div>
          </div>
        </div>
      </div>
    </>
  );
}
const PayTile = ({ label, value, tone = "" }) => (
  <div className="pt-pay-tile">
    <div className="pt-pay-label">{label}</div>
    <div className={("pt-pay-value " + tone).trim()}>{value}</div>
  </div>
);
// Pestaña "Servicios incluidos".
export function TripServices({ db, trip }) {
  return (
    <div className="pt-card">
      <div className="pt-panel-head">
        <h2>Servicios incluidos</h2>
        <p>Todo lo que contempla tu plan de viaje.</p>
      </div>
      {trip.detalles.length ? (
        <div className="mv-items-grid">
          {trip.detalles.map((d) => {
            const item = db.catalogo_items.find(
              (i) => i.id_item === d.id_item_detalle,
            );
            return (
              <div className="mv-item-card" key={d.id_detalle_venta}>
                <div className="mv-item-card-top">
                  <div className="mv-item-name">
                    {item ? item.nombre_item : "Servicio #" + d.id_item_detalle}
                  </div>
                  {item && (
                    <span className={"badge badge--tipo-" + item.tipo_item}>
                      {item.tipo_item}
                    </span>
                  )}
                </div>
                <div className="mv-item-meta">
                  Cantidad: {d.cantidad_detalle}
                  {d.observaciones_detalle && " · " + d.observaciones_detalle}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Empty icon="ti-list">
          <p>Todavía no hay servicios agregados a tu plan.</p>
        </Empty>
      )}
    </div>
  );
}
// Pestaña "Mis boletas": formulario controlado para registrar una boleta.
export function TripTickets({ user, trip, code, onCode, onAdd }) {
  const rango = trip.fechaInicio
    ? `${formatDate(trip.fechaInicio)} – ${formatDate(trip.fechaFin)}`
    : "Fechas por definir";
  return (
    <div className="pt-card">
      <div className="pt-panel-head">
        <h2>Mis boletas</h2>
        <p>
          Registra el número de tu boleta física o del correo de confirmación.
        </p>
      </div>
      <div className="mv-add-boleta">
        <input
          type="text"
          className="pt-input"
          placeholder="N.º de boleta, ej: CPC-2026-000456"
          maxLength={40}
          aria-label="Número de boleta"
          value={code}
          onChange={(e) => onCode(e.target.value)}
        />
        <button
          type="button"
          className="pt-btn pt-btn--primary"
          onClick={onAdd}
        >
          Agregar boleta
        </button>
      </div>
      <p className="mv-add-boleta-hint">Quedará guardada en tu portal.</p>
      {trip.boletas.length ? (
        <div className="pt-tickets">
          {trip.boletas.map((b) => (
            <div className="mv-ticket" key={b.id_boleta}>
              <div className="mv-ticket-main">
                <div className="mv-ticket-eyebrow">Boleta de viaje</div>
                <div className="mv-ticket-title">
                  {trip.destino
                    ? trip.destino.nombre_destino
                    : "Viaje CPC Turismo"}
                </div>
                <div className="mv-ticket-sub">
                  {user.nombres_usuario} · {rango}
                </div>
              </div>
              <div className="mv-ticket-stub">
                <i className="ti ti-qrcode" aria-hidden="true"></i>
                <span>N.º de boleta</span>
                <div className="mv-ticket-num">{b.num_boleta}</div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Empty icon="ti-ticket-off" margin>
          <p>
            Aún no tienes boletas registradas. Agrega el número de la tuya
            arriba, o espera a que se generen cuando tu pago esté completo.
          </p>
        </Empty>
      )}
    </div>
  );
}
