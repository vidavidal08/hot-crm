import { useState } from "react";

// Datos dummy alineados con DtoSession (backend-nestjs-hot-crm/src/agentes-monitoring/dto-hermes-agen/dto-session.ts)
const DUMMY_SESSIONS = [
  {
    session_id: "sess-1",
    source: "telegram",
    title: "Prospección dental Guadalajara",
    user_id: "usr_hermes_01",
    model: "anthropic/claude-sonnet-4",
    parent_session_id: null,
    started_at: 1764630000,
    ended_at: 1764630600,
    message_count: 12,
    input_tokens: 1840,
    output_tokens: 640,
    cache_read_tokens: 200,
    cache_write_tokens: 0,
    reasoning_tokens: 120,
    estimated_cost_usd: 0.015,
    actual_cost_usd: 0.014,
  },
  {
    session_id: "sess-2",
    source: "whatsapp",
    title: "Calificación lead Torre Brasil",
    user_id: "usr_hermes_02",
    model: "google/gemini-2.5-flash",
    parent_session_id: "sess-1",
    started_at: 1764631200,
    ended_at: 1764631850,
    message_count: 8,
    input_tokens: 1120,
    output_tokens: 410,
    cache_read_tokens: 150,
    cache_write_tokens: 60,
    reasoning_tokens: 45,
    estimated_cost_usd: 0.006,
    actual_cost_usd: 0.0058,
  },
  {
    session_id: "sess-3",
    source: "messenger",
    title: "Diagnóstico comercial clínica estética",
    user_id: "usr_hermes_03",
    model: "openai/gpt-4.1-mini",
    parent_session_id: null,
    started_at: 1764633000,
    ended_at: null,
    message_count: 5,
    input_tokens: 790,
    output_tokens: 295,
    cache_read_tokens: 0,
    cache_write_tokens: 90,
    reasoning_tokens: 80,
    estimated_cost_usd: 0.0045,
    actual_cost_usd: null,
  },
];

function formatUnix(ts) {
  if (!ts) return "En curso";
  const d = new Date(Number(ts) * 1000);
  return Number.isNaN(d.getTime()) ? String(ts) : d.toLocaleString("es-MX");
}

function sourceBadge(source) {
  switch (source) {
    case "telegram":
      return "bg-info bg-opacity-25 text-info";
    case "whatsapp":
      return "bg-success bg-opacity-25 text-success";
    case "messenger":
      return "bg-primary bg-opacity-25 text-primary";
    default:
      return "bg-secondary bg-opacity-25 text-secondary";
  }
}

