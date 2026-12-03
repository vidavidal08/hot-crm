export default function Paginador({
  totalItems = 0,
  currentPage = 1,
  pageSize = 10,
  pageSizeOptions = [5, 10, 20],
  onPageChange,
  onPageSizeChange,
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);

  if (totalItems === 0) {
    return null;
  }

  const startItem = (safePage - 1) * pageSize + 1;
  const endItem = Math.min(safePage * pageSize, totalItems);

  const getPageNumbers = () => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    const pages = [1];
    const left = Math.max(2, safePage - 1);
    const right = Math.min(totalPages - 1, safePage + 1);

    if (left > 2) pages.push("...");
    for (let i = left; i <= right; i++) {
      pages.push(i);
    }
    if (right < totalPages - 1) pages.push("...");
    pages.push(totalPages);

    return pages;
  };

  return (
    <div className="d-flex flex-column flex-md-row justify-content-between align-items-center gap-3 mt-3 pt-3 border-top border-secondary-subtle">
      <div className="d-flex align-items-center gap-2 small text-secondary">
        <span>Mostrar</span>
        <select
          className="form-select form-select-sm w-auto"
          value={pageSize}
          onChange={(e) => {
            const nextSize = Number(e.target.value);
            if (onPageSizeChange) onPageSizeChange(nextSize);
          }}
          aria-label="Registros por página"
        >
          {pageSizeOptions.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
        <span>
          de <strong>{totalItems}</strong> registros ({startItem}–{endItem})
        </span>
      </div>

      <nav aria-label="Paginación de tabla">
        <ul className="pagination pagination-sm mb-0">
          <li className={`page-item ${safePage <= 1 ? "disabled" : ""}`}>
            <button
              type="button"
              className="page-link"
              onClick={() => onPageChange && onPageChange(safePage - 1)}
              disabled={safePage <= 1}
              aria-label="Anterior"
            >
              <i className="bi bi-chevron-left"></i>
            </button>
          </li>

          {getPageNumbers().map((page, index) =>
            page === "..." ? (
              <li key={`ellipsis-${index}`} className="page-item disabled">
                <span className="page-link">…</span>
              </li>
            ) : (
              <li
                key={page}
                className={`page-item ${page === safePage ? "active" : ""}`}
              >
                <button
                  type="button"
                  className="page-link"
                  onClick={() => onPageChange && onPageChange(page)}
                >
                  {page}
                </button>
              </li>
            )
          )}

          <li className={`page-item ${safePage >= totalPages ? "disabled" : ""}`}>
            <button
              type="button"
              className="page-link"
              onClick={() => onPageChange && onPageChange(safePage + 1)}
              disabled={safePage >= totalPages}
              aria-label="Siguiente"
            >
              <i className="bi bi-chevron-right"></i>
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}
