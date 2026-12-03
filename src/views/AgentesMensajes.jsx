import { useState, useEffect } from "react";
import toast from "react-hot-toast";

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
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  const fetchMessages = async () => {
    setLoading(true);
    try {
      const res = await fetch("/agentes-monitoring/hermes/messages");
      if (!res.ok) throw new Error("No se pudo conectar al endpoint de mensajes");
      const json = await res.json();
      setMessages(Array.isArray(json) ? json : json.messages || json.data || []);
      toast.success("Mensajes reales sincronizados");
    } catch (err) {
      console.warn("Error cargando mensajes reales:", err.message);
      toast.error("Error conectando con el backend de mensajes");
      setMessages([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMessages();
  }, []);

  const filtered = messages.filter((row) => {
    const matchesRole = roleFilter === "all" || row.role === roleFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      String(row.session_id || "").toLowerCase().includes(q) ||
      (row.content || "").toLowerCase().includes(q) ||
      (row.tool_name || "").toLowerCase().includes(q) ||
      String(row.message_uid || "").toLowerCase().includes(q);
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
            <span className="badge bg-success bg-opacity-25 text-success fw-normal">
              Datos Reales (DB)
            </span>
          </div>
          <p className="text-secondary small mb-0 mt-1">
            Tabla vinculada a <code>messages</code> de Hermes (roles, contenido, tool calls, tokens y estado).
          </p>
        </div>

        <div className="d-flex flex-wrap gap-2">
          <button
            className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1 shadow-sm"
            onClick={fetchMessages}
            disabled={loading}
          >
            <i className={`bi bi-arrow-clockwise ${loading ? "spinner-border spinner-border-sm" : ""}`}></i>
            Actualizar
          </button>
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

      {/* Tabla DtoMessage Real */}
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
              {loading && messages.length === 0 ? (
                <tr>
                  <td colSpan={12} className="text-center text-secondary py-4">
                    Cargando mensajes reales...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={12} className="text-center text-secondary py-4">
                    Sin mensajes registrados en la base de datos o que coincidan con el filtro.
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
