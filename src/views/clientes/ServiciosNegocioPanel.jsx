import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import api from "../../services/api";

const EMPTY_FORM = {
  nombre: "",
  tipo: "servicio",
  precio_texto: "",
  descripcion: "",
  beneficios: "",
  activo: true,
};

export default function ServiciosNegocioPanel({ clientId }) {
  const [servicios, setServicios] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const loadServicios = useCallback(async () => {
    if (!clientId) {
      setServicios([]);
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.get(`/clientes/${clientId}/servicios`);
      setServicios(Array.isArray(data) ? data : []);
    } catch {
      setServicios([]);
    } finally {
      setLoading(false);
    }
  }, [clientId]);

  useEffect(() => {
    loadServicios();
    setEditingId(null);
    setForm(EMPTY_FORM);
  }, [loadServicios]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!clientId) return;
    if (!form.nombre.trim()) {
      toast.error("El nombre del servicio o producto es obligatorio.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        nombre: form.nombre.trim(),
        tipo: form.tipo || "servicio",
        precio_texto: form.precio_texto.trim() || undefined,
        descripcion: form.descripcion.trim() || undefined,
        beneficios: form.beneficios.trim() || undefined,
        activo: Boolean(form.activo),
      };
      if (editingId) {
        const { data } = await api.put(
          `/clientes/${clientId}/servicios/${editingId}`,
          payload
        );
        setServicios((prev) =>
          prev.map((s) => (s.id_servicio === editingId ? data : s))
        );
        toast.success("Servicio actualizado.");
      } else {
        const { data } = await api.post(`/clientes/${clientId}/servicios`, payload);
        setServicios((prev) => [...prev, data]);
        toast.success("Servicio agregado al catálogo.");
      }
      setEditingId(null);
      setForm(EMPTY_FORM);
    } catch (err) {
      toast.error(err.response?.data?.message || "No se pudo guardar el servicio.");
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (srv) => {
    setEditingId(srv.id_servicio);
    setForm({
      nombre: srv.nombre || "",
      tipo: srv.tipo || "servicio",
      precio_texto: srv.precio_texto || "",
      descripcion: srv.descripcion || "",
      beneficios: srv.beneficios || "",
      activo: srv.activo !== false,
    });
  };

  const handleDelete = async (idServicio) => {
    if (!clientId) return;
    try {
      await api.delete(`/clientes/${clientId}/servicios/${idServicio}`);
      setServicios((prev) => prev.filter((s) => s.id_servicio !== idServicio));
      if (editingId === idServicio) {
        setEditingId(null);
        setForm(EMPTY_FORM);
      }
      toast.success("Servicio eliminado.");
    } catch (err) {
      toast.error(err.response?.data?.message || "No se pudo eliminar.");
    }
  };

  const handleToggleActivo = async (srv) => {
    try {
      const { data } = await api.put(
        `/clientes/${clientId}/servicios/${srv.id_servicio}`,
        { activo: !srv.activo }
      );
      setServicios((prev) =>
        prev.map((s) => (s.id_servicio === srv.id_servicio ? data : s))
      );
    } catch {
      toast.error("No se pudo cambiar el estado.");
    }
  };

  return (
    <div className="hot-card p-3 p-md-4 mb-3">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div>
          <h5 className="fw-bold mb-0">
            <i className="bi bi-box-seam text-warning me-2"></i>
            Catálogo de Servicios / Productos (<code>servicios</code>)
          </h5>
          <p className="text-secondary small mb-0 mt-1">
            Detalla cada servicio para que la IA genere publicaciones enfocadas sin gastar tokens de más.
          </p>
        </div>
        <span className="badge bg-dark border border-secondary text-secondary">
          {servicios.length} registrados
        </span>
      </div>

      <form onSubmit={handleSubmit} className="border rounded-3 p-3 mb-3">
        <div className="row g-2">
          <div className="col-12 col-md-5">
            <label className="form-label small fw-semibold mb-1">Nombre *</label>
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder="Ej. Páginas web express"
              value={form.nombre}
              onChange={(e) => setForm((p) => ({ ...p, nombre: e.target.value }))}
            />
          </div>
          <div className="col-6 col-md-3">
            <label className="form-label small fw-semibold mb-1">Tipo</label>
            <select
              className="form-select form-select-sm"
              value={form.tipo}
              onChange={(e) => setForm((p) => ({ ...p, tipo: e.target.value }))}
            >
              <option value="servicio">Servicio</option>
              <option value="producto">Producto</option>
              <option value="paquete">Paquete</option>
            </select>
          </div>
          <div className="col-6 col-md-4">
            <label className="form-label small fw-semibold mb-1">Precio / Rango</label>
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder="Ej. $750/año"
              value={form.precio_texto}
              onChange={(e) =>
                setForm((p) => ({ ...p, precio_texto: e.target.value }))
              }
            />
          </div>
          <div className="col-12 col-md-6">
            <label className="form-label small fw-semibold mb-1">
              Descripción (qué incluye, tiempos, alcance)
            </label>
            <textarea
              className="form-control form-control-sm"
              rows={2}
              placeholder="Ej. Landing page responsiva, certificado SSL, formulario a WhatsApp..."
              value={form.descripcion}
              onChange={(e) =>
                setForm((p) => ({ ...p, descripcion: e.target.value }))
              }
            />
          </div>
          <div className="col-12 col-md-6">
            <label className="form-label small fw-semibold mb-1">
              Beneficios / Diferenciadores para el copy
            </label>
            <textarea
              className="form-control form-control-sm"
              rows={2}
              placeholder="Ej. Entrega en 48 hrs, diseño enfocado a conversión..."
              value={form.beneficios}
              onChange={(e) =>
                setForm((p) => ({ ...p, beneficios: e.target.value }))
              }
            />
          </div>
        </div>
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-2">
          <div className="form-check form-switch mb-0">
            <input
              id="srvActivoSwitch"
              type="checkbox"
              className="form-check-input"
              checked={Boolean(form.activo)}
              onChange={(e) =>
                setForm((p) => ({ ...p, activo: e.target.checked }))
              }
            />
            <label htmlFor="srvActivoSwitch" className="form-check-label small">
              Activo para publicaciones
            </label>
          </div>
          <div className="d-flex gap-2">
            {editingId && (
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                onClick={() => {
                  setEditingId(null);
                  setForm(EMPTY_FORM);
                }}
              >
                Cancelar
              </button>
            )}
            <button
              type="submit"
              className="btn btn-sm btn-warning text-dark fw-semibold"
              disabled={saving}
            >
              <i className={`bi ${editingId ? "bi-check2" : "bi-plus-lg"} me-1`}></i>
              {saving ? "Guardando..." : editingId ? "Actualizar servicio" : "Agregar servicio"}
            </button>
          </div>
        </div>
      </form>

      {loading ? (
        <div className="text-secondary small">Cargando servicios...</div>
      ) : servicios.length === 0 ? (
        <div className="text-secondary small">
          Aún no hay servicios detallados en esta tabla. Agrega el primero arriba.
        </div>
      ) : (
        <div className="table-responsive">
          <table className="table table-sm table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Tipo</th>
                <th>Precio</th>
                <th>Descripción / Beneficios</th>
                <th>Estado</th>
                <th className="text-end">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {servicios.map((srv) => (
                <tr key={srv.id_servicio}>
                  <td className="fw-semibold">{srv.nombre}</td>
                  <td>
                    <span className="badge bg-secondary text-white">{srv.tipo || "servicio"}</span>
                  </td>
                  <td className="text-warning font-monospace small">
                    {srv.precio_texto || "—"}
                  </td>
                  <td className="small" style={{ maxWidth: 320 }}>
                    {srv.descripcion && <div className="text-truncate">{srv.descripcion}</div>}
                    {srv.beneficios && (
                      <div className="text-secondary text-truncate">{srv.beneficios}</div>
                    )}
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`btn btn-sm ${
                        srv.activo !== false ? "btn-outline-success" : "btn-outline-secondary"
                      }`}
                      onClick={() => handleToggleActivo(srv)}
                    >
                      {srv.activo !== false ? "Activo" : "Pausado"}
                    </button>
                  </td>
                  <td className="text-end text-nowrap">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-info me-1"
                      onClick={() => startEdit(srv)}
                      title="Editar"
                    >
                      <i className="bi bi-pencil"></i>
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => handleDelete(srv.id_servicio)}
                      title="Eliminar"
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
  );
}
