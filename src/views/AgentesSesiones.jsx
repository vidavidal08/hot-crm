import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import api from "../services/api";
import { fetchHermesProfiles } from "../services/hermesProfiles";
import { fetchUsdToMxnRate } from "../services/exchangeRate";
import ResizableTh from "../componentes/ResizableTh";
import { exportSessionsToXlsx } from "../utils/exportXlsx";
import DateRangeFilter, {
  dateRangeToUnixBounds,
  getPresetRange,
} from "../componentes/DateRangeFilter";

function toUnixSeconds(val) {
  if (val === null || val === undefined || val === "") return null;
  const num = Number(val);
  if (Number.isFinite(num)) return num;
  const ms = Date.parse(String(val));
  return Number.isNaN(ms) ? null : Math.floor(ms / 1000);
}

function formatUnix(ts) {
  if (!ts) return "En curso";
  const sec = toUnixSeconds(ts);
  if (sec === null) return String(ts);
  const d = new Date(sec * 1000);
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

export default function AgentesSesiones() {
  const [sessions, setSessions] = useState([]);
  const [rawRecords, setRawRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [agentFilter, setAgentFilter] = useState("all");
  const [profiles, setProfiles] = useState([]);
  const [sourceFilter, setSourceFilter] = useState("all");
  const [mxnRate, setMxnRate] = useState(null);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "desc" });
  const [datePreset, setDatePreset] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const loadExchangeRate = async () => {
    try {
      const rate = await fetchUsdToMxnRate();
      setMxnRate(rate);
    } catch (err) {
      console.warn("No se pudo obtener tipo de cambio USD->MXN:", err.message);
    }
  };

  const fetchSessions = async (
    overrideStart = startDate,
    overrideEnd = endDate,
    overrideAgent = agentFilter
  ) => {
    setLoading(true);
    try {
      const { fromUnix, toUnix } = dateRangeToUnixBounds(overrideStart, overrideEnd);
      const params = { limit: 200, agentId: overrideAgent };
      if (fromUnix !== null) params.from = String(fromUnix);
      if (toUnix !== null) params.to = String(toUnix);

      const { data } = await api.get("/hermes-agentes-monitoring/hermes/sessions", {
        params,
      });
      const rawList = Array.isArray(data) ? data : data?.sessions;
      if (Array.isArray(rawList)) {
        setSessions(rawList);
        setRawRecords(rawList);
        toast.success(`Sesiones reales sincronizadas (${rawList.length})`);
        return;
      }

      const registros = Array.isArray(data?.registros) ? data.registros : [];
      const mappedRecords = registros
        .map((r) => {
          const meta = r.sessionMeta || {};
          const sid = r.sessionId || meta.sessionId;
          if (!sid) return null;
          return {
            session_id: sid,
            agent_id: r.agentId ?? (overrideAgent === "all" ? "default" : overrideAgent),
            source: meta.source ?? null,
            title: meta.title ?? r.task ?? null,
            user_id: meta.userId ?? meta.user_id ?? null,
            model: r.model ?? meta.model ?? null,
            parent_session_id: meta.parentSessionId ?? meta.parent_session_id ?? null,
            started_at: r.firstSeen ?? meta.startedAt ?? meta.started_at ?? null,
            ended_at: r.lastSeen ?? meta.endedAt ?? meta.ended_at ?? null,
            message_count: meta.messageCount ?? meta.message_count ?? r.apiCallCount ?? 0,
            input_tokens: r.inputTokens ?? meta.inputTokens ?? meta.input_tokens ?? 0,
            output_tokens: r.outputTokens ?? meta.outputTokens ?? meta.output_tokens ?? 0,
            cache_read_tokens: r.cacheReadTokens ?? meta.cacheReadTokens ?? meta.cache_read_tokens ?? 0,
            cache_write_tokens: r.cacheWriteTokens ?? meta.cacheWriteTokens ?? meta.cache_write_tokens ?? 0,
            reasoning_tokens: r.reasoningTokens ?? meta.reasoningTokens ?? meta.reasoning_tokens ?? 0,
            estimated_cost_usd: r.estimatedCostUsd ?? meta.estimatedCostUsd ?? meta.estimated_cost_usd ?? 0,
            actual_cost_usd: r.actualCostUsd ?? meta.actualCostUsd ?? meta.actual_cost_usd ?? null,
          };
        })
        .filter(Boolean);

      const bySession = new Map();
      for (const r of registros) {
        const meta = r.sessionMeta || {};
        const sid = r.sessionId || meta.sessionId;
        if (!sid) continue;

        const rowKey = `${r.agentId ?? overrideAgent}:${sid}`;
        if (!bySession.has(rowKey)) {
          bySession.set(rowKey, {
            session_id: sid,
            agent_id: r.agentId ?? (overrideAgent === "all" ? "default" : overrideAgent),
            source: meta.source ?? null,
            title: meta.title ?? r.task ?? null,
            user_id: meta.userId ?? meta.user_id ?? null,
            model: meta.model ?? r.model ?? null,
            parent_session_id: meta.parentSessionId ?? meta.parent_session_id ?? null,
            started_at: meta.startedAt ?? meta.started_at ?? r.firstSeen ?? null,
            ended_at: meta.endedAt ?? meta.ended_at ?? r.lastSeen ?? null,
            message_count: meta.messageCount ?? meta.message_count ?? r.apiCallCount ?? 0,
            input_tokens: meta.inputTokens ?? meta.input_tokens ?? r.inputTokens ?? 0,
            output_tokens: meta.outputTokens ?? meta.output_tokens ?? r.outputTokens ?? 0,
            cache_read_tokens: meta.cacheReadTokens ?? meta.cache_read_tokens ?? r.cacheReadTokens ?? 0,
            cache_write_tokens: meta.cacheWriteTokens ?? meta.cache_write_tokens ?? r.cacheWriteTokens ?? 0,
            reasoning_tokens: meta.reasoningTokens ?? meta.reasoning_tokens ?? r.reasoningTokens ?? 0,
            estimated_cost_usd: meta.estimatedCostUsd ?? meta.estimated_cost_usd ?? r.estimatedCostUsd ?? 0,
            actual_cost_usd: meta.actualCostUsd ?? meta.actual_cost_usd ?? r.actualCostUsd ?? null,
          });
        }
      }

      const list = Array.from(bySession.values());
      setSessions(list);
      setRawRecords(mappedRecords);
      toast.success(`Sesiones reales sincronizadas (${list.length} sesiones, ${mappedRecords.length} registros)`);
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      console.warn("Error cargando sesiones reales:", msg);
      toast.error(`Error conectando con sesiones: ${msg}`);
      setSessions([]);
      setRawRecords([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExchangeRate();
    fetchHermesProfiles().then(setProfiles);
    fetchSessions();
  }, []);

  const handleAgentChange = (nextAgent) => {
    setAgentFilter(nextAgent);
    fetchSessions(startDate, endDate, nextAgent);
  };

  const handlePresetChange = (nextPreset) => {
    setDatePreset(nextPreset);
    if (nextPreset === "custom") {
      if (!startDate && !endDate) {
        const range = getPresetRange("week");
        setStartDate(range.startDate);
        setEndDate(range.endDate);
        fetchSessions(range.startDate, range.endDate);
      }
      return;
    }
    const range = getPresetRange(nextPreset);
    setStartDate(range.startDate);
    setEndDate(range.endDate);
    fetchSessions(range.startDate, range.endDate);
  };

  const handleCustomDateChange = (nextStart, nextEnd) => {
    setDatePreset("custom");
    setStartDate(nextStart);
    setEndDate(nextEnd);
    fetchSessions(nextStart, nextEnd);
  };

  const { fromUnix, toUnix } = dateRangeToUnixBounds(startDate, endDate);

  const matchesFilters = (row) => {
    const matchesAgent = agentFilter === "all" || row.agent_id === agentFilter;
    const matchesSource = sourceFilter === "all" || row.source === sourceFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      String(row.session_id || "").toLowerCase().includes(q) ||
      String(row.agent_id || "").toLowerCase().includes(q) ||
      (row.title || "").toLowerCase().includes(q) ||
      (row.model || "").toLowerCase().includes(q) ||
      (row.user_id || "").toLowerCase().includes(q);

    const rowEnd = toUnixSeconds(row.ended_at ?? row.started_at);
    const rowStart = toUnixSeconds(row.started_at ?? row.ended_at);
    const matchesFrom = fromUnix === null || (rowEnd !== null && rowEnd >= fromUnix);
    const matchesTo = toUnix === null || (rowStart !== null && rowStart <= toUnix);

    return matchesAgent && matchesSource && matchesSearch && matchesFrom && matchesTo;
  };

  const NUMERIC_SORT_KEYS = new Set([
    "estimated_cost_usd",
    "estimated_cost_mxn",
    "actual_cost_usd",
    "message_count",
    "input_tokens",
    "output_tokens",
    "cache_read_tokens",
    "reasoning_tokens",
    "started_at",
    "ended_at",
  ]);

  const handleSort = (key) => {
    setSortConfig((prev) =>
      prev.key === key
        ? { key, direction: prev.direction === "desc" ? "asc" : "desc" }
        : { key, direction: "desc" }
    );
  };

  const sortRows = (rows) => {
    if (!sortConfig.key) return rows;
    const { key, direction } = sortConfig;
    const dir = direction === "asc" ? 1 : -1;
    const isNumeric = NUMERIC_SORT_KEYS.has(key);

    return [...rows].sort((a, b) => {
      if (isNumeric) {
        const isTimestamp = key === "started_at" || key === "ended_at";
        const rawA = key === "estimated_cost_mxn" ? a.estimated_cost_usd : a[key];
        const rawB = key === "estimated_cost_mxn" ? b.estimated_cost_usd : b[key];
        const numA = isTimestamp
          ? (toUnixSeconds(rawA) ?? -Infinity)
          : (rawA === null || rawA === undefined ? -Infinity : Number(rawA));
        const numB = isTimestamp
          ? (toUnixSeconds(rawB) ?? -Infinity)
          : (rawB === null || rawB === undefined ? -Infinity : Number(rawB));
        if (numA === numB) return 0;
        return numA > numB ? dir : -dir;
      }

      const strA = String(a[key] ?? "");
      const strB = String(b[key] ?? "");
      return strA.localeCompare(strB, "es", { numeric: true, sensitivity: "base" }) * dir;
    });
  };

  const renderSortIcon = (key) => {
    if (sortConfig.key !== key) {
      return <i className="bi bi-arrow-down-up ms-1 text-secondary opacity-50"></i>;
    }
    return sortConfig.direction === "desc" ? (
      <i className="bi bi-sort-down ms-1 text-warning"></i>
    ) : (
      <i className="bi bi-sort-up ms-1 text-warning"></i>
    );
  };

  const filtered = sortRows(sessions.filter(matchesFilters));
  const csvRows = sortRows(rawRecords.filter(matchesFilters));

  const totalMessages = filtered.reduce((acc, r) => acc + (Number(r.message_count) || 0), 0);
  const totalInputTokens = filtered.reduce((acc, r) => acc + (Number(r.input_tokens) || 0), 0);
  const totalOutputTokens = filtered.reduce((acc, r) => acc + (Number(r.output_tokens) || 0), 0);
  const totalReasoningTokens = filtered.reduce((acc, r) => acc + (Number(r.reasoning_tokens) || 0), 0);
  const totalTokens = totalInputTokens + totalOutputTokens + totalReasoningTokens;

  const handleDownloadExcel = async () => {
    if (csvRows.length === 0) {
      toast.error("No hay registros para descargar.");
      return;
    }

    try {
      const prepared = csvRows.map((r) => ({
        ...r,
        started_at_formatted: formatUnix(r.started_at),
        ended_at_formatted: r.ended_at ? formatUnix(r.ended_at) : "Activa",
      }));
      const stamp = new Date().toISOString().slice(0, 10);
      await exportSessionsToXlsx(`hermes-sesiones-${stamp}.xlsx`, prepared, mxnRate);
      toast.success(`Excel descargado (${csvRows.length} registros)`);
    } catch (err) {
      console.error("Error exportando Excel:", err);
      toast.error("No se pudo generar el archivo Excel.");
    }
  };

  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <div className="d-flex align-items-center gap-2">
            <i className="bi bi-collection text-info fs-4"></i>
            <h4 className="fw-bold mb-0">Sesiones de Agentes</h4>
            <span className="badge bg-success bg-opacity-25 text-success fw-normal">
              Datos Reales (DB)
            </span>
          </div>
          <p className="text-secondary small mb-0 mt-1">
            Tabla vinculada a la tabla <code>sessions</code> de Hermes.
          </p>
        </div>

        <div className="d-flex flex-wrap gap-2">
          <button
            className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1 shadow-sm"
            onClick={() => fetchSessions()}
            disabled={loading}
          >
            <i className={`bi bi-arrow-clockwise ${loading ? "spinner-border spinner-border-sm" : ""}`}></i>
            Actualizar
          </button>
          <select
            className="form-select form-select-sm"
            value={agentFilter}
            onChange={(e) => handleAgentChange(e.target.value)}
            style={{ minWidth: 195 }}
          >
            <option value="all">Todos los agentes</option>
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <select
            className="form-select form-select-sm"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            style={{ minWidth: 195 }}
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

      {/* Filtro de fechas: Todos, Hoy, Semanal, Mensual, Personalizado */}
      <div className="hot-card p-3 mb-4">
        <DateRangeFilter
          preset={datePreset}
          startDate={startDate}
          endDate={endDate}
          onPresetChange={handlePresetChange}
          onCustomChange={handleCustomDateChange}
        />
      </div>

      {/* KPIs rápidos */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-md-4 col-xl-2">
          <div className="hot-card p-3 h-100">
            <div className="small text-secondary">Sesiones</div>
            <div className="fs-4 fw-bold">{filtered.length}</div>
          </div>
        </div>
        <div className="col-6 col-md-4 col-xl-2">
          <div className="hot-card p-3 h-100">
            <div className="small text-secondary">Mensajes totales</div>
            <div className="fs-4 fw-bold text-info">{totalMessages.toLocaleString("es-MX")}</div>
          </div>
        </div>
        <div className="col-6 col-md-4 col-xl-2">
          <div className="hot-card p-3 h-100">
            <div className="small text-secondary">Tokens entrada</div>
            <div className="fs-4 fw-bold text-primary">{totalInputTokens.toLocaleString("es-MX")}</div>
          </div>
        </div>
        <div className="col-6 col-md-4 col-xl-2">
          <div className="hot-card p-3 h-100">
            <div className="small text-secondary">Tokens salida</div>
            <div className="fs-4 fw-bold text-success">{totalOutputTokens.toLocaleString("es-MX")}</div>
          </div>
        </div>
        <div className="col-6 col-md-4 col-xl-2">
          <div className="hot-card p-3 h-100">
            <div className="small text-secondary">Tokens Reason</div>
            <div className="fs-4 fw-bold text-warning">{totalReasoningTokens.toLocaleString("es-MX")}</div>
          </div>
        </div>
        <div className="col-6 col-md-4 col-xl-2">
          <div className="hot-card p-3 h-100">
            <div className="small text-secondary">Tokens totales</div>
            <div className="fs-4 fw-bold">{totalTokens.toLocaleString("es-MX")}</div>
          </div>
        </div>
      </div>

      {/* Tabla DtoSession Real */}
      <div className="hot-card p-3">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <div className="input-group input-group-sm" style={{ maxWidth: 340 }}>
            <span className="input-group-text">
              <i className="bi bi-search"></i>
            </span>
            <input
              type="text"
              className="form-control"
              placeholder="Buscar session_id, título o modelo..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search ? (
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => setSearch("")}
                title="Limpiar búsqueda"
              >
                <i className="bi bi-x"></i>
              </button>
            ) : null}
          </div>
          <button
            className="btn btn-success btn-sm d-flex align-items-center gap-2 shadow-sm fw-semibold"
            onClick={handleDownloadExcel}
            disabled={loading || csvRows.length === 0}
          >
            <i className="bi bi-file-earmark-excel"></i>
            Descargar Excel ({csvRows.length})
          </button>
        </div>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 small">
            <thead>
              <tr>
                <ResizableTh
                  role="button"
                  className="hot-sticky-col hot-session-col"
                  onClick={() => handleSort("session_id")}
                >
                  session_id {renderSortIcon("session_id")}
                </ResizableTh>
                <ResizableTh role="button" onClick={() => handleSort("agent_id")}>
                  agente {renderSortIcon("agent_id")}
                </ResizableTh>
                <ResizableTh role="button" onClick={() => handleSort("source")}>
                  source {renderSortIcon("source")}
                </ResizableTh>
                <ResizableTh role="button" onClick={() => handleSort("model")}>
                  model {renderSortIcon("model")}
                </ResizableTh>
                <ResizableTh role="button" onClick={() => handleSort("title")}>
                  title {renderSortIcon("title")}
                </ResizableTh>
                <ResizableTh
                  role="button"
                  className="text-end"
                  onClick={() => handleSort("estimated_cost_usd")}
                >
                  estimated_cost_usd {renderSortIcon("estimated_cost_usd")}
                </ResizableTh>
                <ResizableTh
                  role="button"
                  className="text-end"
                  onClick={() => handleSort("estimated_cost_mxn")}
                >
                  estimated_cost_mxn {renderSortIcon("estimated_cost_mxn")}
                  {mxnRate ? (
                    <div className="fw-normal text-secondary" style={{ fontSize: "0.7rem" }}>
                      TC ${mxnRate.toFixed(2)}
                    </div>
                  ) : null}
                </ResizableTh>
                <ResizableTh
                  role="button"
                  className="text-end"
                  onClick={() => handleSort("actual_cost_usd")}
                >
                  actual_cost_usd {renderSortIcon("actual_cost_usd")}
                </ResizableTh>
                <ResizableTh
                  role="button"
                  className="text-end"
                  onClick={() => handleSort("message_count")}
                >
                  message_count {renderSortIcon("message_count")}
                </ResizableTh>
                <ResizableTh
                  role="button"
                  className="text-end"
                  onClick={() => handleSort("input_tokens")}
                >
                  input_tokens {renderSortIcon("input_tokens")}
                </ResizableTh>
                <ResizableTh
                  role="button"
                  className="text-end"
                  onClick={() => handleSort("output_tokens")}
                >
                  output_tokens {renderSortIcon("output_tokens")}
                </ResizableTh>
                <ResizableTh
                  role="button"
                  className="text-end"
                  onClick={() => handleSort("cache_read_tokens")}
                >
                  cache_read / write {renderSortIcon("cache_read_tokens")}
                </ResizableTh>
                <ResizableTh
                  role="button"
                  className="text-end"
                  onClick={() => handleSort("reasoning_tokens")}
                >
                  reasoning_tokens {renderSortIcon("reasoning_tokens")}
                </ResizableTh>
                <ResizableTh role="button" onClick={() => handleSort("user_id")}>
                  user_id {renderSortIcon("user_id")}
                </ResizableTh>
                <ResizableTh role="button" onClick={() => handleSort("parent_session_id")}>
                  parent_session_id {renderSortIcon("parent_session_id")}
                </ResizableTh>
                <ResizableTh role="button" onClick={() => handleSort("started_at")}>
                  started_at {renderSortIcon("started_at")}
                </ResizableTh>
                <ResizableTh role="button" onClick={() => handleSort("ended_at")}>
                  ended_at {renderSortIcon("ended_at")}
                </ResizableTh>
              </tr>
            </thead>
            <tbody>
              {loading && sessions.length === 0 ? (
                <tr>
                  <td colSpan={16} className="text-center text-secondary py-4">
                    Cargando sesiones reales...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={17} className="text-center text-secondary py-4">
                    Sin sesiones registradas en la base de datos o que coincidan con el filtro.
                  </td>
                </tr>
              ) : (
                filtered.map((row) => (
                  <tr key={`${row.agent_id || "default"}-${row.session_id}`}>
                    <td className="fw-semibold text-nowrap hot-sticky-col hot-session-col">
                      <code>{row.session_id}</code>
                    </td>
                    <td className="text-nowrap">
                      <span className="badge bg-info bg-opacity-25 text-info">
                        {row.agent_id || "default"}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${sourceBadge(row.source)}`}>
                        {row.source || "—"}
                      </span>
                    </td>
                    <td className="text-nowrap">{row.model || "—"}</td>
                    <td style={{ minWidth: 200 }}>{row.title || "—"}</td>
                    <td className="text-end text-nowrap">
                      ${(row.estimated_cost_usd ?? 0).toFixed(4)}
                    </td>
                    <td className="text-end text-nowrap text-success fw-semibold">
                      {mxnRate
                        ? `$${((row.estimated_cost_usd ?? 0) * mxnRate).toFixed(4)} MXN`
                        : "—"}
                    </td>
                    <td className="text-end text-nowrap fw-semibold text-warning">
                      {row.actual_cost_usd !== null && row.actual_cost_usd !== undefined
                        ? `$${row.actual_cost_usd.toFixed(4)}`
                        : "Pendiente"}
                    </td>
                    <td className="text-end fw-semibold">{row.message_count ?? 0}</td>
                    <td className="text-end">{(row.input_tokens ?? 0).toLocaleString("es-MX")}</td>
                    <td className="text-end">{(row.output_tokens ?? 0).toLocaleString("es-MX")}</td>
                    <td className="text-end text-nowrap">
                      {row.cache_read_tokens ?? 0} / {row.cache_write_tokens ?? 0}
                    </td>
                    <td className="text-end">{row.reasoning_tokens ?? 0}</td>
                    <td className="text-nowrap">
                      <code>{row.user_id || "—"}</code>
                    </td>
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
