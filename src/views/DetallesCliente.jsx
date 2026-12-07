import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useClient } from "../context/ClientContext";
import { fetchHermesProfiles } from "../services/hermesProfiles";

const PLATFORMS = [
  { id: "facebook", label: "Facebook", icon: "bi-facebook text-primary", placeholderId: "page_id" },
  { id: "whatsapp", label: "WhatsApp", icon: "bi-whatsapp text-success", placeholderId: "phone_number_id" },
  { id: "instagram", label: "Instagram", icon: "bi-instagram text-danger", placeholderId: "ig_business_id" },
  { id: "tiktok", label: "TikTok", icon: "bi-tiktok text-info", placeholderId: "tiktok_id" },
  { id: "linkedin", label: "LinkedIn", icon: "bi-linkedin text-primary", placeholderId: "org_id" },
  { id: "web", label: "Sitio Web", icon: "bi-globe text-warning", placeholderId: "domain" },
];

const EMPTY_KNOWLEDGE = {
  id_conocimiento: null,
  giro_descripcion: "",
  servicios_productos: "",
  horarios_ubicacion: "",
  tono_comunicacion: "Consultivo y profesional",
  faq_reglas: "",
  hermes_agent_id: "default",
  redes_sociales: [
    {
      id: 1,
      plataforma: "facebook",
      nombre_red: "",
      url: "",
      external_account_id: "",
      activo: true,
    },
  ],
};

