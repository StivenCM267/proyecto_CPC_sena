import { useState } from "react";

// Elegir varios servicios que ya existen (por ejemplo, las actividades de un plan) marcando casillas.
// Guarda los ids en un campo oculto, separados por coma y en el orden en que se marcaron
// (ese orden es el del itinerario). El backend sigue recibiendo el mismo texto "4,5" de antes.
export default function ItemChecklist({ name, options, value, vacio }) {
  const [ids, setIds] = useState(
    String(value || "").split(",").map((s) => s.trim()).filter(Boolean),
  );
  const alternar = (id) =>
    setIds((actual) =>
      actual.includes(id) ? actual.filter((x) => x !== id) : [...actual, id],
    );

  if (!options.length) {
    return <div className="item-checklist-empty">{vacio}</div>;
  }
  return (
    <div className="item-checklist">
      <input type="hidden" name={name} value={ids.join(",")} readOnly />
      <div className="item-checklist-list">
        {options.map((o) => {
          const id = String(o.value);
          return (
            <label className="item-checklist-row" key={id}>
              <input
                type="checkbox"
                checked={ids.includes(id)}
                onChange={() => alternar(id)}
              />
              <span>{o.label}</span>
            </label>
          );
        })}
      </div>
      <div className="form-hint">
        {ids.length
          ? `${ids.length} seleccionada(s)`
          : "Marca las que quieras incluir."}
      </div>
    </div>
  );
}
