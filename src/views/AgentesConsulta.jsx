import { useMemo, useState } from "react";
import toast from "react-hot-toast";

const INITIAL_PROFILES = [
  {
    id: "default",
    name: "default",
    isDefault: true,
    isActive: false,
    isAlias: false,
    hasEnv: true,
    gatewayStatus: "running",
    description: "",
    model: "gemini-3.5-flash-lite (gemini)",
    skillsCount: 44,
    path: "/root/.hermes",
  },
  {
    id: "agente-torre-brasil",
    name: "agente-torre-brasil",
    isDefault: false,
    isActive: true,
    isAlias: true,
    hasEnv: true,
    gatewayStatus: "running",
    description: "",
    model: "gemini-3.5-flash-lite (gemini)",
    skillsCount: 44,
    path: "/root/.hermes/profiles/agente-torre-brasil",
  },
  {
    id: "agente-ventas-mx",
    name: "agente-ventas-mx",
    isDefault: false,
    isActive: false,
    isAlias: true,
    hasEnv: true,
    gatewayStatus: "running",
    description: "Seguimiento comercial y calificación de leads B2B",
    model: "gemini-3.5-flash (gemini)",
    skillsCount: 38,
    path: "/root/.hermes/profiles/agente-ventas-mx",
  },
  {
    id: "agente-prospeccion-latam",
    name: "agente-prospeccion-latam",
    isDefault: false,
    isActive: false,
    isAlias: false,
    hasEnv: true,
    gatewayStatus: "stopped",
    description: "Escaneo automatizado de prospectos en LinkedIn y Apollo",
    model: "gemini-3.5-flash-lite (gemini)",
    skillsCount: 29,
    path: "/root/.hermes/profiles/agente-prospeccion-latam",
  },
];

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
      {profile.isAlias && (
        <span className="badge rounded-1 border border-secondary-subtle text-secondary bg-transparent fw-normal px-2 py-1">
          alias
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

function GatewayStatus({ status }) {
  const isRunning = status === "running";
  return (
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
  );
}

function ProfileActionsMenu({ profile, onActivate, onToggleGateway }) {
  return (
    <div className="dropdown">
      <button
        type="button"
        className="btn btn-sm btn-link text-secondary p-1 text-decoration-none"
        data-bs-toggle="dropdown"
        aria-expanded="false"
        title="Acciones del perfil"
      >
        <i className="bi bi-three-dots-vertical fs-6"></i>
      </button>
      <ul className="dropdown-menu dropdown-menu-end shadow-sm">
        {!profile.isActive && (
          <li>
            <button
              type="button"
              className="dropdown-item"
              onClick={() => onActivate(profile.id)}
            >
              <i className="bi bi-check-circle me-2 text-success"></i>
              Activar perfil
            </button>
          </li>
        )}
        <li>
          <button
            type="button"
            className="dropdown-item"
            onClick={() => onToggleGateway(profile.id)}
          >
            <i
              className={`bi ${
                profile.gatewayStatus === "running"
                  ? "bi-arrow-repeat text-info"
                  : "bi-play-circle text-success"
              } me-2`}
            ></i>
            {profile.gatewayStatus === "running"
              ? "Reiniciar Gateway"
              : "Iniciar Gateway"}
          </button>
        </li>
        <li>
          <button
            type="button"
            className="dropdown-item"
            onClick={() => toast(`Inspeccionando logs de ${profile.name} (dummy)`)}
          >
            <i className="bi bi-terminal me-2 text-secondary"></i>
            Ver logs
          </button>
        </li>
      </ul>
    </div>
  );
}

export default function AgentesConsulta() {
  const [profiles, setProfiles] = useState(INITIAL_PROFILES);
  const [viewMode, setViewMode] = useState("cards"); // "cards" | "list"
  const [search, setSearch] = useState("");

  const activeProfile = useMemo(
    () => profiles.find((p) => p.isActive) || profiles[0],
    [profiles]
  );

  const defaultProfile = useMemo(
    () => profiles.find((p) => p.isDefault) || profiles[0],
    [profiles]
  );

  const filteredProfiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return profiles;
    return profiles.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.model.toLowerCase().includes(q) ||
        p.path.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
    );
  }, [profiles, search]);

  const handleActivate = (id) => {
    setProfiles((prev) =>
      prev.map((p) => ({
        ...p,
        isActive: p.id === id,
      }))
    );
    const target = profiles.find((p) => p.id === id);
    if (target) {
      toast.success(`Perfil activo cambiado a ${target.name}`);
    }
  };

  const handleToggleGateway = (id) => {
    setProfiles((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              gatewayStatus: p.gatewayStatus === "running" ? "running" : "running",
            }
          : p
      )
    );
    const target = profiles.find((p) => p.id === id);
    if (target) {
      toast.success(
        target.gatewayStatus === "running"
          ? `Gateway de ${target.name} reiniciado`
          : `Gateway de ${target.name} iniciado`
      );
    }
  };

  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      {/* Banner de perfil activo (estilo consola) */}
      <div
        className="hot-card px-3 py-2 mb-4 d-flex flex-wrap align-items-center justify-content-between gap-2"
        style={{ borderColor: "rgba(34, 197, 94, 0.35)" }}
      >
        <div className="d-flex align-items-center gap-2 small">
          <i className="bi bi-check-lg text-success fw-bold"></i>
          <span className="text-secondary">Active profile:</span>
          <span className="fw-bold">{activeProfile?.name}</span>
          {defaultProfile && (
            <span className="text-secondary font-monospace">
              ({defaultProfile.name})
            </span>
          )}
        </div>
        <span className="badge bg-secondary bg-opacity-25 text-secondary fw-normal">
          Vista dummy · Hermes
        </span>
      </div>

      {/* Cabecera: Perfiles (N) + búsqueda + toggle Tarjeta / Lista */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
        <div className="d-flex align-items-center gap-2">
          <i className="bi bi-people fs-5 text-secondary"></i>
          <h5 className="fw-bold mb-0 font-monospace">
            Perfiles ({filteredProfiles.length})
          </h5>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2">
          <div className="input-group input-group-sm" style={{ width: 240 }}>
            <span className="input-group-text bg-transparent border-secondary-subtle text-secondary">
              <i className="bi bi-search"></i>
            </span>
            <input
              type="text"
              className="form-control border-secondary-subtle"
              placeholder="Buscar perfil o modelo..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div
            className="btn-group btn-group-sm"
            role="group"
            aria-label="Cambiar modo de vista"
          >
            <button
              type="button"
              className={`btn ${
                viewMode === "cards"
                  ? "btn-primary"
                  : "btn-outline-secondary"
              }`}
              onClick={() => setViewMode("cards")}
              title="Vista en tarjetas"
            >
              <i className="bi bi-grid-3x2-gap me-1"></i>
              Tarjetas
            </button>
            <button
              type="button"
              className={`btn ${
                viewMode === "list"
                  ? "btn-primary"
                  : "btn-outline-secondary"
              }`}
              onClick={() => setViewMode("list")}
              title="Vista en lista"
            >
              <i className="bi bi-list-ul me-1"></i>
              Lista
            </button>
          </div>
        </div>
      </div>

      {/* Contenido vacío */}
      {filteredProfiles.length === 0 ? (
        <div className="hot-card p-4 text-center text-secondary">
          <i className="bi bi-robot fs-2 d-block mb-2 opacity-50"></i>
          No se encontraron perfiles que coincidan con &ldquo;{search}&rdquo;.
        </div>
      ) : viewMode === "cards" ? (
        /* MODO TARJETA (por defecto) */
        <div className="row g-3">
          {filteredProfiles.map((profile) => (
            <div key={profile.id} className="col-12 col-sm-6 col-lg-4 col-xl-3">
              <div
                className="hot-card p-3 h-100 d-flex flex-column justify-content-between"
                style={
                  profile.isActive
                    ? { borderColor: "rgba(34, 197, 94, 0.45)" }
                    : undefined
                }
              >
                <div>
                  <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                    <div className="d-flex flex-wrap align-items-center gap-2">
                      <span className="fw-bold fs-6">{profile.name}</span>
                      <ProfileBadges profile={profile} />
                    </div>
                    <ProfileActionsMenu
                      profile={profile}
                      onActivate={handleActivate}
                      onToggleGateway={handleToggleGateway}
                    />
                  </div>

                  <div className="mb-2">
                    <GatewayStatus status={profile.gatewayStatus} />
                  </div>

                  <p className="text-secondary fst-italic small mb-3">
                    {profile.description || "No description"}
                  </p>
                </div>

                <div className="small d-flex flex-column gap-1 pt-2 border-top border-secondary-subtle">
                  <div>
                    <span className="text-secondary">Modelo: </span>
                    <span className="fw-medium">{profile.model}</span>
                  </div>
                  <div>
                    <span className="text-secondary">Habilidades: </span>
                    <span className="fw-medium">{profile.skillsCount}</span>
                  </div>
                  <div className="font-monospace fw-semibold text-break mt-1">
                    {profile.path}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* MODO LISTA */
        <div className="hot-card overflow-hidden">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr className="small text-secondary">
                  <th className="ps-3">Perfil</th>
                  <th>Estado</th>
                  <th>Descripción</th>
                  <th>Modelo</th>
                  <th className="text-center">Habilidades</th>
                  <th>Ruta</th>
                  <th className="text-end pe-3">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredProfiles.map((profile) => (
                  <tr key={profile.id}>
                    <td className="ps-3">
                      <div className="d-flex flex-column gap-1">
                        <span className="fw-bold">{profile.name}</span>
                        <ProfileBadges profile={profile} />
                      </div>
                    </td>
                    <td>
                      <GatewayStatus status={profile.gatewayStatus} />
                    </td>
                    <td className="small text-secondary fst-italic">
                      {profile.description || "No description"}
                    </td>
                    <td className="small">{profile.model}</td>
                    <td className="text-center fw-semibold small">
                      {profile.skillsCount}
                    </td>
                    <td className="font-monospace small text-break">
                      {profile.path}
                    </td>
                    <td className="text-end pe-3">
                      <div className="d-inline-flex align-items-center gap-1">
                        {!profile.isActive && (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-success py-0 px-2"
                            onClick={() => handleActivate(profile.id)}
                          >
                            Activar
                          </button>
                        )}
                        <ProfileActionsMenu
                          profile={profile}
                          onActivate={handleActivate}
                          onToggleGateway={handleToggleGateway}
                        />
                      </div>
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
