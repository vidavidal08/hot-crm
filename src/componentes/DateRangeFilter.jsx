function toLocalDateInput(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getPresetRange(preset) {
  const now = new Date();
  const endStr = toLocalDateInput(now);

  if (preset === "today") {
    return { startDate: endStr, endDate: endStr };
  }
  if (preset === "week") {
    const start = new Date(now);
    start.setDate(start.getDate() - 6);
    return { startDate: toLocalDateInput(start), endDate: endStr };
  }
  if (preset === "month") {
    const start = new Date(now);
    start.setDate(start.getDate() - 29);
    return { startDate: toLocalDateInput(start), endDate: endStr };
  }
  return { startDate: "", endDate: "" };
}

export function dateRangeToUnixBounds(startDate, endDate) {
  let fromUnix = null;
  let toUnix = null;

  if (startDate) {
    const [y, m, d] = startDate.split("-").map(Number);
    fromUnix = Math.floor(new Date(y, m - 1, d, 0, 0, 0, 0).getTime() / 1000);
  }
  if (endDate) {
    const [y, m, d] = endDate.split("-").map(Number);
    toUnix = Math.floor(new Date(y, m - 1, d, 23, 59, 59, 999).getTime() / 1000);
  }

  return { fromUnix, toUnix };
}

const PRESETS = [
  { id: "all", label: "Todos" },
  { id: "today", label: "Hoy" },
  { id: "week", label: "Semanal" },
  { id: "month", label: "Mensual" },
  { id: "custom", label: "Personalizado" },
];

export default function DateRangeFilter({
  preset,
  startDate,
  endDate,
  onPresetChange,
  onCustomChange,
}) {
  return (
    <div className="d-flex flex-wrap align-items-center gap-2">
      <div className="input-group input-group-sm" style={{ width: "auto" }}>
        <span className="input-group-text">
          <i className="bi bi-calendar-range me-1"></i>Fecha
        </span>
        <select
          className="form-select form-select-sm"
          aria-label="Filtro por fecha"
          value={preset}
          onChange={(e) => onPresetChange(e.target.value)}
          style={{ minWidth: 150 }}
        >
          {PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
      </div>

      {preset === "custom" && (
        <div className="d-flex flex-wrap align-items-center gap-2">
          <div className="input-group input-group-sm" style={{ width: "auto" }}>
            <span className="input-group-text">
              <i className="bi bi-calendar-event me-1"></i>Inicio
            </span>
            <input
              type="date"
              className="form-control"
              value={startDate}
              max={endDate || undefined}
              onChange={(e) => onCustomChange(e.target.value, endDate)}
            />
          </div>
          <div className="input-group input-group-sm" style={{ width: "auto" }}>
            <span className="input-group-text">
              <i className="bi bi-calendar-check me-1"></i>Fin
            </span>
            <input
              type="date"
              className="form-control"
              value={endDate}
              min={startDate || undefined}
              onChange={(e) => onCustomChange(startDate, e.target.value)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
