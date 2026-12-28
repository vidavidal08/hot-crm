import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../services/api";
import { useClient } from "../../context/ClientContext";

function scoreColorClass(score) {
  if (score == null) return "secondary";
  if (score >= 90) return "success";
  if (score >= 50) return "warning";
  return "danger";
}

function mapDbRowToStrategyResult(row) {
  if (!row) return null;
  return {
    id_auditoria: row.id_auditoria,
    strategy: row.strategy,
    finalUrl: row.url,
    scores: {
      performance: row.performance_score ?? null,
      accessibility: row.accessibility_score ?? null,
      bestPractices: row.best_practices_score ?? null,
      seo: row.seo_score ?? null,
    },
    metrics: row.metrics_json || {},
    opportunities: Array.isArray(row.opportunities_json)
      ? row.opportunities_json
      : [],
    fetchTime: row.fecha_creacion || null,
  };
}

function ScoreBadge({ label, score }) {
  const color = scoreColorClass(score);
  return (
    <div className="col-6 col-sm-3">
      <div className="border border-secondary border-opacity-25 rounded-3 p-3 text-center h-100 bg-dark bg-opacity-25">
        <div
          className={`fw-bold fs-3 text-${color}`}
          style={{ lineHeight: 1.1 }}
        >
          {score != null ? score : "—"}
        </div>
        <div className="small text-secondary mt-1">{label}</div>
      </div>
    </div>
  );
}

