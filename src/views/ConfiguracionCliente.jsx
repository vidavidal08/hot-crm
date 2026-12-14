import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useClient } from "../context/ClientContext";

export default function ConfiguracionCliente() {
  const { id, campanaId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { clients } = useClient();

  const clienteId = id || searchParams.get("clienteId");
  const campana = searchParams.get("campana");
  const canal = searchParams.get("canal");
  const client = clients.find((c) => String(c.id_cliente) === String(clienteId));
  const displayName =
    client?.nombre_comercial ||
    client?.nombre_contacto ||
    (clienteId ? `Cliente #${clienteId}` : "General");

  const queryStr = searchParams.toString();
  const mensajesWorkflowTarget = campanaId
    ? `/crm/campanas/facebook/${campanaId}/configuracion/mensajes-workflow${queryStr ? `?${queryStr}` : ""}`
    : `/crm/clientes/${clienteId}/configuracion/mensajes-workflow${queryStr ? `?${queryStr}` : ""}`;

  const backTarget = campanaId
    ? "/crm/campanas/facebook"
    : `/crm/clientes/${clienteId}/detalle`;
  const backLabel = campanaId
    ? "Volver a Campañas — Facebook"
    : "Volver al detalle del cliente";

  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      <div className="mb-3">
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm"
          onClick={() => navigate(backTarget)}
        >
          <i className="bi bi-arrow-left me-1"></i>
          {backLabel}
        </button>
      </div>

      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
        <div>
          <h2 className="fw-bold mb-1">
            <i className="bi bi-gear-fill text-info me-2"></i>
            Configuración
          </h2>
          <p className="text-secondary small mb-0">
            Cliente: <span className="fw-semibold text-body">{displayName}</span>
            {campana ? (
              <>
                {" "}
                · Campaña: <span className="fw-semibold text-body">{campana}</span>
              </>
            ) : null}
            {canal ? (
              <>
                {" "}
                · Canal:{" "}
                <span
                  className="badge fw-semibold"
                  style={{
                    backgroundColor: "rgba(13, 202, 240, 0.16)",
                    color: "#0dcaf0",
                  }}
                >
                  {canal}
                </span>
              </>
            ) : null}
          </p>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-12 col-md-3">
          <div
            className="hot-card p-4 h-100 d-flex flex-column justify-content-between"
            style={{ cursor: "pointer" }}
            onClick={() => navigate(mensajesWorkflowTarget)}
          >
            <div>
              <div className="d-flex align-items-center gap-3 mb-3">
                <div
                  className="rounded-3 d-flex align-items-center justify-content-center gap-2 flex-shrink-0"
                  style={{
                    minWidth: 88,
                    height: 64,
                    fontSize: "1.85rem",
                    backgroundColor: "rgba(255, 115, 0, 0.15)",
                    color: "#ff7a18",
                  }}
                >
                  <i className="bi bi-chat-dots-fill"></i>
                  <i className="bi bi-diagram-3-fill"></i>
                </div>
                <div>
                  <h5 className="fw-bold mb-0">Configurar mensajes y workflow</h5>
                  <span className="text-secondary small">
                    Mensajes automáticos, respuestas y flujo del agente
                  </span>
                </div>
              </div>
              <p className="text-secondary small mb-3">
                Administra las secuencias de mensajes, disparadores y pasos del workflow de atención para este cliente.
              </p>

            </div>
            <div className="mt-4 pt-2 border-top border-secondary border-opacity-10 d-flex justify-content-end">
              <span className="small text-primary fw-semibold">
                Abrir configuración <i className="bi bi-arrow-right ms-1"></i>
              </span>
            </div>
          </div>
        </div>

        <div className="col-12 col-md-3">
          <div
            className="hot-card p-4 h-100 d-flex flex-column justify-content-between"
            style={{ cursor: "pointer" }}
            onClick={() => navigate(mensajesWorkflowTarget)}
          >
            <div>
              <div className="d-flex align-items-center gap-3 mb-3">
                <div
                  className="rounded-3 d-flex align-items-center justify-content-center gap-2 flex-shrink-0"
                  style={{
                    minWidth: 88,
                    height: 64,
                    fontSize: "1.85rem",
                    backgroundColor: "rgba(255, 193, 7, 0.15)",
                    color: "#ffc107",
                  }}
                >
                  <i className="bi bi-people-fill"></i>
                  <i className="bi bi-tags-fill"></i>
                </div>
                <div>
                  <h5 className="fw-bold mb-0">Calificación de prospectos</h5>
                  <span className="text-secondary small">
                    Reglas y criterios de filtrado de leads
                  </span>
                </div>
              </div>
              <p className="text-secondary small mb-3">
                Configura cómo el agente evalúa, etiqueta y prioriza a los prospectos según sus respuestas.
              </p>

            </div>
            <div className="mt-4 pt-2 border-top border-secondary border-opacity-10 d-flex justify-content-end">
              <span className="small text-warning fw-semibold">
                Abrir configuración <i className="bi bi-arrow-right ms-1"></i>
              </span>
            </div>
          </div>
        </div>

        <div className="col-12 col-md-3">
          <div
            className="hot-card p-4 h-100 d-flex flex-column justify-content-between"
            style={{ cursor: "pointer" }}
          >
            <div>
              <div className="d-flex align-items-center gap-3 mb-3">
                <div
                  className="rounded-3 d-flex align-items-center justify-content-center gap-2 flex-shrink-0"
                  style={{
                    minWidth: 88,
                    height: 64,
                    fontSize: "1.85rem",
                    backgroundColor: "rgba(13, 202, 240, 0.15)",
                    color: "#0dcaf0",
                  }}
                >
                  <i className="bi bi-bullseye"></i>
                  <i className="bi bi-search"></i>
                </div>
                <div>
                  <h5 className="fw-bold mb-0">meta_targeting_interests</h5>
                  <span className="text-secondary small">
                    Consulta de intereses e IDs en Meta
                  </span>
                </div>
              </div>
              <p className="text-secondary small mb-3">
                Busca intereses de segmentación en Meta Marketing API para obtener su ID oficial y alcance estimado.
              </p>
            </div>
            <div className="mt-4 pt-2 border-top border-secondary border-opacity-10 d-flex justify-content-end">
              <span className="small text-info fw-semibold">
                Próximamente <i className="bi bi-arrow-right ms-1"></i>
              </span>
            </div>
          </div>
        </div>

        <div className="col-12 col-md-3">
          <div
            className="hot-card p-4 h-100 d-flex flex-column justify-content-between"
            style={{ cursor: "pointer" }}
          >
            <div>
              <div className="d-flex align-items-center gap-3 mb-3">
                <div
                  className="rounded-3 d-flex align-items-center justify-content-center gap-2 flex-shrink-0"
                  style={{
                    minWidth: 88,
                    height: 64,
                    fontSize: "1.85rem",
                    backgroundColor: "rgba(32, 201, 151, 0.15)",
                    color: "#20c997",
                  }}
                >
                  <i className="bi bi-megaphone-fill"></i>
                  <i className="bi bi-images"></i>
                </div>
                <div>
                  <h5 className="fw-bold mb-0">Configuración de anuncios y creativos</h5>
                  <span className="text-secondary small">
                    Copys, imágenes, videos y formatos
                  </span>
                </div>
              </div>
              <p className="text-secondary small mb-3">
                Administra los anuncios, textos principales, llamadas a la acción y piezas creativas de la campaña.
              </p>
            </div>
            <div className="mt-4 pt-2 border-top border-secondary border-opacity-10 d-flex justify-content-end">
              <span className="small text-success fw-semibold">
                Próximamente <i className="bi bi-arrow-right ms-1"></i>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
