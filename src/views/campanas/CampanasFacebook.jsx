import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../services/api";
import { useClient } from "../../context/ClientContext";

function formatDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("es-MX", {
      year: "numeric",
      month: "short",
      day: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function CampanasFacebook() {
  const navigate = useNavigate();
  const { clients, loadingClients, selectedClientId } = useClient();

  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const [titulo, setTitulo] = useState("");
  const [idCliente, setIdCliente] = useState("");
  const [descripcion, setDescripcion] = useState("");

  const fetchCampaigns = useCallback(async () => {
    setLoading(true);
    try {
      const params =
        selectedClientId && selectedClientId !== "all"
          ? { id_cliente: selectedClientId }
          : undefined;
      const { data } = await api.get("/campanas-facebook", { params });
      setCampaigns(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error(err.response?.data?.message || "No se pudieron cargar las campañas.");
    } finally {
      setLoading(false);
    }
  }, [selectedClientId]);

  useEffect(() => {
    fetchCampaigns();
  }, [fetchCampaigns]);

  const openCreateModal = () => {
    setTitulo("");
    setIdCliente(
      selectedClientId && selectedClientId !== "all" ? String(selectedClientId) : ""
    );
    setDescripcion("");
    setShowModal(true);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!titulo.trim()) {
      toast.error("Ingresa el título de la campaña.");
      return;
    }
    if (!idCliente) {
      toast.error("Selecciona un cliente.");
      return;
    }

    setSaving(true);
    try {
      const { data } = await api.post("/campanas-facebook", {
        titulo_campana: titulo.trim(),
        id_cliente: Number(idCliente),
        descripcion: descripcion.trim() || undefined,
      });
      setCampaigns((prev) => [data, ...prev]);
      setShowModal(false);
      toast.success("Campaña creada correctamente.");
    } catch (err) {
      toast.error(err.response?.data?.message || "No se pudo crear la campaña.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (idCf) => {
    if (!window.confirm("¿Eliminar esta campaña?")) return;
    try {
      await api.delete(`/campanas-facebook/${idCf}`);
      setCampaigns((prev) => prev.filter((c) => c.id_cf !== idCf));
      toast.success("Campaña eliminada.");
    } catch (err) {
      toast.error(err.response?.data?.message || "No se pudo eliminar la campaña.");
    }
  };

  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      <div className="hot-card p-4">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <div>
            <h4 className="fw-bold mb-1">
              <i className="bi bi-facebook text-primary me-2"></i>
              Campañas — Facebook
            </h4>
            <p className="text-secondary small mb-0">
              Registra tus campañas de Facebook para asociarles flujos de respuesta y monitoreo de ventas.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm d-flex align-items-center gap-2"
            onClick={openCreateModal}
          >
            <i className="bi bi-plus-lg"></i>
            <span>Crear campaña</span>
          </button>
        </div>

        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th style={{ width: 70 }}>ID</th>
                <th>Título de campaña</th>
                <th>Cliente</th>
                <th>Descripción</th>
                <th style={{ width: 140 }}>Fecha creación</th>
                <th style={{ width: 90 }} className="text-end">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center text-secondary py-4">
                    Cargando campañas...
                  </td>
                </tr>
              ) : campaigns.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center text-secondary py-4">
                    No hay campañas registradas todavía. Haz clic en &quot;Crear campaña&quot;.
                  </td>
                </tr>
              ) : (
                campaigns.map((c) => {
                  const clientName = c.nombre_comercial
                    ? `${c.nombre_comercial}${c.nombre_contacto ? ` (${c.nombre_contacto})` : ""}`
                    : c.nombre_contacto || `Cliente #${c.id_cliente}`;
                  return (
                    <tr key={c.id_cf}>
                      <td className="text-secondary small">#{c.id_cf}</td>
                      <td className="fw-semibold">{c.titulo_campana}</td>
                      <td>{clientName}</td>
                      <td className="text-secondary small" style={{ maxWidth: 360 }}>
                        {c.descripcion || "—"}
                      </td>
                      <td className="text-secondary small">{formatDate(c.fecha_creacion)}</td>
                      <td className="text-end">
                        <div className="d-inline-flex align-items-center gap-1">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-info"
                            title="Configuración"
                            onClick={() =>
                              navigate(
                                `/crm/campanas/facebook/${c.id_cf}/configuracion?clienteId=${encodeURIComponent(
                                  c.id_cliente ?? ""
                                )}&campana=${encodeURIComponent(
                                  c.titulo_campana || ""
                                )}&canal=facebook`
                              )
                            }
                          >
                            <i className="bi bi-gear"></i>
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            title="Eliminar campaña"
                            onClick={() => handleDelete(c.id_cf)}
                          >
                            <i className="bi bi-trash"></i>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div
          className="modal d-block"
          tabIndex="-1"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.55)" }}
          onClick={() => !saving && setShowModal(false)}
        >
          <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <form onSubmit={handleCreate}>
                <div className="modal-header">
                  <h5 className="modal-title fw-bold">
                    <i className="bi bi-facebook text-primary me-2"></i>
                    Crear campaña
                  </h5>
                  <button
                    type="button"
                    className="btn-close"
                    disabled={saving}
                    onClick={() => setShowModal(false)}
                  />
                </div>
                <div className="modal-body d-flex flex-column gap-3">
                  <div>
                    <label className="form-label small fw-semibold">Título de la campaña</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Ej. Página Web Express"
                      value={titulo}
                      onChange={(e) => setTitulo(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label className="form-label small fw-semibold">Cliente</label>
                    <select
                      className="form-select"
                      value={idCliente}
                      onChange={(e) => setIdCliente(e.target.value)}
                      disabled={loadingClients}
                      required
                    >
                      <option value="">Selecciona un cliente...</option>
                      {clients.map((c) => {
                        const label = c.nombre_comercial
                          ? `${c.nombre_comercial}${c.nombre_contacto ? ` (${c.nombre_contacto})` : ""}`
                          : c.nombre_contacto;
                        return (
                          <option key={c.id_cliente} value={c.id_cliente}>
                            {label}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div>
                    <label className="form-label small fw-semibold">Descripción</label>
                    <textarea
                      className="form-control"
                      rows={4}
                      placeholder="Describe el objetivo, oferta o notas de esta campaña..."
                      value={descripcion}
                      onChange={(e) => setDescripcion(e.target.value)}
                    />
                  </div>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    disabled={saving}
                    onClick={() => setShowModal(false)}
                  >
                    Cancelar
                  </button>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                    {saving ? "Guardando..." : "Guardar campaña"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
