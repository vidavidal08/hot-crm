import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import api from "../services/api";
import { fetchHermesProfiles } from "../services/hermesProfiles";
import ResizableTh from "../componentes/ResizableTh";

function formatUnix(ts) {
  if (!ts) return "—";
  const d = new Date(Number(ts) * 1000);
  return Number.isNaN(d.getTime()) ? String(ts) : d.toLocaleString("es-MX");
}

function sourceBadge(source) {
  switch ((source || "").toLowerCase()) {
    case "telegram":
      return "hot-badge-source-telegram";
    case "whatsapp":
      return "hot-badge-source-whatsapp";
    case "messenger":
      return "hot-badge-source-messenger";
    case "cli":
    case "gateway":
      return "hot-badge-source-cli";
    default:
      return "hot-badge-source-default";
  }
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
  const [conversations, setConversations] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [agentFilter, setAgentFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loadingList, setLoadingList] = useState(false);

  // Estado del modal de detalle de conversación
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [modalSearch, setModalSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [viewMode, setViewMode] = useState("chat"); // 'chat' | 'table'

  const fetchConversations = async (overrideAgent = agentFilter) => {
    setLoadingList(true);
    try {
      const { data } = await api.get("/hermes-agentes-monitoring/hermes/usage", {
        params: { limit: 200, agentId: overrideAgent },
      });
      const registros = Array.isArray(data?.registros) ? data.registros : [];
      const seen = new Map();

      for (const r of registros) {
        const meta = r.sessionMeta || {};
        const sid = r.sessionId || meta.sessionId;
        if (!sid) continue;

        const rowTokens =
          (r.inputTokens || 0) +
          (r.outputTokens || 0) +
          (r.cacheReadTokens || 0) +
          (r.cacheWriteTokens || 0) +
          (r.reasoningTokens || 0);

        if (!seen.has(sid)) {
          seen.set(sid, {
            session_id: sid,
            agentId: r.agentId || (overrideAgent === "all" ? "default" : overrideAgent),
            source: meta.source || "default",
            title: meta.title || r.task || "Sin título",
            model: meta.model || r.model || "—",
            user_id: meta.userId || "—",
            message_count: meta.messageCount ?? r.apiCallCount ?? 0,
            total_tokens:
              (meta.inputTokens || 0) + (meta.outputTokens || 0) > 0
                ? (meta.inputTokens || 0) +
                  (meta.outputTokens || 0) +
                  (meta.cacheReadTokens || 0) +
                  (meta.cacheWriteTokens || 0) +
                  (meta.reasoningTokens || 0)
                : rowTokens,
            started_at: meta.startedAt ?? r.firstSeen ?? null,
            last_seen: meta.endedAt ?? r.lastSeen ?? null,
          });
        }
      }

      const list = Array.from(seen.values()).sort(
        (a, b) => Number(b.last_seen || b.started_at || 0) - Number(a.last_seen || a.started_at || 0)
      );
      setConversations(list);
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      console.warn("Error cargando conversaciones:", msg);
      toast.error(`Error cargando conversaciones: ${msg}`);
      setConversations([]);
    } finally {
      setLoadingList(false);
    }
  };

  const openConversation = async (conv) => {
    setActiveConversation(conv);
    setModalSearch("");
    setRoleFilter("all");
    setMessages([]);
    setLoadingMessages(true);

    try {
      const targetAgent =
        conv.agentId && conv.agentId !== "all"
          ? conv.agentId
          : agentFilter !== "all"
            ? agentFilter
            : undefined;

      const { data } = await api.get(
        `/hermes-agentes-monitoring/hermes/sessions/${encodeURIComponent(conv.session_id)}`,
        { params: { limit: 200, ...(targetAgent ? { agentId: targetAgent } : {}) } }
      );

      const rawMessages = Array.isArray(data?.messages) ? data.messages : [];
      const normalized = rawMessages
        .map((m, idx) => ({
          id: m.id ?? idx + 1,
          session_id: m.sessionId ?? m.session_id ?? conv.session_id,
          role: m.role ?? "assistant",
          content: m.content ?? "",
          tool_call_id: m.toolCallId ?? m.tool_call_id ?? null,
          tool_name: m.toolName ?? m.tool_name ?? null,
          display_kind: m.displayKind ?? m.display_kind ?? "chat",
          display_order: m.displayOrder ?? m.display_order ?? m.id ?? idx + 1,
          finish_reason: m.finishReason ?? m.finish_reason ?? null,
          token_count: m.tokenCount ?? m.token_count ?? 0,
          platform_message_id: m.platformMessageId ?? m.platform_message_id ?? null,
          active: m.active ?? 1,
          compacted: m.compacted ?? 0,
          message_uid: m.messageUid ?? m.message_uid ?? null,
          timestamp: m.timestamp ?? null,
        }))
        .sort((a, b) => Number(a.display_order || a.id) - Number(b.display_order || b.id));

      setMessages(normalized);
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      console.warn("Error cargando detalle de conversación:", msg);
      toast.error(`Error cargando mensajes: ${msg}`);
    } finally {
      setLoadingMessages(false);
    }
  };

  useEffect(() => {
    fetchHermesProfiles().then(setProfiles);
    fetchConversations();
  }, []);

  const handleAgentChange = (nextAgent) => {
    setAgentFilter(nextAgent);
    fetchConversations(nextAgent);
  };

  const filteredConversations = conversations.filter((c) => {
    const matchesSource = sourceFilter === "all" || c.source === sourceFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      c.session_id.toLowerCase().includes(q) ||
      (c.title || "").toLowerCase().includes(q) ||
      (c.model || "").toLowerCase().includes(q) ||
      (c.agentId || "").toLowerCase().includes(q);
    return matchesSource && matchesSearch;
  });

  const filteredMessages = messages.filter((row) => {
    const matchesRole = roleFilter === "all" || row.role === roleFilter;
    const q = modalSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (row.content || "").toLowerCase().includes(q) ||
      (row.tool_name || "").toLowerCase().includes(q) ||
      String(row.message_uid || "").toLowerCase().includes(q);
    return matchesRole && matchesSearch;
  });

  const totalMessagesSum = filteredConversations.reduce(
    (acc, c) => acc + (Number(c.message_count) || 0),
    0
  );
  const totalTokensSum = filteredConversations.reduce(
    (acc, c) => acc + (Number(c.total_tokens) || 0),
    0
  );

  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <div className="d-flex align-items-center gap-2">
            <i className="bi bi-chat-left-text text-success fs-4"></i>
            <h4 className="fw-bold mb-0">Conversaciones & Mensajes</h4>
            <span className="badge bg-success bg-opacity-25 text-success fw-normal">
              Datos Reales (DB)
            </span>
          </div>
          <p className="text-secondary small mb-0 mt-1">
            Haz <strong>doble clic</strong> en cualquier conversación para abrir el chat completo con el agente.
          </p>
        </div>

        <div className="d-flex flex-wrap gap-2">
          <button
            className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1 shadow-sm"
            onClick={() => fetchConversations()}
            disabled={loadingList}
          >
            <i className={`bi bi-arrow-clockwise ${loadingList ? "spinner-border spinner-border-sm" : ""}`}></i>
            Actualizar
          </button>
          <select
            className="form-select form-select-sm"
            value={agentFilter}
            onChange={(e) => handleAgentChange(e.target.value)}
            style={{ width: 170 }}
          >
            <option value="all">Todos los agentes</option>
            {profiles.map((p) => (
              <option key={p.agentId} value={p.agentId}>
                {p.label}
              </option>
            ))}
          </select>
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
            <option value="cli">cli</option>
          </select>
          <input
            type="text"
            className="form-control form-control-sm"
            placeholder="Buscar session_id, título o modelo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ minWidth: 220 }}
          />
        </div>
      </div>

      {/* KPIs rápidos */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-md-4">
          <div className="hot-card p-3">
            <div className="small text-secondary">Conversaciones</div>
            <div className="fs-4 fw-bold">{filteredConversations.length}</div>
          </div>
        </div>
        <div className="col-6 col-md-4">
          <div className="hot-card p-3">
            <div className="small text-secondary">Mensajes totales</div>
            <div className="fs-4 fw-bold text-info">{totalMessagesSum.toLocaleString("es-MX")}</div>
          </div>
        </div>
        <div className="col-12 col-md-4">
          <div className="hot-card p-3">
            <div className="small text-secondary">Tokens acumulados</div>
            <div className="fs-4 fw-bold text-warning">{totalTokensSum.toLocaleString("es-MX")}</div>
          </div>
        </div>
      </div>

      {/* Tabla general de conversaciones */}
      <div className="hot-card p-3">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 small">
            <thead>
              <tr>
                <ResizableTh className="hot-sticky-col hot-session-col">session_id</ResizableTh>
                <ResizableTh>Agente</ResizableTh>
                <ResizableTh>Canal</ResizableTh>
                <ResizableTh>Título / Contexto</ResizableTh>
                <ResizableTh>Modelo</ResizableTh>
                <ResizableTh className="text-end">Mensajes</ResizableTh>
                <ResizableTh className="text-end">Tokens</ResizableTh>
                <ResizableTh>Última actividad</ResizableTh>
                <th className="text-end">Acción</th>
              </tr>
            </thead>
            <tbody>
              {loadingList && conversations.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center text-secondary py-4">
                    Cargando conversaciones reales...
                  </td>
                </tr>
              ) : filteredConversations.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center text-secondary py-4">
                    Sin conversaciones que coincidan con el filtro.
                  </td>
                </tr>
              ) : (
                filteredConversations.map((conv) => (
                  <tr
                    key={`${conv.agentId}-${conv.session_id}`}
                    onDoubleClick={() => openConversation(conv)}
                    style={{ cursor: "pointer" }}
                    title="Doble clic para ver la conversación completa"
                  >
                    <td className="fw-semibold text-nowrap hot-sticky-col hot-session-col">
                      <code>{conv.session_id}</code>
                    </td>
                    <td className="text-nowrap">
                      <span className="badge bg-secondary bg-opacity-25 text-body">
                        {conv.agentId}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${sourceBadge(conv.source)}`}>
                        {conv.source}
                      </span>
                    </td>
                    <td style={{ minWidth: 220 }}>{conv.title}</td>
                    <td className="text-nowrap">{conv.model}</td>
                    <td className="text-end fw-semibold">{conv.message_count}</td>
                    <td className="text-end">{conv.total_tokens.toLocaleString("es-MX")}</td>
                    <td className="text-nowrap">{formatUnix(conv.last_seen || conv.started_at)}</td>
                    <td className="text-end text-nowrap">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-success"
                        onClick={(e) => {
                          e.stopPropagation();
                          openConversation(conv);
                        }}
                      >
                        <i className="bi bi-chat-dots me-1"></i>
                        Ver chat
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal de detalle de conversación */}
      {activeConversation && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          role="dialog"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.65)" }}
          onClick={() => setActiveConversation(null)}
        >
          <div
            className="modal-dialog modal-xl modal-dialog-scrollable"
            role="document"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-content">
              <div className="modal-header flex-wrap gap-2">
                <div>
                  <div className="d-flex align-items-center gap-2 flex-wrap">
                    <h5 className="modal-title fw-bold mb-0">
                      {activeConversation.title}
                    </h5>
                    <span className={`badge ${sourceBadge(activeConversation.source)}`}>
                      {activeConversation.source}
                    </span>
                    <span className="badge bg-secondary bg-opacity-25 text-body">
                      {activeConversation.agentId}
                    </span>
                  </div>
                  <div className="small text-secondary mt-1">
                    <code>{activeConversation.session_id}</code> · {activeConversation.model}
                  </div>
                </div>

                <div className="d-flex align-items-center gap-2 ms-auto">
                  <div className="btn-group btn-group-sm" role="group">
                    <button
                      type="button"
                      className={`btn ${viewMode === "chat" ? "btn-primary" : "btn-outline-secondary"}`}
                      onClick={() => setViewMode("chat")}
                    >
                      <i className="bi bi-chat-quote me-1"></i>Chat
                    </button>
                    <button
                      type="button"
                      className={`btn ${viewMode === "table" ? "btn-primary" : "btn-outline-secondary"}`}
                      onClick={() => setViewMode("table")}
                    >
                      <i className="bi bi-table me-1"></i>Tabla DTO
                    </button>
                  </div>
                  <button
                    type="button"
                    className="btn-close"
                    aria-label="Cerrar"
                    onClick={() => setActiveConversation(null)}
                  ></button>
                </div>
              </div>

              <div className="modal-body">
                {/* Filtros internos del chat */}
                <div className="d-flex flex-wrap gap-2 mb-3">
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="Buscar dentro de la conversación..."
                    value={modalSearch}
                    onChange={(e) => setModalSearch(e.target.value)}
                    style={{ minWidth: 220, flex: 1 }}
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

                {loadingMessages ? (
                  <div className="text-center text-secondary py-5">
                    <div className="spinner-border spinner-border-sm me-2"></div>
                    Cargando mensajes de la conversación...
                  </div>
                ) : filteredMessages.length === 0 ? (
                  <div className="text-center text-secondary py-5">
                    No hay mensajes registrados para esta sesión o filtro.
                  </div>
                ) : viewMode === "chat" ? (
                  <div className="d-flex flex-column gap-3">
                    {filteredMessages.map((msg) => {
                      const isUser = msg.role === "user";
                      const isTool = msg.role === "tool";

                      if (isTool) {
                        return (
                          <div
                            key={msg.id}
                            className="border border-warning border-opacity-50 rounded-3 p-2 px-3 bg-warning bg-opacity-10 small"
                          >
                            <div className="d-flex justify-content-between align-items-center mb-1">
                              <span className="fw-semibold text-warning">
                                <i className="bi bi-wrench-adjustable me-1"></i>
                                Tool: {msg.tool_name || "tool"}
                                {msg.tool_call_id ? (
                                  <code className="ms-2 text-secondary">{msg.tool_call_id}</code>
                                ) : null}
                              </span>
                              <span className="text-secondary">
                                {msg.token_count} tok · {formatUnix(msg.timestamp)}
                              </span>
                            </div>
                            <pre
                              className="mb-0 small text-body"
                              style={{ whiteSpace: "pre-wrap", wordBreak: "break-word", maxHeight: 200, overflowY: "auto" }}
                            >
                              {msg.content || "—"}
                            </pre>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={msg.id}
                          className={`d-flex flex-column ${isUser ? "align-items-end" : "align-items-start"}`}
                        >
                          <div
                            className={`rounded-3 p-3 shadow-sm ${
                              isUser
                                ? "bg-primary bg-opacity-25 border border-primary border-opacity-50"
                                : "hot-card border"
                            }`}
                            style={{ maxWidth: "85%", minWidth: "220px" }}
                          >
                            <div className="d-flex justify-content-between align-items-center gap-3 mb-1 small">
                              <span className={`badge ${roleBadge(msg.role)}`}>{msg.role}</span>
                              <span className="text-secondary">
                                {msg.token_count} tok · {formatUnix(msg.timestamp)}
                              </span>
                            </div>
                            {msg.tool_name && (
                              <div className="mb-2">
                                <span className="badge bg-warning bg-opacity-25 text-warning">
                                  <i className="bi bi-gear me-1"></i>
                                  {msg.tool_name}
                                </span>
                              </div>
                            )}
                            <div style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                              {msg.content || "—"}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-hover align-middle mb-0 small">
                      <thead>
                        <tr>
                          <th>id</th>
                          <th>role</th>
                          <th>content</th>
                          <th>tool_name / tool_call_id</th>
                          <th>finish_reason</th>
                          <th className="text-end">token_count</th>
                          <th>timestamp</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredMessages.map((row) => (
                          <tr key={row.id}>
                            <td className="fw-semibold">#{row.id}</td>
                            <td>
                              <span className={`badge ${roleBadge(row.role)}`}>{row.role}</span>
                            </td>
                            <td style={{ minWidth: 260, whiteSpace: "pre-wrap" }}>
                              {row.content || "—"}
                            </td>
                            <td className="text-nowrap">
                              {row.tool_name ? (
                                <span className="badge bg-warning bg-opacity-25 text-warning">
                                  {row.tool_name}
                                </span>
                              ) : (
                                "—"
                              )}
                            </td>
                            <td>{row.finish_reason || "—"}</td>
                            <td className="text-end fw-semibold">{row.token_count ?? 0}</td>
                            <td className="text-nowrap">{formatUnix(row.timestamp)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="modal-footer justify-content-between">
                <span className="small text-secondary">
                  {filteredMessages.length} mensajes mostrados
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setActiveConversation(null)}
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
