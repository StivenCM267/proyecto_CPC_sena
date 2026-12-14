import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { confirmarPagoMercadoPagoAPI } from "../services/pagosService";
import { homeFor } from "../utils/roles";
import { money } from "../utils/format";
import PagarMercadoPago from "../components/booking/PagarMercadoPago";

// Mercado Pago devuelve aquí al cliente (?payment_id=...&status=...&external_reference=CPC-V12).
// Lo que diga la URL NO se cree: el servidor le pregunta a Mercado Pago por el pago antes de registrar el abono.
const TEXTOS = {
  approved: { icono: "ti-circle-check", color: "", titulo: "¡Pago aprobado!" },
  pending: { icono: "ti-clock", color: "#b45309", titulo: "Tu pago está pendiente" },
  in_process: { icono: "ti-clock", color: "#b45309", titulo: "Tu pago se está procesando" },
  rejected: { icono: "ti-circle-x", color: "#b91c1c", titulo: "El pago no se completó" },
};

export default function PagoResultadoPage() {
  const [params] = useSearchParams();
  const { user } = useAuth();
  const paymentId = params.get("payment_id") || params.get("collection_id");
  const ventaDeURL = Number(/^CPC-V(\d+)$/.exec(params.get("external_reference") || "")?.[1]) || null;

  const [intento, setIntento] = useState(0); // sube al pulsar "Verificar de nuevo"
  const [estado, setEstado] = useState(paymentId ? "cargando" : "sin_pago");
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!paymentId) return undefined;
    let vivo = true;
    confirmarPagoMercadoPagoAPI(paymentId)
      .then((r) => {
        if (!vivo) return;
        setResultado(r);
        setEstado("listo");
      })
      .catch((e) => {
        if (!vivo) return;
        setError(e.message);
        setEstado("error");
      });
    return () => {
      vivo = false;
    };
  }, [paymentId, intento]);

  function verificarDeNuevo() {
    setEstado("cargando");
    setIntento((n) => n + 1);
  }

  const ventaId = resultado?.ventaId ?? ventaDeURL;
  const texto = TEXTOS[resultado?.estado] || TEXTOS.rejected;
  const aprobado = estado === "listo" && resultado.estado === "approved";
  const enEspera = estado === "listo" && ["pending", "in_process"].includes(resultado.estado);
  const inicio = homeFor(user);

  return (
    <>
      <section className="cat-banner">
        <div className="container">
          <div className="cat-breadcrumb">
            <Link to="/">Inicio</Link>
            <span aria-hidden="true">/</span>
            <span>Resultado del pago</span>
          </div>
          <h1 className="cat-banner-title">Resultado de tu pago</h1>
          <p className="cat-banner-sub">Pago en Mercado Pago (modo de pruebas: no se cobra dinero real).</p>
        </div>
      </section>
      <main className="vj-main">
        <div className="container">
          {estado === "cargando" && (
            <div className="vj-loading" role="status">
              <i className="ti ti-loader-2 vj-spin" aria-hidden="true" /> Confirmando tu pago con Mercado Pago…
            </div>
          )}

          {estado === "error" && (
            <div className="rs-done">
              <div className="rs-done-icon">
                <i className="ti ti-alert-circle" style={{ color: "#b91c1c" }} aria-hidden="true" />
              </div>
              <h2>No pudimos confirmar tu pago</h2>
              <p className="rs-done-sub" role="alert">{error}</p>
              <p className="rs-done-sub">Si Mercado Pago ya te cobró, escríbenos con el número de pago {paymentId}.</p>
              <div className="rs-done-actions">
                <button type="button" className="btn-primary" onClick={verificarDeNuevo}>Verificar de nuevo</button>
                <Link className="vj-btn-ghost" to={inicio}>Ir a mi cuenta</Link>
              </div>
            </div>
          )}

          {estado === "sin_pago" && (
            <div className="rs-done">
              <div className="rs-done-icon">
                <i className="ti ti-circle-x" style={{ color: "#b91c1c" }} aria-hidden="true" />
              </div>
              <h2>El pago no se completó</h2>
              <p className="rs-done-sub">No se hizo ningún cobro. Tu reserva sigue guardada y puedes intentarlo de nuevo.</p>
              <div className="rs-done-actions">
                {ventaDeURL && <PagarMercadoPago ventaId={ventaDeURL}>Intentar de nuevo con Mercado Pago</PagarMercadoPago>}
                <Link className="vj-btn-ghost" to={inicio}>Ir a mi cuenta</Link>
              </div>
            </div>
          )}

          {estado === "listo" && (
            <div className="rs-done">
              <div className="rs-done-icon">
                <i className={"ti " + texto.icono} style={texto.color ? { color: texto.color } : undefined} aria-hidden="true" />
              </div>
              <h2>{texto.titulo}</h2>
              <p className="rs-done-sub">
                {aprobado && (resultado.aplicado || resultado.yaRegistrado) && "Registramos tu pago en tu reserva."}
                {enEspera && "Mercado Pago aún no confirma el pago. Cuando lo haga, se registrará en tu reserva."}
                {!aprobado && !enEspera && "No se hizo ningún cobro. Tu reserva sigue guardada y puedes intentarlo de nuevo."}
              </p>
              <div className="rs-ticket">
                <div className="rs-ticket-head">
                  <span>Tu reserva</span>
                  <strong>Reserva #{resultado.ventaId}</strong>
                  <em className={"rs-badge " + (aprobado && resultado.saldo <= 0 ? "" : "rs-badge--wait")}>
                    {aprobado ? (resultado.saldo <= 0 ? "Pagada" : "Pago parcial") : enEspera ? "Pago pendiente" : "Sin pagar"}
                  </em>
                </div>
                <dl className="rs-ticket-grid">
                  <div>
                    <dt>Pago de Mercado Pago</dt>
                    <dd>#{resultado.paymentId}</dd>
                  </div>
                  <div>
                    <dt>Valor del pago</dt>
                    <dd>{money(resultado.monto)}</dd>
                  </div>
                  <div className="is-total">
                    <dt>Saldo pendiente</dt>
                    <dd>{money(resultado.saldo)}</dd>
                  </div>
                </dl>
              </div>
              <div className="rs-done-actions">
                {enEspera && <button type="button" className="btn-primary" onClick={verificarDeNuevo}>Verificar de nuevo</button>}
                {aprobado && resultado.saldo > 0 && (
                  <PagarMercadoPago ventaId={resultado.ventaId} modo="saldo">Pagar el saldo ({money(resultado.saldo)})</PagarMercadoPago>
                )}
                {!aprobado && !enEspera && ventaId && <PagarMercadoPago ventaId={ventaId}>Intentar de nuevo con Mercado Pago</PagarMercadoPago>}
                <Link className={aprobado || enEspera ? "btn-primary" : "vj-btn-ghost"} to={inicio}>
                  {user?.role === "estudiante" ? "Ver mi viaje" : "Ver mi cuenta"}
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
