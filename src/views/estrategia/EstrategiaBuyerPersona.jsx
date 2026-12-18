import { useEffect, useState } from "react";
import { useEstrategiaCliente } from "./useEstrategiaCliente";

export default function EstrategiaBuyerPersona() {
  const {
    clients,
    resolvedClientId,
    setSelectedClientId,
    estrategia,
    loading,
    saving,
    savePartial,
  } = useEstrategiaCliente();

  const [form, setForm] = useState({
    nombre_perfil: "",
    edad_ubicacion: "",
    dolor_principal: "",
    objeciones: "",
    motivadores: "",
    canales_principales: "",
    promesa_valor: "",
  });

  useEffect(() => {
    const bp = estrategia?.buyer_persona || {};
    setForm({
      nombre_perfil: bp.nombre_perfil || "",
      edad_ubicacion: bp.edad_ubicacion || "",
      dolor_principal: bp.dolor_principal || "",
      objeciones: bp.objeciones || "",
      motivadores: bp.motivadores || "",
      canales_principales: bp.canales_principales || "",
      promesa_valor: bp.promesa_valor || "",
    });
  }, [estrategia]);

  const handleSubmit = (e) => {
    e.preventDefault();
    savePartial({ buyer_persona: form }, "Buyer Persona guardado correctamente.");
  };

  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      <div className="hot-card p-4 mb-4">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div>
            <h4 className="fw-bold mb-1">
              <i className="bi bi-person-hearts text-warning me-2"></i>
              Estrategia — Buyer Persona
            </h4>
            <p className="text-secondary small mb-0">
              Define al comprador ideal para que tus publicaciones, anuncios y agentes IA hablen directo a sus dolores y objeciones.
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

      <div className="hot-card p-4">
        {loading ? (
          <div className="text-center text-secondary py-5">Cargando Buyer Persona...</div>
        ) : (
          <form onSubmit={handleSubmit} className="row g-3">
            <div className="col-12 col-md-6">
              <label className="form-label small fw-semibold">
                Perfil del comprador ideal
              </label>
              <input
                type="text"
                className="form-control"
                placeholder="Ej. Dueño de negocio local o PyME (28–50 años)"
                value={form.nombre_perfil}
                onChange={(e) => setForm((p) => ({ ...p, nombre_perfil: e.target.value }))}
              />
            </div>

            <div className="col-12 col-md-6">
              <label className="form-label small fw-semibold">
                Ubicación y rango demográfico
              </label>
              <input
                type="text"
                className="form-control"
                placeholder="Ej. Guadalajara / México, nivel socioeconómico C/C+"
                value={form.edad_ubicacion}
                onChange={(e) => setForm((p) => ({ ...p, edad_ubicacion: e.target.value }))}
              />
            </div>

            <div className="col-12 col-md-6">
              <label className="form-label small fw-semibold">
                Problema o dolor principal
              </label>
              <textarea
                className="form-control"
                rows={4}
                placeholder="¿Qué problema urgente quiere resolver antes de buscarnos?"
                value={form.dolor_principal}
                onChange={(e) => setForm((p) => ({ ...p, dolor_principal: e.target.value }))}
              />
            </div>

            <div className="col-12 col-md-6">
              <label className="form-label small fw-semibold">
                Objeciones frecuentes antes de comprar
              </label>
              <textarea
                className="form-control"
                rows={4}
                placeholder='Ej. "Está caro", "No tengo tiempo", "¿Sí funciona para mi giro?"'
                value={form.objeciones}
                onChange={(e) => setForm((p) => ({ ...p, objeciones: e.target.value }))}
              />
            </div>

            <div className="col-12 col-md-6">
              <label className="form-label small fw-semibold">
                Qué lo motiva a decidirse (Deseos / Triggers)
              </label>
              <textarea
                className="form-control"
                rows={3}
                placeholder="Ej. Verse profesional, recibir más clientes por WhatsApp sin complicarse"
                value={form.motivadores}
                onChange={(e) => setForm((p) => ({ ...p, motivadores: e.target.value }))}
              />
            </div>

            <div className="col-12 col-md-6">
              <label className="form-label small fw-semibold">
                Canales donde busca o pasa tiempo
              </label>
              <textarea
                className="form-control"
                rows={3}
                placeholder="Ej. Facebook, Instagram Reels, Google Maps, WhatsApp"
                value={form.canales_principales}
                onChange={(e) =>
                  setForm((p) => ({ ...p, canales_principales: e.target.value }))
                }
              />
            </div>

            <div className="col-12">
              <label className="form-label small fw-semibold">
                Promesa central / Mensaje ganador (StoryBrand)
              </label>
              <textarea
                className="form-control"
                rows={2}
                placeholder="Ej. Consigue presencia profesional y más clientes por WhatsApp en 48 hrs sin pagar agencias caras."
                value={form.promesa_valor}
                onChange={(e) => setForm((p) => ({ ...p, promesa_valor: e.target.value }))}
              />
            </div>

            <div className="col-12 d-flex justify-content-end">
              <button type="submit" className="btn btn-warning fw-semibold px-4" disabled={saving}>
                <i className="bi bi-check-lg me-1"></i>
                {saving ? "Guardando..." : "Guardar Buyer Persona"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
