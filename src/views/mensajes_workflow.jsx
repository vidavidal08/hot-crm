import { useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { useClient } from "../context/ClientContext";

export default function MensajesWorkflow() {
  const { id, campanaId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { clients, selectedClientId } = useClient();

  const clienteId =
    id ||
    searchParams.get("clienteId") ||
    (selectedClientId && selectedClientId !== "all" ? selectedClientId : "");
  const campana = searchParams.get("campana");
  const canal = searchParams.get("canal");

  const client = clients.find((c) => String(c.id_cliente) === String(clienteId));
  const displayName =
    client?.nombre_comercial ||
    client?.nombre_contacto ||
    (clienteId ? `Cliente #${clienteId}` : "Todos los clientes");

  const showBack = Boolean(campanaId || id);
  const queryStr = searchParams.toString();
  const backTarget = campanaId
    ? `/crm/campanas/facebook/${campanaId}/configuracion${queryStr ? `?${queryStr}` : ""}`
    : `/crm/clientes/${clienteId}/configuracion${queryStr ? `?${queryStr}` : ""}`;

  const storageKey = `hot_crm_mensajes_workflow_${campanaId || clienteId || "global"}`;

  const [workflow, setWorkflow] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) return JSON.parse(saved);
    } catch {
      // Ignorar fallback inválido
    }
    return {
      campana_id: campanaId || "",
      mensaje_bienvenida: "",
      palabras_clave: "",
      pasos: [
        {
          id: 1,
          titulo: "Paso 1: Saludo e intención",
          condicion: "Al iniciar conversación",
          mensaje: "",
        },
      ],
    };
  });

  const handleAddPaso = () => {
    setWorkflow((prev) => ({
      ...prev,
      pasos: [
        ...prev.pasos,
        {
          id: Date.now(),
          titulo: `Paso ${prev.pasos.length + 1}`,
          condicion: "",
          mensaje: "",
        },
      ],
    }));
  };

  const handlePasoChange = (pasoId, field, value) => {
    setWorkflow((prev) => ({
      ...prev,
      pasos: prev.pasos.map((p) =>
        p.id === pasoId ? { ...p, [field]: value } : p
      ),
    }));
  };

  const handleRemovePaso = (pasoId) => {
    setWorkflow((prev) => ({
      ...prev,
      pasos: prev.pasos.filter((p) => p.id !== pasoId),
    }));
  };

  const handleSave = (e) => {
    e.preventDefault();
    localStorage.setItem(storageKey, JSON.stringify(workflow));
    toast.success("Configuración de mensajes y workflow guardada.");
  };

  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      {showBack && (
        <div className="mb-3">
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={() => navigate(backTarget)}
          >
            <i className="bi bi-arrow-left me-1"></i>
            Volver a Configuración
          </button>
        </div>
      )}

      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
        <div>
          <h2 className="fw-bold mb-1">
            <i className="bi bi-diagram-3-fill text-primary me-2"></i>
            Mensajes y Workflow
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

      <form onSubmit={handleSave} className="d-flex flex-column gap-4">
        <div className="hot-card p-3 p-md-4">
          <h5 className="fw-bold mb-3">
            <i className="bi bi-chat-dots-fill text-primary me-2"></i>
            Disparador y mensaje inicial
          </h5>
          <div className="row g-3">
            <div className="col-12 col-md-3">
              <label className="form-label small fw-semibold">
                ID de Campaña (opcional)
              </label>
              <input
                type="text"
                className="form-control"
                placeholder="Ej. 1 o campaign_id de Meta"
                value={workflow.campana_id || ""}
                onChange={(e) =>
                  setWorkflow((prev) => ({
                    ...prev,
                    campana_id: e.target.value,
                  }))
                }
              />
            </div>
            <div className="col-12 col-md-4">
              <label className="form-label small fw-semibold">
                Palabras clave / Disparador
              </label>
              <input
                type="text"
                className="form-control"
                placeholder="Ej. precio, info, página web, cotización"
                value={workflow.palabras_clave}
                onChange={(e) =>
                  setWorkflow((prev) => ({
                    ...prev,
                    palabras_clave: e.target.value,
                  }))
                }
              />
            </div>
            <div className="col-12 col-md-5">
              <label className="form-label small fw-semibold">
                Mensaje de bienvenida
              </label>
              <textarea
                className="form-control"
                rows={3}
                placeholder="Mensaje automático con el que inicia el flujo..."
                value={workflow.mensaje_bienvenida}
                onChange={(e) =>
                  setWorkflow((prev) => ({
                    ...prev,
                    mensaje_bienvenida: e.target.value,
                  }))
                }
              />
            </div>
          </div>
        </div>

        <div className="hot-card p-3 p-md-4">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <div>
              <h5 className="fw-bold mb-0">
                <i className="bi bi-diagram-3 text-info me-2"></i>
                Pasos del Workflow
              </h5>
              <p className="text-secondary small mb-0 mt-1">
                Define la secuencia de mensajes y condiciones que seguirá el agente.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-outline-primary btn-sm"
              onClick={handleAddPaso}
            >
              <i className="bi bi-plus-lg me-1"></i>
              Agregar paso
            </button>
          </div>

          <div className="d-flex flex-column gap-3">
            {workflow.pasos.length === 0 ? (
              <div className="text-center text-secondary py-4 small">
                Sin pasos configurados. Haz clic en &ldquo;Agregar paso&rdquo;.
              </div>
            ) : (
              workflow.pasos.map((paso, index) => (
                <div
                  key={paso.id}
                  className="border border-secondary border-opacity-25 rounded-3 p-3"
                >
                  <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                    <span className="badge bg-primary bg-opacity-10 text-primary">
                      Paso #{index + 1}
                    </span>
                    <button
                      type="button"
                      className="btn btn-outline-danger btn-sm"
                      title="Eliminar paso"
                      onClick={() => handleRemovePaso(paso.id)}
                    >
                      <i className="bi bi-trash"></i>
                    </button>
                  </div>
                  <div className="row g-3">
                    <div className="col-12 col-md-4">
                      <label className="form-label small fw-semibold">
                        Título del paso
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        value={paso.titulo}
                        onChange={(e) =>
                          handlePasoChange(paso.id, "titulo", e.target.value)
                        }
                      />
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="form-label small fw-semibold">
                        Condición / Evento
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="Ej. Si responde sí / pide precio"
                        value={paso.condicion}
                        onChange={(e) =>
                          handlePasoChange(paso.id, "condicion", e.target.value)
                        }
                      />
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="form-label small fw-semibold">
                        Mensaje / Acción
                      </label>
                      <textarea
                        className="form-control form-control-sm"
                        rows={2}
                        placeholder="Texto o instrucción para este paso..."
                        value={paso.mensaje}
                        onChange={(e) =>
                          handlePasoChange(paso.id, "mensaje", e.target.value)
                        }
                      />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="d-flex justify-content-end">
          <button type="submit" className="btn btn-primary">
            <i className="bi bi-check-lg me-1"></i>
            Guardar workflow
          </button>
        </div>
      </form>
    </div>
  );
}