export default function DetallesCliente() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { clients, loadingClients } = useClient();

  const client = clients.find((c) => String(c.id_cliente) === String(id));
  const [profiles, setProfiles] = useState([]);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY_KNOWLEDGE);

  useEffect(() => {
    fetchHermesProfiles().then(setProfiles);
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(`hot_crm_conocimiento_${id}`);
      if (saved) {
        setForm({ ...EMPTY_KNOWLEDGE, ...JSON.parse(saved) });
      } else {
        setForm(EMPTY_KNOWLEDGE);
      }
    } catch {
      setForm(EMPTY_KNOWLEDGE);
    }
  }, [id]);

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleAddNetwork = () => {
    setForm((prev) => ({
      ...prev,
      redes_sociales: [
        ...prev.redes_sociales,
        {
          id: Date.now(),
          plataforma: "whatsapp",
          nombre_red: "",
          url: "",
          external_account_id: "",
          activo: true,
        },
      ],
    }));
  };

  const handleNetworkChange = (rowId, field, value) => {
    setForm((prev) => ({
      ...prev,
      redes_sociales: prev.redes_sociales.map((item) =>
        item.id === rowId ? { ...item, [field]: value } : item
      ),
    }));
  };

  const handleRemoveNetwork = (rowId) => {
    setForm((prev) => ({
      ...prev,
      redes_sociales: prev.redes_sociales.filter((item) => item.id !== rowId),
    }));
  };

  const handleSave = (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        id_cliente: Number(id),
        updated_at: new Date().toISOString(),
      };
      localStorage.setItem(`hot_crm_conocimiento_${id}`, JSON.stringify(payload));
      toast.success("Información y redes del cliente guardadas (borrador local listo para backend).");
    } catch {
      toast.error("No se pudo guardar la información.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      {/* Cabecera */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm mb-2"
            onClick={() => navigate("/crm/clientes")}
          >
            <i className="bi bi-arrow-left me-1"></i>
            Volver a Clientes
          </button>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <i className="bi bi-building-gear text-warning fs-4"></i>
            <h4 className="fw-bold mb-0">
              {client?.nombre_comercial || client?.nombre_contacto || `Cliente #${id}`}
            </h4>
            <span className="badge bg-secondary bg-opacity-25 text-body">
              ID #{id}
            </span>
            <span className="badge bg-info bg-opacity-25 text-info fw-normal">
              conocimiento_negocio · Maqueta Front
            </span>
          </div>
          <p className="text-secondary small mb-0 mt-1">
            Alimenta el conocimiento puntual del negocio, sus redes sociales y el identificador de canal para los agentes de Hermes.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-hot-flame px-4"
          onClick={handleSave}
          disabled={saving}
        >
          <i className="bi bi-save me-2"></i>
          {saving ? "Guardando..." : "Guardar conocimiento"}
        </button>
      </div>

      {/* Resumen rápido del cliente */}
      <div className="hot-card p-3 mb-4">
        {loadingClients && !client ? (
          <div className="small text-secondary">Cargando datos del cliente...</div>
        ) : (
          <div className="row g-3 small">
            <div className="col-6 col-md-3">
              <div className="text-secondary">Contacto</div>
              <div className="fw-semibold">{client?.nombre_contacto || "—"}</div>
            </div>
            <div className="col-6 col-md-3">
              <div className="text-secondary">Categoría</div>
              <div className="fw-semibold">{client?.categoria || "—"}</div>
            </div>
            <div className="col-6 col-md-3">
              <div className="text-secondary">Celular / Correo</div>
              <div className="fw-semibold">
                {client?.numero_celular || "—"} · {client?.correo || "—"}
              </div>
            </div>
            <div className="col-6 col-md-3">
              <div className="text-secondary">País / RFC</div>
              <div className="fw-semibold">
                {client?.pais || "—"} · {client?.rfc || "—"}
              </div>
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="d-flex flex-column gap-4">
        {/* Sección 1: Conocimiento del negocio */}
        <div className="hot-card p-3 p-md-4">
          <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
            <h5 className="fw-bold mb-0">
              <i className="bi bi-journal-richtext text-warning me-2"></i>
              Conocimiento del Negocio (<code>conocimiento_negocio</code>)
            </h5>
            <div className="d-flex align-items-center gap-2">
              <label className="small text-secondary mb-0 text-nowrap">Agente asignado:</label>
              <select
                className="form-select form-select-sm"
                value={form.hermes_agent_id}
                onChange={(e) => handleFieldChange("hermes_agent_id", e.target.value)}
                style={{ minWidth: 200 }}
              >
                {profiles.length === 0 ? (
                  <option value="default">default</option>
                ) : (
                  profiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name || p.id}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div className="row g-3">
            <div className="col-12 col-lg-6">
              <label className="form-label small fw-semibold">
                Descripción del negocio (¿Qué hace y a quién atiende?)
              </label>
              <textarea
                className="form-control"
                rows={4}
                placeholder="Ej. Clínica dental enfocada en implantes y ortodoncia en Guadalajara..."
                value={form.giro_descripcion}
                onChange={(e) => handleFieldChange("giro_descripcion", e.target.value)}
              />
            </div>

            <div className="col-12 col-lg-6">
              <label className="form-label small fw-semibold">
                Servicios, productos y precios / rangos
              </label>
              <textarea
                className="form-control"
                rows={4}
                placeholder="Ej. Valoración $500 MXN, Limpieza $800 MXN, Paquete mensual..."
                value={form.servicios_productos}
                onChange={(e) => handleFieldChange("servicios_productos", e.target.value)}
              />
            </div>

            <div className="col-12 col-md-6">
              <label className="form-label small fw-semibold">
                Horarios de atención y ubicación / zonas
              </label>
              <textarea
                className="form-control"
                rows={3}
                placeholder="Ej. Lunes a Viernes 9:00 a 19:00 hrs, Av. Américas #1200, Zapopan..."
                value={form.horarios_ubicacion}
                onChange={(e) => handleFieldChange("horarios_ubicacion", e.target.value)}
              />
            </div>

            <div className="col-12 col-md-6">
              <label className="form-label small fw-semibold">
                Tono de comunicación del agente
              </label>
              <select
                className="form-select mb-2"
                value={form.tono_comunicacion}
                onChange={(e) => handleFieldChange("tono_comunicacion", e.target.value)}
              >
                <option value="Consultivo y profesional">Consultivo y profesional</option>
                <option value="Cercano y amigable">Cercano y amigable</option>
                <option value="Directo y formal">Directo y formal</option>
                <option value="Enfocado a cierre de cita / venta">Enfocado a cierre de cita / venta</option>
              </select>
              <label className="form-label small fw-semibold">
                FAQ y reglas (qué no decir / cuándo pasar a humano)
              </label>
              <textarea
                className="form-control"
                rows={2}
                placeholder="Ej. No prometer descuentos sin autorización; si piden factura o queja pasar a asesor..."
                value={form.faq_reglas}
                onChange={(e) => handleFieldChange("faq_reglas", e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Sección 2: Redes Sociales y Canales */}
        <div className="hot-card p-3 p-md-4">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <div>
              <h5 className="fw-bold mb-0">
                <i className="bi bi-share text-info me-2"></i>
                Redes Sociales y Canales de Origen
              </h5>
              <p className="text-secondary small mb-0 mt-1">
                Registra los nombres de sus redes e identificadores de canal (`page_id`, `phone_number_id`, `ig_business_id`) para saber de dónde llega cada mensaje.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-outline-info btn-sm"
              onClick={handleAddNetwork}
            >
              <i className="bi bi-plus-lg me-1"></i>
              Agregar red social
            </button>
          </div>

          <div className="table-responsive">
            <table className="table align-middle mb-0 small">
              <thead>
                <tr className="text-secondary">
                  <th style={{ minWidth: 150 }}>Red / Plataforma</th>
                  <th style={{ minWidth: 210 }}>Nombre o @usuario</th>
                  <th style={{ minWidth: 210 }}>URL (opcional)</th>
                  <th style={{ minWidth: 210 }}>ID Canal / Webhook</th>
                  <th style={{ width: 90 }}>Activo</th>
                  <th className="text-end" style={{ width: 70 }}>Quitar</th>
                </tr>
              </thead>
              <tbody>
                {form.redes_sociales.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center text-secondary py-4">
                      Sin redes registradas. Haz clic en &ldquo;Agregar red social&rdquo;.
                    </td>
                  </tr>
                ) : (
                  form.redes_sociales.map((row) => {
                    const meta = PLATFORMS.find((p) => p.id === row.plataforma) || PLATFORMS[0];
                    return (
                      <tr key={row.id}>
                        <td>
                          <select
                            className="form-select form-select-sm"
                            value={row.plataforma}
                            onChange={(e) =>
                              handleNetworkChange(row.id, "plataforma", e.target.value)
                            }
                          >
                            {PLATFORMS.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder={`Nombre en ${meta.label} o @usuario`}
                            value={row.nombre_red}
                            onChange={(e) =>
                              handleNetworkChange(row.id, "nombre_red", e.target.value)
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="https://..."
                            value={row.url}
                            onChange={(e) => handleNetworkChange(row.id, "url", e.target.value)}
                          />
                        </td>
                        <td>
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder={`Ej. ${meta.placeholderId}`}
                            value={row.external_account_id}
                            onChange={(e) =>
                              handleNetworkChange(row.id, "external_account_id", e.target.value)
                            }
                          />
                        </td>
                        <td>
                          <div className="form-check form-switch mb-0">
                            <input
                              className="form-check-input"
                              type="checkbox"
                              checked={Boolean(row.activo)}
                              onChange={(e) =>
                                handleNetworkChange(row.id, "activo", e.target.checked)
                              }
                            />
                          </div>
                        </td>
                        <td className="text-end">
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm"
                            onClick={() => handleRemoveNetwork(row.id)}
                            title="Eliminar red"
                          >
                            <i className="bi bi-trash"></i>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </form>
    </div>
  );
}
