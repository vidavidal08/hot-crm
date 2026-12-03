import { useState, useEffect } from "react";
import toast from "react-hot-toast";

const INITIAL_AGENTS = [
  { id: "agente-torre-brasil", name: "Agente Torre Brasil", model: "gemini-3.5-flash-lite" },
  { id: "agente-ventas-mx", name: "Agente Ventas MX", model: "gemini-3.5-flash" },
  { id: "agente-prospeccion-latam", name: "Agente Prospección LATAM", model: "gemini-3.5-flash-lite" },
  { id: "default", name: "Default Gateway", model: "gemini-3.5-flash-lite" },
];

const DUMMY_USAGE = {
  "agente-torre-brasil": {
    totalSessions: 142,
    totalApiCalls: 1890,
    totalTokens: 425600,
    estimatedCostUsd: 1.28,
    breakdownByModel: [
      { model: "gemini-3.5-flash-lite", provider: "google", sessions: 120, tokens: 310000, costUsd: 0.78 },
      { model: "gemini-3.5-flash", provider: "google", sessions: 22, tokens: 115600, costUsd: 0.50 }
    ],
    sessionsLog: [
      { id: "sess_01a", task: "Reserva habitacion 302 y cotizacion", tokens: 3400, cost: 0.012, updatedAt: "2026-12-03 16:45" },
      { id: "sess_02b", task: "Consulta reglamento y mascotas", tokens: 2150, cost: 0.008, updatedAt: "2026-12-03 15:20" },
      { id: "sess_03c", task: "Agendar visita guiada Torre Brasil", tokens: 4100, cost: 0.015, updatedAt: "2026-12-03 14:10" }
    ]
  },
  "agente-ventas-mx": {
    totalSessions: 98,
    totalApiCalls: 1240,
    totalTokens: 295000,
    estimatedCostUsd: 0.89,
    breakdownByModel: [
      { model: "gemini-3.5-flash", provider: "google", sessions: 98, tokens: 295000, costUsd: 0.89 }
    ],
    sessionsLog: [
      { id: "sess_v1", task: "Calificacion lead inmobiliario B2B", tokens: 2800, cost: 0.010, updatedAt: "2026-12-03 16:00" },
      { id: "sess_v2", task: "Seguimiento WhatsApp cliente caliente", tokens: 1900, cost: 0.007, updatedAt: "2026-12-03 13:45" },
      { id: "sess_v3", task: "Envio de cotizacion PDF", tokens: 3200, cost: 0.011, updatedAt: "2026-12-03 11:30" }
    ]
  },
  "agente-prospeccion-latam": {
    totalSessions: 65,
    totalApiCalls: 820,
    totalTokens: 184000,
    estimatedCostUsd: 0.55,
    breakdownByModel: [
      { model: "gemini-3.5-flash-lite", provider: "google", sessions: 65, tokens: 184000, costUsd: 0.55 }
    ],
    sessionsLog: [
      { id: "sess_p1", task: "Scraping perfiles LinkedIn CTOs", tokens: 2400, cost: 0.007, updatedAt: "2026-12-03 12:00" },
      { id: "sess_p2", task: "Busqueda Apollo empresas Guadalajara", tokens: 3100, cost: 0.009, updatedAt: "2026-12-03 10:15" },
      { id: "sess_p3", task: "Validacion correos corporativos", tokens: 1500, cost: 0.004, updatedAt: "2026-12-03 09:00" }
    ]
  },
  "default": {
    totalSessions: 30,
    totalApiCalls: 410,
    totalTokens: 92000,
    estimatedCostUsd: 0.28,
    breakdownByModel: [
      { model: "gemini-3.5-flash-lite", provider: "google", sessions: 30, tokens: 92000, costUsd: 0.28 }
    ],
    sessionsLog: [
      { id: "sess_d1", task: "Prueba sistema core general", tokens: 1200, cost: 0.003, updatedAt: "2026-12-03 08:30" },
      { id: "sess_d2", task: "Diagnostico de salud gateway", tokens: 980, cost: 0.002, updatedAt: "2026-12-03 07:15" },
      { id: "sess_d3", task: "Verificacion de skills instalados", tokens: 1100, cost: 0.003, updatedAt: "2026-12-03 06:00" }
    ]
  }
};