export default function AgentesSesiones() {
  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState("all");

  const filtered = DUMMY_SESSIONS.filter((row) => {
    const matchesSource = sourceFilter === "all" || row.source === sourceFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      row.session_id.toLowerCase().includes(q) ||
      (row.title || "").toLowerCase().includes(q) ||
      (row.model || "").toLowerCase().includes(q) ||
      (row.user_id || "").toLowerCase().includes(q);
    return matchesSource && matchesSearch;
  });

  const totalMessages = filtered.reduce((acc, r) => acc + (r.message_count || 0), 0);
  const totalTokens = filtered.reduce(
    (acc, r) => acc + (r.input_tokens || 0) + (r.output_tokens || 0) + (r.reasoning_tokens || 0),
    0
  );
  const totalCost = filtered.reduce(
    (acc, r) => acc + (r.actual_cost_usd ?? r.estimated_cost_usd ?? 0),
    0
  );

  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <div className="d-flex align-items-center gap-2">
            <i className="bi bi-collection text-info fs-4"></i>
            <h4 className="fw-bold mb-0">Sesiones de Agentes</h4>
            <span className="badge bg-secondary bg-opacity-25 text-secondary fw-normal">
              DtoSession · Dummy
            </span>
          </div>
          <p className="text-secondary small mb-0 mt-1">
            Tabla alineada al modelo <code>DtoSession</code> (sesiones, tokens, caché y costos en USD).
          </p>
        </div>

        <div className="d-flex flex-wrap gap-2">
          <input
            type="text"
            className="form-control form-control-sm"
            placeholder="Buscar session_id, título o modelo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ minWidth: 230 }}
          />
          <select
            className="form-select form-select-sm"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            style={{ width: 150 }}
          >
            <option value="all">Todos los canales</option>
            <option value="telegram">telegram</option>
            <option value="whatsapp">whatsapp</option>
            <option value="messenger">messenger</option>
          </select>
        </div>
      </div>

      {/* KPIs rápidos */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-md-3">
          <div className="hot-card p-3">
            <div className="small text-secondary">Sesiones</div>
            <div className="fs-4 fw-bold">{filtered.length}</div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="hot-card p-3">
            <div className="small text-secondary">Mensajes totales</div>
            <div className="fs-4 fw-bold text-info">{totalMessages}</div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="hot-card p-3">
            <div className="small text-secondary">Tokens (In + Out + Reason)</div>
            <div className="fs-4 fw-bold">{totalTokens.toLocaleString("es-MX")}</div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="hot-card p-3">
            <div className="small text-secondary">Costo acumulado</div>
            <div className="fs-4 fw-bold text-warning">${totalCost.toFixed(4)} USD</div>
          </div>
        </div>
      </div>

      {/* Tabla DtoSession */}
      <div className="hot-card p-3">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 small">
            <thead>
              <tr>
                <th>session_id</th>
                <th>source</th>
                <th>title</th>
                <th>user_id</th>
                <th>model</th>
                <th>parent_session_id</th>
                <th>started_at</th>
                <th>ended_at</th>
                <th className="text-end">message_count</th>
                <th className="text-end">input_tokens</th>
                <th className="text-end">output_tokens</th>
                <th className="text-end">cache_read / write</th>
                <th className="text-end">reasoning_tokens</th>
                <th className="text-end">estimated_cost_usd</th>
                <th className="text-end">actual_cost_usd</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={15} className="text-center text-secondary py-4">
                    Sin sesiones que coincidan con el filtro.
                  </td>
                </tr>
              ) : (
                filtered.map((row) => (
                  <tr key={row.session_id}>
                    <td className="fw-semibold text-nowrap">
                      <code>{row.session_id}</code>
                    </td>
                    <td>
                      <span className={`badge ${sourceBadge(row.source)}`}>
                        {row.source || "—"}
                      </span>
                    </td>
                    <td style={{ minWidth: 200 }}>{row.title || "—"}</td>
                    <td className="text-nowrap">
                      <code>{row.user_id || "—"}</code>
                    </td>
                    <td className="text-nowrap">{row.model || "—"}</td>
                    <td className="text-nowrap">
                      {row.parent_session_id ? <code>{row.parent_session_id}</code> : "—"}
                    </td>
                    <td className="text-nowrap">{formatUnix(row.started_at)}</td>
                    <td className="text-nowrap">
                      {row.ended_at ? (
                        formatUnix(row.ended_at)
                      ) : (
                        <span className="badge bg-success bg-opacity-25 text-success">Activa</span>
                      )}
                    </td>
                    <td className="text-end fw-semibold">{row.message_count ?? 0}</td>
                    <td className="text-end">{(row.input_tokens ?? 0).toLocaleString("es-MX")}</td>
                    <td className="text-end">{(row.output_tokens ?? 0).toLocaleString("es-MX")}</td>
                    <td className="text-end text-nowrap">
                      {row.cache_read_tokens ?? 0} / {row.cache_write_tokens ?? 0}
                    </td>
                    <td className="text-end">{row.reasoning_tokens ?? 0}</td>
                    <td className="text-end text-nowrap">
                      ${(row.estimated_cost_usd ?? 0).toFixed(4)}
                    </td>
                    <td className="text-end text-nowrap fw-semibold text-warning">
                      {row.actual_cost_usd !== null && row.actual_cost_usd !== undefined
                        ? `$${row.actual_cost_usd.toFixed(4)}`
                        : "Pendiente"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
