import { Fragment } from "react";
import { asset } from "../../utils/format";
// Artículo del plan: encabezado, sub-navegación y secciones.
// `info` trae lo ya resuelto por planModel (hotel, actividades, itinerario…).
export default function PlanDetail({ plan, info, active, onActive }) {
  const {
    model,
    hotel,
    transporte,
    actividades,
    itinerario,
    incluye,
    noIncluye,
  } = info;
  const dias = model.duracion(plan),
    noches = model.noches(plan),
    cupos = model.cupos(plan);
  const sections = [
    ["resumen", "Resumen"],
    itinerario.length && ["itinerario", "Itinerario"],
    (incluye.length || noIncluye.length) && ["incluye", "Qué incluye"],
    hotel && ["alojamiento", "Alojamiento"],
    actividades.length && ["actividades", "Actividades"],
    transporte && ["transporte", "Transporte"],
    ["reservar-info", "Cómo reservar"],
  ].filter(Boolean);
  return (
    <article className="vj-article">
      <header className="vj-head">
        <div className="vj-tags">
          <span className="vj-tag vj-tag--dest">
            {model.destinoNombre(plan.id_destino_item)}
          </span>
          <span className="vj-tag">
            {dias} días · {noches} noches
          </span>
        </div>
        <h1>{plan.nombre_item}</h1>
        <p className="vj-lead">{plan.descripcion_item}</p>
        <ul className="vj-facts">
          <li>
            <span>Transporte</span>
            <strong>{plan.ext.medio_transporte_plan || "—"}</strong>
          </li>
          <li>
            <span>Alimentación</span>
            <strong>{plan.ext.alimentacion_plan || "—"}</strong>
          </li>
          {hotel && (
            <li>
              <span>Hotel</span>
              <strong>
                {hotel.ext.categoria_estrellas_hotel}★ {hotel.nombre_item}
              </strong>
            </li>
          )}
          <li>
            <span>Cupos</span>
            <strong>{cupos > 0 ? cupos + " disponibles" : "Agotado"}</strong>
          </li>
        </ul>
      </header>

      <nav className="vj-subnav" aria-label="Secciones del plan">
        {sections.map(([id, label]) => (
          <a
            key={id}
            href={"#" + id}
            className={active === id ? "active" : ""}
            onClick={() => onActive(id)}
          >
            {label}
          </a>
        ))}
      </nav>

      <section className="vj-sec" id="resumen">
        <h2>Resumen del plan</h2>
        <p>
          {plan.descripcion_item}
          {incluye.length > 0 &&
            " Entre lo incluido: " + incluye.slice(0, 3).join("; ") + " y más."}
        </p>
        {incluye.length > 0 && (
          <ul className="vj-chips">
            {incluye.slice(0, 4).map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        )}
      </section>

      {itinerario.length > 0 && (
        <section className="vj-sec" id="itinerario">
          <h2>Itinerario día a día</h2>
          <ol className="vj-timeline">
            {itinerario.map((d) => (
              <li key={d.dia}>
                <span className="vj-day">Día {d.dia}</span>
                <div>
                  <h3>{d.titulo}</h3>
                  {d.descripcion && <p>{d.descripcion}</p>}
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {(incluye.length > 0 || noIncluye.length > 0) && (
        <section className="vj-sec" id="incluye">
          <h2>Qué incluye</h2>
          <div className="vj-incl">
            {incluye.length > 0 && (
              <Checklist
                title="Incluido"
                kind="ok"
                icon="ti-circle-check"
                lines={incluye}
              />
            )}
            {noIncluye.length > 0 && (
              <Checklist
                title="No incluido"
                kind="no"
                icon="ti-circle-x"
                lines={noIncluye}
              />
            )}
          </div>
        </section>
      )}

      {hotel && (
        <section className="vj-sec" id="alojamiento">
          <h2>Alojamiento</h2>
          <div className="vj-mini">
            <img
              src={asset(model.imagen(hotel))}
              alt={hotel.nombre_item}
              loading="lazy"
            />
            <div>
              <span
                className="vj-stars"
                aria-label={`${hotel.ext.categoria_estrellas_hotel} estrellas`}
              >
                {"★".repeat(hotel.ext.categoria_estrellas_hotel)}
              </span>
              <h3>{hotel.nombre_item}</h3>
              <p>{hotel.descripcion_item}</p>
              <ul className="vj-meta">
                <li>
                  {hotel.ext.ubicacion_hotel ||
                    model.destinoNombre(hotel.id_destino_item)}
                </li>
                <li>Habitación {hotel.ext.tipo_habitacion_hotel || ""}</li>
                <li>{noches} noches</li>
              </ul>
            </div>
          </div>
        </section>
      )}

      {actividades.length > 0 && (
        <section className="vj-sec" id="actividades">
          <h2>Actividades incluidas</h2>
          <div className="vj-cards">
            {actividades.map((a) => (
              <div className="vj-card" key={a.id_item}>
                <img
                  src={asset(model.imagen(a))}
                  alt={a.nombre_item}
                  loading="lazy"
                />
                <div>
                  <h3>{a.nombre_item}</h3>
                  <p>{a.descripcion_item}</p>
                  <span className="vj-pill">
                    {a.ext.duracion_actividad || ""}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {transporte && (
        <section className="vj-sec" id="transporte">
          <h2>Transporte</h2>
          <div className="vj-mini vj-mini--icon">
            <div className="vj-mini-icon">
              <i className="ti ti-car" aria-hidden="true"></i>
            </div>
            <div>
              <h3>{transporte.nombre_item}</h3>
              <p>{transporte.descripcion_item}</p>
              <ul className="vj-meta">
                <li>
                  {transporte.ext.origen_transporte || ""} →{" "}
                  {transporte.ext.destino_transporte || ""}
                </li>
                <li>
                  Hasta {transporte.ext.capacidad_pasajeros_transporte}{" "}
                  pasajeros
                </li>
              </ul>
            </div>
          </div>
        </section>
      )}

      <section className="vj-sec" id="reservar-info">
        <h2>Cómo funciona tu reserva</h2>
        <ul className="vj-steps">
          {STEPS.map(([n, title, text]) => (
            <Fragment key={n}>
              <li>
                <b>{n}</b>
                <div>
                  <strong>{title}</strong>
                  <span>{text}</span>
                </div>
              </li>
            </Fragment>
          ))}
        </ul>
      </section>
    </article>
  );
}

const STEPS = [
  [
    "1",
    "Elige fecha y personas",
    "Usa la tarjeta de reserva y mira el total al instante.",
  ],
  [
    "2",
    "Reserva con o sin cuenta",
    "Puedes iniciar sesión o continuar como invitado con tus datos.",
  ],
  [
    "3",
    "Paga como prefieras",
    "Pago total, abono del 30% o reserva y paga después.",
  ],
];

function Checklist({ title, kind, icon, lines }) {
  return (
    <div>
      <h3>{title}</h3>
      <ul className={"vj-list vj-list--" + kind}>
        {lines.map((text) => (
          <li key={text}>
            <i className={"ti " + icon} aria-hidden="true"></i>
            {text}
          </li>
        ))}
      </ul>
    </div>
  );
}
