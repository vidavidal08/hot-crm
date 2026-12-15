import { useState } from "react";
import { Link } from "react-router-dom";

const PERIOD_DATA = {
  today: {
    label: "Hoy",
    costUsd: 1.84,
    budgetUsd: 50,
    projectedUsd: 46.2,
    costDelta: "+8.2% vs ayer",
    inputTokens: 1420500,
    outputTokens: 318400,
    cachedTokens: 410000,
    activeGateways: 3,
    totalGateways: 4,
    executions: 612,
    successRate: 98.9,
    avgLatencySec: 1.3,
    errorsCount: 7,
    dailySeries: [
      { day: "00h", inK: 110, outK: 24, cost: 0.14 },
      { day: "04h", inK: 65, outK: 15, cost: 0.09 },
      { day: "08h", inK: 240, outK: 52, cost: 0.31 },
      { day: "12h", inK: 390, outK: 88, cost: 0.51 },
      { day: "16h", inK: 345, outK: 79, cost: 0.45 },
      { day: "20h", inK: 270, outK: 60, cost: 0.34 },
    ],
    models: [
      { name: "gemini-3.5-flash-lite", share: 68, cost: 0.92, color: "bg-info" },
      { name: "gemini-3.5-flash", share: 24, cost: 0.61, color: "bg-primary" },
      { name: "gemini-3.5-pro", share: 8, cost: 0.31, color: "bg-warning" },
    ],
    agents: [
      {
        name: "agente-torre-brasil",
        status: "running",
        model: "gemini-3.5-flash-lite",
        executions: 294,
        inTokens: 690200,
        outTokens: 154100,
        latency: "1.2s",
        successRate: 99.3,
        leads: 38,
        cost: 0.89,
      },
      {
        name: "agente-ventas-mx",
        status: "running",
        model: "gemini-3.5-flash",
        executions: 198,
        inTokens: 480100,
        outTokens: 112300,
        latency: "1.6s",
        successRate: 98.5,
        leads: 29,
        cost: 0.68,
      },
      {
        name: "default",
        status: "running",
        model: "gemini-3.5-flash-lite",
        executions: 120,
        inTokens: 250200,
        outTokens: 52000,
        latency: "1.1s",
        successRate: 99.1,
        leads: 11,
        cost: 0.27,
      },
      {
        name: "agente-prospeccion-latam",
        status: "stopped",
        model: "gemini-3.5-flash-lite",
        executions: 0,
        inTokens: 0,
        outTokens: 0,
        latency: "-",
        successRate: 0,
        leads: 0,
        cost: 0,
      },
    ],
  },
  "7d": {
    label: "Últimos 7 días",
    costUsd: 12.65,
    budgetUsd: 50,
    projectedUsd: 49.4,
    costDelta: "-4.1% vs semana previa",
    inputTokens: 9840000,
    outputTokens: 2190000,
    cachedTokens: 2850000,
    activeGateways: 3,
    totalGateways: 4,
    executions: 4280,
    successRate: 98.6,
    avgLatencySec: 1.4,
    errorsCount: 59,
    dailySeries: [
      { day: "Lun", inK: 1250, outK: 280, cost: 1.62 },
      { day: "Mar", inK: 1480, outK: 340, cost: 1.94 },
      { day: "Mié", inK: 1620, outK: 390, cost: 2.15 },
      { day: "Jue", inK: 1390, outK: 310, cost: 1.79 },
      { day: "Vie", inK: 1710, outK: 380, cost: 2.21 },
      { day: "Sáb", inK: 1290, outK: 260, cost: 1.58 },
      { day: "Dom", inK: 1100, outK: 230, cost: 1.36 },
    ],
    models: [
      { name: "gemini-3.5-flash-lite", share: 64, cost: 6.12, color: "bg-info" },
      { name: "gemini-3.5-flash", share: 27, cost: 4.38, color: "bg-primary" },
      { name: "gemini-3.5-pro", share: 9, cost: 2.15, color: "bg-warning" },
    ],
    agents: [
      {
        name: "agente-torre-brasil",
        status: "running",
        model: "gemini-3.5-flash-lite",
        executions: 1940,
        inTokens: 4520000,
        outTokens: 980000,
        latency: "1.3s",
        successRate: 99.1,
        leads: 241,
        cost: 5.42,
      },
      {
        name: "agente-ventas-mx",
        status: "running",
        model: "gemini-3.5-flash",
        executions: 1310,
        inTokens: 3290000,
        outTokens: 760000,
        latency: "1.7s",
        successRate: 98.2,
        leads: 184,
        cost: 4.65,
      },
      {
        name: "default",
        status: "running",
        model: "gemini-3.5-flash-lite",
        executions: 740,
        inTokens: 1410000,
        outTokens: 310000,
        latency: "1.1s",
        successRate: 99.0,
        leads: 62,
        cost: 1.72,
      },
      {
        name: "agente-prospeccion-latam",
        status: "stopped",
        model: "gemini-3.5-flash-lite",
        executions: 290,
        inTokens: 620000,
        outTokens: 140000,
        latency: "1.5s",
        successRate: 95.8,
        leads: 27,
        cost: 0.86,
      },
    ],
  },
  "30d": {
    label: "Últimos 30 días",
    costUsd: 41.8,
    budgetUsd: 50,
    projectedUsd: 44.5,
    costDelta: "+12.4% vs mes previo",
    inputTokens: 34200000,
    outputTokens: 7650000,
    cachedTokens: 9400000,
    activeGateways: 3,
    totalGateways: 4,
    executions: 15890,
    successRate: 98.4,
    avgLatencySec: 1.4,
    errorsCount: 254,
    dailySeries: [
      { day: "Sem 1", inK: 7600, outK: 1700, cost: 9.2 },
      { day: "Sem 2", inK: 8900, outK: 1980, cost: 10.9 },
      { day: "Sem 3", inK: 9400, outK: 2150, cost: 11.7 },
      { day: "Sem 4", inK: 8300, outK: 1820, cost: 10.0 },
    ],
    models: [
      { name: "gemini-3.5-flash-lite", share: 62, cost: 19.8, color: "bg-info" },
      { name: "gemini-3.5-flash", share: 28, cost: 14.5, color: "bg-primary" },
      { name: "gemini-3.5-pro", share: 10, cost: 7.5, color: "bg-warning" },
    ],
    agents: [
      {
        name: "agente-torre-brasil",
        status: "running",
        model: "gemini-3.5-flash-lite",
        executions: 7120,
        inTokens: 15800000,
        outTokens: 3420000,
        latency: "1.3s",
        successRate: 99.0,
        leads: 890,
        cost: 18.1,
      },
      {
        name: "agente-ventas-mx",
        status: "running",
        model: "gemini-3.5-flash",
        executions: 4980,
        inTokens: 11200000,
        outTokens: 2650000,
        latency: "1.7s",
        successRate: 98.1,
        leads: 675,
        cost: 15.2,
      },
      {
        name: "default",
        status: "running",
        model: "gemini-3.5-flash-lite",
        executions: 2610,
        inTokens: 4950000,
        outTokens: 1090000,
        latency: "1.1s",
        successRate: 98.9,
        leads: 210,
        cost: 5.7,
      },
      {
        name: "agente-prospeccion-latam",
        status: "stopped",
        model: "gemini-3.5-flash-lite",
        executions: 1180,
        inTokens: 2250000,
        outTokens: 490000,
        latency: "1.5s",
        successRate: 95.4,
        leads: 98,
        cost: 2.8,
      },
    ],
  },
};

