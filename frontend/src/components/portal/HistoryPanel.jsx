import { useState } from "react";
import { Link } from "react-router-dom";
import { formatCOP, formatDate } from "../../utils/format";
import { quotationCard, estadoReserva } from "../../utils/portalModel";
function HistoryCard({ db, cot, onCancel }) {
  const [open, setOpen] = useState(false);
  const { destino, pago, servicios } = quotationCard(db, cot);
  const estado = estadoReserva(db, cot);
  // Regla 10.1: solo se puede cancelar una reserva que no esté cancelada y no tenga abonos
  const venta = db.ventas.find((v) => v.id_cotizacion_venta === cot.id_cotizacion);
  const puedeCancelar =
    onCancel &&
    venta &&
    venta.id_estado_venta !== 4 &&
    !db.abonos.some((a) => a.id_venta_abono === venta.id_venta);
  return (
    <div className="mc-hist-card">
      <div className="mc-hist-top">
        <div>
          <div className="mc-hist-dest">
            {destino ? destino.nombre_destino : "Destino por definir"}
          </div>
          <div className="mc-hist-meta">
            Cotización #{cot.id_cotizacion} ·{" "}
            {formatDate(cot.fecha_creacion_cotizacion)}
          </div>
        </div>
        <div className="mc-hist-badges">
          <span className={"badge badge--" + estado.clase}>{estado.texto}</span>
        </div>
      </div>
      <div className="mc-hist-total">{formatCOP(cot.total_cotizacion)}</div>

      {pago && (
        <div className="mc-hist-venta">
          <span className="mc-hist-venta-item">
            <i className="ti ti-credit-card"></i>{" "}
            <b>{pago.metodo ? pago.metodo.nombre_metodo : "—"}</b>
          </span>
          <span className="mc-hist-venta-item">
            <i className="ti ti-receipt"></i> Pago:{" "}
            <b>{pago.estado ? pago.estado.descripcion_estado : "—"}</b>
          </span>
          {pago.fechas && (
            <span className="mc-hist-venta-item">
              <i className="ti ti-calendar"></i>{" "}
              {formatDate(pago.fechas.inicio)} – {formatDate(pago.fechas.fin)}
            </span>
          )}
        </div>
      )}

      <button
        type="button"
        className="mc-hist-more-btn"
        onClick={() => setOpen(!open)}
      >
        <i className="ti ti-chevron-right"></i> Ver servicios (
        {servicios.length})
      </button>
      <div className="mc-hist-detalles" hidden={!open}>
        {servicios.map(({ detalle, item, precio }) => (
          <div className="mc-hist-detalle-item" key={detalle.id_detalle_venta}>
            <div className="mc-hist-detalle-nombre">
              {item ? item.nombre_item : "Servicio #" + detalle.id_item_detalle}
            </div>
            <div className="mc-hist-detalle-meta">
              Cantidad: {detalle.cantidad_detalle}
            </div>
            <div className="mc-hist-detalle-precio">{formatCOP(precio)}</div>
          </div>
        ))}
      </div>
      {puedeCancelar && (
        <button
          type="button"
          className="mc-hist-more-btn"
          onClick={() => onCancel(venta.id_venta)}
        >
          <i className="ti ti-ban"></i> Cancelar reserva
        </button>
      )}
    </div>
  );
}
// Pestaña "Historial y reservas" de Mi cuenta.
export default function HistoryPanel({ db, cotizaciones, onCancel }) {
  if (!cotizaciones.length)
    return (
      <div className="mv-empty">
        <i className="ti ti-history-toggle"></i>
        <p>
          Todavía no tienes cotizaciones ni reservas. Explora nuestro catálogo y
          arma tu próximo viaje.
        </p>
        <Link to="/catalogo" className="btn-primary">
          <i className="ti ti-map-pin"></i> Explorar catálogo
        </Link>
      </div>
    );
  return (
    <>
      <div className="pt-card">
        <div className="pt-panel-head">
          <h2>Historial y reservas</h2>
          <p>
            {cotizaciones.length}{" "}
            {cotizaciones.length === 1
              ? "cotización registrada"
              : "cotizaciones registradas"}{" "}
            en tu cuenta.
          </p>
        </div>
      </div>
      {cotizaciones.map((cot) => (
        <HistoryCard
          key={cot.id_cotizacion}
          db={db}
          cot={cot}
          onCancel={onCancel}
        />
      ))}
    </>
  );
}
