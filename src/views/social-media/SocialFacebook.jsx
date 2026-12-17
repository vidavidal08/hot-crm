import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useClient } from "../../context/ClientContext";
import socialMediaService from "../../services/socialMediaService";

const VIEW_MODE_KEY = "hot_crm_social_facebook_view";

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CL";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function ClientAvatar({ client, size = 72, rounded = "rounded-3" }) {
  const [imgError, setImgError] = useState(false);
  const displayName =
    client.nombre_comercial || client.nombre_negocio || client.nombre_contacto || "Cliente";
  const hasLogo = Boolean(client.logo_url) && !imgError;

  return (
    <div
      className={`flex-shrink-0 ${rounded} border border-secondary-subtle overflow-hidden d-flex align-items-center justify-content-center bg-dark text-warning fw-bold`}
      style={{
        width: size,
        height: size,
        fontSize: size >= 64 ? "1.35rem" : "0.95rem",
      }}
    >
      {hasLogo ? (
        <img
          src={client.logo_url}
          alt={displayName}
          className="w-100 h-100"
          style={{ objectFit: "cover" }}
          onError={() => setImgError(true)}
        />
      ) : (
        <span>{getInitials(displayName)}</span>
      )}
    </div>
  );
}

export default function SocialFacebook() {
  const navigate = useNavigate();
  const { clients: contextClients, selectedClientId, isAllClients } = useClient();

  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState(() => {
    const saved = localStorage.getItem(VIEW_MODE_KEY);
    return saved === "list" ? "list" : "cards";
  });

  const handleViewModeChange = (mode) => {
    setViewMode(mode);
    localStorage.setItem(VIEW_MODE_KEY, mode);
  };

  const fetchClients = useCallback(async () => {
    setLoading(true);
    try {
      const data = await socialMediaService.getFacebookClientes(
        isAllClients ? undefined : selectedClientId
      );
      setClients(data);
    } catch (error) {
      console.warn(
        "Endpoint /social-media/facebook/clientes no disponible aún, usando fallback de clientes:",
        error?.response?.status || error?.message
      );
      const baseClients = Array.isArray(contextClients) ? contextClients : [];
      if (baseClients.length > 0) {
        setClients(baseClients);
      } else {
        toast.error("No se pudieron cargar los clientes de Facebook");
      }
    } finally {
      setLoading(false);
    }
  }, [isAllClients, selectedClientId, contextClients]);

  useEffect(() => {
    fetchClients();
  }, [fetchClients]);

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients.filter((c) => {
      if (!isAllClients && String(c.id_cliente) !== String(selectedClientId)) {
        return false;
      }
      if (!q) return true;
      return (
        (c.nombre_comercial || "").toLowerCase().includes(q) ||
        (c.nombre_negocio || "").toLowerCase().includes(q) ||
        (c.nombre_contacto || "").toLowerCase().includes(q) ||
        (c.categoria || "").toLowerCase().includes(q)
      );
    });
  }, [clients, search, isAllClients, selectedClientId]);

  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      {/* Encabezado y controles */}
      <div className="hot-card p-3 p-md-4 mb-4">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div>
            <h4 className="fw-bold mb-1 d-flex align-items-center gap-2">
              <i className="bi bi-facebook text-primary"></i>
              <span>Social Media — Facebook</span>
            </h4>
            <p className="text-secondary small mb-0">
              Selecciona un cliente para gestionar su página de Facebook, logo y publicaciones.
            </p>
          </div>

          <div className="d-flex flex-wrap align-items-center gap-2">
            {/* Buscador */}
            <div className="input-group input-group-sm" style={{ width: 240 }}>
              <span className="input-group-text bg-transparent border-secondary-subtle text-secondary">
                <i className="bi bi-search"></i>
              </span>
              <input
                type="text"
                className="form-control border-secondary-subtle"
                placeholder="Buscar cliente..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setSearch("")}
                  title="Limpiar búsqueda"
                >
                  <i className="bi bi-x"></i>
                </button>
              )}
            </div>

            {/* Selector Tarjetas / Lista */}
            <div className="btn-group btn-group-sm" role="group" aria-label="Modo de vista">
              <button
                type="button"
                className={`btn ${
                  viewMode === "cards" ? "btn-warning text-dark fw-semibold" : "btn-outline-secondary"
                }`}
                onClick={() => handleViewModeChange("cards")}
                title="Vista en tarjetas"
              >
                <i className="bi bi-grid-3x3-gap-fill me-1"></i>
                Tarjetas
              </button>
              <button
                type="button"
                className={`btn ${
                  viewMode === "list" ? "btn-warning text-dark fw-semibold" : "btn-outline-secondary"
                }`}
                onClick={() => handleViewModeChange("list")}
                title="Vista en lista"
              >
                <i className="bi bi-list-ul me-1"></i>
                Lista
              </button>
            </div>

            {/* Recargar */}
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              onClick={fetchClients}
              disabled={loading}
              title="Actualizar clientes"
            >
              <i className={`bi bi-arrow-clockwise ${loading ? "spin" : ""}`}></i>
            </button>
          </div>
        </div>
      </div>

      {/* Contenido */}
      {loading ? (
        <div className="hot-card p-5 text-center text-secondary">
          <div className="spinner-border text-warning mb-3" role="status"></div>
          <div className="small">Cargando clientes...</div>
        </div>
      ) : filteredClients.length === 0 ? (
        <div className="hot-card p-5 text-center text-secondary">
          <i className="bi bi-people fs-1 d-block mb-2 opacity-50"></i>
          <div className="fw-semibold mb-1">No hay clientes para mostrar</div>
          <div className="small">
            {search
              ? "Prueba con otro término de búsqueda."
              : "Agrega clientes en el módulo de Clientes para verlos aquí."}
          </div>
        </div>
      ) : viewMode === "cards" ? (
        <div className="row row-cols-2 row-cols-sm-3 row-cols-md-4 row-cols-lg-5 row-cols-xl-6 g-4">
          {filteredClients.map((client) => {
            const displayName =
              client.nombre_comercial ||
              client.nombre_negocio ||
              client.nombre_contacto ||
              "Sin nombre";

            return (
              <div className="col" key={client.id_cliente}>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() =>
                    navigate(`/crm/social-media/facebook/${client.id_cliente}/publicaciones`)
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      navigate(`/crm/social-media/facebook/${client.id_cliente}/publicaciones`);
                    }
                  }}
                  className="d-flex flex-column align-items-center text-center gap-2"
                  style={{ cursor: "pointer" }}
                  title={displayName}
                >
                  <ClientAvatar client={client} size={110} rounded="rounded-4" />
                  <div
                    className="fw-semibold small text-body text-center w-100"
                    style={{
                      maxWidth: 150,
                      lineHeight: 1.25,
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden",
                      wordBreak: "break-word",
                    }}
                  >
                    {displayName}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="hot-card p-0 overflow-hidden">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th className="ps-3">Cliente</th>
                  <th>Contacto</th>
                  <th>Categoría</th>
                  <th>Facebook</th>
                  <th className="text-end pe-3">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredClients.map((client) => {
                  const displayName =
                    client.nombre_comercial ||
                    client.nombre_negocio ||
                    client.nombre_contacto ||
                    "Sin nombre";
                  const hasFacebook = Boolean(client.facebook_url || client.page_id_facebook);

                  return (
                    <tr key={client.id_cliente}>
                      <td className="ps-3">
                        <div className="d-flex align-items-center gap-3">
                          <ClientAvatar client={client} size={46} />
                          <div className="min-w-0">
                            <div className="fw-semibold text-truncate" style={{ maxWidth: 260 }}>
                              {displayName}
                            </div>
                            <div className="small text-secondary">ID #{client.id_cliente}</div>
                          </div>
                        </div>
                      </td>
                      <td>{client.nombre_contacto || "—"}</td>
                      <td>
                        {client.categoria ? (
                          <span className="badge rounded-pill text-bg-dark border border-warning-subtle">
                            {client.categoria}
                          </span>
                        ) : (
                          <span className="text-secondary">—</span>
                        )}
                      </td>
                      <td>
                        {hasFacebook ? (
                          <span className="badge bg-primary bg-opacity-25 text-primary border border-primary-subtle">
                            <i className="bi bi-facebook me-1"></i>
                            {client.page_id_facebook ? `ID: ${client.page_id_facebook}` : "Configurado"}
                          </span>
                        ) : (
                          <span className="badge bg-secondary bg-opacity-10 text-secondary border border-secondary-subtle">
                            Sin página
                          </span>
                        )}
                      </td>
                      <td className="text-end pe-3">
                        <div className="d-inline-flex gap-2">
                          {client.facebook_url && (
                            <a
                              href={client.facebook_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-sm btn-outline-primary"
                              title="Abrir página de Facebook"
                            >
                              <i className="bi bi-box-arrow-up-right"></i>
                            </a>
                          )}
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-warning"
                            onClick={() =>
                              navigate(`/crm/social-media/facebook/${client.id_cliente}/publicaciones`)
                            }
                          >
                            <i className="bi bi-megaphone me-1"></i>
                            Publicaciones
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
