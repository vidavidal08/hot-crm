export function formatDate(val) {
  if (!val) return "Sin actividad";
  const num = Number(val);
  const d = Number.isFinite(num) && num > 0 ? new Date(num * 1000) : new Date(val);
  return Number.isNaN(d.getTime()) ? String(val) : d.toLocaleString("es-MX");
}

export function formatUsd(val, decimals = 4) {
  const num = Number(val ?? 0);
  if (!Number.isFinite(num)) return "$0.0000";
  return `$${num.toFixed(decimals)}`;
}

export function formatMxn(usdVal, rate, decimals = 2) {
  if (!rate) return "—";
  const num = Number(usdVal ?? 0) * rate;
  if (!Number.isFinite(num)) return "—";
  return `$${num.toFixed(decimals)}`;
}

export function getEffectiveCostUsd(profile) {
  const actual = Number(profile?.stats?.actualCostUsd ?? 0);
  const est = Number(profile?.stats?.estimatedCostUsd ?? 0);
  return actual > 0 ? actual : est;
}

export function ProfileBadges({ profile }) {
  const runtime = (profile?.engine || profile?.runtime || "").toLowerCase();
  return (
    <div className="d-flex flex-wrap align-items-center gap-1">
      {runtime === "antigravity" && (
        <span className="badge rounded-1 border border-info text-info bg-info bg-opacity-10 fw-normal px-2 py-1">
          antigravity
        </span>
      )}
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

export function GatewayStatus({ status, version }) {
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

/**
 * Reusable agent monitoring card shared across Hermes and Antigravity agent views.
 */
export default function AgentCard({
  profile,
  mxnRate,
  visible,
  agentModels,
  savingModelId,
  restartingAgentId,
  deletingAgentId,
  thresholdDraft,
  savingThresholdId,
  canChat,
  renderModelOptgroups,
  onRestart,
  onDelete,
  onModelChange,
  onOpenSkills,
  onThresholdDraftChange,
  onSaveThreshold,
  onOpenSoul,
  onToggleReveal,
  onCopyEndpoint,
  onOpenChat,
  onOpenSessions,
  onOpenMessages,
  onOpenLogs,
}) {
  const costUsd = getEffectiveCostUsd(profile);
  const sessionsCount = profile.stats?.sessionsCount ?? 0;
  const messagesCount = profile.stats?.messagesCount ?? 0;
  const totalTokens = profile.stats?.totalTokens ?? 0;
  const platforms = Array.isArray(profile.platforms) ? profile.platforms : [];

  return (
    <div className="col-12 col-md-6 col-xl-4">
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
                {profile.location && (
                  <span className="badge rounded-1 border border-info-subtle text-info bg-info bg-opacity-10 fw-normal px-2 py-1">
                    <i className="bi bi-hdd-network me-1"></i>
                    {profile.location}
                  </span>
                )}
                {profile.clientName && (
                  <span className="badge bg-primary bg-opacity-15 text-primary border border-primary border-opacity-25 fw-normal px-2 py-1">
                    <i className="bi bi-building me-1"></i>
                    {profile.clientName}
                  </span>
                )}
              </div>
              <GatewayStatus status={profile.gatewayStatus} version={profile.version} />
            </div>
            <div className="d-flex align-items-center gap-1 flex-shrink-0">
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary rounded-circle d-inline-flex align-items-center justify-content-center"
                style={{ width: 32, height: 32 }}
                onClick={() => onRestart(profile)}
                disabled={restartingAgentId === profile.id}
                title="Reiniciar gateway de este agente"
                aria-label={`Reiniciar gateway de ${profile.name}`}
              >
                {restartingAgentId === profile.id ? (
                  <span
                    className="spinner-border spinner-border-sm"
                    role="status"
                    aria-hidden="true"
                  ></span>
                ) : (
                  <i className="bi bi-arrow-repeat"></i>
                )}
              </button>
              {!profile.isDefault && (
                <button
                  type="button"
                  className="btn btn-sm btn-outline-danger rounded-circle d-inline-flex align-items-center justify-content-center"
                  style={{ width: 32, height: 32 }}
                  onClick={() => onDelete(profile)}
                  disabled={deletingAgentId === profile.id}
                  title="Eliminar este agente"
                  aria-label={`Eliminar ${profile.name}`}
                >
                  <i className="bi bi-trash3"></i>
                </button>
              )}
            </div>
          </div>

          {/* 2. Modelo, Proveedor y Skills */}
          <div className="d-flex flex-wrap align-items-center gap-2 small mt-2">
            <div className="d-inline-flex align-items-center gap-1 bg-info bg-opacity-10 border border-info border-opacity-25 rounded px-2 py-1">
              <i className="bi bi-cpu text-info"></i>
              <select
                className="form-select form-select-sm border-0 bg-transparent text-info fw-normal py-0 ps-1 pe-4"
                style={{ width: "auto", maxWidth: 215, boxShadow: "none" }}
                value={profile.model || ""}
                onChange={(e) => onModelChange(profile.id, e.target.value)}
                disabled={savingModelId === profile.id}
                title="Modelo default fijo del agente (se guarda en config.yaml)"
                aria-label={`Modelo default de ${profile.name}`}
              >
                {renderModelOptgroups(agentModels, profile.model, false)}
              </select>
              {savingModelId === profile.id && (
                <span
                  className="spinner-border spinner-border-sm text-info"
                  role="status"
                  aria-hidden="true"
                ></span>
              )}
            </div>
            <button
              type="button"
              className="btn btn-sm bg-secondary bg-opacity-10 text-body border border-secondary-subtle fw-normal px-2 py-1"
              style={{ fontSize: "0.75rem", lineHeight: 1.2 }}
              onClick={() => onOpenSkills(profile)}
              title="Ver y activar/desactivar skills de este agente"
            >
              <i className="bi bi-lightning-charge me-1 text-warning"></i>
              {profile.skillsCount ?? 0} skills
            </button>
            <div
              className="d-inline-flex align-items-center gap-1 bg-warning bg-opacity-10 border border-warning border-opacity-25 rounded px-2 py-1"
              title="Umbral de compactación (compression.threshold_tokens en config.yaml). Vacío = automático."
            >
              <i className="bi bi-sliders2 text-warning"></i>
              <span className="text-secondary" style={{ fontSize: "0.72rem" }}>
                Umbral:
              </span>
              <input
                type="number"
                min={1000}
                step={5000}
                className="form-control form-control-sm border-0 bg-transparent text-body fw-semibold py-0 px-1"
                style={{ width: 82, fontSize: "0.75rem", boxShadow: "none" }}
                placeholder="Auto"
                value={
                  thresholdDraft !== undefined
                    ? thresholdDraft
                    : profile.compressionThresholdTokens != null
                      ? String(profile.compressionThresholdTokens)
                      : ""
                }
                onChange={(e) => onThresholdDraftChange(profile.id, e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    onSaveThreshold(profile);
                  }
                }}
                disabled={savingThresholdId === profile.id}
                aria-label={`Umbral de tokens de ${profile.name}`}
              />
              <button
                type="button"
                className="btn btn-sm btn-link p-0 text-warning text-decoration-none"
                onClick={() => onSaveThreshold(profile)}
                disabled={savingThresholdId === profile.id}
                title="Guardar threshold_tokens en config.yaml"
              >
                {savingThresholdId === profile.id ? (
                  <span
                    className="spinner-border spinner-border-sm"
                    role="status"
                    aria-hidden="true"
                  ></span>
                ) : (
                  <i className="bi bi-check-lg"></i>
                )}
              </button>
            </div>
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
                      className={`bi ${connected ? "bi-plug-fill" : "bi-plug"} me-1`}
                    ></i>
                    {pl.name}: {pl.state}
                  </span>
                );
              })}
            </div>
          )}

          {/* 3.5 Breve descripción / SOUL.md antes de datos extra */}
          {(profile.description || profile.soulMd) && (
            <div className="mt-2 p-2 rounded border border-secondary-subtle bg-secondary bg-opacity-10">
              <div className="d-flex align-items-center justify-content-between gap-2 mb-1">
                <span className="text-secondary fw-semibold" style={{ fontSize: "0.72rem" }}>
                  <i className="bi bi-file-earmark-text me-1 text-warning"></i>
                  Rol / Descripción (<code>SOUL.md</code>)
                </span>
                {profile.soulMd && (
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 text-warning text-decoration-none"
                    style={{ fontSize: "0.72rem" }}
                    onClick={() => onOpenSoul(profile)}
                  >
                    Ver SOUL.md
                  </button>
                )}
              </div>
              {profile.description && (
                <div
                  className="small text-body"
                  style={{
                    fontSize: "0.78rem",
                    display: "-webkit-box",
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: "vertical",
                    overflow: "hidden",
                  }}
                  title={profile.description}
                >
                  {profile.description}
                </div>
              )}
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
                onClick={() => onToggleReveal(profile.id)}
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
                        onClick={() => onCopyEndpoint(profile)}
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
              className="btn btn-sm btn-primary flex-fill"
              disabled={!canChat}
              onClick={() => onOpenChat(profile)}
              title={
                canChat
                  ? "Abrir ventana de diálogo con este agente"
                  : "api_server no disponible en este agente"
              }
            >
              <i className="bi bi-chat-dots-fill me-1"></i>
              Hablar
            </button>
            <button
              type="button"
              className="btn btn-sm btn-outline-info flex-fill"
              onClick={() => onOpenSessions(profile)}
            >
              <i className="bi bi-collection me-1"></i>
              Sesiones
            </button>
            <button
              type="button"
              className="btn btn-sm btn-outline-success flex-fill"
              onClick={() => onOpenMessages(profile)}
            >
              <i className="bi bi-chat-left-text me-1"></i>
              Mensajes
            </button>
            <button
              type="button"
              className="btn btn-sm btn-outline-warning"
              onClick={() => onOpenLogs(profile)}
              title="Ver logs recientes de este agente"
            >
              <i className="bi bi-terminal me-1"></i>
              Logs
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
