import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import api from "../../services/api";
import { fetchUsdToMxnRate } from "../../services/exchangeRate";
import ResizableTh from "../../componentes/ResizableTh";

// Datos dummy alineados con DtoSessionModelUsage (backend-nestjs-hot-crm/src/agentes-monitoring/dto-hermes-agen/dto-session-model-usage.ts)
const DUMMY_MODEL_USAGE = [
  {
    session_id: "sess-1",
    model: "anthropic/claude-sonnet-4",
    billing_provider: "openrouter",
    billing_base_url: "https://openrouter.ai/api/v1",
    billing_mode: "api",
    task: "chat",
    api_call_count: 6,
    input_tokens: 1840,
    output_tokens: 640,
    cache_read_tokens: 200,
    cache_write_tokens: 0,
    reasoning_tokens: 120,
    estimated_cost_usd: 0.015,
    actual_cost_usd: 0.014,
    cost_status: "settled",
    cost_source: "provider",
    first_seen: 1764630000,
    last_seen: 1764630600,
  },
  {
    session_id: "sess-2",
    model: "google/gemini-2.5-flash",
    billing_provider: "google",
    billing_base_url: "https://generativelanguage.googleapis.com/v1beta",
    billing_mode: "api",
    task: "qualification",
    api_call_count: 4,
    input_tokens: 1120,
    output_tokens: 410,
    cache_read_tokens: 150,
    cache_write_tokens: 60,
    reasoning_tokens: 45,
    estimated_cost_usd: 0.006,
    actual_cost_usd: 0.0058,
    cost_status: "settled",
    cost_source: "provider",
    first_seen: 1764631200,
    last_seen: 1764631850,
  },
  {
    session_id: "sess-3",
    model: "openai/gpt-4.1-mini",
    billing_provider: "openrouter",
    billing_base_url: "https://openrouter.ai/api/v1",
    billing_mode: "api",
    task: "diagnosis",
    api_call_count: 3,
    input_tokens: 790,
    output_tokens: 295,
    cache_read_tokens: 0,
    cache_write_tokens: 90,
    reasoning_tokens: 80,
    estimated_cost_usd: 0.0045,
    actual_cost_usd: null,
    cost_status: "estimated",
    cost_source: "calculated",
    first_seen: 1764633000,
    last_seen: 1764633420,
  },
];

function formatUnix(ts) {
  if (!ts) return "—";
  const d = new Date(Number(ts) * 1000);
  return Number.isNaN(d.getTime()) ? String(ts) : d.toLocaleString("es-MX");
}

