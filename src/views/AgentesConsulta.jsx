import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../services/api";
import { fetchUsdToMxnRate } from "../services/exchangeRate";
import HotTable from "../componentes/HotTable";

function formatDate(val) {
  if (!val) return "Sin actividad";
  const num = Number(val);
  const d = Number.isFinite(num) && num > 0 ? new Date(num * 1000) : new Date(val);
  return Number.isNaN(d.getTime()) ? String(val) : d.toLocaleString("es-MX");
}

function formatUsd(val, decimals = 4) {
  const num = Number(val ?? 0);
  if (!Number.isFinite(num)) return "$0.0000";
  return `$${num.toFixed(decimals)}`;
}

function formatMxn(usdVal, rate, decimals = 2) {
  if (!rate) return "—";
  const num = Number(usdVal ?? 0) * rate;
  if (!Number.isFinite(num)) return "—";
  return `$${num.toFixed(decimals)}`;
}

function getEffectiveCostUsd(profile) {
  const actual = Number(profile?.stats?.actualCostUsd ?? 0);
  const est = Number(profile?.stats?.estimatedCostUsd ?? 0);
  return actual > 0 ? actual : est;
}

function ProfileBadges({ profile }) {
  return (
    <div className="d-flex flex-wrap align-items-center gap-1">
      {profile.isDefault && (
        <span className="badge rounded-1 border border-secondary-subtle text-secondary bg-transparent fw-normal px-2 py-1">
          predeterminado
        </span>
      )}
      {profile.isActive && (
        <span className="badge rounded-1 border border-success text-success bg-success bg-opacity-10 fw-normal px-2 py-1">
          active
        </span>
      )}
      {profile.hasEnv && (
        <span className="badge rounded-1 border border-secondary-subtle text-secondary bg-transparent fw-normal px-2 py-1">
          env
        </span>
      )}
    </div>
  );
}

function GatewayStatus({ status, version }) {
  const isRunning = status === "running";
  return (
    <div className="d-flex align-items-center justify-content-between gap-2">
      <div
        className={`d-inline-flex align-items-center gap-2 small fw-medium ${
          isRunning ? "text-success" : "text-warning"
        }`}
      >
        <span
          className="rounded-circle d-inline-block"
          style={{
            width: 8,
            height: 8,
            backgroundColor: isRunning ? "var(--bs-success)" : "var(--bs-warning)",
          }}
        />
        <span>{isRunning ? "Gateway running" : "Gateway stopped"}</span>
      </div>
      {version ? (
        <span className="badge bg-secondary bg-opacity-25 text-secondary fw-normal">
          v{version}
        </span>
      ) : null}
    </div>
  );
}

