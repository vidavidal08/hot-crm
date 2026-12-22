import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import api from "../../services/api";
import { useEstrategiaCliente } from "./useEstrategiaCliente";

const EMPTY_FORM = {
  nombre_perfil: "",
  edad_ubicacion: "",
  dolor_principal: "",
  objeciones: "",
  motivadores: "",
  canales_principales: "",
  promesa_valor: "",
};

export default function EstrategiaBuyerPersona() {
  const { clients, resolvedClientId, setSelectedClientId } = useEstrategiaCliente();

  const [personas, setPersonas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const fetchPersonas = useCallback(async () => {
    if (!resolvedClientId) {
      setPersonas([]);
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.get(`/estrategia/${resolvedClientId}/buyer-personas`);
      setPersonas(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error(
        err.response?.data?.message || "No se pudieron cargar los Buyer Personas."
      );
    } finally {
      setLoading(false);
    }
  }, [resolvedClientId]);

  useEffect(() => {
    fetchPersonas();
  }, [fetchPersonas]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowModal(true);
  };

  const openEditModal = (bp) => {
    setEditingId(bp.id_buyer_persona);
    setForm({
      nombre_perfil: bp.nombre_perfil || "",
      edad_ubicacion: bp.edad_ubicacion || "",
      dolor_principal: bp.dolor_principal || "",
      objeciones: bp.objeciones || "",
      motivadores: bp.motivadores || "",
      canales_principales: bp.canales_principales || "",
      promesa_valor: bp.promesa_valor || "",
    });
    setShowModal(true);
  };

  const closeModal = () => {
    if (saving) return;
    setShowModal(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!resolvedClientId) {
      toast.error("Selecciona un cliente primero.");
      return;
    }
    if (!form.nombre_perfil.trim()) {
      toast.error("Ingresa el perfil del comprador ideal.");
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await api.put(
          `/estrategia/${resolvedClientId}/buyer-personas/${editingId}`,
          form
        );
        toast.success("Buyer Persona actualizado correctamente.");
      } else {
        await api.post(`/estrategia/${resolvedClientId}/buyer-personas`, form);
        toast.success("Buyer Persona agregado correctamente.");
      }
      setShowModal(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      await fetchPersonas();
    } catch (err) {
      toast.error(
        err.response?.data?.message || "No se pudo guardar el Buyer Persona."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (bp) => {
    if (!resolvedClientId) return;
    const confirmed = window.confirm(
      `¿Eliminar el Buyer Persona "${bp.nombre_perfil || `#${bp.id_buyer_persona}`}"?`
    );
    if (!confirmed) return;

    try {
      await api.delete(
        `/estrategia/${resolvedClientId}/buyer-personas/${bp.id_buyer_persona}`
      );
      toast.success("Buyer Persona eliminado.");
      await fetchPersonas();
    } catch (err) {
      toast.error(
        err.response?.data?.message || "No se pudo eliminar el Buyer Persona."
      );
    }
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
              Define los distintos compradores ideales según cada servicio para que tus publicaciones, anuncios y agentes IA hablen directo a sus dolores y objeciones.
            </p>
          </div>
          <div className="d-flex flex-wrap align-items-center gap-2">
            <div style={{ minWidth: 220 }}>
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
            <button
              type="button"
              className="btn btn-warning btn-sm fw-semibold px-3"
              onClick={openCreateModal}
              disabled={!resolvedClientId}
            >
              <i className="bi bi-plus-lg me-1"></i>
              Agregar Buyer Persona
            </button>
          </div>
        </div>
      </div>

      <div className="hot-card p-4">
        {loading ? (
          <div className="text-center text-secondary py-5">Cargando Buyer Personas...</div>
        ) : personas.length === 0 ? (
          <div className="text-center py-5">
            <i className="bi bi-people text-secondary fs-1 d-block mb-2"></i>
            <p className="text-secondary mb-3">
              Este cliente aún no tiene Buyer Personas registrados.
            </p>
            <button
              type="button"
              className="btn btn-warning fw-semibold px-4"
              onClick={openCreateModal}
              disabled={!resolvedClientId}
            >
              <i className="bi bi-plus-lg me-1"></i>
              Agregar Buyer Persona
            </button>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr className="text-secondary small">
                  <th>Perfil del comprador ideal</th>
                  <th>Ubicación y demografía</th>
                  <th>Dolor principal</th>
                  <th>Promesa central</th>
                  <th className="text-end" style={{ width: 120 }}>
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody>
                {personas.map((bp) => (
                  <tr key={bp.id_buyer_persona}>
                    <td className="fw-semibold">{bp.nombre_perfil || "—"}</td>
                    <td className="small text-secondary">{bp.edad_ubicacion || "—"}</td>
                    <td className="small" style={{ maxWidth: 260 }}>
                      <div className="text-truncate" title={bp.dolor_principal}>
                        {bp.dolor_principal || "—"}
                      </div>
                    </td>
                    <td className="small" style={{ maxWidth: 260 }}>
                      <div className="text-truncate" title={bp.promesa_valor}>
                        {bp.promesa_valor || "—"}
                      </div>
                    </td>
                    <td className="text-end">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary me-1"
                        title="Editar"
                        onClick={() => openEditModal(bp)}
                      >
                        <i className="bi bi-pencil"></i>
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        title="Eliminar"
                        onClick={() => handleDelete(bp)}
                      >
                        <i className="bi bi-trash"></i>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <>
          <div className="modal-backdrop fade show"></div>
          <div
            className="modal fade show d-block"
            tabIndex="-1"
            role="dialog"
            aria-modal="true"
            onClick={closeModal}
          >
            <div
              className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-content">
                <form onSubmit={handleSubmit}>
                  <div className="modal-header">
                    <h5 className="modal-title fw-bold">
                      <i className="bi bi-person-hearts text-warning me-2"></i>
                      {editingId ? "Editar Buyer Persona" : "Agregar Buyer Persona"}
                    </h5>
                    <button
                      type="button"
                      className="btn-close"
                      aria-label="Cerrar"
                      onClick={closeModal}
                      disabled={saving}
                    ></button>
                  </div>

                  <div className="modal-body">
                    <div className="row g-3">
                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">
                          Perfil del comprador ideal
                        </label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="Ej. Dueño de negocio local o PyME (28–50 años)"
                          value={form.nombre_perfil}
                          onChange={(e) =>
                            setForm((p) => ({ ...p, nombre_perfil: e.target.value }))
                          }
                          required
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
                          onChange={(e) =>
                            setForm((p) => ({ ...p, edad_ubicacion: e.target.value }))
                          }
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
                          onChange={(e) =>
                            setForm((p) => ({ ...p, dolor_principal: e.target.value }))
                          }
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
                          onChange={(e) =>
                            setForm((p) => ({ ...p, objeciones: e.target.value }))
                          }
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
                          onChange={(e) =>
                            setForm((p) => ({ ...p, motivadores: e.target.value }))
                          }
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
                            setForm((p) => ({
                              ...p,
                              canales_principales: e.target.value,
                            }))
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
                          onChange={(e) =>
                            setForm((p) => ({ ...p, promesa_valor: e.target.value }))
                          }
                        />
                      </div>
                    </div>
                  </div>

                  <div className="modal-footer">
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={closeModal}
                      disabled={saving}
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="btn btn-warning fw-semibold px-4"
                      disabled={saving}
                    >
                      <i className="bi bi-check-lg me-1"></i>
                      {saving
                        ? "Guardando..."
                        : editingId
                          ? "Guardar cambios"
                          : "Guardar Buyer Persona"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