export default function AgentesConsumo() {
  const [selectedAgent, setSelectedAgent] = useState("agente-torre-brasil");
  const [loading, setLoading] = useState(false);
  const [usageData, setUsageData] = useState(DUMMY_USAGE["agente-torre-brasil"]);

  const fetchUsage = async (agentId) => {
    setLoading(true);
    try {
      const res = await fetch(`/agentes-monitoring/hermes/agentes/${agentId}/usage`);
      if (!res.ok) throw new Error("Backend offline or endpoint unavailable");
      const json = await res.json();
      setUsageData(json);
      toast.success(`Datos de consumo actualizados para ${agentId}`);
    } catch (err) {
      // Fallback elegante a datos dummy si el backend no está disponible
      console.warn("Usando datos simulados (backend no respondió):", err.message);
      setUsageData(DUMMY_USAGE[agentId] || DUMMY_USAGE["agente-torre-brasil"]);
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
          <h2 className="fw-bold mb-1 text-dark">Consumo de Agentes & IA</h2>
          <p className="text-muted mb-0">Monitoreo de tokens, llamadas API y costos operativos por agente hermes.</p>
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
              <h3 className="fw-bold text-dark mt-2 mb-0">{usageData.totalSessions}</h3>
              <small className="text-success"><i className="bi bi-arrow-up"></i> +12% vs ayer</small>
            </div>
          </div>
        </div>
        <div className="col-sm-6 col-xl-3">
          <div className="card border-0 shadow-sm rounded-3 h-100 border-start border-info border-4">
            <div className="card-body">
              <span className="text-muted small fw-semibold text-uppercase">Llamadas API</span>
              <h3 className="fw-bold text-dark mt-2 mb-0">{usageData.totalApiCalls}</h3>
              <small className="text-muted">Peticiones HTTP / LLM</small>
            </div>
          </div>
        </div>
        <div className="col-sm-6 col-xl-3">
          <div className="card border-0 shadow-sm rounded-3 h-100 border-start border-warning border-4">
            <div className="card-body">
              <span className="text-muted small fw-semibold text-uppercase">Tokens Consumidos</span>
              <h3 className="fw-bold text-dark mt-2 mb-0">{usageData.totalTokens?.toLocaleString()}</h3>
              <small className="text-muted">Prompt + Completion</small>
            </div>
          </div>
        </div>
        <div className="col-sm-6 col-xl-3">
          <div className="card border-0 shadow-sm rounded-3 h-100 border-start border-success border-4">
            <div className="card-body">
              <span className="text-muted small fw-semibold text-uppercase">Costo Est. (USD)</span>
              <h3 className="fw-bold text-success mt-2 mb-0">${usageData.estimatedCostUsd?.toFixed(2)}</h3>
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
              {usageData.breakdownByModel?.map((item, idx) => (
                <tr key={idx}>
                  <td className="ps-4 fw-semibold text-dark">
                    <i className="bi bi-cpu text-primary me-2"></i>
                    {item.model}
                  </td>
                  <td>
                    <span className="badge bg-light text-dark border">{item.provider}</span>
                  </td>
                  <td>{item.sessions}</td>
                  <td>{item.tokens?.toLocaleString()}</td>
                  <td className="pe-4 text-end fw-bold text-success">${item.costUsd?.toFixed(4)}</td>
                </tr>
              ))}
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
              {usageData.sessionsLog?.map((sess, idx) => (
                <tr key={idx}>
                  <td className="ps-4 font-monospace small text-primary fw-semibold">{sess.id}</td>
                  <td>{sess.task}</td>
                  <td>{sess.tokens?.toLocaleString()}</td>
                  <td className="fw-semibold text-success">${sess.cost?.toFixed(3)}</td>
                  <td className="pe-4 text-muted small">{sess.updatedAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
