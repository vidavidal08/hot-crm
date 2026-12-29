import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import api from "../../services/api";
import { useClient } from "../../context/ClientContext";

function KpiCard({ label, value, icon, color = "info", tooltip }) {
  return (
    <div className="col-6 col-md-3">
      <div className="hot-card p-3 h-100" title={tooltip} style={tooltip ? { cursor: "help" } : undefined}>
        <div className="d-flex align-items-center justify-content-between mb-1">
          <span className="small text-secondary d-flex align-items-center gap-1">
            {label}
            {tooltip && <i className="bi bi-info-circle opacity-75"></i>}
          </span>
          <i className={`bi ${icon} text-${color}`}></i>
        </div>
        <div className="fw-bold fs-4">{value}</div>
      </div>
    </div>
  );
}

const METRIC_TOOLTIPS = {
  clicks:
    "Clics: cuántas veces la gente hizo clic en tu resultado en Google y entró a tu sitio.",
  impressions:
    "Impresiones: cuántas veces apareció tu sitio en los resultados de Google (aunque no dieran clic).",
  ctr: "CTR (Click-Through Rate): porcentaje de impresiones que terminaron en clic (Clics ÷ Impresiones × 100).",
  position:
    "Posición promedio: lugar en el que apareces en Google (1–10 es primera página, 11–20 segunda página).",
};

