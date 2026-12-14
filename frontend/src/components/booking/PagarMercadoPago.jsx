import { useState } from "react";
import { irAMercadoPago } from "../../services/pagosService";
import { showError } from "../../services/alerts";

// Botón que lleva al checkout de Mercado Pago (modo de pruebas) para pagar una reserva.
export default function PagarMercadoPago({ ventaId, modo, children, className = "btn-primary" }) {
  const [busy, setBusy] = useState(false);

  async function pagar() {
    if (busy) return;
    setBusy(true);
    try {
      await irAMercadoPago(ventaId, modo);
    } catch (e) {
      setBusy(false);
      await showError(e.message);
    }
    // si todo sale bien el navegador se va a Mercado Pago, por eso no se apaga "busy"
  }

  return (
    <button type="button" className={className} onClick={pagar} disabled={busy}>
      <i className="ti ti-credit-card" aria-hidden="true" />{" "}
      {busy ? "Abriendo Mercado Pago…" : children}
    </button>
  );
}
