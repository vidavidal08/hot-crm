import { useState, useMemo } from "react";
import ResizableTh from "./ResizableTh";

/**
 * Tabla reutilizable de Hot CRM con:
 * - Encabezados redimensionables (ResizableTh) por defecto.
 * - Ordenamiento ascendente / descendente al hacer clic en los <th>.
 * - Columna(s) fija(s) al hacer scroll horizontal (sticky: true -> .hot-sticky-col).
 * - Manejo uniforme de estados de carga y vacío.
 *
 * @param {Object} props
 * @param {Array<Object>} props.columns - Definición de columnas:
 *   { key, label, align?: 'start'|'end'|'center', sticky?: boolean, resizable?: boolean,
 *     sortable?: boolean, sortKey?: string, sortValue?: (row) => any,
 *     headerClassName?: string, cellClassName?: string, headerStyle?: object, cellStyle?: object,
 *     render?: (row, rowIndex) => ReactNode }
 * @param {Array<Object>} props.data - Arreglo de filas a renderizar.
 * @param {string|Function} [props.rowKey] - Propiedad o función (row, index) => key única.
 * @param {boolean} [props.loading] - Indica si está cargando datos.
 * @param {string} [props.loadingText] - Mensaje mostrado cuando loading && data.length === 0.
 * @param {string} [props.emptyText] - Mensaje mostrado cuando data.length === 0.
 * @param {Function} [props.onRowClick] - Callback al hacer clic en una fila.
 * @param {Function} [props.onRowDoubleClick] - Callback al hacer doble clic en una fila.
 * @param {string|Function} [props.rowTitle] - Atributo title para cada <tr>.
 * @param {Object|Function} [props.rowStyle] - Estilos inline para cada <tr>.
 * @param {string} [props.tableClassName] - Clases extra para <table>.
 * @param {string} [props.wrapperClassName] - Clases extra para .table-responsive.
 */
export default function HotTable({
  columns = [],
  data = [],
  rowKey,
  loading = false,
  loadingText = "Cargando...",
  emptyText = "Sin registros para mostrar.",
  onRowClick,
  onRowDoubleClick,
  rowTitle,
  rowStyle,
  tableClassName = "",
  wrapperClassName = "",
}) {
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

  const handleSort = (col) => {
    if (col.sortable === false) return;
    setSortConfig((prev) => {
      if (prev.key !== col.key) return { key: col.key, direction: "asc" };
      if (prev.direction === "asc") return { key: col.key, direction: "desc" };
      return { key: null, direction: "asc" };
    });
  };

  const sortedData = useMemo(() => {
    if (!sortConfig.key || !Array.isArray(data) || data.length === 0) return data;
    const activeCol = columns.find((c) => c.key === sortConfig.key);
    if (!activeCol) return data;

    const getVal = (row) => {
      if (typeof activeCol.sortValue === "function") return activeCol.sortValue(row);
      if (activeCol.sortKey) return row?.[activeCol.sortKey];
      return row?.[activeCol.key];
    };

    const dir = sortConfig.direction === "asc" ? 1 : -1;

    return [...data].sort((rowA, rowB) => {
      const a = getVal(rowA);
      const b = getVal(rowB);

      const aEmpty = a === null || a === undefined || a === "";
      const bEmpty = b === null || b === undefined || b === "";
      if (aEmpty && bEmpty) return 0;
      if (aEmpty) return 1;
      if (bEmpty) return -1;

      if (typeof a === "number" && typeof b === "number") {
        return (a - b) * dir;
      }

      return String(a).localeCompare(String(b), "es", {
        numeric: true,
        sensitivity: "base",
      }) * dir;
    });
  }, [data, columns, sortConfig]);

  const resolveRowKey = (row, idx) => {
    if (typeof rowKey === "function") return rowKey(row, idx);
    if (typeof rowKey === "string" && row?.[rowKey] !== undefined) return row[rowKey];
    return row?.id ?? idx;
  };

  const alignClass = (align) => {
    if (align === "end") return "text-end";
    if (align === "center") return "text-center";
    return "";
  };

  const renderSortIcon = (col) => {
    if (col.sortable === false) return null;
    if (sortConfig.key !== col.key) {
      return <i className="bi bi-arrow-down-up ms-1 opacity-25" style={{ fontSize: "0.72em" }} />;
    }
    return sortConfig.direction === "asc" ? (
      <i className="bi bi-arrow-up ms-1 text-primary" style={{ fontSize: "0.75em" }} />
    ) : (
      <i className="bi bi-arrow-down ms-1 text-primary" style={{ fontSize: "0.75em" }} />
    );
  };

  return (
    <div className={`table-responsive ${wrapperClassName}`.trim()}>
      <table className={`table table-hover align-middle mb-0 small ${tableClassName}`.trim()}>
        <thead>
          <tr>
            {columns.map((col) => {
              const isSortable = col.sortable !== false;
              const thClasses = [
                alignClass(col.align),
                col.sticky ? "hot-sticky-col" : "",
                col.headerClassName || "",
              ]
                .filter(Boolean)
                .join(" ");

              const thStyle = isSortable
                ? { cursor: "pointer", userSelect: "none", ...col.headerStyle }
                : col.headerStyle;

              const headerContent = (
                <span className="d-inline-flex align-items-center gap-1">
                  <span>{col.label}</span>
                  {renderSortIcon(col)}
                </span>
              );

              if (col.resizable === false) {
                return (
                  <th
                    key={col.key}
                    className={thClasses}
                    style={thStyle}
                    onClick={isSortable ? () => handleSort(col) : undefined}
                    title={isSortable ? "Clic para ordenar" : undefined}
                  >
                    {headerContent}
                  </th>
                );
              }

              return (
                <ResizableTh
                  key={col.key}
                  className={thClasses}
                  style={thStyle}
                  onClick={isSortable ? () => handleSort(col) : undefined}
                  title={isSortable ? "Clic para ordenar" : undefined}
                >
                  {headerContent}
                </ResizableTh>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {loading && sortedData.length === 0 ? (
            <tr>
              <td colSpan={Math.max(columns.length, 1)} className="text-center text-secondary py-4">
                {loadingText}
              </td>
            </tr>
          ) : sortedData.length === 0 ? (
            <tr>
              <td colSpan={Math.max(columns.length, 1)} className="text-center text-secondary py-4">
                {emptyText}
              </td>
            </tr>
          ) : (
            sortedData.map((row, rowIndex) => {
              const title = typeof rowTitle === "function" ? rowTitle(row) : rowTitle;
              const style = typeof rowStyle === "function" ? rowStyle(row) : rowStyle;

              return (
                <tr
                  key={resolveRowKey(row, rowIndex)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  onDoubleClick={onRowDoubleClick ? () => onRowDoubleClick(row) : undefined}
                  title={title}
                  style={style}
                >
                  {columns.map((col) => {
                    const tdClasses = [
                      alignClass(col.align),
                      col.sticky ? "hot-sticky-col" : "",
                      col.cellClassName || "",
                    ]
                      .filter(Boolean)
                      .join(" ");

                    return (
                      <td key={col.key} className={tdClasses} style={col.cellStyle}>
                        {col.render ? col.render(row, rowIndex) : row?.[col.key] ?? "—"}
                      </td>
                    );
                  })}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
