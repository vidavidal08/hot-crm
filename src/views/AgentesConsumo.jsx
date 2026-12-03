import api from "../services/api";
import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import api from "../services/api";

const INITIAL_AGENTS = [
  { id: "default", name: "Default Gateway (Hermes)", model: "state.db" },
  { id: "agente-torre-brasil", name: "Agente Torre Brasil", model: "gemini-3.5-flash-lite" },
  { id: "agente-ventas-mx", name: "Agente Ventas MX", model: "gemini-3.5-flash" },
  { id: "agente-prospeccion-latam", name: "Agente Prospección LATAM", model: "gemini-3.5-flash-lite" },
];

export default function AgentesConsumo() {
  const [selectedAgent, setSelectedAgent] = useState("default");
  const [loading, setLoading] = useState(false);
  const [usageData, setUsageData] = useState({
    totalSessions: 0,
    totalApiCalls: 0,
    totalTokens: 0,
    estimatedCostUsd: 0,
    breakdownByModel: [],
    sessionsLog: [],
  });

  const fetchUsage = async (agentId) => {
    setLoading(true);
    try {
<<<<<<< HEAD
      const { data } = await api.get(`/agentes-monitoring/hermes/agentes/${agentId}/usage`, {
        params: { limit: 100 },
      });

      const totales = data?.totales || {};
      const porModelo = Array.isArray(data?.porModelo) ? data.porModelo : [];
      const registros = Array.isArray(data?.registros) ? data.registros : [];

      setUsageData({
        totalSessions: totales.sesiones ?? data?.totalSessions ?? 0,
        totalApiCalls: totales.apiCallCount ?? data?.totalApiCalls ?? 0,
        totalTokens: totales.totalTokens ?? data?.totalTokens ?? 0,
        estimatedCostUsd:
          totales.effectiveCostUsd ??
          totales.actualCostUsd ??
          totales.estimatedCostUsd ??
          data?.estimatedCostUsd ??
          0,
        breakdownByModel:
          porModelo.length > 0
            ? porModelo.map((m) => ({
                model: m.model,
                provider: m.billingProvider || m.billingMode || "N/A",
                sessions: m.sesiones ?? 0,
                tokens: m.totalTokens ?? 0,
                costUsd: m.effectiveCostUsd ?? m.actualCostUsd ?? m.estimatedCostUsd ?? 0,
              }))
            : data?.breakdownByModel || [],
        sessionsLog:
          registros.length > 0
            ? registros.map((r) => ({
                id: r.sessionId,
                task: r.sessionMeta?.title || r.task || r.model || "Sesión Hermes",
                tokens:
                  (r.inputTokens || 0) +
                  (r.outputTokens || 0) +
                  (r.cacheReadTokens || 0) +
                  (r.cacheWriteTokens || 0) +
                  (r.reasoningTokens || 0),
                cost: r.actualCostUsd ?? r.estimatedCostUsd ?? 0,
                updatedAt: r.lastSeen
                  ? new Date(Number(r.lastSeen) * 1000).toLocaleString("es-MX")
                  : "—",
              }))
            : data?.sessionsLog || [],
      });
=======
      const res = await api.get(`/agentes-monitoring/hermes/agentes/${agentId}/usage`);
      if (!res.ok) throw new Error("No se pudo conectar al endpoint de consumo");
      const json = await res.json();
      setUsageData(json);
>>>>>>> 652b47280f82cb9c29e0650be2ae69d92b22fb17
      toast.success(`Consumo real sincronizado para ${agentId}`);
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      console.warn("Error cargando consumo real:", msg);
      toast.error(`Error conectando con el backend: ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsage(selectedAgent);
  }, [selectedAgent]);

  return (
    <div className="container-fluid py-4 px-4">
      {/* Encabezado */}
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
        <div>
          <div className="d-flex align-items-center gap-2">
            <h2 className="fw-bold mb-1 text-dark">Consumo de Agentes & IA</h2>
            <span className="badge bg-success bg-opacity-25 text-success">Datos Reales (DB)</span>
          </div>
          <p className="text-muted mb-0">Monitoreo directo desde base de datos de tokens, llamadas API y costos operativos por agente hermes.</p>
        </div>
        <div className="d-flex align-items-center gap-2">
          <select
            className="form-select shadow-sm"
            value={selectedAgent}
            onChange={(e) => setSelectedAgent(e.target.value)}
            style={{ minWidth: "260px" }}
          >
            {INITIAL_AGENTS.map((ag) => (
              <option key={ag.id} value={ag.id}>
                {ag.name} ({ag.model})
              </option>
            ))}
          </select>
          <button
            className="btn btn-outline-primary d-flex align-items-center gap-1 shadow-sm"
            onClick={() => fetchUsage(selectedAgent)}
            disabled={loading}
          >
            <i className={`bi bi-arrow-clockwise ${loading ? "spinner-border spinner-border-sm" : ""}`}></i>
            <span>Actualizar</span>
          </button>
        </div>
      </div>

      {/* Tarjetas KPI de Resumen */}
      <div className="row g-3 mb-4">
        <div className="col-sm-6 col-xl-3">
          <div className="card border-0 shadow-sm rounded-3 h-100 border-start border-primary border-4">
            <div className="card-body">
              <span className="text-muted small fw-semibold text-uppercase">Sesiones Totales</span>
              <h3 className="fw-bold text-dark mt-2 mb-0">{usageData.totalSessions ?? 0}</h3>
              <small className="text-success"><i className="bi bi-database"></i> Base de datos</small>
            </div>
          </div>
        </div>
        <div className="col-sm-6 col-xl-3">
          <div className="card border-0 shadow-sm rounded-3 h-100 border-start border-info border-4">
            <div className="card-body">
              <span className="text-muted small fw-semibold text-uppercase">Llamadas API</span>
              <h3 className="fw-bold text-dark mt-2 mb-0">{usageData.totalApiCalls ?? 0}</h3>
              <small className="text-muted">Peticiones HTTP / LLM</small>
            </div>
          </div>
        </div>
        <div className="col-sm-6 col-xl-3">
          <div className="card border-0 shadow-sm rounded-3 h-100 border-start border-warning border-4">
            <div className="card-body">
              <span className="text-muted small fw-semibold text-uppercase">Tokens Consumidos</span>
              <h3 className="fw-bold text-dark mt-2 mb-0">{(usageData.totalTokens ?? 0).toLocaleString()}</h3>
              <small className="text-muted">Prompt + Completion</small>
            </div>
          </div>
        </div>
        <div className="col-sm-6 col-xl-3">
          <div className="card border-0 shadow-sm rounded-3 h-100 border-start border-success border-4">
            <div className="card-body">
              <span className="text-muted small fw-semibold text-uppercase">Costo Est. (USD)</span>
              <h3 className="fw-bold text-success mt-2 mb-0">${Number(usageData.estimatedCostUsd ?? 0).toFixed(4)}</h3>
              <small className="text-muted">Tarifa API optimizada</small>
            </div>
          </div>
        </div>
      </div>

      {/* Tabla 1: Desglose por Modelo */}
      <div className="card border-0 shadow-sm rounded-3 mb-4">
        <div className="card-header bg-white py-3 border-0">
          <h5 className="fw-bold mb-0 text-dark">Desglose de Consumo por Modelo de IA</h5>
        </div>
        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <thead className="table-light text-uppercase fs-7">
              <tr>
                <th className="ps-4">Modelo</th>
                <th>Proveedor</th>
                <th>Sesiones</th>
                <th>Tokens Totales</th>
                <th className="pe-4 text-end">Costo (USD)</th>
              </tr>
            </thead>
            <tbody>
              {(!usageData.breakdownByModel || usageData.breakdownByModel.length === 0) ? (
                <tr>
                  <td colSpan={5} className="text-center text-muted py-3">Sin registros de modelos.</td>
                </tr>
              ) : (
                usageData.breakdownByModel.map((item, idx) => (
                  <tr key={idx}>
                    <td className="ps-4 fw-semibold text-dark">
                      <i className="bi bi-cpu text-primary me-2"></i>
                      {item.model}
                    </td>
                    <td>
                      <span className="badge bg-light text-dark border">{item.provider}</span>
                    </td>
                    <td>{item.sessions}</td>
                    <td>{(item.tokens || 0).toLocaleString()}</td>
                    <td className="pe-4 text-end fw-bold text-success">${Number(item.costUsd || 0).toFixed(4)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Tabla 2: Registro de Sesiones Filtradas */}
      <div className="card border-0 shadow-sm rounded-3">
        <div className="card-header bg-white py-3 border-0">
          <h5 className="fw-bold mb-0 text-dark">Registros de Sesiones Recientes ({selectedAgent})</h5>
        </div>
        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <thead className="table-light text-uppercase fs-7">
              <tr>
                <th className="ps-4">ID Sesión</th>
                <th>Tarea / Contexto</th>
                <th>Tokens</th>
                <th>Costo</th>
                <th className="pe-4">Última Actividad</th>
              </tr>
            </thead>
            <tbody>
              {(!usageData.sessionsLog || usageData.sessionsLog.length === 0) ? (
                <tr>
                  <td colSpan={5} className="text-center text-muted py-3">Sin sesiones recientes.</td>
                </tr>
              ) : (
                usageData.sessionsLog.map((sess, idx) => (
                  <tr key={idx}>
                    <td className="ps-4 font-monospace small text-primary fw-semibold">{sess.id}</td>
                    <td>{sess.task}</td>
                    <td>{(sess.tokens || 0).toLocaleString()}</td>
                    <td className="fw-semibold text-success">${Number(sess.cost || 0).toFixed(3)}</td>
                    <td className="pe-4 text-muted small">{sess.updatedAt}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
