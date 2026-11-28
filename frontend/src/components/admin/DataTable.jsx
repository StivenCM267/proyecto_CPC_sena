import { ENTITIES } from "../../data/adminSchema";
import { formatCOP, formatDate, formatDateTime } from "../../utils/format";
import { subtotalOf } from "../../utils/adminModel";
const MONEY = ["precio", "valor", "total", "subtotal", "descuento", "impuesto"];
const Muted = ({ children = "—" }) => (
  <span className="cell-muted">{children}</span>
);
// Contenido de una celda según el tipo de columna.
function Cell({ model, cfg, row, col }) {
  if (col === "subtotal_calc") return formatCOP(subtotalOf(row));
  const field = cfg.fields.find((f) => f.key === col),
    raw = row[col];
  if (field?.type === "fk") {
    const label = model.fkLabel(field.fk, raw);
    return label || <Muted>— Invitado / Sin asignar —</Muted>;
  }
  if (col === "tipo_item")
    return <span className={"badge badge--tipo-" + raw}>{raw}</span>;
  if (["estado_item", "estado_destino"].includes(col))
    return (
      <span className={"badge badge--" + raw}>
        {raw === "activo" ? "Activo" : "Inactivo"}
      </span>
    );
  if (["estado_cotizacion", "estado_reserva"].includes(col))
    return <span className={"badge badge--" + raw}>{raw}</span>;
  if (col === "id_estado_venta") {
    const label = model.fkLabel("estados_ventas", raw);
    return (
      <span className={"badge badge--" + (label || "").toLowerCase()}>
        {label || "—"}
      </span>
    );
  }
  if (MONEY.some((p) => col.startsWith(p)))
    return <span className="cell-strong">{formatCOP(raw)}</span>;
  if (col === "fecha_venta") return formatDateTime(raw);
  if (
    col.startsWith("fecha_") &&
    (col.includes("fecha_inicio") ||
      col.includes("fecha_fin") ||
      col === "fecha_abono")
  )
    return formatDate(raw);
  if (col.includes("descripcion") && String(raw || "").length > 60)
    return (
      <span className="cell-trunc" title={raw}>
        {raw}
      </span>
    );
  if (raw === null || raw === undefined || raw === "") return <Muted />;
  return String(raw);
}
// Tabla de una sección con acciones por fila (ver, editar, eliminar).
export default function DataTable({
  section,
  rows,
  model,
  onView,
  onEdit,
  onRemove,
  onCancel, // cancelar una venta (solo ventas)
  can = () => true, // can(acción): permisos del usuario en esta sección
  sort, // { col, dir } o null
  onSort, // (col) => void; si no se pasa, los encabezados no ordenan
}) {
  const cfg = ENTITIES[section];
  const showActions = section === "ventas" || can("editar") || can("eliminar");
  return (
    <table className="data-table">
      <thead>
        <tr>
          {cfg.columns.map((col) => {
            const dir = sort?.col === col ? sort.dir : null;
            return (
              <th
                key={col}
                aria-sort={
                  dir === "asc" ? "ascending" : dir === "desc" ? "descending" : "none"
                }
              >
                {onSort ? (
                  <button
                    type="button"
                    className={"th-sort" + (dir ? " is-sorted" : "")}
                    onClick={() => onSort(col)}
                    title="Ordenar por esta columna"
                  >
                    {model.columnLabel(section, col)}
                    <i
                      className={
                        "ti " +
                        (dir === "asc"
                          ? "ti-arrow-up"
                          : dir === "desc"
                            ? "ti-arrow-down"
                            : "ti-arrows-sort")
                      }
                      aria-hidden="true"
                    />
                  </button>
                ) : (
                  model.columnLabel(section, col)
                )}
              </th>
            );
          })}
          {showActions && <th style={{ textAlign: "right" }}>Acciones</th>}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row[cfg.pk]}>
            {cfg.columns.map((col) => (
              <td key={col}>
                <Cell model={model} cfg={cfg} row={row} col={col} />
              </td>
            ))}
            {showActions && (
            <td>
              <div className="row-actions">
                {section === "ventas" && (
                  <button
                    className="icon-btn icon-btn--view"
                    title="Ver detalle de la venta"
                    onClick={() => onView(row.id_venta)}
                  >
                    <i className="ti ti-list-details" />
                  </button>
                )}
                {section === "ventas" && onCancel && can("editar") && row.id_estado_venta !== 4 && (
                  <button
                    className="icon-btn icon-btn--del"
                    title="Cancelar venta"
                    onClick={() => onCancel(row.id_venta)}
                  >
                    <i className="ti ti-ban" />
                  </button>
                )}
                {/* El estado de una venta es automático: se ajusta desde su detalle, no con un formulario */}
                {section !== "ventas" && can("editar") && (
                  <button
                    className="icon-btn icon-btn--edit"
                    title="Editar"
                    onClick={() => onEdit(row)}
                  >
                    <i className="ti ti-pencil" />
                  </button>
                )}
                {can("eliminar") && (
                  <button
                    className="icon-btn icon-btn--del"
                    title="Eliminar"
                    onClick={() => onRemove(row[cfg.pk])}
                  >
                    <i className="ti ti-trash" />
                  </button>
                )}
              </div>
            </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
