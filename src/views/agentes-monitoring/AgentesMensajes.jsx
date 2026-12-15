import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../services/api";
import { fetchUsdToMxnRate } from "../../services/exchangeRate";
import { fetchHermesProfiles } from "../../services/hermesProfiles";
import HotTable from "../../componentes/HotTable";

function formatUnix(ts) {
  if (!ts) return "—";
  const num = Number(ts);
  const d = Number.isFinite(num) && num > 0 ? new Date(num * 1000) : new Date(ts);
  return Number.isNaN(d.getTime()) ? String(ts) : d.toLocaleString("es-MX");
}

function formatUsd(val, decimals = 4) {
  const num = Number(val ?? 0);
  if (!Number.isFinite(num)) return "$0.0000";
  return `$${num.toFixed(decimals)}`;
}

function formatMxn(usdVal, rate, decimals = 4) {
  if (!rate) return "—";
  const num = Number(usdVal ?? 0) * rate;
  if (!Number.isFinite(num)) return "—";
  return `$${num.toFixed(decimals)}`;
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
  const [searchParams, setSearchParams] = useSearchParams();
  const initialAgent = searchParams.get("agentId") || "all";

  const [conversations, setConversations] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [agentFilter, setAgentFilter] = useState(initialAgent);
  const [sourceFilter, setSourceFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loadingList, setLoadingList] = useState(false);
  const [mxnRate, setMxnRate] = useState(null);

  // Estado del modal de detalle de conversación
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [modalSearch, setModalSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [viewMode, setViewMode] = useState("chat"); // 'chat' | 'table'
  const [modalWidth, setModalWidth] = useState(null);
  const modalDialogRef = useRef(null);

  const handleModalResizeStart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const dialog = modalDialogRef.current;
    if (!dialog) return;

    const startX = e.clientX;
    const startWidth = dialog.getBoundingClientRect().width;
    const handle = e.currentTarget;
    handle.classList.add("resizing");
    document.body.style.cursor = "ew-resize";
    document.body.style.userSelect = "none";

    const onMouseMove = (moveEvent) => {
      const maxW = Math.max(560, window.innerWidth - 32);
      const nextWidth = Math.min(maxW, Math.max(520, startWidth + (moveEvent.clientX - startX) * 2));
      setModalWidth(Math.round(nextWidth));
    };

    const onMouseUp = () => {
      handle.classList.remove("resizing");
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  };

  const loadExchangeRate = async () => {
    try {
      const rate = await fetchUsdToMxnRate();
      setMxnRate(rate);
    } catch (err) {
      console.warn("No se pudo obtener tipo de cambio USD->MXN:", err.message);
    }
  };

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
        const sid = r.sessionId || meta.sessionId || meta.id;
        if (!sid) continue;

        const agentKey = r.agentId || (overrideAgent === "all" ? "default" : overrideAgent);
        const mapKey = `${agentKey}:${sid}`;

        const rowTokens =
          (r.inputTokens || 0) +
          (r.outputTokens || 0) +
          (r.cacheReadTokens || 0) +
          (r.cacheWriteTokens || 0) +
          (r.reasoningTokens || 0);

        const actualRowCost =
          r.actualCostUsd !== null && r.actualCostUsd !== undefined && Number(r.actualCostUsd) > 0
            ? Number(r.actualCostUsd)
            : null;
        const estimatedRowCost = Number(r.estimatedCostUsd ?? 0);
        const rowCostUsd = actualRowCost ?? estimatedRowCost;

        if (!seen.has(mapKey)) {
          const metaTokens =
            (meta.input_tokens || meta.inputTokens || 0) +
            (meta.output_tokens || meta.outputTokens || 0) +
            (meta.cache_read_tokens || meta.cacheReadTokens || 0) +
            (meta.cache_write_tokens || meta.cacheWriteTokens || 0) +
            (meta.reasoning_tokens || meta.reasoningTokens || 0);

          const metaActualCost =
            meta.actual_cost_usd !== null && meta.actual_cost_usd !== undefined && Number(meta.actual_cost_usd) > 0
              ? Number(meta.actual_cost_usd)
              : null;
          const metaEstimatedCost = Number(meta.estimated_cost_usd ?? meta.estimatedCostUsd ?? 0);

          seen.set(mapKey, {
            session_id: sid,
            agentId: agentKey,
            source: meta.source || "default",
            title: meta.title || r.task || "Sin título",
            model: meta.model || r.model || "—",
            user_id: meta.user_id || meta.userId || "—",
            message_count: Number(meta.message_count ?? meta.messageCount ?? r.apiCallCount ?? 0),
            usage_tokens: rowTokens,
            meta_tokens: metaTokens,
            total_tokens: Math.max(metaTokens, rowTokens),
            cost_usd: rowCostUsd,
            meta_cost_usd: metaActualCost ?? metaEstimatedCost,
            started_at: meta.started_at ?? meta.startedAt ?? r.firstSeen ?? null,
            last_seen: meta.ended_at ?? meta.endedAt ?? r.lastSeen ?? null,
          });
        } else {
          const existing = seen.get(mapKey);
          existing.usage_tokens += rowTokens;
          existing.total_tokens = Math.max(existing.meta_tokens, existing.usage_tokens);
          existing.cost_usd += rowCostUsd;
          if (!existing.last_seen && (r.lastSeen || meta.ended_at)) {
            existing.last_seen = meta.ended_at ?? r.lastSeen;
          }
        }
      }

      const list = Array.from(seen.values())
        .map((item) => {
          const finalCostUsd = item.cost_usd > 0 ? item.cost_usd : item.meta_cost_usd;
          const msgCount = item.message_count > 0 ? item.message_count : 0;
          return {
            ...item,
            cost_usd: finalCostUsd,
            cost_per_msg_usd: msgCount > 0 ? finalCostUsd / msgCount : 0,
          };
        })
        .sort((a, b) => {
          const toMs = (v) => {
            if (!v) return 0;
            const n = Number(v);
            if (Number.isFinite(n) && n > 0) return n * 1000;
            const p = Date.parse(v);
            return Number.isNaN(p) ? 0 : p;
          };
          return toMs(b.last_seen || b.started_at) - toMs(a.last_seen || a.started_at);
        });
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
    loadExchangeRate();
    fetchHermesProfiles().then(setProfiles);
    fetchConversations();
  }, []);

  const handleAgentChange = (nextAgent) => {
    setAgentFilter(nextAgent);
    if (nextAgent === "all") {
      searchParams.delete("agentId");
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ agentId: nextAgent }, { replace: true });
    }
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
  const totalCostUsdSum = filteredConversations.reduce(
    (acc, c) => acc + (Number(c.cost_usd) || 0),
    0
  );

  // Peso proporcional por mensaje en el modal activo (por token_count o longitud de contenido)
  const modalTotalTokens = messages.reduce((acc, m) => acc + (Number(m.token_count) || 0), 0);
  const modalTotalChars = messages.reduce((acc, m) => acc + (m.content ? m.content.length : 0), 0);
  const getMessageEstCostUsd = (msg) => {
    const sessionCost = Number(activeConversation?.cost_usd || 0);
    if (sessionCost <= 0 || messages.length === 0) return 0;
    if (modalTotalTokens > 0) {
      return sessionCost * ((Number(msg.token_count) || 0) / modalTotalTokens);
    }
    if (modalTotalChars > 0) {
      return sessionCost * ((msg.content ? msg.content.length : 0) / modalTotalChars);
    }
    return sessionCost / messages.length;
  };

  const conversationColumns = [
    {
      key: "session_id",
      label: "session_id",
      sticky: true,
      headerClassName: "hot-session-col",
      cellClassName: "fw-semibold text-nowrap hot-session-col",
      render: (conv) => <code>{conv.session_id}</code>,
    },
    {
      key: "agentId",
      label: "Agente",
      cellClassName: "text-nowrap",
      render: (conv) => (
        <span className="badge bg-secondary bg-opacity-25 text-body">{conv.agentId}</span>
      ),
    },
    {
      key: "source",
      label: "Canal",
      render: (conv) => (
        <span className={`badge ${sourceBadge(conv.source)}`}>{conv.source}</span>
      ),
    },
    {
      key: "title",
      label: "Título / Contexto",
      cellStyle: { minWidth: 220 },
    },
    {
      key: "model",
      label: "Modelo",
      cellClassName: "text-nowrap",
    },
    {
      key: "message_count",
      label: "Mensajes",
      align: "end",
      cellClassName: "fw-semibold",
    },
    {
      key: "total_tokens",
      label: "Tokens",
      align: "end",
      render: (conv) => conv.total_tokens.toLocaleString("es-MX"),
    },
    {
      key: "cost_usd",
      label: "$USD",
      align: "end",
      cellClassName: "text-nowrap",
      render: (conv) => (
        <>
          <div className="fw-semibold">{formatUsd(conv.cost_usd)}</div>
          {conv.message_count > 0 ? (
            <div className="text-secondary" style={{ fontSize: "0.7rem" }}>
              {formatUsd(conv.cost_per_msg_usd, 5)}/msg
            </div>
          ) : null}
        </>
      ),
    },
    {
      key: "cost_mxn",
      label: (
        <>
          $MXN
          {mxnRate ? (
            <div className="fw-normal text-secondary" style={{ fontSize: "0.7rem" }}>
              TC ${mxnRate.toFixed(2)}
            </div>
          ) : null}
        </>
      ),
      align: "end",
      sortValue: (conv) => conv.cost_usd,
      cellClassName: "text-nowrap text-success",
      render: (conv) => (
        <>
          <div className="fw-semibold">
            {mxnRate ? `${formatMxn(conv.cost_usd, mxnRate)} MXN` : "—"}
          </div>
          {mxnRate && conv.message_count > 0 ? (
            <div className="text-secondary" style={{ fontSize: "0.7rem" }}>
              {formatMxn(conv.cost_per_msg_usd, mxnRate, 4)}/msg
            </div>
          ) : null}
        </>
      ),
    },
    {
      key: "last_seen",
      label: "Última actividad",
      sortValue: (conv) => {
        const v = conv.last_seen || conv.started_at;
        if (!v) return 0;
        const n = Number(v);
        if (Number.isFinite(n) && n > 0) return n * 1000;
        const p = Date.parse(v);
        return Number.isNaN(p) ? 0 : p;
      },
      cellClassName: "text-nowrap",
      render: (conv) => formatUnix(conv.last_seen || conv.started_at),
    },
    {
      key: "actions",
      label: "Acción",
      align: "end",
      resizable: false,
      sortable: false,
      cellClassName: "text-nowrap",
      render: (conv) => (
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
      ),
    },
  ];

  const messageTableColumns = [
    {
      key: "id",
      label: "id",
      sticky: true,
      headerStyle: { width: 78, minWidth: 78 },
      cellClassName: "fw-semibold text-nowrap",
      render: (row) => `#${row.id}`,
    },
    {
      key: "role",
      label: "role",
      render: (row) => <span className={`badge ${roleBadge(row.role)}`}>{row.role}</span>,
    },
    {
      key: "content",
      label: "content",
      cellStyle: { minWidth: 260, whiteSpace: "pre-wrap" },
      render: (row) => row.content || "—",
    },
    {
      key: "tool_name",
      label: "tool_name / tool_call_id",
      cellClassName: "text-nowrap",
      render: (row) =>
        row.tool_name ? (
          <span className="badge bg-warning bg-opacity-25 text-warning">{row.tool_name}</span>
        ) : (
          "—"
        ),
    },
    {
      key: "finish_reason",
      label: "finish_reason",
      render: (row) => row.finish_reason || "—",
    },
    {
      key: "token_count",
      label: "token_count",
      align: "end",
      cellClassName: "fw-semibold",
      render: (row) => row.token_count ?? 0,
    },
    {
      key: "cost_mxn",
      label: "~$MXN (est.)",
      align: "end",
      sortValue: (row) => getMessageEstCostUsd(row),
      cellClassName: "text-nowrap text-success fw-semibold",
      render: (row) => {
        const msgCostUsd = getMessageEstCostUsd(row);
        return mxnRate ? `${formatMxn(msgCostUsd, mxnRate, 4)} MXN` : "—";
      },
    },
    {
      key: "cost_usd",
      label: "~$USD (est.)",
      align: "end",
      sortValue: (row) => getMessageEstCostUsd(row),
      cellClassName: "text-nowrap text-secondary",
      render: (row) => formatUsd(getMessageEstCostUsd(row), 5),
    },
    {
      key: "timestamp",
      label: "timestamp",
      cellClassName: "text-nowrap",
      render: (row) => formatUnix(row.timestamp),
    },
  ];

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
            style={{ minWidth: 185 }}
          >
            <option value="all">Todos los canales</option>
            <option value="telegram">telegram</option>
            <option value="whatsapp">whatsapp</option>
            <option value="messenger">messenger</option>
            <option value="api_server">api_server</option>
            <option value="tui">tui</option>
            <option value="cli">cli</option>
          </select>
        </div>
      </div>

      {/* KPIs rápidos */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-md-3">
          <div className="hot-card p-3">
            <div className="small text-secondary">Conversaciones</div>
            <div className="fs-4 fw-bold">{filteredConversations.length}</div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="hot-card p-3">
            <div className="small text-secondary">Mensajes totales</div>
            <div className="fs-4 fw-bold text-info">{totalMessagesSum.toLocaleString("es-MX")}</div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="hot-card p-3">
            <div className="small text-secondary">Tokens acumulados</div>
            <div className="fs-4 fw-bold text-warning">{totalTokensSum.toLocaleString("es-MX")}</div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="hot-card p-3">
            <div className="small text-secondary">Costo total ($USD / $MXN)</div>
            <div className="fs-4 fw-bold text-success">
              {formatUsd(totalCostUsdSum)}
              {mxnRate ? (
                <span className="fs-6 fw-normal text-secondary ms-2">
                  ({formatMxn(totalCostUsdSum, mxnRate, 2)} MXN)
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {/* Tabla general de conversaciones */}
      <div className="hot-card p-3">
        <HotTable
          columns={conversationColumns}
          data={filteredConversations}
          rowKey={(conv) => `${conv.agentId}-${conv.session_id}`}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Buscar session_id, título o modelo..."
          loading={loadingList}
          loadingText="Cargando conversaciones reales..."
          emptyText="Sin conversaciones que coincidan con el filtro."
          onRowDoubleClick={(conv) => openConversation(conv)}
          rowStyle={{ cursor: "pointer" }}
          rowTitle="Doble clic para ver la conversación completa"
        />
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
            ref={modalDialogRef}
            className="modal-dialog modal-xl modal-dialog-scrollable"
            role="document"
            style={modalWidth ? { maxWidth: `${modalWidth}px`, width: `${modalWidth}px` } : undefined}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-content hot-modal-resizable">
              <div
                role="separator"
                aria-orientation="vertical"
                title="Arrastra para ajustar el ancho del modal (doble clic para restablecer)"
                className="hot-modal-resizer"
                onMouseDown={handleModalResizeStart}
                onDoubleClick={() => setModalWidth(null)}
              />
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
                    {" · "}
                    {mxnRate ? (
                      <span className="text-success fw-semibold">
                        {formatMxn(activeConversation.cost_usd, mxnRate)} MXN
                      </span>
                    ) : null}
                    <span className={mxnRate ? "text-secondary ms-1" : "text-body fw-semibold"}>
                      ({formatUsd(activeConversation.cost_usd)} USD)
                    </span>
                    {activeConversation.message_count > 0 ? (
                      <span className="ms-1">
                        · Promedio{" "}
                        {mxnRate ? (
                          <>
                            <span className="text-success fw-semibold">
                              {formatMxn(activeConversation.cost_per_msg_usd, mxnRate, 4)} MXN/msg
                            </span>{" "}
                            <span>({formatUsd(activeConversation.cost_per_msg_usd, 5)} USD)</span>
                          </>
                        ) : (
                          <span>{formatUsd(activeConversation.cost_per_msg_usd, 5)} USD/msg</span>
                        )}
                      </span>
                    ) : null}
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
                      const msgCostUsd = getMessageEstCostUsd(msg);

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
                            <div
                              className="d-flex justify-content-end align-items-center gap-2 mt-2 pt-1 border-top border-warning border-opacity-25"
                              style={{ fontSize: "0.73rem" }}
                            >
                              <span className="fw-semibold text-success">
                                {mxnRate ? `~${formatMxn(msgCostUsd, mxnRate, 4)} MXN` : "— MXN"}
                              </span>
                              <span className="text-secondary">
                                (~{formatUsd(msgCostUsd, 5)} USD)
                              </span>
                            </div>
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
                            <div
                              className="d-flex justify-content-end align-items-center gap-2 mt-2 pt-1 border-top border-secondary border-opacity-25"
                              style={{ fontSize: "0.73rem" }}
                            >
                              <span className="fw-semibold text-success">
                                {mxnRate ? `~${formatMxn(msgCostUsd, mxnRate, 4)} MXN` : "— MXN"}
                              </span>
                              <span className="text-secondary">
                                (~{formatUsd(msgCostUsd, 5)} USD)
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <HotTable
                    columns={messageTableColumns}
                    data={filteredMessages}
                    rowKey="id"
                    searchable={false}
                    emptyText="No hay mensajes registrados para esta sesión o filtro."
                  />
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
