import { Link } from "react-router-dom";
import { asset, money } from "../../utils/format";
export default function PlanCard({ item, destination, catalog = [] }) {
  const days = Number(item.ext_duracion_dias_plan) || 1,
    nights = Math.max(1, days - 1),
    capacity = Number(item.ext_cupos_plan) || 0,
    hotel = catalog.find((i) => i.id_item === item.ext_id_hotel_incluido_plan),
    activities = String(item.ext_ids_actividades_plan || "")
      .split(",")
      .filter(Boolean).length,
    to = "/plan/" + item.id_item;
  return (
    <article className="plan-card" data-tipo="PLAN">
      <Link
        className="plan-card-media"
        to={to}
        aria-label={"Ver detalles de " + item.nombre_item}
      >
        <img
          src={asset(item.imagen_item)}
          alt={item.nombre_item}
          loading="lazy"
        />
        <span className="plan-card-days">
          {days} días · {nights} noches
        </span>
        {capacity <= 5 && (
          <span className="plan-card-flag">
            {capacity <= 0 ? "Sin cupos" : "Últimos " + capacity + " cupos"}
          </span>
        )}
      </Link>
      <div className="plan-card-body">
        <span className="plan-card-dest">{destination}</span>
        <h3 className="plan-card-title">
          <Link to={to}>{item.nombre_item}</Link>
        </h3>
        <p className="plan-card-desc">{item.descripcion_item}</p>
        <p className="plan-card-incl">
          {[
            hotel &&
              `${hotel.nombre_item} (${hotel.ext_categoria_estrellas_hotel}★)`,
            item.ext_medio_transporte_plan,
            item.ext_alimentacion_plan,
            activities &&
              `${activities} actividad${activities > 1 ? "es" : ""}`,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <div className="plan-card-foot">
          <div className="plan-card-price">
            <span>Desde</span>
            <strong>{money(item.precio_base_item)}</strong>
            <small>por persona</small>
          </div>
          <Link className="plan-card-cta" to={to}>
            Ver detalles
          </Link>
        </div>
      </div>
    </article>
  );
}
