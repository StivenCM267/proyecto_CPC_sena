import { useState } from "react";
import { formatDate } from "../../utils/format";
const TIPO_DOC = {
  CC: "Cédula de ciudadanía",
  TI: "Tarjeta de identidad",
  CE: "Cédula de extranjería",
};
// Fila de solo lectura.
function LockedRow({ label, value }) {
  return (
    <div className="pt-row">
      <div>
        <div className="pt-row-label">{label}</div>
        <div className="pt-row-value">{value}</div>
      </div>
      <span className="pt-lock">No editable</span>
    </div>
  );
}
// Fila que se edita en el mismo lugar (correo y teléfono).
function EditableRow({
  field,
  label,
  value,
  type,
  placeholder,
  hint,
  editing,
  onEdit,
  onCancel,
  onSave,
}) {
  return (
    <div className="pt-row">
      <div>
        <div className="pt-row-label">{label}</div>
        <div className="pt-row-value">{value || "—"}</div>
      </div>
      <button
        type="button"
        className="pt-btn pt-btn--ghost"
        aria-expanded={editing}
        onClick={onEdit}
      >
        Editar
      </button>
      <form
        className="pt-edit"
        hidden={!editing}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          onSave(field, new FormData(e.currentTarget).get(field));
        }}
      >
        <div className="pt-edit-row">
          <input
            key={editing} // al reabrir vuelve al valor guardado
            className="pt-input"
            type={type}
            name={field}
            defaultValue={value || ""}
            placeholder={placeholder}
            aria-label={label}
            autoComplete={type === "email" ? "email" : "tel"}
          />
          <button type="submit" className="pt-btn pt-btn--primary">
            Guardar
          </button>
          <button
            type="button"
            className="pt-btn pt-btn--text"
            onClick={onCancel}
          >
            Cancelar
          </button>
        </div>
        <p className="pt-hint">{hint}</p>
      </form>
    </div>
  );
}
// Pestaña "Información personal" de Mi cuenta.
export default function ProfilePanel({ db, profile, onSave }) {
  const [editing, setEditing] = useState(null);
  const estado = db.estados_usuario.find(
    (e) => e.id_estado_usuario === profile.id_estado_usuario,
  );
  const documento =
    `${TIPO_DOC[profile.tipo_documento_usuario] || profile.tipo_documento_usuario || ""} ${profile.numero_documento_usuario || ""}`.trim() ||
    "—";
  const save = async (field, value) => {
    if (await onSave(field, value)) setEditing(null);
  };
  const row = (field) => ({
    field,
    editing: editing === field,
    onEdit: () => setEditing(field),
    onCancel: () => setEditing(null),
    onSave: save,
  });
  return (
    <div className="pt-card">
      <div className="pt-panel-head">
        <h2>Información personal</h2>
        <p>
          Cliente desde{" "}
          {profile.fecha_registro_usuario
            ? formatDate(profile.fecha_registro_usuario)
            : "—"}
          . Mantén tus datos de contacto al día para recibir tus cotizaciones y
          confirmaciones.
        </p>
      </div>
      <LockedRow
        label="Nombre completo"
        value={profile.nombres_usuario || "—"}
      />
      <EditableRow
        {...row("correo")}
        label="Correo electrónico"
        value={profile.correo_usuario}
        type="email"
        placeholder="tucorreo@ejemplo.com"
        hint="Es el correo con el que inicias sesión. En producción enviaríamos un enlace para confirmar el cambio."
      />
      <EditableRow
        {...row("telefono")}
        label="Teléfono de contacto"
        value={profile.telefono_usuario}
        type="tel"
        placeholder="Ej: 3011234567"
        hint="Solo números, entre 7 y 15 dígitos. Puedes incluir el indicativo (+57)."
      />
      <LockedRow label="Documento de identidad" value={documento} />
      <LockedRow
        label="Estado de la cuenta"
        value={estado ? estado.descripcion_estado : "—"}
      />
    </div>
  );
}
