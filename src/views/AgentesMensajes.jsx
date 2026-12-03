import { useState } from "react";

// Datos dummy alineados con DtoMessage (backend-nestjs-hot-crm/src/agentes-monitoring/dto-hermes-agen/dto-message.ts)
const DUMMY_MESSAGES = [
  {
    id: 1,
    session_id: "sess-1",
    role: "user",
    content: "Busca clínicas dentales en Zapopan con buena calificación y prepara mensaje inicial.",
    tool_call_id: null,
    tool_calls: null,
    tool_name: null,
    effect_disposition: null,
    timestamp: 1764630020,
    token_count: 28,
    finish_reason: null,
    platform_message_id: "tg_msg_99120",
    active: 1,
    compacted: 0,
    display_kind: "chat",
    display_order: 1,
    message_uid: "msg_uid_001",
  },
  {
    id: 2,
    session_id: "sess-1",
    role: "assistant",
    content: "Ejecutando búsqueda de clínicas dentales en Zapopan mediante Google Places.",
    tool_call_id: "call_123",
    tool_calls: '[{"id":"call_123","name":"search_places","args":{"query":"clinica dental Zapopan"}}]',
    tool_name: "search_places",
    effect_disposition: "executed",
    timestamp: 1764630065,
    token_count: 142,
    finish_reason: "tool_calls",
    platform_message_id: null,
    active: 1,
    compacted: 0,
    display_kind: "tool",
    display_order: 2,
    message_uid: "msg_uid_002",
  },
  {
    id: 3,
    session_id: "sess-2",
    role: "assistant",
    content: "Análisis completado. Se encontraron 14 prospectos calificados y se envió seguimiento por WhatsApp.",
    tool_call_id: null,
    tool_calls: null,
    tool_name: null,
    effect_disposition: "completed",
    timestamp: 1764631400,
    token_count: 185,
    finish_reason: "stop",
    platform_message_id: "wamid.HBgLMjMxNDU2Nzg5MA==",
    active: 1,
    compacted: 0,
    display_kind: "chat",
    display_order: 3,
    message_uid: "msg_uid_003",
  },
];

function formatUnix(ts) {
  if (!ts) return "—";
  const d = new Date(Number(ts) * 1000);
  return Number.isNaN(d.getTime()) ? String(ts) : d.toLocaleString("es-MX");
}

function roleBadge(role) {
  switch (role) {
    case "user":
      return "bg-primary bg-opacity-25 text-primary";
    case "assistant":
      return "bg-success bg-opacity-25 text-success";
    case "tool":
      return "bg-warning bg-opacity-25 text-warning";
    default:
      return "bg-secondary bg-opacity-25 text-secondary";
  }
}

export default function AgentesMensajes() {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  const filtered = DUMMY_MESSAGES.filter((row) => {
    const matchesRole = roleFilter === "all" || row.role === roleFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      row.session_id.toLowerCase().includes(q) ||
      (row.content || "").toLowerCase().includes(q) ||
      (row.tool_name || "").toLowerCase().includes(q) ||
      (row.message_uid || "").toLowerCase().includes(q);
    return matchesRole && matchesSearch;
  });

  const totalTokens = filtered.reduce((acc, r) => acc + (r.token_count || 0), 0);
  const toolCallsCount = filtered.filter((r) => Boolean(r.tool_name)).length;

  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <div className="d-flex align-items-center gap-2">
            <i className="bi bi-chat-left-text text-success fs-4"></i>
            <h4 className="fw-bold mb-0">Mensajes de Sesiones</h4>
            <span className="badge bg-secondary bg-opacity-25 text-secondary fw-normal">
              DtoMessage · Dummy
            </span>
          </div>
          <p className="text-secondary small mb-0 mt-1">
            Tabla alineada al modelo <code>DtoMessage</code> (roles, contenido, tool calls, tokens y estado).
          </p>
        </div>

        <div className="d-flex flex-wrap gap-2">
          <input
            type="text"
            className="form-control form-control-sm"
            placeholder="Buscar session_id, contenido o tool..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ minWidth: 230 }}
          />
          <select
            className="form-select form-select-sm"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            style={{ width: 150 }}
          >
            <option value="all">Todos los roles</option>
            <option value="user">user</option>
            <option value="assistant">assistant</option>
            <option value="tool">tool</option>
          </select>
        </div>
      </div>

      {/* KPIs rápidos */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-md-4">
          <div className="hot-card p-3">
            <div className="small text-secondary">Mensajes mostrados</div>
            <div className="fs-4 fw-bold">{filtered.length}</div>
          </div>
        </div>
        <div className="col-6 col-md-4">
          <div className="hot-card p-3">
            <div className="small text-secondary">Con Tool Calls</div>
            <div className="fs-4 fw-bold text-warning">{toolCallsCount}</div>
          </div>
        </div>
        <div className="col-12 col-md-4">
          <div className="hot-card p-3">
            <div className="small text-secondary">Tokens acumulados</div>
            <div className="fs-4 fw-bold text-info">{totalTokens.toLocaleString("es-MX")}</div>
          </div>
        </div>
      </div>

      {/* Tabla DtoMessage */}
      <div className="hot-card p-3">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 small">
            <thead>
              <tr>
                <th>id</th>
                <th>session_id</th>
                <th>role</th>
                <th>content</th>
                <th>tool_name / tool_call_id</th>
                <th>display_kind</th>
                <th>finish_reason</th>
                <th className="text-end">token_count</th>
                <th>platform_message_id</th>
                <th>active / compacted</th>
                <th>message_uid</th>
                <th>timestamp</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={12} className="text-center text-secondary py-4">
                    Sin mensajes que coincidan con el filtro.
                  </td>
                </tr>
              ) : (
                filtered.map((row) => (
                  <tr key={row.id}>
                    <td className="fw-semibold">#{row.id}</td>
                    <td className="text-nowrap">
                      <code>{row.session_id}</code>
                    </td>
                    <td>
                      <span className={`badge ${roleBadge(row.role)}`}>{row.role}</span>
                    </td>
                    <td style={{ minWidth: 260 }}>{row.content || "—"}</td>
                    <td className="text-nowrap">
                      {row.tool_name ? (
                        <div>
                          <span className="badge bg-warning bg-opacity-25 text-warning me-1">
                            {row.tool_name}
                          </span>
                          <code className="small">{row.tool_call_id}</code>
                        </div>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td>
                      <span className="badge bg-secondary bg-opacity-25 text-secondary">
                        {row.display_kind || "—"} (#{row.display_order ?? 0})
                      </span>
                    </td>
                    <td>{row.finish_reason || "—"}</td>
                    <td className="text-end fw-semibold">{row.token_count ?? 0}</td>
                    <td className="text-nowrap">
                      {row.platform_message_id ? <code>{row.platform_message_id}</code> : "—"}
                    </td>
                    <td className="text-nowrap">
                      <span
                        className={`badge me-1 ${
                          row.active
                            ? "bg-success bg-opacity-25 text-success"
                            : "bg-secondary bg-opacity-25 text-secondary"
                        }`}
                      >
                        {row.active ? "active" : "inactive"}
                      </span>
                      {Boolean(row.compacted) && (
                        <span className="badge bg-info bg-opacity-25 text-info">compacted</span>
                      )}
                    </td>
                    <td className="text-nowrap">
                      <code>{row.message_uid || "—"}</code>
                    </td>
                    <td className="text-nowrap">{formatUnix(row.timestamp)}</td>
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
