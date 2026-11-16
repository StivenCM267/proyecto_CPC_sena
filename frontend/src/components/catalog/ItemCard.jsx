import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useCart } from "../../context/CartContext";
import { asset, money, units } from "../../utils/format";
import { notifySuccess } from "../../services/alerts";
import PlanCard from "./PlanCard";
const icons = {
  HOTEL: "ti-building",
  ACTIVIDAD: "ti-walk",
  TRANSPORTE: "ti-bus",
  EXTRA: "ti-sparkles",
};
const labels = {
  HOTEL: "Hotel",
  ACTIVIDAD: "Actividad",
  TRANSPORTE: "Transporte",
  EXTRA: "Extra",
};
export default function ItemCard({ item, destination, catalog = [] }) {
  const { add } = useCart(),
    [quantity, setQuantity] = useState(1),
    [detail, setDetail] = useState(false),
    [note, setNote] = useState(""),
    [imageError, setImageError] = useState(false);
  useEffect(() => {
    if (!detail) return;
    const esc = (e) => {
      if (e.key === "Escape") setDetail(false);
    };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [detail]);
  if (item.tipo_item === "PLAN")
    return <PlanCard item={item} destination={destination} catalog={catalog} />;
  const type = item.tipo_item,
    e = item,
    meta =
      type === "HOTEL"
        ? [
            `${e.ext_categoria_estrellas_hotel} estrellas`,
            `Hab. ${e.ext_tipo_habitacion_hotel}`,
            e.ext_ubicacion_hotel,
          ]
        : type === "ACTIVIDAD"
          ? [e.ext_duracion_actividad]
          : type === "TRANSPORTE"
            ? [
                `${e.ext_origen_transporte} → ${e.ext_destino_transporte}`,
                `Hasta ${e.ext_capacidad_pasajeros_transporte} pax`,
              ]
            : [
                e.ext_categoria_extra,
                ...(e.ext_dias_vigencia_extra
                  ? [`${e.ext_dias_vigencia_extra} días de vigencia`]
                  : []),
              ];
  const facts =
    type === "HOTEL"
      ? [
          ["star", meta[0], "Categoría del hotel"],
          ["bed", e.ext_tipo_habitacion_hotel, "Tipo de habitación"],
          ["map-pin", e.ext_ubicacion_hotel, "Ubicación"],
          [
            "user",
            money(e.ext_precio_persona_hotel || 0),
            "Precio por persona adicional",
          ],
        ]
      : type === "ACTIVIDAD"
        ? [["clock", e.ext_duracion_actividad, "Duración de la actividad"]]
        : type === "TRANSPORTE"
          ? [
              ["route", meta[0], e.ext_tipo_transporte || "Ruta"],
              ["users", meta[1], "Capacidad del vehículo"],
            ]
          : [
              ["tag", e.ext_categoria_extra, "Categoría"],
              [
                "info-circle",
                e.ext_detalle_extra || "Sin detalle adicional",
                "Detalle",
              ],
              ...(e.ext_dias_vigencia_extra
                ? [
                    [
                      "calendar-event",
                      `${e.ext_dias_vigencia_extra} días`,
                      "Vigencia",
                    ],
                  ]
                : []),
            ];
  const buy = () => {
    add(item.id_item, quantity, note);
    notifySuccess(`"${item.nombre_item}" añadido a tu selección.`);
  };
  const stepper = (
    <div className="cat-stepper" role="group" aria-label="Cantidad">
      <button
        type="button"
        className="cat-step-btn"
        data-action="menos"
        aria-label="Disminuir"
        onClick={() => setQuantity(Math.max(1, quantity - 1))}
      >
        −
      </button>
      <input
        type="number"
        className="cat-step-input"
        min="1"
        max="99"
        aria-label="Cantidad"
        value={quantity}
        onChange={(e) =>
          setQuantity(Math.max(1, Math.min(99, Number(e.target.value) || 1)))
        }
      />
      <button
        type="button"
        className="cat-step-btn"
        data-action="mas"
        aria-label="Aumentar"
        onClick={() => setQuantity(Math.min(99, quantity + 1))}
      >
        +
      </button>
    </div>
  );
  const photo = (
    <>
      <i
        className={"ti " + icons[type] + " cat-card-img-fallback-icon"}
        aria-hidden="true"
      />
      {item.imagen_item && !imageError && (
        <img
          src={asset(item.imagen_item)}
          alt={item.nombre_item}
          loading="lazy"
          onError={() => setImageError(true)}
        />
      )}
    </>
  );
  return (
    <>
      <article
        className="cat-card"
        data-tipo={type}
        data-destino={item.id_destino_item ?? "sin_destino"}
      >
        <div
          className={
            "cat-card-img cat-card-img--" +
            type.toLowerCase() +
            (!item.imagen_item || imageError
              ? " cat-card-img--placeholder"
              : "")
          }
        >
          {photo}
        </div>
        <div className="cat-card-body">
          <div className="cat-card-top">
            <span className="cat-destino">
              {destination || "Varios destinos"}
            </span>
          </div>
          <h3 className="cat-card-title">{item.nombre_item}</h3>
          <p className="cat-card-desc">{item.descripcion_item}</p>
          <div className="cat-card-meta">
            {meta.map((m, i) => (
              <span
                key={i}
                className={
                  type === "HOTEL" && i === 0 ? "cat-stars-line" : undefined
                }
              >
                {m}
              </span>
            ))}
          </div>
          <button
            type="button"
            className="cat-more-btn"
            data-action="detalles"
            onClick={() => setDetail(true)}
          >
            Ver más detalles
          </button>
          <div className="cat-card-footer">
            <div className="cat-price-block">
              <span className="cat-price">{money(item.precio_base_item)}</span>
              <span className="cat-price-unit">
                {units[item.unidad_venta_item]}
              </span>
            </div>
            <div className="cat-add-row">
              {stepper}
              <button type="button" className="cat-add-btn" onClick={buy}>
                Agregar
              </button>
            </div>
            <details className="cat-obs">
              <summary>Añadir una nota</summary>
              <label className="cat-obs-label">
                Observación (opcional)
                <input
                  type="text"
                  className="cat-obs-input"
                  maxLength="255"
                  placeholder="Ej: 2 noches, alergias, hora de llegada..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </label>
            </details>
          </div>
        </div>
      </article>
      {detail &&
        createPortal(
          <div
            className="info-modal-overlay open"
            id="catDetailModal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="catDetailTitle"
            onClick={(e) => {
              if (e.target === e.currentTarget) setDetail(false);
            }}
          >
            <div className="info-modal-box">
              <button
                className="info-modal-close"
                type="button"
                id="catDetailClose"
                aria-label="Cerrar detalle"
                onClick={() => setDetail(false)}
              >
                <i className="ti ti-x" aria-hidden="true" />
              </button>
              <div
                className={
                  "info-modal-img cat-card-img--" +
                  type.toLowerCase() +
                  (imageError ? " cat-card-img--placeholder" : "")
                }
              >
                {photo}
              </div>
              <div className="info-modal-content">
                <div className="cat-detail-top">
                  <span className="info-modal-tag">{labels[type]}</span>
                </div>
                <h3 className="info-modal-title" id="catDetailTitle">
                  {item.nombre_item}
                </h3>
                <span className="cat-destino cat-detail-destino">
                  <i className="ti ti-map-pin" /> <span>{destination}</span>
                </span>
                <p className="info-modal-desc">{item.descripcion_item}</p>
                <div className="info-modal-facts">
                  {facts.map(([icon, label, sub], i) => (
                    <div className="info-fact" key={i}>
                      <div className="info-fact-icon">
                        <i className={"ti ti-" + icon} />
                      </div>
                      <div className="info-fact-text">
                        <strong>{label}</strong>
                        <span>{sub}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="cat-amenidades" />
                <div className="cat-detail-footer">
                  <div className="cat-price-block">
                    <span className="cat-price">
                      {money(item.precio_base_item)}
                    </span>
                    <span className="cat-price-unit">
                      {units[item.unidad_venta_item]}
                    </span>
                  </div>
                  <div className="cat-add-row">
                    {stepper}
                    <button
                      className="cat-add-btn"
                      id="catDetailAddBtn"
                      onClick={buy}
                    >
                      Agregar a mi selección
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
