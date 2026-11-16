export function Feedback({ error, message }) {
  return error ? (
    <p className="cpc-feedback cpc-error" role="alert">
      {error}
    </p>
  ) : message ? (
    <p className="cpc-feedback" role="status">
      {message}
    </p>
  ) : null;
}
export function Loading() {
  return (
    <p className="cpc-feedback" role="status">
      Cargando…
    </p>
  );
}
export function Field({ label, ...props }) {
  return (
    <label className="cpc-field">
      <span>{label}</span>
      <input className="form-input" {...props} />
    </label>
  );
}
