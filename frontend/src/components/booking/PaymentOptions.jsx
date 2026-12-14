import { money } from "../../utils/format";
const icon = (name) =>
  /tarjeta/i.test(name)
    ? "ti-credit-card"
    : /pse/i.test(name)
      ? "ti-building-bank"
      : /nequi|daviplata/i.test(name)
        ? "ti-device-mobile"
        : /efectivo/i.test(name)
          ? "ti-cash"
          : "ti-wallet";
export default function PaymentOptions({
  total,
  mode,
  setMode,
  method,
  setMethod,
  methods,
}) {
  const deposit = Math.round(total * 0.3);
  const modes = [
    {
      id: "total",
      title: "Pagar el total ahora",
      amount: money(total),
      note: "Coordinaremos el pago completo contigo.",
    },
    {
      id: "abono",
      title: "Abonar el 30% y reservar",
      amount: money(deposit) + " hoy",
      note: `El saldo (${money(total - deposit)}) lo pagas después.`,
    },
    {
      id: "despues",
      title: "Reservar y pagar después",
      amount: "$0 hoy",
      note: "Guardamos tu cupo mientras coordinamos el pago contigo.",
    },
  ];
  return (
    <>
      <div className="rs-modes" role="radiogroup" aria-label="Forma de pago">
        {modes.map((m) => (
          <label
            key={m.id}
            className={"rs-mode " + (mode === m.id ? "is-on" : "")}
          >
            <input
              type="radio"
              name="modalidad"
              value={m.id}
              checked={mode === m.id}
              onChange={() => setMode(m.id)}
            />
            <span className="rs-mode-body">
              <strong>{m.title}</strong>
              <em>{m.amount}</em>
              <small>{m.note}</small>
            </span>
            <span className="ap-opt-check" aria-hidden="true">
              <i className="ti ti-check" />
            </span>
          </label>
        ))}
      </div>
      <div id="rsMetodosWrap" hidden={mode === "despues"}>
        <h3 className="rs-sub">Método de pago</h3>
        <div
          className="rs-methods"
          role="radiogroup"
          aria-label="Método de pago"
        >
          {methods.map((m) => (
            <label
              className={
                "rs-method " + (method === m.nombre_metodo ? "is-on" : "")
              }
              key={m.id_metodo_pago}
            >
              <input
                type="radio"
                name="metodo"
                value={m.nombre_metodo}
                checked={method === m.nombre_metodo}
                onChange={() => setMethod(m.nombre_metodo)}
              />
              <i className={"ti " + icon(m.nombre_metodo)} aria-hidden="true" />
              <span>{m.nombre_metodo}</span>
            </label>
          ))}
        </div>
      </div>
      <p className="rs-sim">
        {method === "Mercado Pago" && mode !== "despues" ? (
          <span>
            <strong>Pago de prueba con Mercado Pago:</strong> al confirmar te
            llevamos a su checkout en modo de pruebas. No se cobra dinero real;
            usa las tarjetas de prueba de Mercado Pago, no la tuya.
          </span>
        ) : (
          <span>
            <strong>Sin cobro en línea:</strong> esta selección registra tu
            preferencia. El pago queda pendiente hasta que la agencia lo
            compruebe; no se piden datos de tarjeta.
          </span>
        )}
      </p>
    </>
  );
}
