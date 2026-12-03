import api from "../services/api";
import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import api from "../services/api";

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
  const [sessions, setSessions] = useState([]);
  const [selectedSession, setSelectedSession] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  const fetchSessionMessages = async (sessionId) => {
    if (!sessionId) return;
    setLoading(true);
    try {
<<<<<<< HEAD
      const { data } = await api.get(
        `/agentes-monitoring/hermes/sessions/${encodeURIComponent(sessionId)}`,
        { params: { limit: 100 } }
      );
      const rawMessages = Array.isArray(data?.messages) ? data.messages : [];
      const normalized = rawMessages.map((m, idx) => ({
        id: m.id ?? idx + 1,
        session_id: m.sessionId ?? m.session_id ?? sessionId,
        role: m.role ?? "assistant",
        content: m.content ?? "",
        tool_call_id: m.toolCallId ?? m.tool_call_id ?? null,
        tool_name: m.toolName ?? m.tool_name ?? null,
        display_kind: m.displayKind ?? m.display_kind ?? "chat",
        display_order: m.displayOrder ?? m.display_order ?? idx + 1,
        finish_reason: m.finishReason ?? m.finish_reason ?? null,
        token_count: m.tokenCount ?? m.token_count ?? 0,
        platform_message_id: m.platformMessageId ?? m.platform_message_id ?? null,
        active: m.active ?? 1,
        compacted: m.compacted ?? 0,
        message_uid: m.messageUid ?? m.message_uid ?? null,
        timestamp: m.timestamp ?? null,
      }));
      setMessages(normalized);
      toast.success(`Mensajes sincronizados (${normalized.length})`);
=======
      const res = await api.get("/agentes-monitoring/hermes/messages");
      const json = res.data;
      setMessages(Array.isArray(json) ? json : json.messages || json.data || []);
      toast.success("Mensajes reales sincronizados");
>>>>>>> 652b47280f82cb9c29e0650be2ae69d92b22fb17
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      console.warn("Error cargando mensajes reales:", msg);
      toast.error(`Error conectando con mensajes: ${msg}`);
      setMessages([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchSessionsAndMessages = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/agentes-monitoring/hermes/usage", {
        params: { limit: 200 },
      });
      const registros = Array.isArray(data?.registros) ? data.registros : [];
      const seen = new Map();
      for (const r of registros) {
        if (r.sessionId && !seen.has(r.sessionId)) {
          seen.set(r.sessionId, r.sessionMeta?.title || r.task || r.sessionId);
        }
      }
      const list = Array.from(seen.entries()).map(([id, label]) => ({ id, label }));
      setSessions(list);
      const targetId = selectedSession && seen.has(selectedSession) ? selectedSession : list[0]?.id || "";
      setSelectedSession(targetId);
      if (targetId) {
        await fetchSessionMessages(targetId);
      } else {
        setMessages([]);
        setLoading(false);
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      console.warn("Error cargando sesiones para mensajes:", msg);
      toast.error(`Error cargando sesiones: ${msg}`);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessionsAndMessages();
  }, []);

  const handleSessionChange = (newSessionId) => {
    setSelectedSession(newSessionId);
    fetchSessionMessages(newSessionId);
  };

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
          <select
            className="form-select form-select-sm"
            value={selectedSession}
            onChange={(e) => handleSessionChange(e.target.value)}
            style={{ minWidth: 220, maxWidth: 300 }}
          >
            {sessions.length === 0 ? (
              <option value="">Sin sesiones disponibles</option>
            ) : (
              sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.id} — {s.label}
                </option>
              ))
            )}
          </select>
          <button
            className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1 shadow-sm"
            onClick={() => fetchSessionMessages(selectedSession)}
            disabled={loading || !selectedSession}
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
