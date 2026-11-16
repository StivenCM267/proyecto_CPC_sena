import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useApi } from "../hooks/useApi";
import { api } from "../services/api";
import { confirmAction, showError, notifySuccess } from "../services/alerts";
import { asset, money, tomorrow, units } from "../utils/format";
import PaymentOptions from "../components/booking/PaymentOptions";
import BookingConfirmation from "../components/booking/BookingConfirmation";
const types = {
  PLAN: "Plan",
  HOTEL: "Hotel",
  ACTIVIDAD: "Actividad",
  TRANSPORTE: "Transporte",
  EXTRA: "Extra",
};
export default function BookingPage() {
  const cart = useCart(),
    { user } = useAuth(),
    { data, error: loadError, loading } = useApi("/catalog"),
    guestForm = useRef(null),
    dateInput = useRef(null);
  const [quote, setQuote] = useState(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [quoting, setQuoting] = useState(false),
    [confirmed, setConfirmed] = useState(null),
    [code, setCode] = useState(""),
    [draftCode, setDraftCode] = useState(""),
    [couponError, setCouponError] = useState(""),
    [mode, setMode] = useState("total"),
    [method, setMethod] = useState(""),
    [contact, setContact] = useState({
      name: "",
      email: "",
      phone: "",
      documentType: "CC",
      document: "",
    }),
    [step, setStep] = useState(1);
  useEffect(() => {
    if (data?.paymentMethods?.length && !method)
      setMethod(data.paymentMethods[0].nombre_metodo);
  }, [data, method]);
  useEffect(() => {
    let alive = true;
    setQuote(null);
    setError("");
    if (!cart.items.length) {
      setQuoting(false);
      return;
    }
    setQuoting(true);
    api("/quotes", { method: "POST", body: { items: cart.items, code } })
      .then((q) => {
        if (alive) setQuote(q);
      })
      .catch((e) => {
        if (alive) setError(e.message);
      })
      .finally(() => {
        if (alive) setQuoting(false);
      });
    return () => {
      alive = false;
    };
  }, [cart.items, code]);
  async function applyCode(e) {
    e.preventDefault();
    setCouponError("");
    try {
      const next = draftCode.trim().toUpperCase();
      const result = await api("/quotes", {
        method: "POST",
        body: { items: cart.items, code: next },
      });
      setCode(next);
      setQuote(result);
    } catch (e) {
      setCouponError(e.message);
    }
  }
  async function empty() {
    if (
      await confirmAction(
        "¿Vaciar tu selección?",
        "Se quitarán todos los planes y servicios seleccionados.",
        "Sí, vaciar",
      )
    ) {
      cart.clear();
      setStep(1);
    }
  }
  async function submit(onlyQuote = false) {
    if (busy || !quote) return;
    setError("");
    if (!onlyQuote && (!cart.date || cart.date < tomorrow())) {
      setError("Elige una fecha de salida futura para continuar.");
      dateInput.current?.focus();
      setStep(1);
      return;
    }
    if (!user && !guestForm.current.reportValidity()) {
      setError("Revisa los datos del invitado.");
      setStep(2);
      return;
    }
    if (!onlyQuote && mode !== "despues" && !method) {
      setError("Elige un método de pago.");
      setStep(3);
      return;
    }
    setBusy(true);
    try {
      const result = await api(
        onlyQuote ? "/saved-quotes" : user ? "/bookings" : "/bookings/guest",
        {
          method: "POST",
          body: {
            items: cart.items,
            code,
            date: cart.date,
            guest: contact,
            paymentMode: mode,
            paymentMethod: method,
          },
        },
      );
      setConfirmed({ ...result, kind: onlyQuote ? "quote" : "booking" });
      cart.clear();
      setStep(4);
      window.scrollTo({ top: 0, behavior: "smooth" });
      await notifySuccess(
        onlyQuote ? "Cotización guardada" : "Reserva registrada",
      );
    } catch (e) {
      setError(e.message);
      await showError(e.message);
    } finally {
      setBusy(false);
    }
  }
  const total = quote?.total || 0,
    today =
      mode === "total" ? total : mode === "abono" ? Math.round(total * 0.3) : 0;
  const days = Math.max(
    1,
    ...cart.items.map(
      (line) =>
        Number(
          data?.items.find((i) => i.id_item === line.id)
            ?.ext_duracion_dias_plan,
        ) || 1,
    ),
  );
  const guestField = (
    name,
    label,
    type = "text",
    placeholder = "",
    extra = {},
  ) => (
    <div className="vj-field">
      <label htmlFor={"guest-" + name}>{label}</label>
      <input
        id={"guest-" + name}
        className="vj-input"
        type={type}
        value={contact[name]}
        onChange={(e) => setContact((c) => ({ ...c, [name]: e.target.value }))}
        placeholder={placeholder}
        required
        {...extra}
      />
    </div>
  );
  return (
    <>
      <section className="cat-banner">
        <div className="container">
          <div className="cat-breadcrumb">
            <Link to="/">Inicio</Link>
            <span aria-hidden="true">/</span>
            <span>Reserva</span>
          </div>
          <h1 className="cat-banner-title">Tu reserva</h1>
          <p className="cat-banner-sub">
            Revisa tu selección, completa tus datos y elige cómo pagar. Puedes
            reservar con o sin cuenta.
          </p>
          <ol className="rs-steps" aria-label="Pasos de la reserva">
            {["Selección", "Tus datos", "Pago", "Confirmación"].map(
              (label, i) => (
                <li
                  key={label}
                  className={
                    step === i + 1 ? "current" : step > i + 1 ? "done" : ""
                  }
                  aria-current={step === i + 1 ? "step" : undefined}
                >
                  <span>{i + 1}</span>
                  {label}
                </li>
              ),
            )}
          </ol>
        </div>
      </section>
      <main className="vj-main">
        <div className="container" id="rsRoot">
          {confirmed ? (
            <BookingConfirmation
              result={confirmed}
              user={user}
              contact={contact}
            />
          ) : loading ? (
            <div className="vj-loading" role="status">
              <i className="ti ti-loader-2 vj-spin" aria-hidden="true" />{" "}
              Cargando tu selección…
            </div>
          ) : !cart.items.length ? (
            <div className="vj-empty">
              <i className="ti ti-shopping-bag" aria-hidden="true" />
              <h2>Tu selección está vacía</h2>
              <p>
                Elige un plan ya armado o crea el tuyo con el hotel, el
                transporte y las actividades que prefieras.
              </p>
              <div className="vj-empty-actions">
                <Link to="/catalogo" className="btn-primary">
                  Ver planes
                </Link>
                <Link to="/armar-plan" className="vj-btn-ghost">
                  Armar mi plan
                </Link>
              </div>
            </div>
          ) : (
            <div className="rs-grid">
              <div className="rs-main">
                <section className="rs-card" aria-labelledby="rsH1">
                  <h2 id="rsH1">
                    <span className="rs-num">1</span> Tu selección
                  </h2>
                  <ul className="rs-lines" id="rsLines">
                    {cart.items.map((line) => {
                      const item = data?.items.find(
                          (i) => i.id_item === line.id,
                        ),
                        destination = data?.destinations.find(
                          (d) => d.id_destino === item?.id_destino_item,
                        );
                      return (
                        <li className="rs-line" key={line.id}>
                          <img
                            src={asset(item?.imagen_item)}
                            alt=""
                            loading="lazy"
                          />
                          <div className="rs-line-info">
                            <span className="rs-line-type">
                              {types[item?.tipo_item]}
                              {destination
                                ? " · " + destination.nombre_destino
                                : ""}
                            </span>
                            <strong>
                              {item?.nombre_item || "Servicio no disponible"}
                            </strong>
                            <span className="rs-line-unit">
                              {money(item?.precio_base_item)}{" "}
                              {units[item?.unidad_venta_item]}
                              {line.note ? " · " + line.note : ""}
                            </span>
                          </div>
                          <div
                            className="vj-stepper vj-stepper--sm"
                            role="group"
                            aria-label={"Cantidad de " + item?.nombre_item}
                          >
                            <button
                              type="button"
                              aria-label="Disminuir"

                              onClick={() =>
                                cart.update(
                                  line.id,
                                  Math.max(1, line.quantity - 1),
                                )
                              }
                            >
                              −
                            </button>
                            <input
                              type="number"
                              min="1"
                              max="999"
                              value={line.quantity}
                              aria-label={"Cantidad de " + item?.nombre_item}
                              onChange={(e) =>
                                cart.update(
                                  line.id,
                                  Math.max(1, Number(e.target.value)),
                                )
                              }
                            />
                            <button
                              type="button"
                              aria-label="Aumentar"
                              onClick={() =>
                                cart.update(line.id, line.quantity + 1)
                              }
                            >
                              +
                            </button>
                          </div>
                          <b className="rs-line-total">
                            {money(
                              line.quantity * (item?.precio_base_item || 0),
                            )}
                          </b>
                          <button
                            type="button"
                            className="rs-line-x"
                            aria-label={"Quitar " + item?.nombre_item}
                            onClick={() => cart.update(line.id, 0)}
                          >
                            <i className="ti ti-x" aria-hidden="true" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="rs-date">
                    <label htmlFor="rsFecha">Fecha de salida</label>
                    <input
                      ref={dateInput}
                      type="date"
                      id="rsFecha"
                      className="vj-input"
                      min={tomorrow()}
                      value={cart.date}
                      onChange={(e) => {
                        cart.setDate(e.target.value);
                        setStep(1);
                      }}
                    />
                    <span className="rs-date-hint">
                      Duración estimada: {days} {days === 1 ? "día" : "días"}
                    </span>
                  </div>
                  <div className="rs-more">
                    <Link to="/catalogo">Agregar más servicios</Link>
                    <button type="button" onClick={empty}>
                      Vaciar selección
                    </button>
                  </div>
                </section>
                <section
                  className="rs-card"
                  aria-labelledby="rsH2"
                  onFocus={() => setStep(2)}
                >
                  <h2 id="rsH2">
                    <span className="rs-num">2</span> Tus datos
                  </h2>
                  <div id="rsDatos">
                    {user ? (
                      <>
                        <div className="rs-account">
                          <span className="rs-avatar" aria-hidden="true">
                            {user.name
                              .split(" ")
                              .slice(0, 2)
                              .map((n) => n[0])
                              .join("")}
                          </span>
                          <div>
                            <strong>{user.name}</strong>
                            <span>
                              {user.email}
                              {user.phone ? " · " + user.phone : ""}
                            </span>
                          </div>
                          <Link to="/login?next=/reservar" className="rs-link">
                            Usar otra cuenta
                          </Link>
                        </div>
                        <p className="rs-note">
                          Reservarás con tu cuenta y la verás en{" "}
                          <strong>Mi cuenta</strong>.
                        </p>
                      </>
                    ) : (
                      <>
                        <div className="rs-login-prompt">
                          <div>
                            <strong>¿Ya tienes cuenta?</strong>
                            <span>
                              Inicia sesión y no tendrás que escribir tus datos.
                            </span>
                          </div>
                          <Link
                            to="/login?next=/reservar"
                            className="vj-btn-ghost"
                          >
                            Iniciar sesión
                          </Link>
                        </div>
                        <p className="rs-or">
                          <span>o continúa como invitado</span>
                        </p>
                        <form
                          ref={guestForm}
                          className="rs-form"
                          id="rsGuest"
                          onSubmit={(e) => {
                            e.preventDefault();
                            submit();
                          }}
                        >
                          {guestField(
                            "name",
                            "Nombre completo",
                            "text",
                            "Ej: Camila Andrea Restrepo",
                            {
                              minLength: 3,
                              maxLength: 100,
                              autoComplete: "name",
                            },
                          )}
                          {guestField(
                            "email",
                            "Correo electrónico",
                            "email",
                            "tucorreo@ejemplo.com",
                            { autoComplete: "email" },
                          )}
                          {guestField(
                            "phone",
                            "Teléfono",
                            "tel",
                            "Ej: 3001234567",
                            {
                              minLength: 7,
                              maxLength: 15,
                              autoComplete: "tel",
                            },
                          )}
                          <div className="rs-form-row">
                            <div className="vj-field">
                              <label htmlFor="gTipoDoc">
                                Tipo de documento
                              </label>
                              <select
                                id="gTipoDoc"
                                className="vj-input"
                                value={contact.documentType}
                                onChange={(e) =>
                                  setContact((c) => ({
                                    ...c,
                                    documentType: e.target.value,
                                  }))
                                }
                              >
                                <option value="CC">Cédula de ciudadanía</option>
                                <option value="CE">
                                  Cédula de extranjería
                                </option>
                                <option value="TI">Tarjeta de identidad</option>
                              </select>
                            </div>
                            {guestField(
                              "document",
                              "Número de documento",
                              "text",
                              "Ej: 1020456783",
                              { minLength: 5, maxLength: 15 },
                            )}
                          </div>
                        </form>
                        <p className="rs-note">
                          Usamos estos datos solo para tu reserva. Al final
                          podrás crear una contraseña para seguirla desde Mi
                          cuenta.
                        </p>
                      </>
                    )}
                  </div>
                </section>
                <section
                  className="rs-card"
                  aria-labelledby="rsH3"
                  onFocus={() => setStep(3)}
                >
                  <h2 id="rsH3">
                    <span className="rs-num">3</span> Pago
                  </h2>
                  <div id="rsPago">
                    <PaymentOptions
                      total={total}
                      mode={mode}
                      setMode={setMode}
                      method={method}
                      setMethod={setMethod}
                      methods={data?.paymentMethods || []}
                    />
                  </div>
                </section>
              </div>
              <aside
                className="rs-summary"
                id="rsSummary"
                aria-label="Resumen de la reserva"
              >
                <h2>Resumen</h2>
                <dl className="rs-sum">
                  <div>
                    <dt>Subtotal</dt>
                    <dd>{money(quote?.subtotal)}</dd>
                  </div>
                  {quote?.discount > 0 && (
                    <div className="is-disc">
                      <dt>Descuento</dt>
                      <dd>−{money(quote.discount)}</dd>
                    </div>
                  )}
                  <div>
                    <dt>IVA (19%)</dt>
                    <dd>{money(quote?.tax)}</dd>
                  </div>
                  <div className="is-total">
                    <dt>Total</dt>
                    <dd>{money(total)}</dd>
                  </div>
                </dl>
                {code ? (
                  <div className="rs-coupon-on">
                    <span>
                      Código <strong>{code}</strong> aplicado
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setCode("");
                        setDraftCode("");
                      }}
                    >
                      Quitar
                    </button>
                  </div>
                ) : (
                  <form
                    className="rs-coupon"
                    id="rsCodigoForm"
                    onSubmit={applyCode}
                  >
                    <input
                      type="text"
                      className="vj-input"
                      placeholder="Código de descuento"
                      aria-label="Código de descuento"
                      value={draftCode}
                      onChange={(e) => setDraftCode(e.target.value)}
                      autoComplete="off"
                    />
                    <button type="submit" className="vj-btn-ghost">
                      Aplicar
                    </button>
                  </form>
                )}
                <p className="vj-error" hidden={!couponError}>
                  {couponError}
                </p>
                <div className="rs-today">
                  <span>A pagar hoy</span>
                  <strong>{money(today)}</strong>
                </div>
                <p
                  className="vj-error rs-confirm-err"
                  role="alert"
                  hidden={!(error || loadError)}
                >
                  {error || loadError}
                </p>
                <button
                  type="button"
                  className="btn-primary rs-confirm"
                  id="rsConfirmar"
                  disabled={busy || quoting || !quote}
                  onClick={() => submit(false)}
                >
                  {busy
                    ? "Procesando…"
                    : mode === "total"
                      ? "Pagar y reservar"
                      : mode === "abono"
                        ? "Abonar y reservar"
                        : "Reservar mi cupo"}
                </button>
                <button
                  type="button"
                  className="rs-link rs-cotizar"
                  disabled={busy || quoting || !quote}
                  onClick={() => submit(true)}
                >
                  Guardar solo como cotización
                </button>
                <ul className="rs-trust">
                  <li>Reserva con o sin cuenta</li>
                  <li>Precios en COP con IVA incluido</li>
                  <li>
                    <a
                      href="https://w.app/k0myt7"
                      target="_blank"
                      rel="noreferrer"
                    >
                      ¿Necesitas ayuda? Escríbenos
                    </a>
                  </li>
                </ul>
              </aside>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
