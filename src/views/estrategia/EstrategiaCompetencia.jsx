import { useEffect, useState } from "react";
import { useEstrategiaCliente } from "./useEstrategiaCliente";

function emptyCompetitor() {
  return {
    id: Date.now() + Math.floor(Math.random() * 1000),
    nombre: "",
    redes_web: "",
    que_hace_bien: "",
    debilidades: "",
    precios_oferta: "",
  };
}

export default function EstrategiaCompetencia() {
  const {
    clients,
    resolvedClientId,
    setSelectedClientId,
    estrategia,
    loading,
    saving,
    savePartial,
  } = useEstrategiaCliente();

  const [diferenciador, setDiferenciador] = useState("");
  const [competidores, setCompetidores] = useState([]);

  useEffect(() => {
    setDiferenciador(estrategia?.diferenciador_propuesta || "");
    const list = Array.isArray(estrategia?.analisis_competencia)
      ? estrategia.analisis_competencia
      : [];
    setCompetidores(list.length > 0 ? list : [emptyCompetitor()]);
  }, [estrategia]);

  const handleChangeItem = (idx, field, val) => {
    setCompetidores((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: val } : item))
    );
  };

  const handleAdd = () => {
    setCompetidores((prev) => [...prev, emptyCompetitor()]);
  };

  const handleRemove = (idx) => {
    setCompetidores((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = (e) => {
    e.preventDefault();
    const cleaned = competidores.filter(
      (c) => c.nombre.trim() || c.que_hace_bien.trim() || c.debilidades.trim()
    );
    savePartial(
      {
        diferenciador_propuesta: diferenciador.trim(),
        analisis_competencia: cleaned,
      },
      "Análisis de competencia guardado."
    );
  };

  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      <div className="hot-card p-4 mb-4">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div>
            <h4 className="fw-bold mb-1">
              <i className="bi bi-binoculars-fill text-info me-2"></i>
              Estrategia — Análisis de Competencia
            </h4>
            <p className="text-secondary small mb-0">
              Identifica qué ofrecen tus competidores, dónde fallan y cuál es tu diferenciador único.
            </p>
          </div>
          <div style={{ minWidth: 240 }}>
            <select
              className="form-select form-select-sm"
              value={resolvedClientId}
              onChange={(e) => setSelectedClientId(e.target.value)}
            >
              {clients.map((c) => (
                <option key={c.id_cliente} value={c.id_cliente}>
                  {c.nombre_comercial || c.nombre_contacto}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="hot-card p-5 text-center text-secondary">
          Cargando análisis de competencia...
        </div>
      ) : (
        <form onSubmit={handleSave} className="d-flex flex-column gap-4">
          <div className="hot-card p-4">
            <label className="form-label small fw-semibold">
              Diferenciador único de nuestra marca frente a la competencia
            </label>
            <textarea
              className="form-control"
              rows={3}
              placeholder="Ej. Entrega en 48 hrs, atención directa por WhatsApp con IA y precio transparente sin mensualidades ocultas."
              value={diferenciador}
              onChange={(e) => setDiferenciador(e.target.value)}
            />
          </div>

          <div className="hot-card p-4">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <h6 className="fw-bold mb-0">Competidores analizados</h6>
              <button
                type="button"
                className="btn btn-sm btn-outline-info"
                onClick={handleAdd}
              >
                <i className="bi bi-plus-lg me-1"></i>
                Agregar competidor
              </button>
            </div>

            <div className="d-flex flex-column gap-3">
              {competidores.map((comp, idx) => (
                <div
                  key={comp.id || idx}
                  className="border border-secondary border-opacity-25 rounded-3 p-3 bg-dark bg-opacity-25"
                >
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="badge bg-info bg-opacity-10 text-info">
                      Competidor #{idx + 1}
                    </span>
                    {competidores.length > 1 && (
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger py-0 px-2"
                        onClick={() => handleRemove(idx)}
                      >
                        <i className="bi bi-trash"></i>
                      </button>
                    )}
                  </div>

                  <div className="row g-2">
                    <div className="col-12 col-md-4">
                      <label className="form-label small text-secondary mb-1">Nombre</label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="Ej. Agencia X"
                        value={comp.nombre}
                        onChange={(e) => handleChangeItem(idx, "nombre", e.target.value)}
                      />
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="form-label small text-secondary mb-1">
                        Redes / Sitio web
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="https://..."
                        value={comp.redes_web}
                        onChange={(e) => handleChangeItem(idx, "redes_web", e.target.value)}
                      />
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="form-label small text-secondary mb-1">
                        Precios / Oferta que manejan
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="Ej. $3,500 MXN"
                        value={comp.precios_oferta}
                        onChange={(e) =>
                          handleChangeItem(idx, "precios_oferta", e.target.value)
                        }
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small text-secondary mb-1">
                        ¿Qué hacen bien? (Contenido/Anuncios que les funciona)
                      </label>
                      <textarea
                        className="form-control form-control-sm"
                        rows={2}
                        value={comp.que_hace_bien}
                        onChange={(e) =>
                          handleChangeItem(idx, "que_hace_bien", e.target.value)
                        }
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small text-secondary mb-1">
                        Debilidades / Hueco que podemos aprovechar
                      </label>
                      <textarea
                        className="form-control form-control-sm"
                        rows={2}
                        value={comp.debilidades}
                        onChange={(e) =>
                          handleChangeItem(idx, "debilidades", e.target.value)
                        }
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="d-flex justify-content-end mt-3">
              <button type="submit" className="btn btn-warning fw-semibold px-4" disabled={saving}>
                <i className="bi bi-check-lg me-1"></i>
                {saving ? "Guardando..." : "Guardar Análisis"}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
