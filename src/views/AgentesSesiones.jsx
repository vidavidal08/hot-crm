import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import api from "../services/api";
import { fetchUsdToMxnRate } from "../services/exchangeRate";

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
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [mxnRate, setMxnRate] = useState(null);

  const loadExchangeRate = async () => {
    try {
      const rate = await fetchUsdToMxnRate();
      setMxnRate(rate);
    } catch (err) {
      console.warn("No se pudo obtener tipo de cambio USD->MXN:", err.message);
    }
  };

  const fetchSessions = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/hermes-agentes-monitoring/hermes/sessions", {
        params: { limit: 200 },
      });
      const rawList = Array.isArray(data) ? data : data?.sessions;
      if (Array.isArray(rawList)) {
        setSessions(rawList);
        toast.success(`Sesiones reales sincronizadas (${rawList.length})`);
        return;
      }

      const registros = Array.isArray(data?.registros) ? data.registros : [];
      const bySession = new Map();
      for (const r of registros) {
        const meta = r.sessionMeta || {};
        const sid = r.sessionId || meta.sessionId;
        if (!sid) continue;

        if (!bySession.has(sid)) {
          bySession.set(sid, {
            session_id: sid,
            source: meta.source ?? null,
            title: meta.title ?? r.task ?? null,
            user_id: meta.userId ?? null,
            model: meta.model ?? r.model ?? null,
            parent_session_id: meta.parentSessionId ?? null,
            started_at: meta.startedAt ?? r.firstSeen ?? null,
            ended_at: meta.endedAt ?? r.lastSeen ?? null,
            message_count: meta.messageCount ?? r.apiCallCount ?? 0,
            input_tokens: meta.inputTokens ?? r.inputTokens ?? 0,
            output_tokens: meta.outputTokens ?? r.outputTokens ?? 0,
            cache_read_tokens: meta.cacheReadTokens ?? r.cacheReadTokens ?? 0,
            cache_write_tokens: meta.cacheWriteTokens ?? r.cacheWriteTokens ?? 0,
            reasoning_tokens: meta.reasoningTokens ?? r.reasoningTokens ?? 0,
            estimated_cost_usd: meta.estimatedCostUsd ?? r.estimatedCostUsd ?? 0,
            actual_cost_usd: meta.actualCostUsd ?? r.actualCostUsd ?? null,
          });
        }
      }

      const list = Array.from(bySession.values());
      setSessions(list);
      toast.success(`Sesiones reales sincronizadas (${list.length})`);
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      console.warn("Error cargando sesiones reales:", msg);
      toast.error(`Error conectando con sesiones: ${msg}`);
      setSessions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExchangeRate();
    fetchSessions();
  }, []);

  const filtered = sessions.filter((row) => {
    const matchesSource = sourceFilter === "all" || row.source === sourceFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      String(row.session_id || "").toLowerCase().includes(q) ||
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
            onClick={fetchSessions}
            disabled={loading}
          >
            <i className={`bi bi-arrow-clockwise ${loading ? "spinner-border spinner-border-sm" : ""}`}></i>
            Actualizar
          </button>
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

      {/* Tabla DtoSession Real */}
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
                <th className="text-end">
                  estimated_cost_mxn
                  {mxnRate ? (
                    <div className="fw-normal text-secondary" style={{ fontSize: "0.7rem" }}>
                      TC ${mxnRate.toFixed(2)}
                    </div>
                  ) : null}
                </th>
                <th className="text-end">actual_cost_usd</th>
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
                  <td colSpan={16} className="text-center text-secondary py-4">
                    Sin sesiones registradas en la base de datos o que coincidan con el filtro.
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
