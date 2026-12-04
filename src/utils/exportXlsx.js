import ExcelJS from "exceljs";

/**
 * Exporta datos a un archivo Excel (.xlsx) real con encabezados en negrita,
 * columnas numéricas tipadas, auto-filtro y filas de total/etiquetas en negrita.
 */
export async function exportSessionsToXlsx(filename, rows, mxnRate) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Sesiones");

  const columns = [
    { header: "session_id", key: "session_id", width: 24 },
    { header: "source", key: "source", width: 14 },
    { header: "model", key: "model", width: 32 },
    { header: "title", key: "title", width: 38 },
    { header: "estimated_cost_usd", key: "estimated_cost_usd", width: 20, numFmt: "0.000000" },
    { header: "estimated_cost_mxn", key: "estimated_cost_mxn", width: 20, numFmt: "0.0000" },
    { header: "actual_cost_usd", key: "actual_cost_usd", width: 18, numFmt: "0.000000" },
    { header: "message_count", key: "message_count", width: 15, numFmt: "#,##0" },
    { header: "input_tokens", key: "input_tokens", width: 16, numFmt: "#,##0" },
    { header: "output_tokens", key: "output_tokens", width: 16, numFmt: "#,##0" },
    { header: "cache_read_tokens", key: "cache_read_tokens", width: 18, numFmt: "#,##0" },
    { header: "cache_write_tokens", key: "cache_write_tokens", width: 18, numFmt: "#,##0" },
    { header: "reasoning_tokens", key: "reasoning_tokens", width: 18, numFmt: "#,##0" },
    { header: "user_id", key: "user_id", width: 18 },
    { header: "parent_session_id", key: "parent_session_id", width: 22 },
    { header: "started_at", key: "started_at", width: 22 },
    { header: "ended_at", key: "ended_at", width: 22 },
  ];

  sheet.columns = columns.map(({ header, key, width }) => ({ header, key, width }));

  // Encabezados en negrita
  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true };
  headerRow.alignment = { vertical: "middle" };

  let totalUsd = 0;
  let totalMxn = 0;

  for (const r of rows) {
    const usd = Number(r.estimated_cost_usd ?? 0);
    const mxn = mxnRate ? Number((usd * mxnRate).toFixed(4)) : 0;
    const actualUsd =
      r.actual_cost_usd !== null && r.actual_cost_usd !== undefined
        ? Number(r.actual_cost_usd)
        : null;

    totalUsd += usd;
    totalMxn += mxn;

    const added = sheet.addRow({
      session_id: r.session_id || "",
      source: r.source || "",
      model: r.model || "",
      title: r.title || "",
      estimated_cost_usd: usd,
      estimated_cost_mxn: mxn,
      actual_cost_usd: actualUsd,
      message_count: Number(r.message_count ?? 0),
      input_tokens: Number(r.input_tokens ?? 0),
      output_tokens: Number(r.output_tokens ?? 0),
      cache_read_tokens: Number(r.cache_read_tokens ?? 0),
      cache_write_tokens: Number(r.cache_write_tokens ?? 0),
      reasoning_tokens: Number(r.reasoning_tokens ?? 0),
      user_id: r.user_id || "",
      parent_session_id: r.parent_session_id || "",
      started_at: r.started_at_formatted || "",
      ended_at: r.ended_at_formatted || "",
    });

    columns.forEach((col, index) => {
      if (col.numFmt) {
        added.getCell(index + 1).numFmt = col.numFmt;
      }
    });
  }

  const lastDataRow = rows.length + 1;

  // Auto-filtro en los encabezados solo sobre los datos
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: lastDataRow, column: columns.length },
  };

  // Fila en blanco para separar datos del total al ordenar
  sheet.addRow([]);

  // Fila TOTAL con fórmulas en negrita
  const totalRow = sheet.addRow({
    session_id: "TOTAL",
    estimated_cost_usd: { formula: `SUM(E2:E${lastDataRow})`, result: Number(totalUsd.toFixed(6)) },
    estimated_cost_mxn: { formula: `SUM(F2:F${lastDataRow})`, result: Number(totalMxn.toFixed(4)) },
  });
  totalRow.font = { bold: true };
  totalRow.getCell(5).numFmt = "0.000000";
  totalRow.getCell(6).numFmt = "0.0000";

  // Fila de etiquetas Dólares y MXN en negrita
  const labelRow = sheet.addRow({
    estimated_cost_usd: "Dólares",
    estimated_cost_mxn: "MXN",
  });
  labelRow.font = { bold: true };
  labelRow.getCell(5).alignment = { horizontal: "right" };
  labelRow.getCell(6).alignment = { horizontal: "right" };

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