export default function AgentesUsoModelos() {
  const [modelUsage, setModelUsage] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [providerFilter, setProviderFilter] = useState("all");
  const [mxnRate, setMxnRate] = useState(null);

  const loadExchangeRate = async () => {
    try {
      const rate = await fetchUsdToMxnRate();
      setMxnRate(rate);
    } catch (err) {
      console.warn("No se pudo obtener tipo de cambio USD->MXN:", err.message);
    }
  };

  const fetchModelUsage = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/hermes-agentes-monitoring/hermes/usage", {
        params: { limit: 200 },
      });
      const registros = Array.isArray(data?.registros) ? data.registros : [];
      const mapped = registros.map((r) => ({
        session_id: r.sessionId,
        model: r.model,
        billing_provider: r.billingProvider,
        billing_base_url: r.billingBaseUrl,
        billing_mode: r.billingMode,
        task: r.task,
        api_call_count: r.apiCallCount ?? 0,
        input_tokens: r.inputTokens ?? 0,
        output_tokens: r.outputTokens ?? 0,
        cache_read_tokens: r.cacheReadTokens ?? 0,
        cache_write_tokens: r.cacheWriteTokens ?? 0,
        reasoning_tokens: r.reasoningTokens ?? 0,
        estimated_cost_usd: r.estimatedCostUsd ?? 0,
        actual_cost_usd: r.actualCostUsd ?? null,
        cost_status: r.costStatus,
        cost_source: r.costSource,
        first_seen: r.firstSeen,
        last_seen: r.lastSeen,
      }));
      setModelUsage(mapped);
      toast.success(`Uso de modelos sincronizado (${mapped.length} registros)`);
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      console.warn("Error cargando uso por modelo real:", msg);
      toast.error(`Error conectando con modelos: ${msg}`);
      setModelUsage([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExchangeRate();
    fetchModelUsage();
  }, []);

  const filtered = modelUsage.filter((row) => {
    const matchesProvider =
      providerFilter === "all" || row.billing_provider === providerFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      String(row.session_id || "").toLowerCase().includes(q) ||
      String(row.model || "").toLowerCase().includes(q) ||
      (row.task || "").toLowerCase().includes(q);
    return matchesProvider && matchesSearch;
  });

  const totalCalls = filtered.reduce((acc, r) => acc + (r.api_call_count || 0), 0);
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
            <i className="bi bi-cpu text-warning fs-4"></i>
            <h4 className="fw-bold mb-0">Uso de Modelos por Sesión</h4>
            <span className="badge bg-success bg-opacity-25 text-success fw-normal">
              Datos Reales (DB)
            </span>
          </div>
          <p className="text-secondary small mb-0 mt-1">
            Tabla vinculada a <code>session_model_usage</code> (proveedor, llamadas API, tokens y facturación).
          </p>
        </div>

        <div className="d-flex flex-wrap gap-2">
          <button
            className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1 shadow-sm"
            onClick={fetchModelUsage}
            disabled={loading}
          >
            <i className={`bi bi-arrow-clockwise ${loading ? "spinner-border spinner-border-sm" : ""}`}></i>
            Actualizar
          </button>
          <input
            type="text"
            className="form-control form-control-sm"
            placeholder="Buscar session_id, modelo o tarea..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ minWidth: 230 }}
          />
          <select
            className="form-select form-select-sm"
            value={providerFilter}
            onChange={(e) => setProviderFilter(e.target.value)}
            style={{ width: 160 }}
          >
            <option value="all">Todos los providers</option>
            <option value="openrouter">openrouter</option>
            <option value="google">google</option>
          </select>
        </div>
      </div>

      {/* KPIs rápidos */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-md-4">
          <div className="hot-card p-3">
            <div className="small text-secondary">Llamadas API totales</div>
            <div className="fs-4 fw-bold text-info">{totalCalls}</div>
          </div>
        </div>
        <div className="col-6 col-md-4">
          <div className="hot-card p-3">
            <div className="small text-secondary">Tokens (In + Out + Reason)</div>
            <div className="fs-4 fw-bold">{totalTokens.toLocaleString("es-MX")}</div>
          </div>
        </div>
        <div className="col-12 col-md-4">
          <div className="hot-card p-3">
            <div className="small text-secondary">Costo total USD</div>
            <div className="fs-4 fw-bold text-warning">${totalCost.toFixed(4)} USD</div>
          </div>
        </div>
      </div>

      {/* Tabla DtoSessionModelUsage Real */}
      <div className="hot-card p-3">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 small">
            <thead>
              <tr>
                <ResizableTh>session_id</ResizableTh>
                <ResizableTh>model</ResizableTh>
                <ResizableTh>billing_provider</ResizableTh>
                <ResizableTh>billing_mode / task</ResizableTh>
                <ResizableTh className="text-end">api_call_count</ResizableTh>
                <ResizableTh className="text-end">input_tokens</ResizableTh>
                <ResizableTh className="text-end">output_tokens</ResizableTh>
                <ResizableTh className="text-end">cache_read / write</ResizableTh>
                <ResizableTh className="text-end">reasoning_tokens</ResizableTh>
                <ResizableTh className="text-end">estimated_cost_usd</ResizableTh>
                <ResizableTh className="text-end">
                  estimated_cost_mxn
                  {mxnRate ? (
                    <div className="fw-normal text-secondary" style={{ fontSize: "0.7rem" }}>
                      TC ${mxnRate.toFixed(2)}
                    </div>
                  ) : null}
                </ResizableTh>
                <ResizableTh className="text-end">actual_cost_usd</ResizableTh>
                <ResizableTh>cost_status / source</ResizableTh>
                <ResizableTh>first_seen / last_seen</ResizableTh>
              </tr>
            </thead>
            <tbody>
              {loading && modelUsage.length === 0 ? (
                <tr>
                  <td colSpan={14} className="text-center text-secondary py-4">
                    Cargando uso de modelos reales...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={14} className="text-center text-secondary py-4">
                    Sin registros de uso de modelos en la base de datos o que coincidan con el filtro.
                  </td>
                </tr>
              ) : (
                filtered.map((row, idx) => (
                  <tr key={`${row.session_id}-${row.model}-${idx}`}>
                    <td className="fw-semibold text-nowrap">
                      <code>{row.session_id}</code>
                    </td>
                    <td className="text-nowrap fw-semibold">{row.model}</td>
                    <td>
                      <span className="badge bg-info bg-opacity-25 text-info">
                        {row.billing_provider || "—"}
                      </span>
                    </td>
                    <td className="text-nowrap">
                      <code>{row.billing_mode || "—"}</code> · {row.task || "—"}
                    </td>
                    <td className="text-end fw-semibold">{row.api_call_count ?? 1}</td>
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
                    <td className="text-nowrap">
                      <span
                        className={`badge me-1 ${row.cost_status === "settled"
                            ? "bg-success bg-opacity-25 text-success"
                            : "bg-warning bg-opacity-25 text-warning"
                          }`}
                      >
                        {row.cost_status || "—"}
                      </span>
                      <span className="text-secondary">{row.cost_source || "—"}</span>
                    </td>
                    <td className="text-nowrap">
                      <div>{formatUnix(row.first_seen)}</div>
                      <div className="text-secondary">{formatUnix(row.last_seen)}</div>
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
