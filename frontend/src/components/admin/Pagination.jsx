const PAGE_SIZES = [10, 25, 50, 100];
// Paginación con selector de filas por página.
export default function Pagination({ page, pageSize, total, onPage, onPageSize }) {
  const pages = Math.max(1, Math.ceil(total / pageSize)),
    from = total ? (page - 1) * pageSize + 1 : 0,
    to = Math.min(page * pageSize, total);
  if (total <= PAGE_SIZES[0]) return null;
  return (
    <nav className="adm-pager" aria-label="Paginación">
      <label>
        Filas
        <select value={pageSize} onChange={(e) => onPageSize(Number(e.target.value))}>
          {PAGE_SIZES.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <span>
        {from}–{to} de {total}
      </span>
      <div>
        <button type="button" onClick={() => onPage(1)} disabled={page <= 1} aria-label="Primera página">
          <i className="ti ti-chevrons-left" />
        </button>
        <button type="button" onClick={() => onPage(page - 1)} disabled={page <= 1} aria-label="Página anterior">
          <i className="ti ti-chevron-left" />
        </button>
        <b>
          {page} / {pages}
        </b>
        <button type="button" onClick={() => onPage(page + 1)} disabled={page >= pages} aria-label="Página siguiente">
          <i className="ti ti-chevron-right" />
        </button>
        <button type="button" onClick={() => onPage(pages)} disabled={page >= pages} aria-label="Última página">
          <i className="ti ti-chevrons-right" />
        </button>
      </div>
    </nav>
  );
}
