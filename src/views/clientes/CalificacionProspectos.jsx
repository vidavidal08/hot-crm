import { useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { useClient } from "../../context/ClientContext";

const LEAD_TAGS = [
  { value: "Caliente", label: "Caliente (Listo para cierre)" },
  { value: "Tibio", label: "Tibio (Interesado)" },
  { value: "Frio", label: "Frío (Solo consulta)" },
  { value: "Descartado", label: "Descartado" },
];

function createEmptyRule(index = 1) {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    criterio: index === 1 ? "Solicita cotización o demo en vivo" : "",
    etiqueta: "Caliente",
    puntaje: 80,
    evento_capi: "Lead",
  };
}

export default function CalificacionProspectos() {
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
  const backTarget = campanaId
    ? `/crm/campanas/facebook/${campanaId}/configuracion${queryStr ? `?${queryStr}` : ""}`
    : `/crm/clientes/${clienteId}/configuracion${queryStr ? `?${queryStr}` : ""}`;

  const storageKey = `hot_crm_calificacion_${campanaId || clienteId || "global"}`;

  const [config, setConfig] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) return JSON.parse(saved);
    } catch {
      // Ignorar fallback inválido
    }
    return {
      reglas: [createEmptyRule(1)],
      notas_agente: "",
    };
  });

  const handleAddRule = () => {
    setConfig((prev) => ({
      ...prev,
      reglas: [...prev.reglas, createEmptyRule(prev.reglas.length + 1)],
    }));
  };

  const handleRuleChange = (ruleId, field, value) => {
    setConfig((prev) => ({
      ...prev,
      reglas: prev.reglas.map((r) => (r.id === ruleId ? { ...r, [field]: value } : r)),
    }));
  };

  const handleRemoveRule = (ruleId) => {
    setConfig((prev) => ({
      ...prev,
      reglas: prev.reglas.filter((r) => r.id !== ruleId),
    }));
  };

  const handleSave = (e) => {
    e.preventDefault();
    localStorage.setItem(storageKey, JSON.stringify(config));
    toast.success("Reglas de calificación de prospectos guardadas.");
  };

  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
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

      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
        <div>
          <h2 className="fw-bold mb-1">
            <i className="bi bi-people-fill text-warning me-2"></i>
            Calificación de prospectos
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
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <div>
              <h5 className="fw-bold mb-0">
                <i className="bi bi-tags-fill text-warning me-2"></i>
                Reglas y etiquetas de calificación
              </h5>
              <p className="text-secondary small mb-0 mt-1">
                Define cómo el agente clasifica a los prospectos según sus respuestas e intención.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-outline-warning btn-sm"
              onClick={handleAddRule}
            >
              <i className="bi bi-plus-lg me-1"></i>
              Agregar regla
            </button>
          </div>

          <div className="d-flex flex-column gap-3">
            {config.reglas.length === 0 ? (
              <div className="text-center text-secondary py-4 small">
                Sin reglas configuradas. Haz clic en &ldquo;Agregar regla&rdquo;.
              </div>
            ) : (
              config.reglas.map((rule, index) => (
                <div
                  key={rule.id}
                  className="border border-secondary border-opacity-25 rounded-3 p-3"
                >
                  <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                    <span className="badge bg-warning bg-opacity-15 text-warning">
                      Regla #{index + 1}
                    </span>
                    <button
                      type="button"
                      className="btn btn-outline-danger btn-sm"
                      title="Eliminar regla"
                      onClick={() => handleRemoveRule(rule.id)}
                    >
                      <i className="bi bi-trash"></i>
                    </button>
                  </div>
                  <div className="row g-3">
                    <div className="col-12 col-md-5">
                      <label className="form-label small fw-semibold">
                        Criterio / Señal del prospecto
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        value={rule.criterio}
                        onChange={(e) =>
                          handleRuleChange(rule.id, "criterio", e.target.value)
                        }
                      />
                    </div>
                    <div className="col-6 col-md-3">
                      <label className="form-label small fw-semibold">Etiqueta</label>
                      <select
                        className="form-select form-select-sm"
                        value={rule.etiqueta}
                        onChange={(e) =>
                          handleRuleChange(rule.id, "etiqueta", e.target.value)
                        }
                      >
                        {LEAD_TAGS.map((tag) => (
                          <option key={tag.value} value={tag.value}>
                            {tag.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-6 col-md-2">
                      <label className="form-label small fw-semibold">Puntaje</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        className="form-control form-control-sm"
                        value={rule.puntaje}
                        onChange={(e) =>
                          handleRuleChange(rule.id, "puntaje", Number(e.target.value) || 0)
                        }
                      />
                    </div>
                    <div className="col-12 col-md-2">
                      <label className="form-label small fw-semibold">Evento CAPI</label>
                      <select
                        className="form-select form-select-sm"
                        value={rule.evento_capi}
                        onChange={(e) =>
                          handleRuleChange(rule.id, "evento_capi", e.target.value)
                        }
                      >
                        <option value="">Ninguno</option>
                        <option value="Lead">Lead</option>
                        <option value="Purchase">Purchase</option>
                      </select>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="hot-card p-3 p-md-4">
          <label className="form-label small fw-semibold">
            Instrucciones adicionales para el agente al calificar
          </label>
          <textarea
            className="form-control"
            rows={3}
            value={config.notas_agente}
            onChange={(e) =>
              setConfig((prev) => ({ ...prev, notas_agente: e.target.value }))
            }
          />
        </div>

        <div className="d-flex justify-content-end">
          <button type="submit" className="btn btn-warning">
            <i className="bi bi-check-lg me-1"></i>
            Guardar calificación
          </button>
        </div>
      </form>
    </div>
  );
}
