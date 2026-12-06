import ResizableTh from "./ResizableTh";

/**
 * Tabla reutilizable de Hot CRM con:
 * - Encabezados redimensionables (ResizableTh) por defecto.
 * - Columna(s) fija(s) al hacer scroll horizontal (sticky: true -> .hot-sticky-col).
 * - Manejo uniforme de estados de carga y vacío.
 *
 * @param {Object} props
 * @param {Array<Object>} props.columns - Definición de columnas:
 *   { key, label, align?: 'start'|'end'|'center', sticky?: boolean, resizable?: boolean,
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

  return (
    <div className={`table-responsive ${wrapperClassName}`.trim()}>
      <table className={`table table-hover align-middle mb-0 small ${tableClassName}`.trim()}>
        <thead>
          <tr>
            {columns.map((col) => {
              const thClasses = [
                alignClass(col.align),
                col.sticky ? "hot-sticky-col" : "",
                col.headerClassName || "",
              ]
                .filter(Boolean)
                .join(" ");

              if (col.resizable === false) {
                return (
                  <th key={col.key} className={thClasses} style={col.headerStyle}>
                    {col.label}
                  </th>
                );
              }

              return (
                <ResizableTh key={col.key} className={thClasses} style={col.headerStyle}>
                  {col.label}
                </ResizableTh>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {loading && data.length === 0 ? (
            <tr>
              <td colSpan={Math.max(columns.length, 1)} className="text-center text-secondary py-4">
                {loadingText}
              </td>
            </tr>
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={Math.max(columns.length, 1)} className="text-center text-secondary py-4">
                {emptyText}
              </td>
            </tr>
          ) : (
            data.map((row, rowIndex) => {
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
