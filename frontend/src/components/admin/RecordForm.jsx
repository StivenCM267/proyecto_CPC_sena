import { ENTITIES, CATALOG_SUBTYPES } from "../../data/adminSchema";
import { ImageField, GalleryField } from "./ImageUpload";
import ItemChecklist from "./ItemChecklist";
// Un campo del formulario (etiqueta + control + ayuda). Los controles no son
// controlados: AdminPage lee el formulario completo con FormData al guardar.
function Control({ field, value, model, id }) {
  const required = field.required && !field.requiredOnCreateOnly;
  const val = value === null || value === undefined ? "" : value;
  const common = { id, name: field.key };
  switch (field.type) {
    case "textarea":
      return (
        <textarea
          {...common}
          className="form-textarea"
          required={required}
          placeholder={field.placeholder || ""}
          rows={3}
          defaultValue={val}
        />
      );
    case "select":
      return (
        <select
          {...common}
          className="form-input form-select"
          required={required}
          defaultValue={String(val)}
        >
          {field.options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      );
    case "fk": {
      const options = model.fkOptions(field.fk, val, field.fkFilter);
      return (
        <select
          {...common}
          className="form-input form-select"
          required={required}
          defaultValue={String(val)}
        >
          {!options.length && field.fkFilter && (
            <option value="">
              — No hay {ENTITIES[field.fk].label.toLowerCase()} con estado "
              {field.fkFilter.equals}" —
            </option>
          )}
          {field.nullable && <option value="">— Ninguno —</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      );
    }
    // Un servicio que ya existe (hotel, transporte...), elegido por su nombre
    case "fk-item":
      return (
        <select
          {...common}
          className="form-input form-select"
          defaultValue={String(val)}
        >
          {field.nullable && <option value="">— Ninguno —</option>}
          {model.itemOptions(field.tipoItem, val).map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      );
    // Varios servicios que ya existen (las actividades de un plan), marcados en una lista
    case "multi-item":
      return (
        <ItemChecklist
          name={field.key}
          value={val}
          options={model.itemOptions(field.tipoItem, val)}
          vacio={field.vacio}
        />
      );
    // Archivo de imagen que se sube a Cloudinary; el valor guardado es la URL
    case "image":
      return <ImageField id={id} name={field.key} value={val} />;
    case "gallery":
      return <GalleryField id={id} name={field.key} value={val} />;
    case "password":
      return (
        <input
          {...common}
          className="form-input"
          type="password"
          placeholder={field.requiredOnCreateOnly ? "••••••••" : ""}
          autoComplete="new-password"
        />
      );
    case "number":
      return (
        <input
          {...common}
          className={
            "form-input" + (field.readonly ? " form-input--readonly" : "")
          }
          type="number"
          defaultValue={val}
          min={field.min}
          max={field.max}
          step={field.step || "1"}
          required={required}
          readOnly={field.readonly}
          tabIndex={field.readonly ? -1 : undefined}
        />
      );
    case "date":
      return (
        <input
          {...common}
          className="form-input"
          type="date"
          defaultValue={val}
          required={required}
        />
      );
    default:
      return (
        <input
          {...common}
          className="form-input"
          type={field.type === "email" ? "email" : "text"}
          defaultValue={val}
          placeholder={field.placeholder || ""}
          required={required}
        />
      );
  }
}
function Field({ field, value, entityKey, model }) {
  const id = `f_${entityKey}_${field.key}`;
  return (
    <div className={"form-group" + (field.full ? " full" : "")}>
      <label className="form-label" htmlFor={id}>
        {field.label}{" "}
        {field.required && !field.requiredOnCreateOnly && (
          <span className="form-required">*</span>
        )}
      </label>
      <Control field={field} value={value} model={model} id={id} />
      {field.hint && <div className="form-hint">{field.hint}</div>}
    </div>
  );
}
// Campos de crear/editar un registro. En el catálogo se muestran además los
// datos propios del tipo elegido (plan, hotel, transporte, actividad…).
export default function RecordForm({ entityKey, row, type, model }) {
  const fields = ENTITIES[entityKey].fields;
  return (
    <>
      {fields.map((f) => (
        <Field
          key={f.key}
          field={f}
          entityKey={entityKey}
          model={model}
          value={row ? row[f.key] : f.default}
        />
      ))}
      {entityKey === "catalogo_items" &&
        Object.entries(CATALOG_SUBTYPES).map(([tipo, subFields]) => (
          <div
            key={tipo}
            className={"type-group" + (type === tipo ? "" : " admin-hidden")}
          >
            <div className="form-section-title">Datos específicos — {tipo}</div>
            {subFields.map((f) => (
              <Field
                key={f.key}
                field={f}
                entityKey={entityKey}
                model={model}
                value={row?.[f.key]}
              />
            ))}
          </div>
        ))}
    </>
  );
}
