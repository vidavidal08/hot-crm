import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import api from "../../services/api";
import { useClient } from "../../context/ClientContext";

function scoreColor(score) {
  if (score >= 80) return "success";
  if (score >= 50) return "warning";
  return "danger";
}

function StatusBadge({ ok, labelOk = "Activo", labelFail = "Falta" }) {
  return (
    <span className={`badge bg-${ok ? "success" : "danger"} bg-opacity-75`}>
      <i className={`bi ${ok ? "bi-check-circle" : "bi-x-circle"} me-1`}></i>
      {ok ? labelOk : labelFail}
    </span>
  );
}

export default function SitioWebGeoTracker() {
  const { clients, selectedClientId } = useClient();

  const resolvedClientId = useMemo(() => {
    if (
      selectedClientId &&
      selectedClientId !== "all" &&
      selectedClientId !== "todos"
    ) {
      return Number(selectedClientId);
    }
    return clients[0]?.id_cliente ? Number(clients[0].id_cliente) : null;
  }, [selectedClientId, clients]);

  const activeClient = useMemo(
    () =>
      clients.find((c) => Number(c.id_cliente) === Number(resolvedClientId)) ||
      null,
    [clients, resolvedClientId]
  );

  const [urlInput, setUrlInput] = useState("");
  const [auditing, setAuditing] = useState(false);
  const [historial, setHistorial] = useState([]);
  const [activeAudit, setActiveAudit] = useState(null);

  const [days, setDays] = useState(28);
  const [loadingAiTraffic, setLoadingAiTraffic] = useState(false);
  const [aiTraffic, setAiTraffic] = useState(null);

  const fetchHistorial = useCallback(async () => {
    try {
      const params = { limit: 10 };
      if (resolvedClientId) params.idCliente = resolvedClientId;
      const { data } = await api.get("/posicionamiento-web/geo/historial", {
        params,
      });
      const list = Array.isArray(data?.historial) ? data.historial : [];
      setHistorial(list);
      setActiveAudit(list[0] || null);
      setUrlInput(data?.configuredUrl || list[0]?.url || "");
    } catch {
      setHistorial([]);
      setActiveAudit(null);
    }
  }, [resolvedClientId]);

  const fetchAiTraffic = useCallback(async () => {
    if (!resolvedClientId) {
      setAiTraffic(null);
      return;
    }
    setLoadingAiTraffic(true);
    try {
      const { data } = await api.get("/posicionamiento-web/geo/trafico-ia", {
        params: { idCliente: resolvedClientId, days },
      });
      setAiTraffic(data);
    } catch (err) {
      setAiTraffic({
        ok: false,
        message:
          err?.response?.data?.message ||
          "No se pudo consultar tráfico desde IAs en GA4.",
      });
    } finally {
      setLoadingAiTraffic(false);
    }
  }, [resolvedClientId, days]);

  useEffect(() => {
    fetchHistorial();
  }, [fetchHistorial]);

  useEffect(() => {
    fetchAiTraffic();
  }, [fetchAiTraffic]);

  const handleRunAudit = async (e) => {
    e.preventDefault();
    if (!urlInput.trim()) {
      toast.error("Ingresa la URL del sitio web del cliente.");
      return;
    }
    setAuditing(true);
    try {
      const payload = { url: urlInput.trim() };
      if (resolvedClientId) payload.idCliente = resolvedClientId;
      const { data } = await api.post(
        "/posicionamiento-web/geo/auditar",
        payload
      );
      if (data?.auditoria) {
        setActiveAudit(data.auditoria);
        toast.success(
          `Auditoría GEO completada (${data.auditoria.geo_score}/100)`
        );
        fetchHistorial();
      }
    } catch (err) {
      const msg =
        err?.response?.data?.message || "No se pudo ejecutar la auditoría GEO.";
      toast.error(Array.isArray(msg) ? msg.join(", ") : msg);
    } finally {
      setAuditing(false);
    }
  };

  const res = activeAudit?.resultado_json || null;
  const checks = res?.checks || {};
  const aiBots = res?.aiBots || [];
  const recommendations = res?.recommendations || [];

  return (
    <div className="container-fluid px-3 px-lg-4 py-4 d-flex flex-column gap-4">
      <div className="hot-card p-4">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <div>
            <h4 className="fw-bold mb-1">
              <i className="bi bi-stars text-warning me-2"></i>
              Sitio Web — GEO Tracker (Visibilidad en IAs)
            </h4>
            <p className="text-secondary small mb-0">
              Auditoría técnica para ChatGPT, Perplexity, Gemini y Claude +
              tráfico real desde IAs
              {activeClient
                ? ` · Cliente: ${activeClient.nombre_comercial || activeClient.nombre}`
                : ""}
              .
            </p>
          </div>
          {activeAudit && (
            <div className="d-flex align-items-center gap-2">
              <span className="small text-secondary">GEO Score:</span>
              <span
                className={`badge fs-6 bg-${scoreColor(activeAudit.geo_score)}`}
              >
                {activeAudit.geo_score} / 100
              </span>
            </div>
          )}
        </div>

        <form onSubmit={handleRunAudit} className="row g-2 align-items-end">
          <div className="col-12 col-md-8">
            <label className="form-label small text-secondary mb-1">
              URL del sitio web del cliente
            </label>
            <input
              type="text"
              className="form-control"
              placeholder="Ej. https://www.hot-marketing-digital.com/"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
            />
          </div>
          <div className="col-12 col-md-4">
            <button
              type="submit"
              className="btn btn-warning fw-semibold w-100"
              disabled={auditing}
            >
              {auditing ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2"></span>
                  Auditando GEO...
                </>
              ) : (
                <>
                  <i className="bi bi-radar me-1"></i>
                  Auditar GEO ahora
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {res && (
        <div className="row g-3">
          <div className="col-12 col-lg-6">
            <div className="hot-card p-3 h-100">
              <h6 className="fw-bold mb-3">
                <i className="bi bi-file-earmark-code text-info me-2"></i>
                Archivos y Estructura para IAs
              </h6>
              <div className="d-flex flex-column gap-2 small">
                <div className="d-flex justify-content-between align-items-center border-bottom border-secondary border-opacity-25 pb-2">
                  <span>
                    <code>/llms.txt</code> (Guía para LLMs)
                  </span>
                  <StatusBadge
                    ok={checks.llmsTxt?.exists}
                    labelOk={`OK (${checks.llmsTxt?.bytes || 0} B)`}
                  />
                </div>
                <div className="d-flex justify-content-between align-items-center border-bottom border-secondary border-opacity-25 pb-2">
                  <span>
                    <code>/for-ai.html</code> (Página limpia para IAs)
                  </span>
                  <StatusBadge
                    ok={checks.forAiHtml?.exists}
                    labelOk={`OK (${checks.forAiHtml?.bytes || 0} B)`}
                  />
                </div>
                <div className="d-flex justify-content-between align-items-center border-bottom border-secondary border-opacity-25 pb-2">
                  <span>
                    <code>/sitemap.xml</code>
                  </span>
                  <StatusBadge ok={checks.sitemapXml?.exists} />
                </div>
                <div className="d-flex justify-content-between align-items-center border-bottom border-secondary border-opacity-25 pb-2">
                  <span>
                    <code>/robots.txt</code>
                  </span>
                  <StatusBadge ok={checks.robotsTxt?.exists} labelOk="Presente" />
                </div>
                <div className="d-flex justify-content-between align-items-center">
                  <span>Schema.org JSON-LD</span>
                  {checks.schema?.count > 0 ? (
                    <span className="badge bg-success bg-opacity-75">
                      {checks.schema.types.join(", ")}
                    </span>
                  ) : (
                    <StatusBadge ok={false} labelFail="Sin JSON-LD" />
                  )}
                </div>
              </div>

              {recommendations.length > 0 && (
                <div className="mt-3 pt-2 border-top border-secondary border-opacity-25">
                  <div className="small fw-semibold text-warning mb-1">
                    Recomendaciones:
                  </div>
                  <ul className="small text-secondary mb-0 ps-3">
                    {recommendations.map((rec, i) => (
                      <li key={i}>{rec}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          <div className="col-12 col-lg-6">
            <div className="hot-card p-3 h-100">
              <h6 className="fw-bold mb-3">
                <i className="bi bi-robot text-success me-2"></i>
                Acceso de Bots de IA (robots.txt)
              </h6>
              <div className="table-responsive">
                <table className="table table-dark table-sm align-middle mb-0">
                  <thead>
                    <tr className="text-secondary small">
                      <th>Bot de IA</th>
                      <th>Estado</th>
                      <th>Detalle</th>
                    </tr>
                  </thead>
                  <tbody>
                    {aiBots.map((b) => (
                      <tr key={b.bot}>
                        <td className="small fw-semibold">{b.bot}</td>
                        <td>
                          <StatusBadge
                            ok={b.status === "allowed"}
                            labelOk="Permitido"
                            labelFail="Bloqueado"
                          />
                        </td>
                        <td className="small text-secondary">{b.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="hot-card p-4">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <div>
            <h5 className="fw-bold mb-0">
              <i className="bi bi-chat-dots text-info me-2"></i>
              Tráfico desde Buscadores / Asistentes de IA (GA4)
            </h5>
            <div className="small text-secondary">
              Visitas referidas desde ChatGPT, Perplexity, Gemini, Claude o
              Copilot.
            </div>
          </div>
          <select
            className="form-select form-select-sm w-auto"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
          >
            <option value={7}>Últimos 7 días</option>
            <option value={28}>Últimos 28 días</option>
            <option value={90}>Últimos 90 días</option>
          </select>
        </div>

        {loadingAiTraffic ? (
          <div className="text-secondary small py-3">
            <span className="spinner-border spinner-border-sm me-2"></span>
            Consultando tráfico desde IAs en GA4...
          </div>
        ) : !aiTraffic?.ok ? (
          <div className="alert alert-secondary mb-0 small">
            {aiTraffic?.message ||
              "Configura el GA4 Property ID del cliente para ver visitas desde IAs."}
          </div>
        ) : (
          <div className="row g-3">
            <div className="col-12 col-md-4">
              <div className="p-3 rounded border border-secondary border-opacity-25 h-100">
                <div className="small text-secondary">Sesiones desde IAs</div>
                <div className="fs-3 fw-bold text-info">
                  {aiTraffic.totals?.sessions ?? 0}
                </div>
                <div className="small text-secondary mt-1">
                  Usuarios activos: {aiTraffic.totals?.activeUsers ?? 0} ·
                  Eventos clave: {aiTraffic.totals?.keyEvents ?? 0}
                </div>
              </div>
            </div>
            <div className="col-12 col-md-8">
              <div className="table-responsive">
                <table className="table table-dark table-sm align-middle mb-0">
                  <thead>
                    <tr className="text-secondary small">
                      <th>Fuente IA</th>
                      <th className="text-end">Sesiones</th>
                      <th className="text-end">Usuarios</th>
                      <th className="text-end">Eventos clave</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(aiTraffic.sources || []).length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="text-center text-secondary py-3"
                        >
                          Aún no se registran sesiones referidas desde IAs en
                          este período.
                        </td>
                      </tr>
                    ) : (
                      aiTraffic.sources.map((s) => (
                        <tr key={`${s.source}-${s.channel}`}>
                          <td className="small fw-semibold">{s.source}</td>
                          <td className="text-end">{s.sessions}</td>
                          <td className="text-end text-secondary">
                            {s.activeUsers}
                          </td>
                          <td className="text-end text-warning">
                            {s.keyEvents}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {historial.length > 0 && (
        <div className="hot-card p-3">
          <h6 className="fw-bold mb-2">
            <i className="bi bi-clock-history text-secondary me-2"></i>
            Historial de auditorías GEO del cliente
          </h6>
          <div className="table-responsive">
            <table className="table table-dark table-sm align-middle mb-0">
              <thead>
                <tr className="text-secondary small">
                  <th>Fecha</th>
                  <th>URL</th>
                  <th className="text-end">GEO Score</th>
                  <th className="text-end">Acción</th>
                </tr>
              </thead>
              <tbody>
                {historial.map((h) => (
                  <tr key={h.id_auditoria}>
                    <td className="small text-secondary">
                      {new Date(h.fecha_creacion).toLocaleString("es-MX")}
                    </td>
                    <td className="small">{h.url}</td>
                    <td className="text-end">
                      <span className={`badge bg-${scoreColor(h.geo_score)}`}>
                        {h.geo_score}/100
                      </span>
                    </td>
                    <td className="text-end">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-info py-0 px-2"
                        onClick={() => setActiveAudit(h)}
                      >
                        Ver
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
