import { useState } from "react";
const REQUISITOS = [
  { id: "len", texto: "Mínimo 8 caracteres", ok: (v) => v.length >= 8 },
  { id: "upper", texto: "Una mayúscula", ok: (v) => /[A-ZÁÉÍÓÚÑ]/.test(v) },
  { id: "lower", texto: "Una minúscula", ok: (v) => /[a-záéíóúñ]/.test(v) },
  { id: "num", texto: "Un número", ok: (v) => /\d/.test(v) },
];
const NIVELES = [
  "Escribe una contraseña nueva",
  "Débil",
  "Regular",
  "Buena",
  "Segura",
];
function PasswordField({ id, label, autoComplete, value, onChange }) {
  const [shown, setShown] = useState(false);
  return (
    <div className="pt-field">
      <label htmlFor={id}>{label}</label>
      <div className="pt-pass">
        <input
          className="pt-input"
          type={shown ? "text" : "password"}
          id={id}
          autoComplete={autoComplete}
          maxLength={64}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          type="button"
          className="pt-pass-toggle"
          aria-label="Mostrar u ocultar contraseña"
          onClick={() => setShown(!shown)}
        >
          <i
            className={"ti " + (shown ? "ti-eye-off" : "ti-eye")}
            aria-hidden="true"
          ></i>
        </button>
      </div>
    </div>
  );
}
// Pestaña "Seguridad": cambio de contraseña con medidor de fortaleza.
export default function SecurityPanel({ onChangePassword }) {
  const [current, setCurrent] = useState(""),
    [next, setNext] = useState(""),
    [confirm, setConfirm] = useState("");
  const level = REQUISITOS.filter((r) => r.ok(next)).length;
  async function submit(e) {
    e.preventDefault();
    if (await onChangePassword(current, next, confirm)) {
      setCurrent("");
      setNext("");
      setConfirm("");
    }
  }
  return (
    <>
      <div className="pt-card">
        <div className="pt-panel-head">
          <h2>Contraseña</h2>
          <p>Usa una contraseña única que no uses en otros sitios.</p>
        </div>
        <form className="pt-form" noValidate onSubmit={submit}>
          <PasswordField
            id="mcClaveActual"
            label="Contraseña actual"
            autoComplete="current-password"
            value={current}
            onChange={setCurrent}
          />
          <PasswordField
            id="mcClaveNueva"
            label="Contraseña nueva"
            autoComplete="new-password"
            value={next}
            onChange={setNext}
          />
          <div>
            <div className="pt-meter" data-level={level} aria-hidden="true">
              <i></i>
              <i></i>
              <i></i>
              <i></i>
            </div>
            <p className="pt-meter-label" aria-live="polite">
              {NIVELES[level]}
            </p>
          </div>
          <ul className="pt-reqs">
            {REQUISITOS.map((r) => (
              <li key={r.id} className={r.ok(next) ? "ok" : ""}>
                <i className="ti ti-circle-check" aria-hidden="true"></i>{" "}
                {r.texto}
              </li>
            ))}
          </ul>
          <PasswordField
            id="mcClaveConf"
            label="Confirmar contraseña nueva"
            autoComplete="new-password"
            value={confirm}
            onChange={setConfirm}
          />
          <p className="pt-hint">
            La contraseña actual se verifica en el servidor antes de aplicar el
            cambio.
          </p>
          <div className="pt-form-actions">
            <button type="submit" className="pt-btn pt-btn--primary">
              Actualizar contraseña
            </button>
          </div>
        </form>
      </div>

      <div className="pt-card">
        <div className="pt-panel-head">
          <h2>Protección adicional</h2>
          <p>Herramientas para mantener tu cuenta más segura.</p>
        </div>
        <div className="pt-row">
          <div>
            <div className="pt-row-label">Verificación en dos pasos</div>
            <div className="pt-row-value">
              Pide un código extra al iniciar sesión
            </div>
          </div>
          <span className="pt-lock pt-lock--soon">Próximamente</span>
        </div>
      </div>
    </>
  );
}