function StrategyPanel({ title, icon, data }) {
  if (!data) {
    return (
      <div className="hot-card p-3 h-100">
        <h6 className="fw-bold mb-2">
          <i className={`bi ${icon} me-2 text-info`}></i>
          {title}
        </h6>
        <p className="text-secondary small mb-0">Sin datos todavía.</p>
      </div>
    );
  }

  const { scores = {}, metrics = {}, opportunities = [] } = data;

  return (
    <div className="hot-card p-3 h-100 d-flex flex-column gap-3">
      <div className="d-flex align-items-center justify-content-between">
        <h6 className="fw-bold mb-0">
          <i className={`bi ${icon} me-2 text-info`}></i>
          {title}
        </h6>
        <span className="badge bg-secondary bg-opacity-25 text-light small">
          {data.id_auditoria ? `#${data.id_auditoria} · ` : ""}Lighthouse
        </span>
      </div>

      <div className="row g-2">
        <ScoreBadge label="Rendimiento" score={scores.performance} />
        <ScoreBadge label="Accesibilidad" score={scores.accessibility} />
        <ScoreBadge label="Prácticas" score={scores.bestPractices} />
        <ScoreBadge label="SEO" score={scores.seo} />
      </div>

      <div>
        <div className="small fw-semibold text-secondary mb-2">
          Core Web Vitals & Tiempos
        </div>
        <div className="row g-2 small">
          <div className="col-6 col-md-4">
            <div className="p-2 rounded bg-dark bg-opacity-25 border border-secondary border-opacity-25">
              <div className="text-secondary">FCP</div>
              <div className="fw-semibold">{metrics.fcp || "—"}</div>
            </div>
          </div>
          <div className="col-6 col-md-4">
            <div className="p-2 rounded bg-dark bg-opacity-25 border border-secondary border-opacity-25">
              <div className="text-secondary">LCP</div>
              <div className="fw-semibold">{metrics.lcp || "—"}</div>
            </div>
          </div>
          <div className="col-6 col-md-4">
            <div className="p-2 rounded bg-dark bg-opacity-25 border border-secondary border-opacity-25">
              <div className="text-secondary">CLS</div>
              <div className="fw-semibold">{metrics.cls || "—"}</div>
            </div>
          </div>
          <div className="col-6 col-md-4">
            <div className="p-2 rounded bg-dark bg-opacity-25 border border-secondary border-opacity-25">
              <div className="text-secondary">TBT</div>
              <div className="fw-semibold">{metrics.tbt || "—"}</div>
            </div>
          </div>
          <div className="col-6 col-md-4">
            <div className="p-2 rounded bg-dark bg-opacity-25 border border-secondary border-opacity-25">
              <div className="text-secondary">Speed Index</div>
              <div className="fw-semibold">{metrics.speedIndex || "—"}</div>
            </div>
          </div>
          <div className="col-6 col-md-4">
            <div className="p-2 rounded bg-dark bg-opacity-25 border border-secondary border-opacity-25">
              <div className="text-secondary">TTFB</div>
              <div className="fw-semibold">{metrics.ttfb || "—"}</div>
            </div>
          </div>
        </div>
      </div>

      <div>
        <div className="small fw-semibold text-secondary mb-2">
          Oportunidades de mejora ({opportunities.length})
        </div>
        {opportunities.length === 0 ? (
          <div className="small text-success">
            <i className="bi bi-check-circle me-1"></i>
            Sin oportunidades críticas detectadas.
          </div>
        ) : (
          <div className="list-group list-group-flush">
            {opportunities.map((op) => (
              <div
                key={op.id}
                className="list-group-item bg-transparent text-light px-0 py-2 border-secondary border-opacity-25 d-flex justify-content-between align-items-start gap-2"
              >
                <div className="small">
                  <div className="fw-semibold">{op.title}</div>
                  {op.displayValue && (
                    <div className="text-secondary">{op.displayValue}</div>
                  )}
                </div>
                {op.savingsMs != null && op.savingsMs > 0 && (
                  <span className="badge bg-warning bg-opacity-25 text-warning text-nowrap">
                    -{op.savingsMs} ms
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function SitioWebPageSpeed() {
  const { clients, selectedClientId } = useClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const auditoriaIdParam = searchParams.get("auditoriaId");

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
  const [strategy, setStrategy] = useState("both");
  const [analyzing, setAnalyzing] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [result, setResult] = useState(null);
  const [activeAuditoriaId, setActiveAuditoriaId] = useState(null);
  const [historial, setHistorial] = useState([]);

  const loadAuditoriaById = useCallback(async (idAuditoria) => {
    if (!idAuditoria) return;
    try {
      const { data } = await api.get(
        `/posicionamiento-web/pagespeed/auditoria/${idAuditoria}`
      );
      const mapped = mapDbRowToStrategyResult(data);
      setActiveAuditoriaId(Number(idAuditoria));
      setResult({
        url: data.url,
        mobile: data.strategy === "mobile" ? mapped : null,
        desktop: data.strategy === "desktop" ? mapped : null,
        singleStrategy: data.strategy,
        analyzedAt: data.fecha_creacion,
      });
      if (data.url) setUrlInput(data.url);
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        `No se encontró la auditoría #${idAuditoria}`;
      toast.error(msg);
    }
  }, []);

  const fetchHistorial = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const params = { limit: 12 };
      if (resolvedClientId) params.idCliente = resolvedClientId;
      const { data } = await api.get("/posicionamiento-web/pagespeed/historial", {
        params,
      });
      const rows = Array.isArray(data?.auditorias) ? data.auditorias : [];
      setHistorial(rows);
      if (data?.sitio_web_url) {
        setUrlInput(data.sitio_web_url);
      } else {
        setUrlInput("");
      }

      if (!auditoriaIdParam && rows.length > 0) {
        const latestMobile = rows.find((r) => r.strategy === "mobile");
        const latestDesktop = rows.find((r) => r.strategy === "desktop");
        setActiveAuditoriaId(rows[0].id_auditoria);
        setResult({
          url: rows[0].url,
          mobile: mapDbRowToStrategyResult(latestMobile),
          desktop: mapDbRowToStrategyResult(latestDesktop),
          analyzedAt: rows[0].fecha_creacion,
        });
      }
    } catch {
      setHistorial([]);
    } finally {
      setLoadingHistory(false);
    }
  }, [resolvedClientId, auditoriaIdParam]);

  useEffect(() => {
    setResult(null);
    setActiveAuditoriaId(null);
    fetchHistorial();
  }, [fetchHistorial]);

  useEffect(() => {
    if (auditoriaIdParam) {
      loadAuditoriaById(auditoriaIdParam);
    }
  }, [auditoriaIdParam, loadAuditoriaById]);

  const handleSelectHistorialRow = (item) => {
    const next = new URLSearchParams(searchParams);
    next.set("auditoriaId", String(item.id_auditoria));
    setSearchParams(next);
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!urlInput.trim() && !resolvedClientId) {
      toast.error("Ingresa una URL para analizar.");
      return;
    }

    setAnalyzing(true);
    try {
      const payload = {
        strategy,
      };
      if (resolvedClientId) payload.id_cliente = resolvedClientId;
      if (urlInput.trim()) payload.url = urlInput.trim();

      const { data } = await api.post(
        "/posicionamiento-web/pagespeed/analizar",
        payload,
        { timeout: 65000 }
      );

      if (searchParams.has("auditoriaId")) {
        const next = new URLSearchParams(searchParams);
        next.delete("auditoriaId");
        setSearchParams(next);
      }

      setResult(data);
      setActiveAuditoriaId(
        data?.savedIds?.mobile || data?.savedIds?.desktop || null
      );
      if (data?.url) setUrlInput(data.url);
      toast.success("Análisis PageSpeed completado");
      fetchHistorial();
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "No se pudo completar el análisis PageSpeed.";
      toast.error(Array.isArray(msg) ? msg.join(", ") : msg);
    } finally {
      setAnalyzing(false);
    }
  };

  const showMobile =
    result &&
    (result.singleStrategy
      ? result.singleStrategy === "mobile"
      : Boolean(result.mobile) || strategy === "both" || strategy === "mobile");

  const showDesktop =
    result &&
    (result.singleStrategy
      ? result.singleStrategy === "desktop"
      : Boolean(result.desktop) || strategy === "both" || strategy === "desktop");

  return (
    <div className="container-fluid px-3 px-lg-4 py-4 d-flex flex-column gap-4">
      <div className="hot-card p-4">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <div>
            <h4 className="fw-bold mb-1">
              <i className="bi bi-speedometer text-warning me-2"></i>
              Sitio Web — PageSpeed / SEO Score
            </h4>
            <p className="text-secondary small mb-0">
              Analiza rendimiento, accesibilidad, buenas prácticas y SEO técnico
              con Google PageSpeed Insights v5
              {activeClient
                ? ` · Cliente: ${activeClient.nombre_comercial || activeClient.nombre}`
                : ""}
              .
            </p>
          </div>
          {activeAuditoriaId && (
            <span className="badge bg-info bg-opacity-25 text-info border border-info border-opacity-25">
              Viendo lectura #{activeAuditoriaId}
            </span>
          )}
        </div>

        <form onSubmit={handleAnalyze} className="row g-2 align-items-end">
          <div className="col-12 col-md-7">
            <label className="form-label small text-secondary mb-1">
              URL del sitio web
            </label>
            <input
              type="text"
              className="form-control"
              placeholder="https://ejemplo.com"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              disabled={analyzing}
            />
          </div>
          <div className="col-6 col-md-3">
            <label className="form-label small text-secondary mb-1">
              Dispositivo
            </label>
            <select
              className="form-select"
              value={strategy}
              onChange={(e) => setStrategy(e.target.value)}
              disabled={analyzing}
            >
              <option value="both">Móvil + Escritorio</option>
              <option value="mobile">Solo Móvil</option>
              <option value="desktop">Solo Escritorio</option>
            </select>
          </div>
          <div className="col-6 col-md-2">
            <button
              type="submit"
              className="btn btn-warning fw-semibold w-100"
              disabled={analyzing}
            >
              {analyzing ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2"></span>
                  Analizando...
                </>
              ) : (
                <>
                  <i className="bi bi-play-fill me-1"></i>
                  Analizar
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {result && (
        <div className="row g-3">
          {showMobile && (
            <div className={showDesktop ? "col-12 col-xl-6" : "col-12"}>
              <StrategyPanel
                title="Móvil (Mobile)"
                icon="bi-phone"
                data={result.mobile}
              />
            </div>
          )}
          {showDesktop && (
            <div className={showMobile ? "col-12 col-xl-6" : "col-12"}>
              <StrategyPanel
                title="Escritorio (Desktop)"
                icon="bi-laptop"
                data={result.desktop}
              />
            </div>
          )}
        </div>
      )}

      <div className="hot-card p-4">
        <div className="d-flex align-items-center justify-content-between mb-3">
          <h6 className="fw-bold mb-0">
            <i className="bi bi-clock-history text-info me-2"></i>
            Historial reciente de auditorías
          </h6>
          {loadingHistory && (
            <span className="spinner-border spinner-border-sm text-secondary"></span>
          )}
        </div>

        {historial.length === 0 ? (
          <p className="text-secondary small mb-0">
            Aún no hay auditorías guardadas para este cliente.
          </p>
        ) : (
          <div className="table-responsive">
            <table className="table table-dark table-hover align-middle small mb-0">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Fecha</th>
                  <th>URL</th>
                  <th>Dispositivo</th>
                  <th className="text-center">Perf.</th>
                  <th className="text-center">Acces.</th>
                  <th className="text-center">Práct.</th>
                  <th className="text-center">SEO</th>
                  <th>LCP / CLS</th>
                  <th className="text-end">Detalle</th>
                </tr>
              </thead>
              <tbody>
                {historial.map((item) => {
                  const isActive =
                    Number(activeAuditoriaId) === Number(item.id_auditoria);
                  return (
                    <tr
                      key={item.id_auditoria}
                      className={isActive ? "table-active" : ""}
                      style={{ cursor: "pointer" }}
                      onClick={() => handleSelectHistorialRow(item)}
                    >
                      <td className="text-secondary fw-semibold">
                        #{item.id_auditoria}
                      </td>
                      <td className="text-nowrap text-secondary">
                        {new Date(item.fecha_creacion).toLocaleString("es-MX")}
                      </td>
                      <td className="text-truncate" style={{ maxWidth: 240 }}>
                        {item.url}
                      </td>
                      <td>
                        <span className="badge bg-secondary bg-opacity-50">
                          {item.strategy}
                        </span>
                      </td>
                      <td className="text-center">
                        <span
                          className={`badge bg-${scoreColorClass(
                            item.performance_score
                          )}`}
                        >
                          {item.performance_score ?? "—"}
                        </span>
                      </td>
                      <td className="text-center">
                        <span
                          className={`badge bg-${scoreColorClass(
                            item.accessibility_score
                          )}`}
                        >
                          {item.accessibility_score ?? "—"}
                        </span>
                      </td>
                      <td className="text-center">
                        <span
                          className={`badge bg-${scoreColorClass(
                            item.best_practices_score
                          )}`}
                        >
                          {item.best_practices_score ?? "—"}
                        </span>
                      </td>
                      <td className="text-center">
                        <span
                          className={`badge bg-${scoreColorClass(
                            item.seo_score
                          )}`}
                        >
                          {item.seo_score ?? "—"}
                        </span>
                      </td>
                      <td className="text-nowrap text-secondary">
                        {item.metrics_json?.lcp || "—"} /{" "}
                        {item.metrics_json?.cls || "—"}
                      </td>
                      <td className="text-end">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-info"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectHistorialRow(item);
                          }}
                        >
                          <i className="bi bi-eye me-1"></i>
                          Ver
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
