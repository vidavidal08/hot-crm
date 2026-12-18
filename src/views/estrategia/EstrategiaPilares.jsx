import { useEffect, useState } from "react";
import { useEstrategiaCliente } from "./useEstrategiaCliente";

const DEFAULT_PILARES = [
  {
    id: 1,
    nombre: "Educativo / Valor",
    objetivo_embudo: "Atracción",
    porcentaje: 35,
    formatos: "Reels, Carruseles, Tips rápidos",
    ideas: "Errores comunes, consejos prácticos, preguntas frecuentes",
  },
  {
    id: 2,
    nombre: "Prueba social / Casos reales",
    objetivo_embudo: "Confianza",
    porcentaje: 25,
    formatos: "Videos cortos, Antes y después, Testimonios",
    ideas: "Resultados de clientes reales, demos en vivo",
  },
  {
    id: 3,
    nombre: "Oferta / Venta directa",
    objetivo_embudo: "Conversión / Venta",
    porcentaje: 25,
    formatos: "Imagen con precio claro, Video oferta",
    ideas: "Paquetes, promociones del mes, llamado directo a WhatsApp",
  },
  {
    id: 4,
    nombre: "Marca / Cercanía",
    objetivo_embudo: "Confianza",
    porcentaje: 15,
    formatos: "Historias, Detrás de cámaras",
    ideas: "Equipo trabajando, valores, proceso de entrega",
  },
];