export default function AgentesConsulta() {
  const navigate = useNavigate();
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState("cards"); // "cards" | "list"
  const [search, setSearch] = useState("");
  const [mxnRate, setMxnRate] = useState(null);
  const [showAllSensitive, setShowAllSensitive] = useState(false);
  const [revealedMap, setRevealedMap] = useState({});

  const loadProfiles = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/hermes-agentes-monitoring/hermes/profiles");
      const list = Array.isArray(data?.profiles) ? data.profiles : [];
      setProfiles(list);
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      toast.error(`Error cargando agentes: ${msg}`);
      setProfiles([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfiles();
    fetchUsdToMxnRate()
      .then(setMxnRate)
      .catch(() => {});
  }, []);

  const isRevealed = (id) => showAllSensitive || Boolean(revealedMap[id]);

  const toggleRevealCard = (id) => {
    if (showAllSensitive) {
      setShowAllSensitive(false);
    }
    setRevealedMap((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const toggleAllSensitive = () => {
    const next = !showAllSensitive;
    setShowAllSensitive(next);
    if (!next) {
      setRevealedMap({});
    }
  };

  const copyEndpoint = async (profile) => {
    const url = profile.listenerBase || (profile.port ? `http://127.0.0.1:${profile.port}` : null);
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      toast.success(`Endpoint copiado: ${url}`);
    } catch {
      toast.error("No se pudo copiar al portapapeles");
    }
  };

  const activeProfile = useMemo(
    () => profiles.find((p) => p.isActive) || profiles[0] || null,
    [profiles]
  );

  const defaultProfile = useMemo(
    () => profiles.find((p) => p.isDefault) || null,
    [profiles]
  );

  const filteredProfiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return profiles;
    return profiles.filter(
      (p) =>
        String(p.name || "").toLowerCase().includes(q) ||
        String(p.id || "").toLowerCase().includes(q) ||
        String(p.model || "").toLowerCase().includes(q) ||
        String(p.provider || "").toLowerCase().includes(q) ||
        String(p.profilePath || p.dbPath || "").toLowerCase().includes(q)
    );
  }, [profiles, search]);

  const listColumns = [
    {
      key: "name",
      label: "Agente",
      sticky: true,
      headerClassName: "hot-session-col",
      cellClassName: "hot-session-col",
      render: (p) => (
        <div className="d-flex flex-column gap-1">
          <span className="fw-bold">{p.name}</span>
          <ProfileBadges profile={p} />
        </div>
      ),
    },
    {
      key: "gatewayStatus",
      label: "Estado",
      render: (p) => <GatewayStatus status={p.gatewayStatus} version={p.version} />,
    },
    {
      key: "port",
      label: "Puerto",
      align: "center",
      sortValue: (p) => p.port ?? 0,
      render: (p) => {
        const visible = isRevealed(p.id);
        return (
          <div className="d-inline-flex align-items-center gap-1">
            <code className={visible ? "text-info fw-semibold" : "text-secondary"}>
              {visible ? (p.port ? `:${p.port}` : "N/A") : "••••"}
            </code>
            <button
              type="button"
              className="btn btn-sm btn-link p-0 text-secondary"
              onClick={() => toggleRevealCard(p.id)}
              title={visible ? "Ocultar" : "Mostrar"}
            >
              <i className={`bi ${visible ? "bi-eye-slash" : "bi-eye"}`}></i>
            </button>
          </div>
        );
      },
    },
    {
      key: "model",
      label: "Modelo",
      render: (p) => (
        <span className="small">
          {p.model || "—"} {p.provider ? <span className="text-secondary">({p.provider})</span> : null}
        </span>
      ),
    },
    {
      key: "sessionsCount",
      label: "Sesiones",
      align: "end",
      sortValue: (p) => p.stats?.sessionsCount ?? 0,
      cellClassName: "fw-semibold",
      render: (p) => (p.stats?.sessionsCount ?? 0).toLocaleString("es-MX"),
    },
    {
      key: "messagesCount",
      label: "Mensajes",
      align: "end",
      sortValue: (p) => p.stats?.messagesCount ?? 0,
      cellClassName: "text-info fw-semibold",
      render: (p) => (p.stats?.messagesCount ?? 0).toLocaleString("es-MX"),
    },
    {
      key: "cost",
      label: "Consumo ($MXN / $USD)",
      align: "end",
      sortValue: (p) => getEffectiveCostUsd(p),
      render: (p) => {
        const visible = isRevealed(p.id);
        if (!visible) {
          return <span className="text-secondary font-monospace">••••••</span>;
        }
        const costUsd = getEffectiveCostUsd(p);
        return (
          <div className="text-nowrap">
            <span className="text-success fw-semibold">
              {mxnRate ? `${formatMxn(costUsd, mxnRate)} MXN` : "—"}
            </span>
            <div className="text-secondary" style={{ fontSize: "0.72rem" }}>
              {formatUsd(costUsd)} USD
            </div>
          </div>
        );
      },
    },
    {
      key: "skillsCount",
      label: "Skills",
      align: "center",
      render: (p) => p.skillsCount ?? 0,
    },
    {
      key: "actions",
      label: "Acciones",
      align: "end",
      resizable: false,
      sortable: false,
      render: () => (
        <div className="d-inline-flex gap-1">
          <button
            type="button"
            className="btn btn-sm btn-outline-info py-0 px-2"
            onClick={() => navigate(`/crm/agentes-monitoring/sesiones?agentId=${encodeURIComponent(p.id)}`)}
          >
            Sesiones
          </button>
          <button
            type="button"
            className="btn btn-sm btn-outline-success py-0 px-2"
            onClick={() => navigate(`/crm/agentes-monitoring/mensajes?agentId=${encodeURIComponent(p.id)}`)}
          >
            Mensajes
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      {/* Banner de perfil activo real */}
      <div
        className="hot-card px-3 py-2 mb-4 d-flex flex-wrap align-items-center justify-content-between gap-2"
        style={{ borderColor: "rgba(34, 197, 94, 0.35)" }}
      >
        <div className="d-flex align-items-center gap-2 small">
          <i className="bi bi-check-circle-fill text-success"></i>
          <span className="text-secondary">Perfil activo en servidor:</span>
          <span className="fw-bold">{activeProfile?.name || "—"}</span>
          {defaultProfile ? (
            <span className="text-secondary font-monospace">
              (default: {defaultProfile.id})
            </span>
          ) : null}
        </div>
        <span className="badge bg-success bg-opacity-25 text-success fw-normal">
          Datos Reales (Hermes)
        </span>
      </div>

      {/* Cabecera: Agentes + controles */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
        <div className="d-flex align-items-center gap-2">
          <i className="bi bi-cpu fs-5 text-info"></i>
          <h5 className="fw-bold mb-0">
            Agentes Registrados ({filteredProfiles.length})
          </h5>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2">
          <button
            type="button"
            className={`btn btn-sm d-flex align-items-center gap-1 ${
              showAllSensitive ? "btn-warning" : "btn-outline-secondary"
            }`}
            onClick={toggleAllSensitive}
            title="Mostrar u ocultar datos extra (puerto, consumo y ruta)"
          >
            <i className={`bi ${showAllSensitive ? "bi-eye-slash" : "bi-eye"}`}></i>
            {showAllSensitive ? "Ocultar datos extra" : "Ver datos extra"}
          </button>

          <button
            type="button"
            className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1"
            onClick={loadProfiles}
            disabled={loading}
          >
            <i className={`bi bi-arrow-clockwise ${loading ? "spinner-border spinner-border-sm" : ""}`}></i>
            Actualizar
          </button>

          {viewMode === "cards" && (
            <div className="input-group input-group-sm" style={{ width: 230 }}>
              <span className="input-group-text bg-transparent border-secondary-subtle text-secondary">
                <i className="bi bi-search"></i>
              </span>
              <input
                type="text"
                className="form-control border-secondary-subtle"
                placeholder="Buscar agente o modelo..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          )}

          <div
            className="btn-group btn-group-sm"
            role="group"
            aria-label="Cambiar modo de vista"
          >
            <button
              type="button"
              className={`btn ${viewMode === "cards" ? "btn-primary" : "btn-outline-secondary"}`}
              onClick={() => setViewMode("cards")}
              title="Vista en tarjetas"
            >
              <i className="bi bi-grid-3x2-gap me-1"></i>
              Tarjetas
            </button>
            <button
              type="button"
              className={`btn ${viewMode === "list" ? "btn-primary" : "btn-outline-secondary"}`}
              onClick={() => setViewMode("list")}
              title="Vista en lista"
            >
              <i className="bi bi-list-ul me-1"></i>
              Lista
            </button>
          </div>
        </div>
      </div>

      {/* Estado de carga / vacío */}
      {loading && profiles.length === 0 ? (
        <div className="hot-card p-5 text-center text-secondary">
          <div className="spinner-border spinner-border-sm me-2"></div>
          Consultando agentes reales en el servidor...
        </div>
      ) : filteredProfiles.length === 0 && viewMode === "cards" ? (
        <div className="hot-card p-4 text-center text-secondary">
          <i className="bi bi-robot fs-2 d-block mb-2 opacity-50"></i>
          No se encontraron agentes que coincidan con &ldquo;{search}&rdquo;.
        </div>
      ) : viewMode === "cards" ? (
        /* MODO TARJETA */
        <div className="row g-3">
          {filteredProfiles.map((profile) => {
            const visible = isRevealed(profile.id);
            const costUsd = getEffectiveCostUsd(profile);
            const sessionsCount = profile.stats?.sessionsCount ?? 0;
            const messagesCount = profile.stats?.messagesCount ?? 0;
            const totalTokens = profile.stats?.totalTokens ?? 0;
            const platforms = Array.isArray(profile.platforms) ? profile.platforms : [];

            return (
              <div key={profile.id} className="col-12 col-md-6 col-xl-4">
                <div
                  className="hot-card p-3 h-100 d-flex flex-column justify-content-between gap-3"
                  style={
                    profile.isActive
                      ? { borderColor: "rgba(34, 197, 94, 0.45)" }
                      : undefined
                  }
                >
                  {/* 1. Cabecera del agente */}
                  <div>
                    <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                      <div className="d-flex flex-column gap-1">
                        <div className="d-flex flex-wrap align-items-center gap-2">
                          <span className="fw-bold fs-5">{profile.name}</span>
                          <ProfileBadges profile={profile} />
                        </div>
                        <GatewayStatus status={profile.gatewayStatus} version={profile.version} />
                      </div>
                    </div>

                    {/* 2. Modelo, Proveedor y Skills */}
                    <div className="d-flex flex-wrap align-items-center gap-2 small mt-2">
                      <span className="badge bg-info bg-opacity-10 text-info border border-info border-opacity-25 fw-normal px-2 py-1">
                        <i className="bi bi-cpu me-1"></i>
                        {profile.model || "Sin modelo"}
                        {profile.provider ? ` · ${profile.provider}` : ""}
                      </span>
                      <span className="badge bg-secondary bg-opacity-10 text-body border border-secondary-subtle fw-normal px-2 py-1">
                        <i className="bi bi-lightning-charge me-1 text-warning"></i>
                        {profile.skillsCount ?? 0} skills
                      </span>
                    </div>

                    {/* 3. Canales conectados */}
                    {platforms.length > 0 && (
                      <div className="d-flex flex-wrap align-items-center gap-1 mt-2">
                        {platforms.map((pl) => {
                          const connected = pl.state === "connected";
                          return (
                            <span
                              key={pl.name}
                              className={`badge rounded-pill fw-normal px-2 py-1 ${
                                connected
                                  ? "bg-success bg-opacity-25 text-success"
                                  : "bg-secondary bg-opacity-10 text-secondary"
                              }`}
                              style={{ fontSize: "0.72rem" }}
                            >
                              <i
                                className={`bi ${
                                  connected ? "bi-plug-fill" : "bi-plug"
                                } me-1`}
                              ></i>
                              {pl.name}: {pl.state}
                            </span>
                          );
                        })}
                      </div>
                    )}

                    {/* 4. Bloque protegido con ojito (Puerto, Consumo y Ruta) */}
                    <div className="rounded-3 border border-secondary-subtle p-2 px-3 mt-3 bg-body-tertiary bg-opacity-25">
                      <div className="d-flex align-items-center justify-content-between mb-2">
                        <span className="text-secondary fw-semibold" style={{ fontSize: "0.72rem" }}>
                          <i className="bi bi-shield-lock me-1"></i>
                          DATOS EXTRA
                        </span>
                        <button
                          type="button"
                          className="btn btn-sm btn-link p-0 text-secondary text-decoration-none"
                          onClick={() => toggleRevealCard(profile.id)}
                          title={visible ? "Ocultar datos extra" : "Mostrar datos extra"}
                        >
                          <i className={`bi ${visible ? "bi-eye-slash text-warning" : "bi-eye"} fs-6`}></i>
                        </button>
                      </div>

                      <div className="row g-2 small">
                        <div className="col-5">
                          <div className="text-secondary" style={{ fontSize: "0.72rem" }}>
                            Puerto Gateway
                          </div>
                          {visible ? (
                            <div className="d-flex align-items-center gap-1">
                              <code className="fw-bold text-info fs-6">
                                {profile.port ? `:${profile.port}` : "N/A"}
                              </code>
                              {profile.port ? (
                                <button
                                  type="button"
                                  className="btn btn-sm btn-link p-0 text-secondary"
                                  onClick={() => copyEndpoint(profile)}
                                  title={`Copiar ${profile.listenerBase || `http://127.0.0.1:${profile.port}`}`}
                                >
                                  <i className="bi bi-clipboard"></i>
                                </button>
                              ) : null}
                            </div>
                          ) : (
                            <div className="font-monospace text-secondary fw-semibold">••••</div>
                          )}
                        </div>

                        <div className="col-7 text-end">
                          <div className="text-secondary" style={{ fontSize: "0.72rem" }}>
                            Consumo acumulado
                          </div>
                          {visible ? (
                            <div>
                              <div className="fw-bold text-success">
                                {mxnRate ? `${formatMxn(costUsd, mxnRate)} MXN` : `${formatUsd(costUsd)} USD`}
                              </div>
                              <div className="text-secondary" style={{ fontSize: "0.72rem" }}>
                                {formatUsd(costUsd)} USD · {totalTokens.toLocaleString("es-MX")} tok
                              </div>
                            </div>
                          ) : (
                            <div className="font-monospace text-secondary fw-semibold">••••••</div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* 5. Resumen de actividad */}
                    <div className="row g-2 text-center mt-2">
                      <div className="col-4">
                        <div className="rounded-2 border border-secondary-subtle py-2 px-1">
                          <div className="text-secondary" style={{ fontSize: "0.7rem" }}>
                            Sesiones
                          </div>
                          <div className="fw-bold">{sessionsCount.toLocaleString("es-MX")}</div>
                        </div>
                      </div>
                      <div className="col-4">
                        <div className="rounded-2 border border-secondary-subtle py-2 px-1">
                          <div className="text-secondary" style={{ fontSize: "0.7rem" }}>
                            Mensajes
                          </div>
                          <div className="fw-bold text-info">{messagesCount.toLocaleString("es-MX")}</div>
                        </div>
                      </div>
                      <div className="col-4">
                        <div className="rounded-2 border border-secondary-subtle py-2 px-1">
                          <div className="text-secondary" style={{ fontSize: "0.7rem" }}>
                            Hoy (req/msg)
                          </div>
                          <div className="fw-bold">
                            {profile.metricsToday
                              ? `${profile.metricsToday.requests}/${profile.metricsToday.messages}`
                              : "0/0"}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 6. Pie de tarjeta: última actividad, ruta y accesos rápidos */}
                  <div className="small pt-2 border-top border-secondary-subtle d-flex flex-column gap-2">
                    <div className="d-flex justify-content-between text-secondary" style={{ fontSize: "0.75rem" }}>
                      <span>Última actividad:</span>
                      <span className="text-body">{formatDate(profile.stats?.lastActivity)}</span>
                    </div>
                    <div
                      className="font-monospace text-secondary text-truncate"
                      style={{ fontSize: "0.73rem" }}
                      title={visible ? profile.profilePath || profile.dbPath : "Ruta oculta"}
                    >
                      {visible ? profile.profilePath || profile.dbPath : "••••••••••••"}
                    </div>
                    <div className="d-flex gap-2 mt-1">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-info flex-fill"
                        onClick={() => navigate(`/crm/agentes-monitoring/sesiones?agentId=${encodeURIComponent(profile.id)}`)}
                      >
                        <i className="bi bi-collection me-1"></i>
                        Sesiones
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-success flex-fill"
                        onClick={() => navigate(`/crm/agentes-monitoring/mensajes?agentId=${encodeURIComponent(profile.id)}`)}
                      >
                        <i className="bi bi-chat-left-text me-1"></i>
                        Mensajes
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* MODO LISTA con HotTable */
        <div className="hot-card p-3">
          <HotTable
            columns={listColumns}
            data={filteredProfiles}
            rowKey="id"
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder="Buscar agente, modelo o proveedor..."
            loading={loading}
            loadingText="Consultando agentes reales..."
            emptyText="No se encontraron agentes registrados."
          />
        </div>
      )}
    </div>
  );
}
