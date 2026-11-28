import { activeCount } from "../../utils/adminFilters";
// Barra de filtros de una sección: listas, rangos de fecha y de valor.
export default function FilterBar({ specs, filters, onChange, onClear, total, shown }) {
  if (!specs.length) return null;
  const active = activeCount(filters);
  const set = (key, value) => onChange({ ...filters, [key]: value });
  return (
    <div className="adm-filters" role="search" aria-label="Filtros">
      <div className="adm-filters-grid">
        {specs.map((s) =>
          s.kind === "select" ? (
            <label className="adm-filter" key={s.col}>
              <span>{s.label}</span>
              <select
                value={filters[s.col] || ""}
                onChange={(e) => set(s.col, e.target.value)}
                className={filters[s.col] ? "is-active" : ""}
              >
                <option value="">Todos</option>
                {s.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          ) : s.kind === "date" ? (
            <div className="adm-filter adm-filter--range" key={s.col}>
              <span>{s.label}</span>
              <div>
                <input
                  type="date"
                  aria-label={s.label + " desde"}
                  value={filters[s.col + ":from"] || ""}
                  max={filters[s.col + ":to"] || undefined}
                  onChange={(e) => set(s.col + ":from", e.target.value)}
                />
                <i aria-hidden="true">–</i>
                <input
                  type="date"
                  aria-label={s.label + " hasta"}
                  value={filters[s.col + ":to"] || ""}
                  min={filters[s.col + ":from"] || undefined}
                  onChange={(e) => set(s.col + ":to", e.target.value)}
                />
              </div>
            </div>
          ) : (
            <div className="adm-filter adm-filter--range" key={s.col}>
              <span>{s.label}</span>
              <div>
                <input
                  type="number"
                  min="0"
                  placeholder="Mín."
                  aria-label={s.label + " mínimo"}
                  value={filters[s.col + ":min"] ?? ""}
                  onChange={(e) => set(s.col + ":min", e.target.value)}
                />
                <i aria-hidden="true">–</i>
                <input
                  type="number"
                  min="0"
                  placeholder="Máx."
                  aria-label={s.label + " máximo"}
                  value={filters[s.col + ":max"] ?? ""}
                  onChange={(e) => set(s.col + ":max", e.target.value)}
                />
              </div>
            </div>
          ),
        )}
      </div>
      <div className="adm-filters-foot" aria-live="polite">
        <span>
          {shown === total
            ? `${total} registro(s)`
            : `${shown} de ${total} registro(s)`}
        </span>
        {active > 0 && (
          <button type="button" className="adm-clear" onClick={onClear}>
            <i className="ti ti-filter-off" aria-hidden="true" /> Limpiar filtros ({active})
          </button>
        )}
      </div>
    </div>
  );
}