export default function EstrategiaPilares() {
  const {
    clients,
    resolvedClientId,
    setSelectedClientId,
    estrategia,
    loading,
    saving,
    savePartial,
  } = useEstrategiaCliente();

  const [tonoMarca, setTonoMarca] = useState("");
  const [ctaPrincipal, setCtaPrincipal] = useState("");
  const [frecuenciaSemanal, setFrecuenciaSemanal] = useState(3);
  const [hashtagsClave, setHashtagsClave] = useState("");
  const [pilares, setPilares] = useState(DEFAULT_PILARES);

  useEffect(() => {
    setTonoMarca(estrategia?.tono_marca || "");
    setCtaPrincipal(estrategia?.cta_principal || "");
    setFrecuenciaSemanal(estrategia?.frecuencia_semanal || 3);
    setHashtagsClave(estrategia?.hashtags_clave || "");
    const saved = Array.isArray(estrategia?.pilares_contenido)
      ? estrategia.pilares_contenido
      : [];
    setPilares(saved.length > 0 ? saved : DEFAULT_PILARES);
  }, [estrategia]);

  const handlePilarChange = (idx, field, val) => {
    setPilares((prev) =>
      prev.map((p, i) => (i === idx ? { ...p, [field]: val } : p))
    );
  };

  const handleAddPilar = () => {
    setPilares((prev) => [
      ...prev,
      {
        id: Date.now(),
        nombre: "",
        objetivo_embudo: "Atracción",
        porcentaje: 20,
        formatos: "",
        ideas: "",
      },
    ]);
  };

  const handleRemovePilar = (idx) => {
    setPilares((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = (e) => {
    e.preventDefault();
    savePartial(
      {
        tono_marca: tonoMarca.trim(),
        cta_principal: ctaPrincipal.trim(),
        frecuencia_semanal: Number(frecuenciaSemanal) || 3,
        hashtags_clave: hashtagsClave.trim(),
        pilares_contenido: pilares
          .filter((p) => p.nombre.trim())
          .map((p) => ({ ...p, porcentaje: Number(p.porcentaje) || 0 })),
      },
      "Pilares de contenido guardados."
    );
  };

  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      <div className="hot-card p-4 mb-4">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div>
            <h4 className="fw-bold mb-1">
              <i className="bi bi-columns-gap text-success me-2"></i>
              Estrategia — Pilares de Contenido
            </h4>
            <p className="text-secondary small mb-0">
              Define la mezcla ganadora de contenido (Atracción, Confianza y Conversión) que usarán Social Media y los Agentes IA.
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
          Cargando pilares de contenido...
        </div>
      ) : (
        <form onSubmit={handleSave} className="d-flex flex-column gap-4">
          <div className="hot-card p-4">
            <div className="row g-3">
              <div className="col-12 col-md-4">
                <label className="form-label small fw-semibold">Tono de la marca</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Ej. Cercano, claro y profesional"
                  value={tonoMarca}
                  onChange={(e) => setTonoMarca(e.target.value)}
                />
              </div>
              <div className="col-12 col-md-5">
                <label className="form-label small fw-semibold">
                  Llamado a la acción principal (CTA)
                </label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Ej. Escríbenos por WhatsApp y te cotizamos hoy"
                  value={ctaPrincipal}
                  onChange={(e) => setCtaPrincipal(e.target.value)}
                />
              </div>
              <div className="col-12 col-md-3">
                <label className="form-label small fw-semibold">
                  Posts por semana (Meta)
                </label>
                <input
                  type="number"
                  min={1}
                  max={21}
                  className="form-control"
                  value={frecuenciaSemanal}
                  onChange={(e) => setFrecuenciaSemanal(e.target.value)}
                />
              </div>
              <div className="col-12">
                <label className="form-label small fw-semibold">Hashtags clave</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="#MarketingDigital #PaginasWeb #NegociosLocales"
                  value={hashtagsClave}
                  onChange={(e) => setHashtagsClave(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="hot-card p-4">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <h6 className="fw-bold mb-0">Pilares de contenido</h6>
              <button
                type="button"
                className="btn btn-sm btn-outline-success"
                onClick={handleAddPilar}
              >
                <i className="bi bi-plus-lg me-1"></i>
                Agregar pilar
              </button>
            </div>

            <div className="d-flex flex-column gap-3">
              {pilares.map((pilar, idx) => (
                <div
                  key={pilar.id || idx}
                  className="border border-secondary border-opacity-25 rounded-3 p-3 bg-dark bg-opacity-25"
                >
                  <div className="row g-2 align-items-end">
                    <div className="col-12 col-md-4">
                      <label className="form-label small text-secondary mb-1">
                        Nombre del pilar
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        value={pilar.nombre}
                        onChange={(e) => handlePilarChange(idx, "nombre", e.target.value)}
                      />
                    </div>
                    <div className="col-6 col-md-3">
                      <label className="form-label small text-secondary mb-1">
                        Objetivo del embudo
                      </label>
                      <select
                        className="form-select form-select-sm"
                        value={pilar.objetivo_embudo}
                        onChange={(e) =>
                          handlePilarChange(idx, "objetivo_embudo", e.target.value)
                        }
                      >
                        <option value="Atracción">Atracción (TOFU)</option>
                        <option value="Confianza">Confianza (MOFU)</option>
                        <option value="Conversión / Venta">Conversión / Venta (BOFU)</option>
                      </select>
                    </div>
                    <div className="col-4 col-md-2">
                      <label className="form-label small text-secondary mb-1">% Mezcla</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        className="form-control form-control-sm"
                        value={pilar.porcentaje}
                        onChange={(e) =>
                          handlePilarChange(idx, "porcentaje", e.target.value)
                        }
                      />
                    </div>
                    <div className="col-2 col-md-3 text-end">
                      {pilares.length > 1 && (
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => handleRemovePilar(idx)}
                          title="Eliminar pilar"
                        >
                          <i className="bi bi-trash"></i>
                        </button>
                      )}
                    </div>
                    <div className="col-12 col-md-5">
                      <label className="form-label small text-secondary mb-1">
                        Formatos recomendados
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="Reels, Carrusel, Imagen..."
                        value={pilar.formatos}
                        onChange={(e) =>
                          handlePilarChange(idx, "formatos", e.target.value)
                        }
                      />
                    </div>
                    <div className="col-12 col-md-7">
                      <label className="form-label small text-secondary mb-1">
                        Ideas de contenido para este pilar
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="Temas concretos que atacan al Buyer Persona..."
                        value={pilar.ideas}
                        onChange={(e) => handlePilarChange(idx, "ideas", e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="d-flex justify-content-end mt-3">
              <button type="submit" className="btn btn-warning fw-semibold px-4" disabled={saving}>
                <i className="bi bi-check-lg me-1"></i>
                {saving ? "Guardando..." : "Guardar Pilares"}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
