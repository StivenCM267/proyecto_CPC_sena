import { destinationFor } from "../utils/roles";
// Estructura y clases del login original; solo los eventos y datos se adaptan a React.
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useApi } from "../hooks/useApi";
export default function LoginPage() {
  const [register, setRegister] = useState(false),
    [shown, setShown] = useState({}),
    [password, setPassword] = useState(""),
    [email, setEmail] = useState(
      () => localStorage.getItem("cpc-remember-email") || "",
    ),
    [remember, setRemember] = useState(
      () => !!localStorage.getItem("cpc-remember-email"),
    ),
    [schoolMode, setSchoolMode] = useState(false),
    [schoolId, setSchoolId] = useState(""),
    [courseId, setCourseId] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [errors, setErrors] = useState({}),
    [toast, setToast] = useState("");
  const { data: catalog } = useApi("/catalog");
  const { authenticate } = useAuth(),
    navigate = useNavigate(),
    [params] = useSearchParams();
  const score = Math.min(
    4,
    Number(password.length >= 8) +
      Number(password.length >= 12) +
      Number(/[A-Z]/.test(password) && /[a-z]/.test(password)) +
      Number(/\d/.test(password)) +
      Number(/[^A-Za-z0-9]/.test(password)),
  );
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(""), 4500);
    return () => clearTimeout(id);
  }, [toast]);
  function notify(message) {
    setToast(message);
  }
  function switchMode(value) {
    setRegister(value);
    setError("");
    setErrors({});
  }
  async function submit(e, mode) {
    e.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const registration = mode === "register",
      prefix = registration ? "rg_" : "lg_",
      invalid = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email || ""))
      invalid[prefix + "email"] = "Ingresa un correo válido.";
    if (
      !data.password ||
      data.password.length > 128 ||
      (registration && data.password.length < 8)
    )
      invalid[prefix + "pass"] =
        "Escribe una contraseña válida" +
        (registration ? " de al menos 8 caracteres." : ".");
    if (registration) {
      if ((data.name || "").trim().length < 2)
        invalid.rg_nombre = "Ingresa tu nombre completo.";
      if (!data.documentType)
        invalid.rg_tipo_doc = "Selecciona un tipo de documento.";
      if (!data.document?.trim()) invalid.rg_num_doc = "Ingresa tu documento.";
      if (data.password !== data.confirm)
        invalid.rg_pass2 = "Las contraseñas no coinciden.";
      if (!data.terms)
        invalid.rg_terms = "Debes aceptar los términos y la política de datos.";
      if (schoolMode && !schoolId) {
        setError("Selecciona tu colegio.");
        return;
      }
      data.school = schoolMode
        ? catalog?.schools.find((s) => String(s.id_colegio) === schoolId)
            ?.nombre_colegio || ""
        : "";
      data.course = schoolMode
        ? catalog?.courses.find((c) => String(c.id_curso) === courseId)?.nombre_curso || ""
        : "";
      if (schoolMode && !courseId) {
        setError("Selecciona tu curso.");
        return;
      }
    }
    setErrors(invalid);
    setError("");
    if (Object.keys(invalid).length) return;
    setBusy(true);
    try {
      const payload = mode === "login"
        ? { email: data.email, password: data.password }
        : Object.fromEntries(Object.entries(data).filter(([key]) =>
            ["name", "email", "password", "phone", "documentType", "document", "school", "course"].includes(key),
          ));
      const user = await authenticate(mode, payload);
      if (remember) localStorage.setItem("cpc-remember-email", data.email);
      else localStorage.removeItem("cpc-remember-email");
      const next = params.get("next");
      navigate(destinationFor(user, next), { replace: true });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="bg-pattern"></div>
      <div
        id="authShell"
        className={"auth-shell" + (register ? " show-register" : "")}
      >
        <div className="auth-side">
          <div className="auth-side-inner">
            <Link to="/" className="side-brand">
              <div className="side-brand-logo">
                <img
                  src="/imagenes/cpc_logo_sello.webp"
                  alt=""
                  width="256"
                  height="256"
                />
              </div>
              <div className="side-brand-text">
                Caminantes por Colombia
                <small>Explora Colombia con nosotros</small>
              </div>
            </Link>
            <div className="side-copy">
              <div
                id="sideLogin"
                className={"side-copy-block" + (!register ? " active" : "")}
              >
                <h2>
                  Tu próximo viaje
                  <br />
                  empieza aquí
                </h2>
                <p>
                  Ingresa a tu cuenta para revisar tus cotizaciones, boletas y
                  planes guardados.
                </p>
              </div>
              <div
                id="sideRegister"
                className={"side-copy-block" + (register ? " active" : "")}
              >
                <h2>
                  Únete a la
                  <br />
                  comunidad viajera
                </h2>
                <p>
                  Crea tu cuenta gratis y arma tu próxima ruta por Colombia en
                  minutos.
                </p>
              </div>
            </div>
            <ul className="side-points">
              <li>
                <i className="ti ti-circle-check"></i> Cotiza planes a tu medida
              </li>
              <li>
                <i className="ti ti-circle-check"></i> Guarda tus destinos
                favoritos
              </li>
              <li>
                <i className="ti ti-circle-check"></i> Gestiona pagos y abonos
              </li>
            </ul>
            <div className="side-switch">
              <p id="sideSwitchText">
                {register ? "¿Ya tienes una cuenta?" : "¿Aún no tienes cuenta?"}
              </p>
              <button
                type="button"
                className="btn-ghost"
                id="sideSwitchBtn"
                onClick={() => switchMode(!register)}
              >
                {register ? "Iniciar sesión" : "Crear cuenta nueva"}
              </button>
            </div>
          </div>
        </div>

        <div className="auth-forms">
          <div className="form-pane" id="paneLogin" inert={register}>
            <div className="form-pane-scroll">
              <div className="mobile-brand">
                <div className="side-brand-logo">
                  <img
                    src="/imagenes/cpc_logo_sello.webp"
                    alt=""
                    width="256"
                    height="256"
                  />
                </div>
                <div className="side-brand-text">
                  Caminantes por Colombia
                  <small>Explora Colombia con nosotros</small>
                </div>
              </div>
              <div className="pane-head">
                <h1>Inicia sesión</h1>
                <p>Bienvenido de nuevo. Ingresa tus datos para continuar.</p>
              </div>
              <div
                id="loginAlertErr"
                className={"alert-box err" + (error ? "" : " hidden")}
              >
                <i className="ti ti-alert-circle"></i>
                <span id="loginAlertMsg">{error}</span>
              </div>
              <div className="alert-box ok hidden" id="loginAlertOk">
                <i className="ti ti-circle-check"></i>
                <span>Acceso concedido. Redirigiendo…</span>
              </div>
              <div className="demo-roles-box" id="demoRolesBox">
                <div className="demo-roles-title">
                  Cuentas de prueba (simulación)
                </div>
                <button
                  type="button"
                  className="demo-role-chip"
                  data-demo-email="diego.pena@example.com"
                  data-demo-id="4"
                  onClick={() => {
                    setEmail("diego.pena@example.com");
                    notify(
                      "Usa la contraseña de prueba correspondiente después de ejecutar npm run seed:demo.",
                    );
                  }}
                >
                  <span>
                    Administrador<small>diego.pena@example.com</small>
                  </span>
                </button>
                <button
                  type="button"
                  className="demo-role-chip"
                  data-demo-email="camila.restrepo@example.com"
                  data-demo-id="1"
                  onClick={() => {
                    setEmail("camila.restrepo@example.com");
                    notify(
                      "Usa la contraseña de prueba correspondiente después de ejecutar npm run seed:demo.",
                    );
                  }}
                >
                  <span>
                    Estudiante (plan de grado)
                    <small>camila.restrepo@example.com</small>
                  </span>
                </button>
                <button
                  type="button"
                  className="demo-role-chip"
                  data-demo-email="mariana.cardenas@example.com"
                  data-demo-id="3"
                  onClick={() => {
                    setEmail("mariana.cardenas@example.com");
                    notify(
                      "Usa la contraseña de prueba correspondiente después de ejecutar npm run seed:demo.",
                    );
                  }}
                >
                  <span>
                    Cliente<small>mariana.cardenas@example.com</small>
                  </span>
                </button>
                <p className="demo-roles-hint">
                  Toca una cuenta para autocompletar el correo. Para ingresar
                  necesitas una cuenta creada y su contraseña real.
                </p>
              </div>
              <button
                type="button"
                className="btn-google"
                id="btnGoogleLogin"
                onClick={() =>
                  notify("El acceso con Google todavía no está conectado.")
                }
              >
                <svg
                  viewBox="0 0 48 48"
                  width="18"
                  height="18"
                  aria-hidden="true"
                >
                  <path
                    fill="#FFC107"
                    d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.6-6 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.1 8 3l6-6C34.6 5.1 29.6 3 24 3 12.4 3 3 12.4 3 24s9.4 21 21 21 21-9.4 21-21c0-1.4-.1-2.5-.4-3.5z"
                  ></path>
                  <path
                    fill="#FF3D00"
                    d="M6.3 14.7l6.6 4.8C14.6 15.9 18.9 13 24 13c3.1 0 5.8 1.1 8 3l6-6C34.6 5.1 29.6 3 24 3 16 3 9.1 7.6 6.3 14.7z"
                  ></path>
                  <path
                    fill="#4CAF50"
                    d="M24 45c5.5 0 10.4-1.9 14.2-5.1l-6.6-5.4C29.6 36.2 27 37 24 37c-5.2 0-9.7-3.3-11.3-8l-6.6 5.1C9 40.5 15.9 45 24 45z"
                  ></path>
                  <path
                    fill="#1976D2"
                    d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.3 5.6l6.6 5.4C40.9 36.4 45 30.8 45 24c0-1.4-.1-2.5-.4-3.5z"
                  ></path>
                </svg>
                Continuar con Google
              </button>
              <div className="divider">
                <span>o con tu correo</span>
              </div>
              <form
                id="formLogin"
                noValidate={true}
                onSubmit={(e) => submit(e, "login")}
              >
                <div className="form-group">
                  <label className="form-label" htmlFor="lg_email">
                    Correo electrónico
                  </label>
                  <div className="input-wrap">
                    <input
                      className="form-input"
                      type="email"
                      id="lg_email"
                      placeholder="correo@ejemplo.com"
                      autoComplete="email"
                      name="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                    <i className="ti ti-mail input-icon"></i>
                  </div>
                  <span className="field-error" id="err_lg_email">
                    {errors.lg_email}
                  </span>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="lg_pass">
                    Contraseña
                  </label>
                  <div className="input-wrap">
                    <input
                      className="form-input pass-input"
                      id="lg_pass"
                      placeholder="••••••••"
                      autoComplete="current-password"
                      name="password"
                      type={shown.lg_pass ? "text" : "password"}
                    />
                    <i className="ti ti-lock input-icon"></i>
                    <button
                      className="toggle-pass"
                      type="button"
                      data-target="lg_pass"
                      onClick={() =>
                        setShown((v) => ({ ...v, lg_pass: !v.lg_pass }))
                      }
                      aria-label={
                        shown.lg_pass
                          ? "Ocultar contraseña"
                          : "Mostrar contraseña"
                      }
                    >
                      <i
                        className={
                          "ti " + (shown.lg_pass ? "ti-eye-off" : "ti-eye")
                        }
                      ></i>
                    </button>
                  </div>
                  <span className="field-error" id="err_lg_pass">
                    {errors.lg_pass}
                  </span>
                </div>
                <div className="form-extras">
                  <label className="check-wrap sm">
                    <input
                      type="checkbox"
                      id="lg_remember"
                      name="remember"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                    />
                    <span className="check-box">
                      <i className="ti ti-check"></i>
                    </span>
                    Recordarme
                  </label>
                  <Link
                    to="/#contacto"
                    className="link-sm"
                    onClick={(e) => {
                      e.preventDefault();
                      notify(
                        "Contacta a la agencia para recuperar el acceso. La recuperación por correo aún no está conectada.",
                      );
                    }}
                  >
                    ¿Olvidaste tu contraseña?
                  </Link>
                </div>
                <button
                  type="submit"
                  id="btnLogin"
                  className={"btn-primary" + (busy ? " loading" : "")}
                  disabled={busy}
                >
                  <span className="btn-text">Ingresar</span>
                  <span className="spinner"></span>
                </button>
              </form>
              <p className="switch-text mobile-only">
                ¿No tienes cuenta?{" "}
                <Link
                  to="/#contacto"
                  id="linkToRegister"
                  onClick={(e) => {
                    e.preventDefault();
                    switchMode(true);
                  }}
                >
                  Regístrate
                </Link>
              </p>
            </div>
          </div>

          <div className="form-pane" id="paneRegister" inert={!register}>
            <div className="form-pane-scroll">
              <div className="mobile-brand">
                <div className="side-brand-logo">
                  <img
                    src="/imagenes/cpc_logo_sello.webp"
                    alt=""
                    width="256"
                    height="256"
                  />
                </div>
                <div className="side-brand-text">
                  Caminantes por Colombia
                  <small>Explora Colombia con nosotros</small>
                </div>
              </div>
              <div className="pane-head">
                <h1>Crea tu cuenta</h1>
                <p>Regístrate gratis y empieza a planear tu viaje.</p>
              </div>
              <div
                id="regAlertErr"
                className={"alert-box err" + (error ? "" : " hidden")}
              >
                <i className="ti ti-alert-circle"></i>
                <span id="regAlertMsg">{error}</span>
              </div>
              <button
                type="button"
                className="btn-google"
                id="btnGoogleRegister"
                onClick={() =>
                  notify("El acceso con Google todavía no está conectado.")
                }
              >
                <svg
                  viewBox="0 0 48 48"
                  width="18"
                  height="18"
                  aria-hidden="true"
                >
                  <path
                    fill="#FFC107"
                    d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.6-6 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.1 8 3l6-6C34.6 5.1 29.6 3 24 3 12.4 3 3 12.4 3 24s9.4 21 21 21 21-9.4 21-21c0-1.4-.1-2.5-.4-3.5z"
                  ></path>
                  <path
                    fill="#FF3D00"
                    d="M6.3 14.7l6.6 4.8C14.6 15.9 18.9 13 24 13c3.1 0 5.8 1.1 8 3l6-6C34.6 5.1 29.6 3 24 3 16 3 9.1 7.6 6.3 14.7z"
                  ></path>
                  <path
                    fill="#4CAF50"
                    d="M24 45c5.5 0 10.4-1.9 14.2-5.1l-6.6-5.4C29.6 36.2 27 37 24 37c-5.2 0-9.7-3.3-11.3-8l-6.6 5.1C9 40.5 15.9 45 24 45z"
                  ></path>
                  <path
                    fill="#1976D2"
                    d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.3 5.6l6.6 5.4C40.9 36.4 45 30.8 45 24c0-1.4-.1-2.5-.4-3.5z"
                  ></path>
                </svg>
                Registrarme con Google
              </button>
              <div className="divider">
                <span>o con tus datos</span>
              </div>
              <form
                id="formRegister"
                noValidate={true}
                onSubmit={(e) => submit(e, "register")}
              >
                <div className="form-group">
                  <label className="form-label" htmlFor="rg_nombre">
                    Nombre completo
                  </label>
                  <div className="input-wrap">
                    <input
                      className="form-input"
                      type="text"
                      id="rg_nombre"
                      placeholder="Camila Andrea Restrepo"
                      autoComplete="name"
                      name="name"
                    />
                    <i className="ti ti-user input-icon"></i>
                  </div>
                  <span className="field-error" id="err_rg_nombre">
                    {errors.rg_nombre}
                  </span>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="rg_email">
                    Correo electrónico
                  </label>
                  <div className="input-wrap">
                    <input
                      className="form-input"
                      type="email"
                      id="rg_email"
                      placeholder="correo@ejemplo.com"
                      autoComplete="email"
                      name="email"
                    />
                    <i className="ti ti-mail input-icon"></i>
                  </div>
                  <span className="field-error" id="err_rg_email">
                    {errors.rg_email}
                  </span>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" htmlFor="rg_tipo_doc">
                      Tipo de documento
                    </label>
                    <div className="input-wrap">
                      <select
                        className="form-input select-input"
                        id="rg_tipo_doc"
                        name="documentType"
                      >
                        <option value="">Selecciona</option>
                        <option value="CC">Cédula de ciudadanía</option>
                        <option value="TI">Tarjeta de identidad</option>
                        <option value="CE">Cédula de extranjería</option>
                        <option value="PA">Pasaporte</option>
                      </select>
                      <i className="ti ti-chevron-down input-icon select-arrow"></i>
                    </div>
                    <span className="field-error" id="err_rg_tipo_doc">
                      {errors.rg_tipo_doc}
                    </span>
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="rg_num_doc">
                      Número de documento
                    </label>
                    <div className="input-wrap">
                      <input
                        className="form-input"
                        type="text"
                        inputMode="numeric"
                        id="rg_num_doc"
                        placeholder="1020456783"
                        autoComplete="off"
                        name="document"
                      />
                      <i className="ti ti-hash input-icon"></i>
                    </div>
                    <span className="field-error" id="err_rg_num_doc">
                      {errors.rg_num_doc}
                    </span>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="rg_tel">
                    Teléfono <span className="optional-tag">opcional</span>
                  </label>
                  <div className="input-wrap">
                    <input
                      className="form-input"
                      type="tel"
                      id="rg_tel"
                      placeholder="300 123 4567"
                      autoComplete="tel"
                      name="phone"
                    />
                    <i className="ti ti-phone input-icon"></i>
                  </div>
                  <span className="field-error" id="err_rg_tel">
                    {errors.rg_tel}
                  </span>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" htmlFor="rg_pass">
                      Contraseña
                    </label>
                    <div className="input-wrap">
                      <input
                        className="form-input pass-input"
                        id="rg_pass"
                        placeholder="Mínimo 8 caracteres"
                        autoComplete="new-password"
                        name="password"
                        type={shown.rg_pass ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                      <i className="ti ti-lock input-icon"></i>
                      <button
                        className="toggle-pass"
                        type="button"
                        data-target="rg_pass"
                        onClick={() =>
                          setShown((v) => ({ ...v, rg_pass: !v.rg_pass }))
                        }
                        aria-label={
                          shown.rg_pass
                            ? "Ocultar contraseña"
                            : "Mostrar contraseña"
                        }
                      >
                        <i
                          className={
                            "ti " + (shown.rg_pass ? "ti-eye-off" : "ti-eye")
                          }
                        ></i>
                      </button>
                    </div>
                    <span className="field-error" id="err_rg_pass">
                      {errors.rg_pass}
                    </span>
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="rg_pass2">
                      Confirmar contraseña
                    </label>
                    <div className="input-wrap">
                      <input
                        className="form-input pass-input"
                        id="rg_pass2"
                        placeholder="Repite tu contraseña"
                        autoComplete="new-password"
                        name="confirm"
                        type={shown.rg_pass2 ? "text" : "password"}
                      />
                      <i className="ti ti-lock input-icon"></i>
                      <button
                        className="toggle-pass"
                        type="button"
                        data-target="rg_pass2"
                        onClick={() =>
                          setShown((v) => ({ ...v, rg_pass2: !v.rg_pass2 }))
                        }
                        aria-label={
                          shown.rg_pass2
                            ? "Ocultar contraseña"
                            : "Mostrar contraseña"
                        }
                      >
                        <i
                          className={
                            "ti " + (shown.rg_pass2 ? "ti-eye-off" : "ti-eye")
                          }
                        ></i>
                      </button>
                    </div>
                    <span className="field-error" id="err_rg_pass2">
                      {errors.rg_pass2}
                    </span>
                  </div>
                </div>
                <div className="pass-strength">
                  <div className="pass-strength-bar">
                    <div
                      id="seg1"
                      className={
                        "strength-seg" +
                        (1 <= score
                          ? " " +
                            ["weak", "weak", "fair", "good", "strong"][score]
                          : "")
                      }
                    ></div>
                    <div
                      id="seg2"
                      className={
                        "strength-seg" +
                        (2 <= score
                          ? " " +
                            ["weak", "weak", "fair", "good", "strong"][score]
                          : "")
                      }
                    ></div>
                    <div
                      id="seg3"
                      className={
                        "strength-seg" +
                        (3 <= score
                          ? " " +
                            ["weak", "weak", "fair", "good", "strong"][score]
                          : "")
                      }
                    ></div>
                    <div
                      id="seg4"
                      className={
                        "strength-seg" +
                        (4 <= score
                          ? " " +
                            ["weak", "weak", "fair", "good", "strong"][score]
                          : "")
                      }
                    ></div>
                  </div>
                  <div className="pass-strength-label" id="strengthLabel">
                    {password
                      ? ["Muy débil", "Débil", "Aceptable", "Buena", "Fuerte"][
                          score
                        ]
                      : "Ingresa una contraseña"}
                  </div>
                </div>
                <div className="school-toggle">
                  <label className="check-wrap sm">
                    <input
                      type="checkbox"
                      id="rg_es_colegio"
                      checked={schoolMode}
                      onChange={(e) => setSchoolMode(e.target.checked)}
                    />
                    <span className="check-box">
                      <i className="ti ti-check"></i>
                    </span>
                    Mi viaje es un plan de grado / represento un colegio
                  </label>
                </div>
                <div
                  id="schoolFields"
                  className={"school-fields" + (!schoolMode ? " hidden" : "")}
                >
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label" htmlFor="rg_colegio">
                        Colegio
                      </label>
                      <div className="input-wrap">
                        <select
                          className="form-input select-input"
                          id="rg_colegio"
                          name="school"
                          value={schoolId}
                          onChange={(e) => {
                            setSchoolId(e.target.value);
                            setCourseId("");
                          }}
                          disabled={!schoolMode}
                        >
                          <option value="">Selecciona tu colegio</option>
                          {catalog?.schools.map((s) => (
                            <option key={s.id_colegio} value={s.id_colegio}>
                              {s.nombre_colegio}
                            </option>
                          ))}
                        </select>
                        <i className="ti ti-chevron-down input-icon select-arrow"></i>
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="form-label" htmlFor="rg_curso">
                        Curso
                      </label>
                      <div className="input-wrap">
                        <select
                          className="form-input select-input"
                          id="rg_curso"
                          name="course"
                          disabled={!schoolMode || !schoolId}
                          value={courseId}
                          onChange={(e) => setCourseId(e.target.value)}
                        >
                          <option value="">
                            Selecciona el colegio primero
                          </option>
                          {catalog?.courses
                            .filter(
                              (c) => String(c.id_colegio_curso) === schoolId,
                            )
                            .map((c) => (
                              <option key={c.id_curso} value={c.id_curso}>
                                {c.nombre_curso}
                              </option>
                            ))}
                        </select>
                        <i className="ti ti-chevron-down input-icon select-arrow"></i>
                      </div>
                    </div>
                  </div>
                </div>
                <label className="check-wrap sm terms-check">
                  <input type="checkbox" id="rg_terms" name="terms" />
                  <span className="check-box">
                    <i className="ti ti-check"></i>
                  </span>
                  <span className="check-text">
                    Acepto los{" "}
                    <Link
                      to="/#contacto"
                      className="link-sm"
                      onClick={(e) => {
                        e.preventDefault();
                        notify(
                          "Solicita a la agencia las condiciones y la política de tratamiento de datos vigentes.",
                        );
                      }}
                    >
                      Términos y condiciones
                    </Link>{" "}
                    y la{" "}
                    <Link
                      to="/#contacto"
                      className="link-sm"
                      onClick={(e) => {
                        e.preventDefault();
                        notify(
                          "Solicita a la agencia las condiciones y la política de tratamiento de datos vigentes.",
                        );
                      }}
                    >
                      Política de tratamiento de datos
                    </Link>
                  </span>
                </label>
                <span className="field-error" id="err_rg_terms">
                  {errors.rg_terms}
                </span>
                <button
                  type="submit"
                  id="btnRegister"
                  className={"btn-primary" + (busy ? " loading" : "")}
                  disabled={busy}
                >
                  <span className="btn-text">Crear mi cuenta</span>
                  <span className="spinner"></span>
                </button>
              </form>
              <p className="switch-text mobile-only">
                ¿Ya tienes cuenta?{" "}
                <Link
                  to="/#contacto"
                  id="linkToLogin"
                  onClick={(e) => {
                    e.preventDefault();
                    switchMode(false);
                  }}
                >
                  Inicia sesión
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>

      <div
        id="toast"
        className={"toast" + (toast ? " visible" : "")}
        role={"status"}
      >
        <i className="ti ti-info-circle" />
        <span>{toast}</span>
      </div>
    </>
  );
}
