// Recuperar contraseña por correo. Reutiliza el diseño y las clases del login:
//  - mode="request": pide el correo y envía el enlace (/recuperar-contrasena)
//  - mode="reset": recibe el token del correo y guarda la contraseña nueva (/restablecer-contrasena)
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../services/api";
const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ESPERA = 60; // segundos antes de poder pedir otro enlace
function Shell({ title, subtitle, children }) {
  return (
    <>
      <div className="bg-pattern"></div>
      <div id="authShell" className="auth-shell">
        <div className="auth-side">
          <div className="auth-side-inner">
            <Link to="/" className="side-brand">
              <div className="side-brand-logo">
                <img src="/imagenes/cpc_logo_sello.webp" alt="" width="256" height="256" />
              </div>
              <div className="side-brand-text">
                Caminantes por Colombia
                <small>Explora Colombia con nosotros</small>
              </div>
            </Link>
            <div className="side-copy">
              <div className="side-copy-block active">
                <h2>
                  Recupera el acceso
                  <br />
                  a tu cuenta
                </h2>
                <p>
                  Te enviamos un enlace seguro a tu correo para crear una contraseña nueva. El enlace
                  vale 30 minutos y se usa una sola vez.
                </p>
              </div>
            </div>
            <ul className="side-points">
              <li>
                <i className="ti ti-circle-check"></i> Tus cotizaciones y reservas siguen intactas
              </li>
              <li>
                <i className="ti ti-circle-check"></i> Nunca te pediremos tu contraseña por correo
              </li>
            </ul>
          </div>
        </div>
        <div className="auth-forms">
          <div className="form-pane" id="paneLogin">
            <div className="form-pane-scroll">
              <div className="mobile-brand">
                <div className="side-brand-logo">
                  <img src="/imagenes/cpc_logo_sello.webp" alt="" width="256" height="256" />
                </div>
                <div className="side-brand-text">
                  Caminantes por Colombia
                  <small>Explora Colombia con nosotros</small>
                </div>
              </div>
              <div className="pane-head">
                <h1>{title}</h1>
                <p>{subtitle}</p>
              </div>
              {children}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
const Alert = ({ kind, children }) =>
  children ? (
    <div className={"alert-box " + kind} role={kind === "err" ? "alert" : "status"}>
      <i className={"ti " + (kind === "err" ? "ti-alert-circle" : "ti-circle-check")}></i>
      <span>{children}</span>
    </div>
  ) : null;
const Submit = ({ busy, children }) => (
  <button type="submit" className={"btn-primary" + (busy ? " loading" : "")} disabled={busy}>
    <span className="btn-text">{children}</span>
    <span className="spinner"></span>
  </button>
);
function RequestForm() {
  const location = useLocation(),
    [email, setEmail] = useState(location.state?.email || ""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [fieldError, setFieldError] = useState(""),
    [sent, setSent] = useState(""),
    [wait, setWait] = useState(0);
  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);
  async function submit(e) {
    e.preventDefault();
    if (busy || wait > 0) return;
    const value = email.trim().toLowerCase();
    if (!EMAIL_OK.test(value)) {
      setFieldError("Ingresa un correo válido.");
      return;
    }
    setFieldError("");
    setError("");
    setBusy(true);
    try {
      const r = await api("/auth/forgot", { method: "POST", body: { email: value } });
      setSent(r.mensaje);
      setWait(ESPERA);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Alert kind="err">{error}</Alert>
      <Alert kind="ok">{sent}</Alert>
      <form noValidate onSubmit={submit}>
        <div className="form-group">
          <label className="form-label" htmlFor="rc_email">
            Correo electrónico
          </label>
          <div className="input-wrap">
            <input
              className="form-input"
              type="email"
              id="rc_email"
              name="email"
              placeholder="correo@ejemplo.com"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoFocus
            />
            <i className="ti ti-mail input-icon"></i>
          </div>
          <span className="field-error">{fieldError}</span>
        </div>
        <Submit busy={busy}>
          {wait > 0 ? `Reenviar en ${wait} s` : sent ? "Reenviar enlace" : "Enviar enlace"}
        </Submit>
      </form>
      <p className="switch-text" style={{ display: "block" }}>
        ¿Ya la recordaste? <Link to="/login">Volver a iniciar sesión</Link>
      </p>
    </>
  );
}
function ResetForm() {
  const [params] = useSearchParams(),
    navigate = useNavigate(),
    // El token se guarda en memoria y se quita de la barra de direcciones (no queda en el historial)
    [token] = useState(() => params.get("token") || ""),
    [shown, setShown] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [errors, setErrors] = useState({}),
    [done, setDone] = useState("");
  useEffect(() => {
    if (params.get("token")) navigate("/restablecer-contrasena", { replace: true });
  }, [params, navigate]);
  useEffect(() => {
    if (!done) return;
    const id = setTimeout(() => navigate("/login", { replace: true }), 3000);
    return () => clearTimeout(id);
  }, [done, navigate]);
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(e.currentTarget)),
      invalid = {};
    if (!data.password || data.password.length < 8)
      invalid.password = "La contraseña debe tener al menos 8 caracteres.";
    else if (data.password.length > 128) invalid.password = "La contraseña es demasiado larga.";
    if (data.password !== data.confirm) invalid.confirm = "Las contraseñas no coinciden.";
    setErrors(invalid);
    setError("");
    if (Object.keys(invalid).length) return;
    setBusy(true);
    try {
      const r = await api("/auth/reset", { method: "POST", body: { token, password: data.password } });
      setDone(r.mensaje);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  if (!token)
    return (
      <>
        <Alert kind="err">El enlace no es válido o está incompleto. Solicita uno nuevo.</Alert>
        <Link to="/recuperar-contrasena" className="btn-primary" style={{ textDecoration: "none", textAlign: "center" }}>
          <span className="btn-text">Solicitar un enlace nuevo</span>
        </Link>
      </>
    );
  if (done)
    return (
      <>
        <Alert kind="ok">{done}</Alert>
        <p className="switch-text" style={{ display: "block" }}>
          Te llevamos al inicio de sesión… <Link to="/login">Ir ahora</Link>
        </p>
      </>
    );
  const field = (name, label, id) => (
    <div className="form-group">
      <label className="form-label" htmlFor={id}>
        {label}
      </label>
      <div className="input-wrap">
        <input
          className="form-input pass-input"
          id={id}
          name={name}
          type={shown ? "text" : "password"}
          placeholder="••••••••"
          autoComplete="new-password"
        />
        <i className="ti ti-lock input-icon"></i>
        <button
          className="toggle-pass"
          type="button"
          onClick={() => setShown((v) => !v)}
          aria-label={shown ? "Ocultar contraseña" : "Mostrar contraseña"}
        >
          <i className={"ti " + (shown ? "ti-eye-off" : "ti-eye")}></i>
        </button>
      </div>
      <span className="field-error">{errors[name]}</span>
    </div>
  );
  return (
    <>
      <Alert kind="err">{error}</Alert>
      {error && /enlace/i.test(error) && (
        <p className="switch-text" style={{ display: "block", marginTop: 0, marginBottom: 16 }}>
          <Link to="/recuperar-contrasena">Solicitar un enlace nuevo</Link>
        </p>
      )}
      <form noValidate onSubmit={submit}>
        {field("password", "Contraseña nueva", "rs_pass")}
        {field("confirm", "Confirma la contraseña", "rs_pass2")}
        <Submit busy={busy}>Guardar contraseña</Submit>
      </form>
    </>
  );
}
export default function RecoverPage({ mode = "request" }) {
  return mode === "reset" ? (
    <Shell title="Crea tu nueva contraseña" subtitle="Elige una contraseña de al menos 8 caracteres.">
      <ResetForm />
    </Shell>
  ) : (
    <Shell
      title="¿Olvidaste tu contraseña?"
      subtitle="Escribe el correo de tu cuenta y te enviaremos un enlace para restablecerla."
    >
      <RequestForm />
    </Shell>
  );
}