export default function SitioWebSearchConsole() {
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

  const [oauthStatus, setOauthStatus] = useState({
    configured: false,
    connected: false,
    email: null,
  });
  const [connectingGoogle, setConnectingGoogle] = useState(false);
  const [sites, setSites] = useState([]);
  const [loadingSites, setLoadingSites] = useState(false);
  const [manualMode, setManualMode] = useState(false);
  const [siteUrlInput, setSiteUrlInput] = useState("");
  const [days, setDays] = useState(28);
  const [savingConfig, setSavingConfig] = useState(false);
  const [loadingReport, setLoadingReport] = useState(false);
  const [report, setReport] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  const fetchSites = useCallback(async () => {
    setLoadingSites(true);
    try {
      const { data } = await api.get(
        "/posicionamiento-web/search-console/sites"
      );
      const list = Array.isArray(data?.sites) ? data.sites : [];
      setSites(list);
      if (list.length > 0) {
        setManualMode(false);
      }
    } catch {
      setSites([]);
    } finally {
      setLoadingSites(false);
    }
  }, []);

  const fetchReport = useCallback(
    async (overrideSite) => {
      const targetSite = (overrideSite ?? siteUrlInput)?.trim();
      if (!targetSite && !resolvedClientId) return;

      setLoadingReport(true);
      setErrorMsg("");
      try {
        const params = { days };
        if (resolvedClientId) params.idCliente = resolvedClientId;
        if (targetSite) params.siteUrl = targetSite;

        const { data } = await api.get(
          "/posicionamiento-web/search-console/reporte",
          { params }
        );
        setReport(data);
      } catch (err) {
        const msg =
          err?.response?.data?.message ||
          err?.message ||
          "No se pudo consultar Google Search Console.";
        setErrorMsg(Array.isArray(msg) ? msg.join(", ") : msg);
        setReport(null);
      } finally {
        setLoadingReport(false);
      }
    },
    [resolvedClientId, days, siteUrlInput]
  );

  const fetchConfig = useCallback(async () => {
    try {
      const params = {};
      if (resolvedClientId) params.idCliente = resolvedClientId;
      const { data } = await api.get("/posicionamiento-web/analytics/config", {
        params,
      });
      if (data?.oauth) {
        setOauthStatus(data.oauth);
        if (data.oauth.connected) {
          fetchSites();
        }
      }
      const savedSite = data?.gsc_site_url || "";
      setSiteUrlInput(savedSite);
      if (savedSite) {
        fetchReport(savedSite);
      } else {
        setReport(null);
        setErrorMsg("");
      }
    } catch {
      // ignore
    }
  }, [resolvedClientId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauthResult = params.get("google_oauth");
    if (oauthResult) {
      if (oauthResult === "ok") {
        toast.success("Cuenta de Google conectada correctamente");
      } else {
        toast.error(params.get("msg") || "No se pudo conectar con Google");
      }
      params.delete("google_oauth");
      params.delete("msg");
      const cleanQuery = params.toString();
      window.history.replaceState(
        {},
        "",
        `${window.location.pathname}${cleanQuery ? `?${cleanQuery}` : ""}`
      );
    }
    fetchConfig();
  }, [fetchConfig]);

  const handleConnectGoogle = async () => {
    setConnectingGoogle(true);
    try {
      const returnTo = `${window.location.origin}${window.location.pathname}`;
      const { data } = await api.get("/posicionamiento-web/google/oauth/url", {
        params: { returnTo },
      });
      if (data?.url) {
        window.location.href = data.url;
      } else {
        toast.error("No se recibió URL de autorización de Google.");
        setConnectingGoogle(false);
      }
    } catch (err) {
      const msg =
        err?.response?.data?.message || "No se pudo iniciar conexión con Google.";
      toast.error(Array.isArray(msg) ? msg.join(", ") : msg);
      setConnectingGoogle(false);
    }
  };

  const handleSaveAndLoad = async (e) => {
    e.preventDefault();
    const cleaned = siteUrlInput.trim();
    if (!cleaned) {
      toast.error("Selecciona o ingresa un sitio de Search Console.");
      return;
    }
    if (!resolvedClientId) {
      fetchReport(cleaned);
      return;
    }

    setSavingConfig(true);
    try {
      await api.put(`/posicionamiento-web/analytics/config/${resolvedClientId}`, {
        gsc_site_url: cleaned,
      });
      setSiteUrlInput(cleaned);
      toast.success("Sitio de Search Console guardado");
      await fetchReport(cleaned);
    } catch (err) {
      const msg =
        err?.response?.data?.message || "No se pudo guardar el sitio.";
      toast.error(Array.isArray(msg) ? msg.join(", ") : msg);
    } finally {
      setSavingConfig(false);
    }
  };

  const summary = report?.summary || {};
  const topQueries = report?.topQueries || [];
  const topPages = report?.topPages || [];
  const devices = report?.devices || [];

  return (
    <div className="container-fluid px-3 px-lg-4 py-4 d-flex flex-column gap-4">
      <div className="hot-card p-4">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <div>
            <h4 className="fw-bold mb-1">
              <i className="bi bi-search text-warning me-2"></i>
              Sitio Web — Google Search Console
            </h4>
            <p className="text-secondary small mb-0">
              Palabras clave en Google, clics orgánicos, impresiones, CTR y
              posición promedio
              {activeClient
                ? ` · Cliente: ${activeClient.nombre_comercial || activeClient.nombre}`
                : ""}
              .
            </p>
          </div>
          <div>
            {oauthStatus.connected ? (
              <div className="d-flex align-items-center gap-2 bg-success bg-opacity-10 border border-success border-opacity-50 rounded px-2 py-1">
                <i className="bi bi-google text-success"></i>
                <span className="small text-success fw-semibold">
                  {oauthStatus.email || "Google conectado"}
                </span>
              </div>
            ) : (
              <button
                type="button"
                className="btn btn-sm btn-primary fw-semibold d-flex align-items-center gap-2"
                onClick={handleConnectGoogle}
                disabled={connectingGoogle}
              >
                <i className="bi bi-google"></i>
                {connectingGoogle ? "Redirigiendo..." : "Conectar con Google"}
              </button>
            )}
          </div>
        </div>

        <form onSubmit={handleSaveAndLoad} className="row g-2 align-items-end">
          <div className="col-12 col-md-5">
            <div className="d-flex justify-content-between align-items-center mb-1">
              <label className="form-label small text-secondary mb-0">
                Sitio verificado en Search Console
              </label>
              {sites.length > 0 && (
                <button
                  type="button"
                  className="btn btn-link btn-sm p-0 text-decoration-none text-info"
                  onClick={() => setManualMode((v) => !v)}
                >
                  {manualMode ? "Usar lista" : "Ingresar URL manual"}
                </button>
              )}
            </div>
            {!manualMode && sites.length > 0 ? (
              <select
                className="form-select"
                value={siteUrlInput}
                onChange={(e) => setSiteUrlInput(e.target.value)}
              >
                <option value="">
                  {loadingSites
                    ? "Cargando sitios..."
                    : "-- Selecciona un sitio --"}
                </option>
                {sites.map((s) => (
                  <option key={s.siteUrl} value={s.siteUrl}>
                    {s.siteUrl}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                className="form-control"
                placeholder={
                  loadingSites
                    ? "Cargando sitios de Google..."
                    : "Ej. https://www.hot-marketing-digital.com/"
                }
                value={siteUrlInput}
                onChange={(e) => setSiteUrlInput(e.target.value)}
              />
            )}
          </div>
          <div className="col-6 col-md-3">
            <label className="form-label small text-secondary mb-1">
              Período
            </label>
            <select
              className="form-select"
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
            >
              <option value={7}>Últimos 7 días</option>
              <option value={28}>Últimos 28 días</option>
              <option value={90}>Últimos 90 días</option>
            </select>
          </div>
          <div className="col-6 col-md-4 d-flex gap-2">
            <button
              type="submit"
              className="btn btn-warning fw-semibold flex-grow-1"
              disabled={savingConfig || loadingReport}
            >
              {savingConfig || loadingReport ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2"></span>
                  Consultando...
                </>
              ) : (
                <>
                  <i className="bi bi-arrow-repeat me-1"></i>
                  Guardar y consultar
                </>
              )}
            </button>
          </div>
        </form>

        {errorMsg && (
          <div className="alert alert-warning mt-3 mb-0 small">
            <i className="bi bi-exclamation-triangle me-2"></i>
            {errorMsg}
          </div>
        )}
      </div>

      {report && (
        <>
          <div className="row g-3">
            <KpiCard
              label="Clics orgánicos"
              value={summary.clicks?.toLocaleString("es-MX") ?? "0"}
              icon="bi-hand-index-thumb"
              color="info"
              tooltip={METRIC_TOOLTIPS.clicks}
            />
            <KpiCard
              label="Impresiones"
              value={summary.impressions?.toLocaleString("es-MX") ?? "0"}
              icon="bi-eye"
              color="primary"
              tooltip={METRIC_TOOLTIPS.impressions}
            />
            <KpiCard
              label="CTR promedio"
              value={`${summary.ctr ?? 0}%`}
              icon="bi-percent"
              color="success"
              tooltip={METRIC_TOOLTIPS.ctr}
            />
            <KpiCard
              label="Posición promedio"
              value={summary.position ?? "0"}
              icon="bi-trophy"
              color="warning"
              tooltip={METRIC_TOOLTIPS.position}
            />
          </div>

          <div className="row g-3">
            <div className="col-12 col-lg-7">
              <div className="hot-card p-3 h-100">
                <h6 className="fw-bold mb-3">
                  <i className="bi bi-search text-warning me-2"></i>
                  Top palabras clave (Queries)
                </h6>
                <div className="table-responsive">
                  <table className="table table-dark table-sm align-middle mb-0">
                    <thead>
                      <tr className="text-secondary small">
                        <th>Búsqueda</th>
                        <th className="text-end" title={METRIC_TOOLTIPS.clicks} style={{ cursor: "help" }}>
                          Clics <i className="bi bi-info-circle ms-1 opacity-75"></i>
                        </th>
                        <th className="text-end" title={METRIC_TOOLTIPS.impressions} style={{ cursor: "help" }}>
                          Impresiones <i className="bi bi-info-circle ms-1 opacity-75"></i>
                        </th>
                        <th className="text-end" title={METRIC_TOOLTIPS.ctr} style={{ cursor: "help" }}>
                          CTR <i className="bi bi-info-circle ms-1 opacity-75"></i>
                        </th>
                        <th className="text-end" title={METRIC_TOOLTIPS.position} style={{ cursor: "help" }}>
                          Pos. <i className="bi bi-info-circle ms-1 opacity-75"></i>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {topQueries.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="text-center text-secondary py-3">
                            Sin datos de consultas en este período.
                          </td>
                        </tr>
                      ) : (
                        topQueries.map((q) => (
                          <tr key={q.query}>
                            <td className="small">{q.query}</td>
                            <td className="text-end fw-semibold">{q.clicks}</td>
                            <td className="text-end text-secondary">{q.impressions}</td>
                            <td className="text-end text-info">{q.ctr}%</td>
                            <td className="text-end text-warning">{q.position}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="col-12 col-lg-5 d-flex flex-column gap-3">
              <div className="hot-card p-3">
                <h6 className="fw-bold mb-3">
                  <i className="bi bi-file-earmark-text text-info me-2"></i>
                  Páginas con más clics
                </h6>
                <div className="table-responsive">
                  <table className="table table-dark table-sm align-middle mb-0">
                    <thead>
                      <tr className="text-secondary small">
                        <th>URL</th>
                        <th className="text-end" title={METRIC_TOOLTIPS.clicks} style={{ cursor: "help" }}>Clics</th>
                        <th className="text-end" title={METRIC_TOOLTIPS.impressions} style={{ cursor: "help" }}>Imp.</th>
                        <th className="text-end" title={METRIC_TOOLTIPS.position} style={{ cursor: "help" }}>Pos.</th>
                      </tr>
                    </thead>
                    <tbody>
                      {topPages.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="text-center text-secondary py-3">
                            Sin datos de páginas.
                          </td>
                        </tr>
                      ) : (
                        topPages.slice(0, 10).map((p) => (
                          <tr key={p.page}>
                            <td
                              className="small text-truncate"
                              style={{ maxWidth: 220 }}
                              title={p.page}
                            >
                              {p.page.replace(/^https?:\/\/[^/]+/, "") || "/"}
                            </td>
                            <td className="text-end fw-semibold">{p.clicks}</td>
                            <td className="text-end text-secondary">{p.impressions}</td>
                            <td className="text-end text-warning">{p.position}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="hot-card p-3">
                <h6 className="fw-bold mb-3">
                  <i className="bi bi-phone text-success me-2"></i>
                  Dispositivos
                </h6>
                <div className="table-responsive">
                  <table className="table table-dark table-sm align-middle mb-0">
                    <thead>
                      <tr className="text-secondary small">
                        <th>Dispositivo</th>
                        <th className="text-end" title={METRIC_TOOLTIPS.clicks} style={{ cursor: "help" }}>Clics</th>
                        <th className="text-end" title={METRIC_TOOLTIPS.impressions} style={{ cursor: "help" }}>Impresiones</th>
                        <th className="text-end" title={METRIC_TOOLTIPS.ctr} style={{ cursor: "help" }}>CTR</th>
                      </tr>
                    </thead>
                    <tbody>
                      {devices.map((d) => (
                        <tr key={d.device}>
                          <td className="small text-capitalize">
                            {d.device.toLowerCase()}
                          </td>
                          <td className="text-end fw-semibold">{d.clicks}</td>
                          <td className="text-end text-secondary">{d.impressions}</td>
                          <td className="text-end text-info">{d.ctr}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