function formatCompact(num) {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(2)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return String(num);
}

export default function AgentesDashboard() {
  const [period, setPeriod] = useState("7d");
  const data = PERIOD_DATA[period];
  const budgetPct = Math.min(
    100,
    Math.round((data.costUsd / data.budgetUsd) * 100)
  );
  const maxBarTokens = Math.max(
    ...data.dailySeries.map((item) => item.inK + item.outK),
    1
  );

  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      {/* Cabecera */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <div className="d-flex align-items-center gap-2">
            <i className="bi bi-speedometer2 text-warning fs-4"></i>
            <h4 className="fw-bold mb-0">Dashboard General — Agentes</h4>
            <span className="badge bg-secondary bg-opacity-25 text-secondary fw-normal">
              Dummy
            </span>
          </div>
          <p className="text-secondary small mb-0 mt-1">
            Monitoreo de consumo de tokens, costos, salud de gateways y desempeño por perfil.
          </p>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2">
          <div className="btn-group btn-group-sm" role="group">
            {[
              { id: "today", label: "Hoy" },
              { id: "7d", label: "7 días" },
              { id: "30d", label: "30 días" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`btn ${
                  period === opt.id ? "btn-primary" : "btn-outline-secondary"
                }`}
                onClick={() => setPeriod(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <Link
            to="/crm/agentes-monitoring/consulta"
            className="btn btn-sm btn-outline-info"
          >
            <i className="bi bi-robot me-1"></i>
            Ver perfiles
          </Link>
        </div>
      </div>

      {/* 4 KPIs Principales */}
      <div className="row g-3 mb-4">
        {/* Gasto */}
        <div className="col-12 col-sm-6 col-xl-3">
          <div className="hot-card p-3 h-100">
            <div className="d-flex align-items-center justify-content-between mb-2">
              <span className="small text-secondary">Gasto ({data.label})</span>
              <i className="bi bi-currency-dollar text-warning fs-5"></i>
            </div>
            <div className="fs-3 fw-bold mb-1">
              ${data.costUsd.toFixed(2)}{" "}
              <span className="fs-6 fw-normal text-secondary">USD</span>
            </div>
            <div className="small text-secondary mb-2">{data.costDelta}</div>
            <div className="progress" style={{ height: 6 }}>
              <div
                className={`progress-bar ${
                  budgetPct > 80 ? "bg-danger" : "bg-warning"
                }`}
                style={{ width: `${budgetPct}%` }}
              />
            </div>
            <div className="d-flex justify-content-between small text-secondary mt-1">
              <span>Presupuesto: ${data.budgetUsd}</span>
              <span>Proy. mes: ${data.projectedUsd}</span>
            </div>
          </div>
        </div>

        {/* Tokens */}
        <div className="col-12 col-sm-6 col-xl-3">
          <div className="hot-card p-3 h-100">
            <div className="d-flex align-items-center justify-content-between mb-2">
              <span className="small text-secondary">Tokens consumidos</span>
              <i className="bi bi-cpu text-info fs-5"></i>
            </div>
            <div className="fs-3 fw-bold mb-2">
              {formatCompact(data.inputTokens + data.outputTokens)}
            </div>
            <div className="d-flex flex-column gap-1 small">
              <div className="d-flex justify-content-between">
                <span className="text-secondary">Entrada (Input):</span>
                <span className="fw-semibold text-info">
                  {formatCompact(data.inputTokens)}
                </span>
              </div>
              <div className="d-flex justify-content-between">
                <span className="text-secondary">Salida (Output):</span>
                <span className="fw-semibold text-primary">
                  {formatCompact(data.outputTokens)}
                </span>
              </div>
              <div className="d-flex justify-content-between">
                <span className="text-secondary">Cached:</span>
                <span className="fw-semibold text-success">
                  {formatCompact(data.cachedTokens)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Gateways y Ejecuciones */}
        <div className="col-12 col-sm-6 col-xl-3">
          <div className="hot-card p-3 h-100">
            <div className="d-flex align-items-center justify-content-between mb-2">
              <span className="small text-secondary">Gateways activos</span>
              <i className="bi bi-hdd-network text-success fs-5"></i>
            </div>
            <div className="fs-3 fw-bold mb-2">
              {data.activeGateways}{" "}
              <span className="fs-6 fw-normal text-secondary">
                / {data.totalGateways} running
              </span>
            </div>
            <div className="d-flex flex-column gap-1 small">
              <div className="d-flex justify-content-between">
                <span className="text-secondary">Ejecuciones:</span>
                <span className="fw-semibold">
                  {data.executions.toLocaleString()}
                </span>
              </div>
              <div className="d-flex justify-content-between">
                <span className="text-secondary">Costo promedio / ejec.:</span>
                <span className="fw-semibold">
                  ${(data.costUsd / data.executions).toFixed(4)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Salud y Latencia */}
        <div className="col-12 col-sm-6 col-xl-3">
          <div className="hot-card p-3 h-100">
            <div className="d-flex align-items-center justify-content-between mb-2">
              <span className="small text-secondary">Salud &amp; Latencia</span>
              <i className="bi bi-activity text-success fs-5"></i>
            </div>
            <div className="fs-3 fw-bold mb-2 text-success">
              {data.successRate}%
            </div>
            <div className="d-flex flex-column gap-1 small">
              <div className="d-flex justify-content-between">
                <span className="text-secondary">Latencia promedio:</span>
                <span className="fw-semibold">{data.avgLatencySec}s</span>
              </div>
              <div className="d-flex justify-content-between">
                <span className="text-secondary">Errores / timeouts:</span>
                <span className="fw-semibold text-danger">
                  {data.errorsCount}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Gráficas: Tendencia diaria + Distribución por modelo */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-lg-8">
          <div className="hot-card p-3 p-lg-4 h-100">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
              <h6 className="fw-bold mb-0">
                <i className="bi bi-bar-chart-line text-info me-2"></i>
                Tendencia de Tokens y Costo
              </h6>
              <div className="d-flex align-items-center gap-3 small text-secondary">
                <span>
                  <span
                    className="d-inline-block rounded-1 me-1 bg-info"
                    style={{ width: 10, height: 10 }}
                  />
                  Input
                </span>
                <span>
                  <span
                    className="d-inline-block rounded-1 me-1 bg-primary"
                    style={{ width: 10, height: 10 }}
                  />
                  Output
                </span>
              </div>
            </div>

            <div
              className="d-flex align-items-end justify-content-between gap-2 pt-3"
              style={{ height: 210 }}
            >
              {data.dailySeries.map((item) => {
                const inHeight = Math.max(
                  8,
                  Math.round((item.inK / maxBarTokens) * 145)
                );
                const outHeight = Math.max(
                  4,
                  Math.round((item.outK / maxBarTokens) * 145)
                );
                return (
                  <div
                    key={item.day}
                    className="flex-grow-1 d-flex flex-column align-items-center gap-1"
                    title={`${item.day}: ${item.inK}K in / ${item.outK}K out · $${item.cost.toFixed(2)} USD`}
                  >
                    <span className="small text-secondary" style={{ fontSize: "0.75rem" }}>
                      ${item.cost.toFixed(2)}
                    </span>
                    <div className="d-flex flex-column justify-content-end align-items-center w-100" style={{ height: 150 }}>
                      <div
                        className="bg-primary rounded-top"
                        style={{ width: "42%", maxWidth: 34, height: outHeight }}
                      />
                      <div
                        className="bg-info rounded-bottom"
                        style={{ width: "42%", maxWidth: 34, height: inHeight }}
                      />
                    </div>
                    <span className="small fw-medium">{item.day}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-4">
          <div className="hot-card p-3 p-lg-4 h-100 d-flex flex-column justify-content-between">
            <div>
              <h6 className="fw-bold mb-3">
                <i className="bi bi-pie-chart text-warning me-2"></i>
                Consumo por Modelo
              </h6>
              <div className="d-flex flex-column gap-3">
                {data.models.map((m) => (
                  <div key={m.name}>
                    <div className="d-flex justify-content-between small mb-1">
                      <span className="fw-medium font-monospace">{m.name}</span>
                      <span className="text-secondary">
                        ${m.cost.toFixed(2)} ({m.share}%)
                      </span>
                    </div>
                    <div className="progress" style={{ height: 8 }}>
                      <div
                        className={`progress-bar ${m.color}`}
                        style={{ width: `${m.share}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-3 pt-3 border-top border-secondary-subtle small text-secondary">
              <i className="bi bi-lightbulb text-warning me-1"></i>
              Mantener tareas simples en <code>flash-lite</code> reduce el gasto hasta un 60%.
            </div>
          </div>
        </div>
      </div>

      {/* Tabla comparativa por Agente */}
      <div className="hot-card overflow-hidden">
        <div className="p-3 border-bottom border-secondary-subtle d-flex align-items-center justify-content-between">
          <h6 className="fw-bold mb-0">
            <i className="bi bi-people text-info me-2"></i>
            Desglose por Agente / Perfil
          </h6>
          <span className="small text-secondary">
            {data.agents.length} perfiles monitoreados
          </span>
        </div>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr className="small text-secondary">
                <th className="ps-3">Perfil</th>
                <th>Gateway</th>
                <th>Modelo</th>
                <th className="text-end">Ejecuciones</th>
                <th className="text-end">Tokens In</th>
                <th className="text-end">Tokens Out</th>
                <th className="text-end">Latencia</th>
                <th className="text-end">Éxito</th>
                <th className="text-end">Leads</th>
                <th className="text-end pe-3">Gasto (USD)</th>
              </tr>
            </thead>
            <tbody>
              {data.agents.map((ag) => (
                <tr key={ag.name}>
                  <td className="ps-3 fw-bold">{ag.name}</td>
                  <td>
                    <span
                      className={`badge rounded-pill ${
                        ag.status === "running"
                          ? "bg-success bg-opacity-10 text-success border border-success"
                          : "bg-warning bg-opacity-10 text-warning border border-warning"
                      }`}
                    >
                      {ag.status}
                    </span>
                  </td>
                  <td className="small font-monospace">{ag.model}</td>
                  <td className="text-end small">
                    {ag.executions.toLocaleString()}
                  </td>
                  <td className="text-end small text-info">
                    {formatCompact(ag.inTokens)}
                  </td>
                  <td className="text-end small text-primary">
                    {formatCompact(ag.outTokens)}
                  </td>
                  <td className="text-end small">{ag.latency}</td>
                  <td className="text-end small">
                    {ag.successRate > 0 ? `${ag.successRate}%` : "-"}
                  </td>
                  <td className="text-end small fw-semibold">{ag.leads}</td>
                  <td className="text-end pe-3 fw-bold text-warning">
                    ${ag.cost.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
