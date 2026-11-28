import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useApi } from "../hooks/useApi";
import { useCart } from "../context/CartContext";
import { asset, money, tomorrow, units } from "../utils/format";
import { IVA } from "../utils/planModel";
import { Feedback } from "../components/common/Feedback";
import { SkeletonPage } from "../components/common/Skeleton";
export default function BuilderPage() {
  const { data, loading, error } = useApi("/catalog");
  return loading ? (
    <SkeletonPage rows={5} />
  ) : error ? (
    <Feedback error={error} />
  ) : (
    <Builder data={data} />
  );
}
function Builder({ data }) {
  const [params] = useSearchParams(),
    navigate = useNavigate(),
    cart = useCart();
  const base = data.items.find(
    (i) => i.id_item === Number(params.get("plan")) && i.tipo_item === "PLAN",
  );
  const destinations = data.destinations.filter(
    (d) =>
      d.estado_destino === "activo" &&
      data.items.some(
        (i) => i.id_destino_item === d.id_destino && i.tipo_item !== "PLAN",
      ),
  );
  const firstHotel = (d) =>
    data.items.find(
      (i) => i.tipo_item === "HOTEL" && i.id_destino_item === Number(d),
    )?.id_item || null;
  const [destination, setDestination] = useState(
      base?.id_destino_item || destinations[0]?.id_destino,
    ),
    [days, setDays] = useState(base?.ext_duracion_dias_plan || 4),
    [people, setPeople] = useState(
      Math.min(40, Math.max(1, Number(params.get("personas")) || 2)),
    ),
    [rooms, setRooms] = useState(
      Math.ceil((Number(params.get("personas")) || 2) / 2),
    ),
    [manual, setManual] = useState(false),
    [date, setDate] = useState(params.get("fecha") || ""),
    [hotel, setHotel] = useState(
      base?.ext_id_hotel_incluido_plan ||
        firstHotel(base?.id_destino_item || destinations[0]?.id_destino),
    ),
    [selected, setSelected] = useState(
      [
        base?.ext_id_transporte_incluido_plan,
        ...String(base?.ext_ids_actividades_plan || "")
          .split(",")
          .map(Number),
      ].filter(Boolean),
    ),
    [baseVisible, setBaseVisible] = useState(!!base);
  const nights = Math.max(days - 1, 1),
    available = data.items.filter(
      (i) =>
        i.tipo_item !== "PLAN" &&
        (i.tipo_item === "EXTRA" || i.id_destino_item === Number(destination)),
    );
  const quantity = (i) =>
    i.tipo_item === "HOTEL"
      ? nights * rooms
      : i.tipo_item === "TRANSPORTE"
        ? Math.ceil(
            people / (Number(i.ext_capacidad_pasajeros_transporte) || 4),
          ) * 2
        : i.unidad_venta_item === "por_persona"
          ? people
          : i.unidad_venta_item === "por_dia"
            ? people * days
            : i.unidad_venta_item === "por_noche"
              ? nights
              : 1;
  const note = (i) =>
    i.tipo_item === "HOTEL"
      ? `${rooms} hab. × ${nights} noches`
      : i.tipo_item === "TRANSPORTE"
        ? `Ida y regreso · ${Math.ceil(people / (Number(i.ext_capacidad_pasajeros_transporte) || 4))} vehículo(s)`
        : i.unidad_venta_item === "por_dia"
          ? `${people} personas × ${days} días`
          : i.unidad_venta_item === "por_persona"
            ? `${people} personas`
            : "";
  const chosen = available.filter(
      (i) => i.id_item === hotel || selected.includes(i.id_item),
    ),
    sub = chosen.reduce((n, i) => n + quantity(i) * i.precio_base_item, 0),
    tax = Math.round(sub * IVA) / 100;
  const change = (id, v) => {
    v = Number(v) || 1;
    if (id === "apDias") setDays(Math.min(21, Math.max(1, v)));
    if (id === "apPersonas") {
      v = Math.min(40, Math.max(1, v));
      setPeople(v);
      setRooms(manual ? Math.min(rooms, v) : Math.ceil(v / 2));
    }
    if (id === "apHabitaciones") {
      setRooms(Math.min(people, Math.max(1, v)));
      setManual(true);
    }
  };
  const toggle = (i) =>
    i.tipo_item === "HOTEL"
      ? setHotel(i.id_item)
      : setSelected((old) =>
          old.includes(i.id_item)
            ? old.filter((id) => id !== i.id_item)
            : [...old, i.id_item],
        );
  const icons = {
    HOTEL: "building",
    TRANSPORTE: "bus",
    ACTIVIDAD: "activity",
    EXTRA: "sparkles",
  };
  const options = (type) => {
    const list = available.filter((i) => i.tipo_item === type);
    if (!list.length)
      return (
        <p className="ap-none">
          {
            {
              HOTEL: "No tenemos hoteles para este destino todavía.",
              TRANSPORTE: "No hay traslados para este destino todavía.",
              ACTIVIDAD: "No hay actividades para este destino todavía.",
              EXTRA: "No hay extras disponibles.",
            }[type]
          }
        </p>
      );
    return (
      <>
        {list.map((i) => {
          const checked =
            type === "HOTEL"
              ? hotel === i.id_item
              : selected.includes(i.id_item);
          const detail =
            type === "HOTEL"
              ? `${"★".repeat(i.ext_categoria_estrellas_hotel || 0)} · ${i.ext_ubicacion_hotel || ""} · Hab. ${i.ext_tipo_habitacion_hotel || ""}`
              : type === "TRANSPORTE"
                ? `${i.ext_origen_transporte || ""} → ${i.ext_destino_transporte || ""} · hasta ${i.ext_capacidad_pasajeros_transporte} pax`
                : type === "ACTIVIDAD"
                  ? `${i.ext_duracion_actividad || ""} · ${i.descripcion_item}`
                  : i.descripcion_item;
          return (
            <label
              className={"ap-opt " + (checked ? "is-on" : "")}
              key={i.id_item}
            >
              <input
                type={type === "HOTEL" ? "radio" : "checkbox"}
                name={type === "HOTEL" ? "hotel" : "opt"}
                value={i.id_item}
                checked={checked}
                onChange={() => toggle(i)}
              />
              <span className="ap-opt-img">
                <img src={asset(i.imagen_item)} alt="" loading="lazy" />
                <i className={"ti ti-" + icons[type]} aria-hidden="true" />
              </span>
              <span className="ap-opt-body">
                <strong>{i.nombre_item}</strong>
                <span className="ap-opt-desc">{detail}</span>
              </span>
              <span className="ap-opt-price">
                {money(i.precio_base_item)}
                <small>{units[i.unidad_venta_item]}</small>
              </span>
              <span className="ap-opt-check" aria-hidden="true">
                <i className="ti ti-check" />
              </span>
            </label>
          );
        })}
        {type === "HOTEL" && (
          <label
            className={"ap-opt ap-opt--none " + (hotel == null ? "is-on" : "")}
          >
            <input
              type="radio"
              name="hotel"
              value=""
              checked={hotel == null}
              onChange={() => setHotel(null)}
            />
            <span className="ap-opt-body">
              <strong>No necesito alojamiento</strong>
              <span className="ap-opt-desc">Ya tengo dónde quedarme</span>
            </span>
            <span className="ap-opt-check" aria-hidden="true">
              <i className="ti ti-check" />
            </span>
          </label>
        )}
      </>
    );
  };
  function continueBooking() {
    cart.clear();
    chosen.forEach((i) => cart.add(i.id_item, quantity(i)));
    cart.setDate(date);
    navigate("/reservar");
  }
  return (
    <>
      <section className="cat-banner">
        <div className="container">
          <div className="cat-breadcrumb">
            <Link to="/#inicio">Inicio</Link>
            <span aria-hidden="true">/</span>
            <Link to="/catalogo">Planes</Link>
            <span aria-hidden="true">/</span>
            <span>Arma tu plan</span>
          </div>
          <h1 className="cat-banner-title">Arma tu propio plan</h1>
          <p className="cat-banner-sub">
            Elige destino, días, hotel, transporte y actividades. Calculamos las
            cantidades por ti y el total se actualiza al instante.
          </p>
        </div>
      </section>
      <main className="vj-main">
        <div className="container ap-layout">
          <div className="ap-col" id="apRoot">
            <p className="ap-base" id="apBaseNote" hidden={!baseVisible}>
              Partimos de <strong id="apBaseName">{base?.nombre_item}</strong>.
              Cambia lo que quieras: es tu plan.
            </p>

            <section className="rs-card" aria-labelledby="apH1">
              <h2 id="apH1">
                <span className="rs-num">1</span> Tu viaje
              </h2>
              <div className="ap-fields">
                <div className="vj-field ap-wide">
                  <label htmlFor="apDestino">Destino</label>
                  <select
                    id="apDestino"
                    className="vj-input"
                    value={destination}
                    onChange={(e) => {
                      setDestination(Number(e.target.value));
                      setHotel(firstHotel(e.target.value));
                      setSelected((old) =>
                        old.filter(
                          (id) =>
                            data.items.find((i) => i.id_item === id)
                              ?.tipo_item === "EXTRA",
                        ),
                      );
                      setBaseVisible(false);
                    }}
                  >
                    {destinations.map((d) => (
                      <option key={d.id_destino} value={d.id_destino}>
                        {d.nombre_destino}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="vj-field">
                  <label htmlFor="apDias">
                    Días de viaje{" "}
                    <small id="apNoches">
                      {nights} {nights === 1 ? "noche" : "noches"}
                    </small>
                  </label>
                  <div
                    className="vj-stepper"
                    role="group"
                    aria-label="Días de viaje"
                  >
                    <button
                      onClick={() => change("apDias", days + -1)}
                      type="button"
                      data-for="apDias"
                      data-d="-1"
                      aria-label="Menos"
                    >
                      −
                    </button>
                    <input
                      type="number"
                      id="apDias"
                      min="1"
                      max="21"
                      aria-label="Días de viaje"
                      value={days}
                      onChange={(e) => change("apDias", e.target.value)}
                    />
                    <button
                      onClick={() => change("apDias", days + 1)}
                      type="button"
                      data-for="apDias"
                      data-d="1"
                      aria-label="Más"
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="vj-field">
                  <label htmlFor="apPersonas">Personas</label>
                  <div
                    className="vj-stepper"
                    role="group"
                    aria-label="Personas"
                  >
                    <button
                      onClick={() => change("apPersonas", people + -1)}
                      type="button"
                      data-for="apPersonas"
                      data-d="-1"
                      aria-label="Menos"
                    >
                      −
                    </button>
                    <input
                      type="number"
                      id="apPersonas"
                      min="1"
                      max="40"
                      aria-label="Personas"
                      value={people}
                      onChange={(e) => change("apPersonas", e.target.value)}
                    />
                    <button
                      onClick={() => change("apPersonas", people + 1)}
                      type="button"
                      data-for="apPersonas"
                      data-d="1"
                      aria-label="Más"
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="vj-field">
                  <label htmlFor="apHabitaciones">Habitaciones</label>
                  <div
                    className="vj-stepper"
                    role="group"
                    aria-label="Habitaciones"
                  >
                    <button
                      onClick={() => change("apHabitaciones", rooms + -1)}
                      type="button"
                      data-for="apHabitaciones"
                      data-d="-1"
                      aria-label="Menos"
                    >
                      −
                    </button>
                    <input
                      type="number"
                      id="apHabitaciones"
                      min="1"
                      max="40"
                      aria-label="Habitaciones"
                      value={rooms}
                      onChange={(e) => change("apHabitaciones", e.target.value)}
                    />
                    <button
                      onClick={() => change("apHabitaciones", rooms + 1)}
                      type="button"
                      data-for="apHabitaciones"
                      data-d="1"
                      aria-label="Más"
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="vj-field">
                  <label htmlFor="apFecha">
                    Fecha de salida <small>(opcional ahora)</small>
                  </label>
                  <input
                    type="date"
                    id="apFecha"
                    className="vj-input"
                    value={date}
                    min={tomorrow()}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </div>
              </div>
            </section>

            <section className="rs-card" aria-labelledby="apH2">
              <h2 id="apH2">
                <span className="rs-num">2</span> Dónde dormir
              </h2>
              <div className="ap-opts" id="apHoteles">
                {options("HOTEL")}
              </div>
            </section>
            <section className="rs-card" aria-labelledby="apH3">
              <h2 id="apH3">
                <span className="rs-num">3</span> Cómo moverte
              </h2>
              <div className="ap-opts" id="apTransporte">
                {options("TRANSPORTE")}
              </div>
            </section>
            <section className="rs-card" aria-labelledby="apH4">
              <h2 id="apH4">
                <span className="rs-num">4</span> Qué hacer
              </h2>
              <div className="ap-opts" id="apActividades">
                {options("ACTIVIDAD")}
              </div>
            </section>
            <section className="rs-card" aria-labelledby="apH5">
              <h2 id="apH5">
                <span className="rs-num">5</span> Extras
              </h2>
              <div className="ap-opts" id="apExtras">
                {options("EXTRA")}
              </div>
            </section>
          </div>

          <aside className="ap-summary" aria-label="Resumen de tu plan">
            <h2>Tu plan</h2>
            <p className="ap-trip" id="apTrip">
              {
                data.destinations.find(
                  (d) => d.id_destino === Number(destination),
                )?.nombre_destino
              }{" "}
              · {days} días · {people} {people === 1 ? "persona" : "personas"}
            </p>
            <ul className="ap-lines" id="apLineas">
              {chosen.length ? (
                chosen.map((i) => (
                  <li key={i.id_item}>
                    <div>
                      <strong>{i.nombre_item}</strong>
                      <span>{note(i) || i.tipo_item}</span>
                    </div>
                    <b>{money(quantity(i) * i.precio_base_item)}</b>
                  </li>
                ))
              ) : (
                <li className="ap-empty">
                  Elige un hotel, un traslado o actividades para ver tu plan
                  aquí.
                </li>
              )}
            </ul>
            <dl className="rs-sum">
              <div>
                <dt>Subtotal</dt>
                <dd id="apSub">{money(sub)}</dd>
              </div>
              <div>
                <dt>IVA ({IVA}%)</dt>
                <dd id="apIva">{money(tax)}</dd>
              </div>
              <div className="is-total">
                <dt>Total estimado</dt>
                <dd id="apTotal">{money(sub + tax)}</dd>
              </div>
            </dl>
            <p className="ap-pp" id="apPorPersona">
              {chosen.length
                ? `≈ ${money((sub + tax) / people)} por persona`
                : ""}
            </p>
            <p className="ap-warn" id="apReemplazo" hidden={!cart.items.length}>
              Ya tienes {cart.items.length} servicios en tu selección; al
              continuar se reemplazarán por este plan.
            </p>
            <button
              type="button"
              className="btn-primary rs-confirm"
              id="apContinuar"
              disabled={!chosen.length}
              onClick={continueBooking}
            >
              Continuar a reservar
            </button>
            <p className="ap-hint">
              En el siguiente paso puedes ajustar cantidades, elegir fecha y
              pagar.
            </p>
          </aside>
        </div>
      </main>
    </>
  );
}
