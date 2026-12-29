import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import api from "../../services/api";
import { useClient } from "../../context/ClientContext";

function formatDuration(seconds) {
  const s = Number(seconds || 0);
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}m ${String(rem).padStart(2, "0")}s`;
}

function KpiCard({ label, value, icon, color = "info" }) {
  return (
    <div className="col-6 col-md-4 col-xl-2">
      <div className="hot-card p-3 h-100">
        <div className="d-flex align-items-center justify-content-between mb-1">
          <span className="small text-secondary">{label}</span>
          <i className={`bi ${icon} text-${color}`}></i>
        </div>
        <div className="fw-bold fs-4">{value}</div>
      </div>
    </div>
  );
}

export default function SitioWebAnalytics() {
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

  const [serviceAccountEmail, setServiceAccountEmail] = useState("");
  const [oauthStatus, setOauthStatus] = useState({
    configured: false,
    connected: false,
    email: null,
  });
  const [connectingGoogle, setConnectingGoogle] = useState(false);
  const [ga4Properties, setGa4Properties] = useState([]);
  const [loadingProperties, setLoadingProperties] = useState(false);
  const [manualMode, setManualMode] = useState(false);
  const [propertyIdInput, setPropertyIdInput] = useState("");
  const [days, setDays] = useState(28);
  const [savingConfig, setSavingConfig] = useState(false);
  const [loadingReport, setLoadingReport] = useState(false);
  const [report, setReport] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  const fetchReport = useCallback(
    async (overridePropId) => {
      const targetProp = (overridePropId ?? propertyIdInput)?.trim();
      if (!targetProp && !resolvedClientId) return;

      setLoadingReport(true);
      setErrorMsg("");
      try {
        const params = { days };
        if (resolvedClientId) params.idCliente = resolvedClientId;
        if (targetProp) params.propertyId = targetProp;

        const { data } = await api.get("/posicionamiento-web/analytics/reporte", {
          params,
        });
        setReport(data);
      } catch (err) {
        const msg =
          err?.response?.data?.message ||
          err?.message ||
          "No se pudo consultar Google Analytics 4.";
        const text = Array.isArray(msg) ? msg.join(", ") : msg;
        setErrorMsg(text);
        setReport(null);
      } finally {
        setLoadingReport(false);
      }
    },
    [resolvedClientId, days, propertyIdInput]
  );

  const fetchGa4Properties = useCallback(async () => {
    setLoadingProperties(true);
    try {
      const { data } = await api.get("/posicionamiento-web/analytics/properties");
      const list = Array.isArray(data?.properties) ? data.properties : [];
      setGa4Properties(list);
      if (list.length > 0) {
        setManualMode(false);
      }
    } catch {
      setGa4Properties([]);
    } finally {
      setLoadingProperties(false);
    }
  }, []);

  const fetchConfig = useCallback(async () => {
    try {
      const params = {};
      if (resolvedClientId) params.idCliente = resolvedClientId;
      const { data } = await api.get("/posicionamiento-web/analytics/config", {
        params,
      });
      setServiceAccountEmail(data?.serviceAccountEmail || "");
      if (data?.oauth) {
        setOauthStatus(data.oauth);
        if (data.oauth.connected) {
          fetchGa4Properties();
        }
      }
      const savedProp = data?.ga4_property_id || "";
      setPropertyIdInput(savedProp);
      if (savedProp) {
        fetchReport(savedProp);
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
        const msg = params.get("msg") || "No se pudo conectar con Google";
        toast.error(msg);
      }
      params.delete("google_oauth");
      params.delete("msg");
      const cleanQuery = params.toString();
      const nextUrl = `${window.location.pathname}${cleanQuery ? `?${cleanQuery}` : ""}`;
      window.history.replaceState({}, "", nextUrl);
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

  const handleDisconnectGoogle = async () => {
    try {
      await api.post("/posicionamiento-web/google/oauth/disconnect");
      toast.success("Cuenta de Google desconectada");
      setOauthStatus((prev) => ({ ...prev, connected: false, email: null }));
    } catch {
      toast.error("No se pudo desconectar la cuenta de Google.");
    }
  };

  const handleSaveAndLoad = async (e) => {
    e.preventDefault();
    const cleaned = propertyIdInput.trim().replace(/^properties\//i, "").replace(/\D/g, "");
    if (!cleaned) {
      toast.error("Ingresa un GA4 Property ID numérico (ej. 412345678).");
      return;
    }
    if (!resolvedClientId) {
      fetchReport(cleaned);
      return;
    }

    setSavingConfig(true);
    try {
      await api.put(`/posicionamiento-web/analytics/config/${resolvedClientId}`, {
        ga4_property_id: cleaned,
      });
      setPropertyIdInput(cleaned);
      toast.success("Property ID de GA4 guardado");
      await fetchReport(cleaned);
    } catch (err) {
      const msg =
        err?.response?.data?.message || "No se pudo guardar el Property ID.";
      toast.error(Array.isArray(msg) ? msg.join(", ") : msg);
    } finally {
      setSavingConfig(false);
    }
  };

  const handleCopyEmail = async () => {
    if (!serviceAccountEmail) return;
    try {
      await navigator.clipboard.writeText(serviceAccountEmail);
      toast.success("Correo de Cuenta de Servicio copiado");
    } catch {
      toast.error("No se pudo copiar");
    }
  };

  const summary = report?.summary || {};
  const channels = report?.channels || [];
  const topPages = report?.topPages || [];
  const devices = report?.devices || [];

  return (
    <div className="container-fluid px-3 px-lg-4 py-4 d-flex flex-column gap-4">
      <div className="hot-card p-4">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <div>
            <h4 className="fw-bold mb-1">
              <i className="bi bi-graph-up-arrow text-warning me-2"></i>
              Sitio Web — Google Analytics 4
            </h4>
            <p className="text-secondary small mb-0">
              Métricas reales de tráfico, adquisición, páginas vistas y eventos
              clave
              {activeClient
                ? ` · Cliente: ${activeClient.nombre_comercial || activeClient.nombre}`
                : ""}
              .
            </p>
          </div>
          <div className="d-flex flex-wrap align-items-center gap-2">
            {oauthStatus.connected ? (
              <div className="d-flex align-items-center gap-2 bg-success bg-opacity-10 border border-success border-opacity-50 rounded px-2 py-1">
                <i className="bi bi-google text-success"></i>
                <span className="small text-success fw-semibold">
                  {oauthStatus.email || "Google conectado"}
                </span>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-light py-0 px-2"
                  onClick={handleConnectGoogle}
                  disabled={connectingGoogle}
                  title="Reconectar o cambiar cuenta de Google"
                >
                  Cambiar
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-danger py-0 px-2"
                  onClick={handleDisconnectGoogle}
                  title="Desconectar cuenta de Google"
                >
                  <i className="bi bi-x-lg"></i>
                </button>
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
            {!oauthStatus.connected && serviceAccountEmail && (
              <div className="d-flex align-items-center gap-2 bg-dark bg-opacity-50 border border-secondary border-opacity-25 rounded px-2 py-1">
                <span className="small text-secondary">Lector GA4:</span>
                <code className="small text-info">{serviceAccountEmail}</code>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary py-0 px-2"
                  onClick={handleCopyEmail}
                  title="Copiar correo para agregar como Lector en GA4"
                >
                  <i className="bi bi-clipboard"></i>
                </button>
              </div>
            )}
          </div>
        </div>

        <form onSubmit={handleSaveAndLoad} className="row g-2 align-items-end">
          <div className="col-12 col-md-5">
            <div className="d-flex justify-content-between align-items-center mb-1">
              <label className="form-label small text-secondary mb-0">
                Propiedad de Google Analytics 4
              </label>
              {ga4Properties.length > 0 && (
                <button
                  type="button"
                  className="btn btn-link btn-sm p-0 text-decoration-none text-info"
                  onClick={() => setManualMode((v) => !v)}
                >
                  {manualMode ? "Usar lista" : "Ingresar ID manual"}
                </button>
              )}
            </div>
            {!manualMode && ga4Properties.length > 0 ? (
              <select
                className="form-select"
                value={propertyIdInput}
                onChange={(e) => setPropertyIdInput(e.target.value)}
              >
                <option value="">
                  {loadingProperties
                    ? "Cargando propiedades..."
                    : "-- Selecciona una propiedad GA4 --"}
                </option>
                {ga4Properties.map((p) => (
                  <option key={p.propertyId} value={p.propertyId}>
                    {p.displayName} ({p.accountName})
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                className="form-control"
                placeholder={
                  loadingProperties
                    ? "Cargando propiedades de Google..."
                    : "Ej. 412345678"
                }
                value={propertyIdInput}
                onChange={(e) => setPropertyIdInput(e.target.value)}
              />
            )}
            {propertyIdInput && (
              <div className="form-text text-secondary small mt-1">
                ID de propiedad: <code className="text-info">{propertyIdInput}</code>
              </div>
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
              label="Usuarios activos"
              value={summary.activeUsers?.toLocaleString("es-MX") ?? "0"}
              icon="bi-people"
              color="info"
            />
            <KpiCard
              label="Usuarios nuevos"
              value={summary.newUsers?.toLocaleString("es-MX") ?? "0"}
              icon="bi-person-plus"
              color="primary"
            />
            <KpiCard
              label="Sesiones"
              value={summary.sessions?.toLocaleString("es-MX") ?? "0"}
              icon="bi-activity"
              color="success"
            />
            <KpiCard
              label="Vistas de página"
              value={summary.screenPageViews?.toLocaleString("es-MX") ?? "0"}
              icon="bi-file-earmark-text"
              color="warning"
            />
            <KpiCard
              label="Interacción"
              value={`${summary.engagementRate ?? 0}%`}
              icon="bi-lightning"
              color="success"
            />
            <KpiCard
              label="Eventos clave"
              value={summary.keyEvents?.toLocaleString("es-MX") ?? "0"}
              icon="bi-bullseye"
              color="danger"
            />
          </div>

          <div className="row g-3">
            <div className="col-12 col-lg-6">
              <div className="hot-card p-3 h-100">
                <h6 className="fw-bold mb-3">
                  <i className="bi bi-diagram-3 text-info me-2"></i>
                  Canales de adquisición ({days} días)
                </h6>
                {channels.length === 0 ? (
                  <p className="text-secondary small mb-0">Sin datos.</p>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-dark table-sm align-middle small mb-0">
                      <thead>
                        <tr>
                          <th>Canal</th>
                          <th className="text-end">Sesiones</th>
                          <th className="text-end">Usuarios</th>
                          <th className="text-end">Eventos clave</th>
                        </tr>
                      </thead>
                      <tbody>
                        {channels.map((ch) => (
                          <tr key={ch.channel}>
                            <td className="fw-semibold">{ch.channel}</td>
                            <td className="text-end">
                              {ch.sessions.toLocaleString("es-MX")}
                            </td>
                            <td className="text-end">
                              {ch.activeUsers.toLocaleString("es-MX")}
                            </td>
                            <td className="text-end">
                              {ch.keyEvents.toLocaleString("es-MX")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            <div className="col-12 col-lg-6">
              <div className="hot-card p-3 h-100">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h6 className="fw-bold mb-0">
                    <i className="bi bi-phone text-warning me-2"></i>
                    Dispositivos
                  </h6>
                  <span className="small text-secondary">
                    Duración prom.:{" "}
                    <strong>
                      {formatDuration(summary.averageSessionDurationSec)}
                    </strong>
                  </span>
                </div>
                {devices.length === 0 ? (
                  <p className="text-secondary small mb-0">Sin datos.</p>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-dark table-sm align-middle small mb-0">
                      <thead>
                        <tr>
                          <th>Dispositivo</th>
                          <th className="text-end">Sesiones</th>
                          <th className="text-end">Usuarios activos</th>
                        </tr>
                      </thead>
                      <tbody>
                        {devices.map((d) => (
                          <tr key={d.device}>
                            <td className="text-capitalize fw-semibold">
                              {d.device}
                            </td>
                            <td className="text-end">
                              {d.sessions.toLocaleString("es-MX")}
                            </td>
                            <td className="text-end">
                              {d.activeUsers.toLocaleString("es-MX")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="hot-card p-3">
            <h6 className="fw-bold mb-3">
              <i className="bi bi-bar-chart-line text-success me-2"></i>
              Top páginas más visitadas
            </h6>
            {topPages.length === 0 ? (
              <p className="text-secondary small mb-0">Sin datos.</p>
            ) : (
              <div className="table-responsive">
                <table className="table table-dark table-hover table-sm align-middle small mb-0">
                  <thead>
                    <tr>
                      <th>Ruta</th>
                      <th>Título</th>
                      <th className="text-end">Vistas</th>
                      <th className="text-end">Usuarios</th>
                      <th className="text-end">Tiempo prom.</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topPages.map((p, idx) => (
                      <tr key={`${p.pagePath}-${idx}`}>
                        <td className="text-info">{p.pagePath}</td>
                        <td className="text-truncate" style={{ maxWidth: 300 }}>
                          {p.pageTitle}
                        </td>
                        <td className="text-end fw-semibold">
                          {p.views.toLocaleString("es-MX")}
                        </td>
                        <td className="text-end">
                          {p.activeUsers.toLocaleString("es-MX")}
                        </td>
                        <td className="text-end text-secondary">
                          {formatDuration(p.avgDurationSec)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
