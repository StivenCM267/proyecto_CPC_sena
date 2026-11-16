import { Link } from "react-router-dom";
import { formatCOP, todayISO } from "../../utils/format";
import { IVA, WHATSAPP_URL } from "../../utils/planModel";
const addDays = (iso, n) => {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};
// Tarjeta lateral de reserva: fecha, personas, total estimado y botones.
export default function BookingCard({
  plan,
  cupos,
  people,
  date,
  onPeople,
  onDate,
  onReserve,
}) {
  const subtotal = plan.precio_base_item * people,
    iva = Math.round(subtotal * IVA) / 100;
  return (
    <aside className="vj-book" id="vjBook" aria-label="Reservar este plan">
      <div className="vj-book-price">
        <span>Desde</span>
        <strong>{formatCOP(plan.precio_base_item)}</strong>
        <small>por persona</small>
      </div>
      <div className="vj-field">
        <label htmlFor="bkFecha">Fecha de salida</label>
        <input
          type="date"
          id="bkFecha"
          className="vj-input"
          min={addDays(todayISO(), 1)}
          value={date}
          onChange={(e) => onDate(e.target.value)}
        />
      </div>
      <div className="vj-field">
        <label htmlFor="bkPersonas">Personas</label>
        <div
          className="vj-stepper"
          role="group"
          aria-label="Número de personas"
        >
          <button
            type="button"
            aria-label="Menos personas"
            onClick={() => onPeople(people - 1)}
          >
            −
          </button>
          <input
            type="number"
            id="bkPersonas"
            min="1"
            max={Math.max(cupos, 1)}
            value={people}
            aria-live="polite"
            onChange={(e) => onPeople(Number(e.target.value))}
          />
          <button
            type="button"
            aria-label="Más personas"
            onClick={() => onPeople(people + 1)}
          >
            +
          </button>
        </div>
      </div>
      <dl className="vj-book-total">
        <div>
          <dt>
            {formatCOP(plan.precio_base_item)} × {people}{" "}
            {people === 1 ? "persona" : "personas"}
          </dt>
          <dd>{formatCOP(subtotal)}</dd>
        </div>
        <div>
          <dt>IVA ({IVA}%)</dt>
          <dd>{formatCOP(iva)}</dd>
        </div>
        <div className="is-total">
          <dt>Total estimado</dt>
          <dd>{formatCOP(subtotal + iva)}</dd>
        </div>
      </dl>
      <p className="vj-book-alert" hidden></p>
      <button
        type="button"
        className="btn-primary vj-book-cta"
        disabled={cupos <= 0}
        onClick={() => onReserve(true)}
      >
        {cupos <= 0 ? "Sin cupos" : "Reservar ahora"}
      </button>
      <Link
        className="vj-book-alt"
        to={`/armar-plan?plan=${plan.id_item}&personas=${people}${date ? "&fecha=" + date : ""}`}
      >
        Personalizar este plan
      </Link>
      <button
        type="button"
        className="vj-book-link"
        onClick={() => onReserve(false)}
      >
        Agregar y seguir explorando
      </button>
      <a
        className="vj-book-wa"
        href={WHATSAPP_URL}
        target="_blank"
        rel="noopener"
      >
        <i className="ti ti-brand-whatsapp" aria-hidden="true"></i> ¿Dudas?
        Escríbenos
      </a>
      {cupos > 0 && cupos <= 10 && (
        <p className="vj-book-note">Quedan solo {cupos} cupos</p>
      )}
    </aside>
  );
}
