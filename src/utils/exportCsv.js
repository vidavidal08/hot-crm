/**
 * Exporta un arreglo de objetos a un archivo CSV con BOM UTF-8 para Excel.
 */
export function exportToCsv(filename, columns, rows, extraRows = []) {
  const escapeCell = (value) => {
    if (value === null || value === undefined) return "";
    const str = String(value);
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const header = columns.map((c) => escapeCell(c.label)).join(",");
  const lines = rows.map((row) =>
    columns.map((c) => escapeCell(c.getValue ? c.getValue(row) : row[c.key])).join(",")
  );
  const footerLines = extraRows.map((row) =>
    columns.map((c) => escapeCell(row[c.label] ?? row[c.key] ?? "")).join(",")
  );

  const csvContent = "\uFEFF" + [header, ...lines, ...footerLines].join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
