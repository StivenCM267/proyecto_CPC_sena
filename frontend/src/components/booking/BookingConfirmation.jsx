import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { showError, notifySuccess } from "../../services/alerts";
import { homeFor } from "../../utils/roles";
import { Link } from "react-router-dom";
import { money } from "../../utils/format";
import { METODO_MERCADO_PAGO } from "../../services/pagosService";
import PagarMercadoPago from "./PagarMercadoPago";
export default function BookingConfirmation({ result, user, contact }) {
  const quote = result.kind === "quote";
  const { authenticate } = useAuth();
  const [claimed, setClaimed] = useState(false),
    [busy, setBusy] = useState(false);
  async function claim(e) {
    e.preventDefault();
    const f = e.currentTarget;
    const password = f.querySelector("#cPass").value;
    if (password !== f.querySelector("#cPass2").value)
      return showError("Las contraseñas no coinciden.");
    setBusy(true);
    try {
      await authenticate("claim", { password });
      setClaimed(true);
      notifySuccess("Tu cuenta está lista");
    } catch (e) {
      showError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const preferencia = result.pricing?.paymentPreference;
  const pagarConMP =
    !quote &&
    result.id &&
    preferencia?.method === METODO_MERCADO_PAGO &&
    preferencia.mode !== "despues";

  return (
    <div className="rs-done">
      <div className="rs-done-icon">
        <i className="ti ti-circle-check" aria-hidden="true" />
      </div>
      <h2>{quote ? "¡Cotización guardada!" : "¡Reserva registrada!"}</h2>
      <p className="rs-done-sub">
        {quote
          ? "Tu cotización quedó registrada. No se han descontado cupos."
          : pagarConMP
            ? "Guardamos tu cupo. Falta completar el pago con Mercado Pago para avanzar."
            : "Guardamos tu cupo. Un asesor te contactará para coordinar el pago."}
      </p>
      <div className="rs-ticket">
        <div className="rs-ticket-head">
          <span>{quote ? "Tu cotización" : "Tu reserva"}</span>
          <strong>
            {quote ? "Cotización" : "Reserva"} #{result.id}
          </strong>
          <em className="rs-badge rs-badge--wait">
            {quote ? "Cotización guardada" : "Pendiente de pago"}
          </em>
        </div>
        <dl className="rs-ticket-grid">
          <div>
            <dt>A nombre de</dt>
            <dd>{user?.name || contact.name}</dd>
          </div>
          <div>
            <dt>Correo</dt>
            <dd>{user?.email || contact.email}</dd>
          </div>
          {result.date && (
            <div>
              <dt>Fecha de salida</dt>
              <dd>{result.date}</dd>
            </div>
          )}
          {!quote && (
            <div>
              <dt>Saldo pendiente</dt>
              <dd>{money(result.total)}</dd>
            </div>
          )}
          <div className="is-total">
            <dt>Total</dt>
            <dd>{money(result.total)}</dd>
          </div>
        </dl>
      </div>
      {(!user || claimed) && (
        <div className="rs-claim" id="rsClaim">
          {claimed ? (
            <>
              <h3>¡Tu cuenta está lista!</h3>
              <p>Ya iniciaste sesión. Tu reserva te espera en Mi cuenta.</p>
              <Link to="/mi-cuenta" className="btn-primary">
                Ir a mi cuenta
              </Link>
            </>
          ) : (
            <>
              <h3>Crea tu contraseña y sigue tu reserva</h3>
              <p>
                Así podrás ver tu viaje, tus pagos y tus boletas en{" "}
                <strong>Mi cuenta</strong> cuando quieras.
              </p>
              <form id="rsClaimForm" noValidate onSubmit={claim}>
                <div className="vj-field">
                  <label htmlFor="cPass">Contraseña</label>
                  <input
                    type="password"
                    id="cPass"
                    className="vj-input"
                    autoComplete="new-password"
                    placeholder="Mínimo 8 caracteres"
                  />
                </div>
                <div className="vj-field">
                  <label htmlFor="cPass2">Confirmar contraseña</label>
                  <input
                    type="password"
                    id="cPass2"
                    className="vj-input"
                    autoComplete="new-password"
                  />
                </div>
                <p className="vj-error" id="cErr" hidden />
                <button type="submit" className="btn-primary" disabled={busy}>
                  Crear mi cuenta
                </button>
              </form>
            </>
          )}
        </div>
      )}
      <div className="rs-done-actions">
        {pagarConMP && (
          <PagarMercadoPago
            ventaId={result.id}
            modo={preferencia.mode === "abono" ? "abono" : "saldo"}
          >
            Pagar {money(preferencia.requestedAmount)} con Mercado Pago
          </PagarMercadoPago>
        )}
        {user && (
          <Link className="btn-primary" to={homeFor(user)}>
            {user.role === "estudiante" ? "Ver mi viaje" : "Ver mi cuenta"}
          </Link>
        )}
        <Link className="vj-btn-ghost" to="/catalogo">
          Seguir explorando
        </Link>
        <a
          href="https://w.app/k0myt7"
          target="_blank"
          rel="noreferrer"
          className="vj-btn-ghost"
        >
          Escribirnos con mi código
        </a>
      </div>
    </div>
  );
}
