import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../services/api";
import { useClient } from "../context/ClientContext";
import { fetchHermesProfiles } from "../services/hermesProfiles";

const PLATFORMS = [
  { id: "facebook", label: "Facebook", placeholderId: "page_id" },
  { id: "whatsapp", label: "WhatsApp", placeholderId: "phone_number_id" },
  { id: "instagram", label: "Instagram", placeholderId: "ig_business_id" },
  { id: "tiktok", label: "TikTok", placeholderId: "tiktok_id" },
  { id: "linkedin", label: "LinkedIn", placeholderId: "org_id" },
  { id: "web", label: "Sitio Web", placeholderId: "domain" },
];

const EMPTY_KNOWLEDGE = {
  id_conocimiento: null,
  logo_url: "",
  nombre_contacto_negocio: "",
  numero_contacto_negocio: "",
  mensaje_default: "",
  giro_descripcion: "",
  servicios_productos: "",
  horarios_ubicacion: "",
  tono_comunicacion: "Consultivo y profesional",
  faq_reglas: "",
  negociacion_oferta: "",
  hermes_agent_id: "default",
  items_json: [
    {
      id: 1,
      llave: "",
      valor: "",
    },
  ],
  negociacion_ofertas: [
    {
      id: 1,
      escenario: "",
      oferta: "",
      limite: "",
    },
  ],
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

const DUMMY_COMPRAS = [
  {
    id_compra: 101,
    concepto: "Plan Agente IA + CRM Mensual",
    fecha: "2026-12-01",
    monto_mxn: 4500,
    metodo_pago: "Transferencia SPEI",
    estatus: "Pagado",
    vigencia: "01/12/2026 - 31/12/2026",
  },
  {
    id_compra: 102,
    concepto: "Configuración Bot WhatsApp + Meta API",
    fecha: "2026-11-20",
    monto_mxn: 3200,
    metodo_pago: "Tarjeta",
    estatus: "Pagado",
    vigencia: "Pago único",
  },
];

const DUMMY_ACTIVITY = [
  {
    id: 1,
    canal: "whatsapp",
    usuario: "+52 33 1900 4412",
    resumen: "Solicitó cotización de paquete mensual y horarios de atención.",
    agente: "agente-torre-brasil",
    fecha: "Hoy, 14:20",
  },
  {
    id: 2,
    canal: "facebook",
    usuario: "María Fernanda López",
    resumen: "Preguntó por ubicación y disponibilidad de cita.",
    agente: "default",
    fecha: "Ayer, 18:05",
  },
];

const TABS = [
  { id: "datos", label: "Datos Cliente", icon: "bi-person-vcard" },
  { id: "conocimiento", label: "Conocimiento & Redes", icon: "bi-journal-richtext" },
  { id: "compras", label: "Compras", icon: "bi-bag-check" },
  { id: "monitoreo", label: "Agentes & Consumo", icon: "bi-robot" },
  { id: "actividad", label: "Actividad & Mensajes", icon: "bi-chat-dots" },
];

function getInitials(name) {
  if (!name) return "CL";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("");
}

export default function DetallesCliente() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { clients, loadingClients } = useClient();
  const fileInputRef = useRef(null);

  const client = clients.find((c) => String(c.id_cliente) === String(id));
  const [activeTab, setActiveTab] = useState("datos");
  const [profiles, setProfiles] = useState([]);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY_KNOWLEDGE);
  const [compras, setCompras] = useState(DUMMY_COMPRAS);
  const [newCompra, setNewCompra] = useState({
    concepto: "",
    fecha: new Date().toISOString().slice(0, 10),
    monto_mxn: "",
    metodo_pago: "Transferencia SPEI",
    estatus: "Pagado",
    vigencia: "",
  });

  useEffect(() => {
    fetchHermesProfiles().then(setProfiles);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const loadConocimiento = async () => {
      try {
        const { data } = await api.get(`/clientes/${id}/conocimiento`);
        if (!cancelled && data) {
          setForm({
            ...EMPTY_KNOWLEDGE,
            ...data,
            items_json: Array.isArray(data.items_json) ? data.items_json : EMPTY_KNOWLEDGE.items_json,
            negociacion_ofertas: Array.isArray(data.negociacion_ofertas)
              ? data.negociacion_ofertas
              : EMPTY_KNOWLEDGE.negociacion_ofertas,
            redes_sociales: Array.isArray(data.redes_sociales)
              ? data.redes_sociales
              : EMPTY_KNOWLEDGE.redes_sociales,
          });
          localStorage.setItem(`hot_crm_conocimiento_${id}`, JSON.stringify(data));
          return;
        }
      } catch {
        // Fallback a borrador local si el endpoint aún no está arriba
      }

      if (cancelled) return;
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
    };

    loadConocimiento();

    try {
      const savedCompras = localStorage.getItem(`hot_crm_compras_${id}`);
      if (savedCompras) {
        setCompras(JSON.parse(savedCompras));
      } else {
        setCompras(DUMMY_COMPRAS);
      }
    } catch {
      setCompras(DUMMY_COMPRAS);
    }

    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        handleFieldChange("logo_url", reader.result);
        toast.success("Imagen del cliente actualizada (recuerda guardar).");
      }
    };
    reader.readAsDataURL(file);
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

  const handleAddJsonItem = () => {
    setForm((prev) => ({
      ...prev,
      items_json: [
        ...(Array.isArray(prev.items_json) ? prev.items_json : []),
        { id: Date.now(), llave: "", valor: "" },
      ],
    }));
  };

  const handleJsonItemChange = (itemId, field, value) => {
    setForm((prev) => ({
      ...prev,
      items_json: (Array.isArray(prev.items_json) ? prev.items_json : []).map((it) =>
        it.id === itemId ? { ...it, [field]: value } : it
      ),
    }));
  };

  const handleRemoveJsonItem = (itemId) => {
    setForm((prev) => ({
      ...prev,
      items_json: (Array.isArray(prev.items_json) ? prev.items_json : []).filter(
        (it) => it.id !== itemId
      ),
    }));
  };

  const handleAddNegociacionItem = () => {
    setForm((prev) => ({
      ...prev,
      negociacion_ofertas: [
        ...(Array.isArray(prev.negociacion_ofertas) ? prev.negociacion_ofertas : []),
        { id: Date.now(), escenario: "", oferta: "", limite: "" },
      ],
    }));
  };

  const handleNegociacionItemChange = (itemId, field, value) => {
    setForm((prev) => ({
      ...prev,
      negociacion_ofertas: (Array.isArray(prev.negociacion_ofertas)
        ? prev.negociacion_ofertas
        : []
      ).map((it) => (it.id === itemId ? { ...it, [field]: value } : it)),
    }));
  };

  const handleRemoveNegociacionItem = (itemId) => {
    setForm((prev) => ({
      ...prev,
      negociacion_ofertas: (Array.isArray(prev.negociacion_ofertas)
        ? prev.negociacion_ofertas
        : []
      ).filter((it) => it.id !== itemId),
    }));
  };

  const handleAddCompra = (e) => {
    e.preventDefault();
    if (!newCompra.concepto.trim() || !newCompra.monto_mxn) return;
    const next = [
      {
        id_compra: Date.now(),
        concepto: newCompra.concepto.trim(),
        fecha: newCompra.fecha,
        monto_mxn: Number(newCompra.monto_mxn) || 0,
        metodo_pago: newCompra.metodo_pago,
        estatus: newCompra.estatus,
        vigencia: newCompra.vigencia.trim() || "—",
      },
      ...compras,
    ];
    setCompras(next);
    localStorage.setItem(`hot_crm_compras_${id}`, JSON.stringify(next));
    setNewCompra({
      concepto: "",
      fecha: new Date().toISOString().slice(0, 10),
      monto_mxn: "",
      metodo_pago: "Transferencia SPEI",
      estatus: "Pagado",
      vigencia: "",
    });
    toast.success("Compra agregada (borrador local).");
  };

  const handleSave = async (e) => {
    e?.preventDefault();
    setSaving(true);
    const payload = {
      hermes_agent_id: form.hermes_agent_id || "default",
      logo_url: form.logo_url || "",
      nombre_contacto_negocio: form.nombre_contacto_negocio || "",
      numero_contacto_negocio: form.numero_contacto_negocio || "",
      mensaje_default: form.mensaje_default || "",
      giro_descripcion: form.giro_descripcion || "",
      servicios_productos: form.servicios_productos || "",
      horarios_ubicacion: form.horarios_ubicacion || "",
      tono_comunicacion: form.tono_comunicacion || "Consultivo y profesional",
      faq_reglas: form.faq_reglas || "",
      negociacion_oferta: form.negociacion_oferta || "",
      items_json: Array.isArray(form.items_json) ? form.items_json : [],
      negociacion_ofertas: Array.isArray(form.negociacion_ofertas)
        ? form.negociacion_ofertas
        : [],
      redes_sociales: Array.isArray(form.redes_sociales) ? form.redes_sociales : [],
    };
    try {
      const { data } = await api.put(`/clientes/${id}/conocimiento`, payload);
      const merged = { ...EMPTY_KNOWLEDGE, ...payload, ...(data || {}) };
      setForm(merged);
      localStorage.setItem(`hot_crm_conocimiento_${id}`, JSON.stringify(merged));
      toast.success("Conocimiento del negocio guardado en PostgreSQL.");
    } catch (err) {
      localStorage.setItem(
        `hot_crm_conocimiento_${id}`,
        JSON.stringify({ ...payload, id_cliente: Number(id) })
      );
      const msg = err.response?.data?.message || err.message;
      toast.error(`Guardado solo en local (falta desplegar backend): ${msg}`);
    } finally {
      setSaving(false);
    }
  };

  const displayName =
    client?.nombre_comercial || client?.nombre_contacto || `Cliente #${id}`;
  const linkedAgents = profiles.filter(
    (p) => p.clientId !== null && p.clientId !== undefined && String(p.clientId) === String(id)
  );
  const totalComprasMxn = compras.reduce((acc, c) => acc + (Number(c.monto_mxn) || 0), 0);

  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      <div className="mb-3">
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm"
          onClick={() => navigate("/crm/clientes")}
        >
          <i className="bi bi-arrow-left me-1"></i>
          Volver a Clientes
        </button>
      </div>

      {/* Cabecera con imagen cuadrada del cliente */}
      <div className="hot-card p-3 p-md-4 mb-4">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div className="d-flex align-items-center gap-3">
            {/* Imagen cuadrada */}
            <div
              className="position-relative flex-shrink-0 rounded-3 border border-secondary-subtle overflow-hidden d-flex align-items-center justify-content-center bg-dark text-warning fw-bold fs-3"
              style={{ width: 96, height: 96, cursor: "pointer" }}
              onClick={() => fileInputRef.current?.click()}
              title="Haz clic para cambiar la imagen del cliente"
            >
              {form.logo_url ? (
                <img
                  src={form.logo_url}
                  alt={displayName}
                  className="w-100 h-100"
                  style={{ objectFit: "cover" }}
                />
              ) : (
                <span>{getInitials(displayName)}</span>
              )}
              <span
                className="position-absolute bottom-0 end-0 badge bg-dark bg-opacity-75 text-white m-1"
                style={{ fontSize: "0.7rem" }}
              >
                <i className="bi bi-camera"></i>
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="d-none"
                onChange={handleLogoUpload}
              />
            </div>

            <div>
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <h4 className="fw-bold mb-0">{displayName}</h4>
                <span className="badge bg-secondary bg-opacity-25 text-body">
                  ID #{id}
                </span>
                {client?.categoria && (
                  <span className="badge rounded-pill text-bg-dark border border-warning-subtle">
                    {client.categoria}
                  </span>
                )}
              </div>
              <div className="text-secondary small mt-1">
                Contacto: <strong className="text-body">{client?.nombre_contacto || "—"}</strong> ·{" "}
                {client?.numero_celular || "—"} · {client?.correo || "—"}
              </div>
              <div className="text-secondary small mt-1">
                Agente dedicado:{" "}
                {linkedAgents.length > 0 ? (
                  linkedAgents.map((ag) => (
                    <span key={ag.id} className="badge bg-info bg-opacity-25 text-info me-1">
                      {ag.name || ag.id}
                    </span>
                  ))
                ) : (
                  <span className="badge bg-secondary bg-opacity-25 text-secondary">
                    Sin agente dedicado
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-hot-flame px-4"
            onClick={handleSave}
            disabled={saving}
          >
            <i className="bi bi-save me-2"></i>
            {saving ? "Guardando..." : "Guardar cambios"}
          </button>
        </div>

        {/* Navegación por Tabs */}
        <ul className="nav nav-tabs mt-4 border-bottom-0 gap-1">
          {TABS.map((tab) => (
            <li className="nav-item" key={tab.id}>
              <button
                type="button"
                className={`nav-link d-flex align-items-center gap-2 ${
                  activeTab === tab.id ? "active fw-semibold" : "text-secondary"
                }`}
                onClick={() => setActiveTab(tab.id)}
              >
                <i className={`bi ${tab.icon}`}></i>
                <span>{tab.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* TAB 1: Datos Cliente */}
      {activeTab === "datos" && (
        <div className="hot-card p-3 p-md-4">
          <h5 className="fw-bold mb-3">
            <i className="bi bi-person-vcard text-warning me-2"></i>
            Datos Generales del Cliente
          </h5>
          {loadingClients && !client ? (
            <div className="text-secondary small py-3">Cargando datos del cliente...</div>
          ) : (
            <div className="row g-3">
              <div className="col-12 col-md-4">
                <label className="form-label small text-secondary">ID Cliente</label>
                <input
                  type="text"
                  className="form-control"
                  value={`#${client?.id_cliente ?? id}`}
                  readOnly
                />
              </div>
              <div className="col-12 col-md-4">
                <label className="form-label small text-secondary">Nombre comercial</label>
                <input
                  type="text"
                  className="form-control"
                  value={client?.nombre_comercial || "—"}
                  readOnly
                />
              </div>
              <div className="col-12 col-md-4">
                <label className="form-label small text-secondary">Nombre de contacto</label>
                <input
                  type="text"
                  className="form-control"
                  value={client?.nombre_contacto || "—"}
                  readOnly
                />
              </div>
              <div className="col-12 col-md-4">
                <label className="form-label small text-secondary">RFC</label>
                <input
                  type="text"
                  className="form-control"
                  value={client?.rfc || "—"}
                  readOnly
                />
              </div>
              <div className="col-12 col-md-4">
                <label className="form-label small text-secondary">Categoría de negocio</label>
                <input
                  type="text"
                  className="form-control"
                  value={client?.categoria || "—"}
                  readOnly
                />
              </div>
              <div className="col-12 col-md-4">
                <label className="form-label small text-secondary">Fecha de alta</label>
                <input
                  type="text"
                  className="form-control"
                  value={
                    client?.fecha_alta
                      ? new Date(client.fecha_alta).toLocaleString("es-MX")
                      : "—"
                  }
                  readOnly
                />
              </div>
              <div className="col-12 col-md-4">
                <label className="form-label small text-secondary">Número celular</label>
                <input
                  type="text"
                  className="form-control"
                  value={client?.numero_celular || "—"}
                  readOnly
                />
              </div>
              <div className="col-12 col-md-4">
                <label className="form-label small text-secondary">Correo electrónico</label>
                <input
                  type="text"
                  className="form-control"
                  value={client?.correo || "—"}
                  readOnly
                />
              </div>
              <div className="col-12 col-md-4">
                <label className="form-label small text-secondary">País</label>
                <input
                  type="text"
                  className="form-control"
                  value={client?.pais || "—"}
                  readOnly
                />
              </div>
              <div className="col-12">
                <label className="form-label small text-secondary">Notas del cliente</label>
                <textarea
                  className="form-control"
                  rows={3}
                  value={client?.notas || "Sin notas registradas."}
                  readOnly
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Conocimiento & Redes */}
      {activeTab === "conocimiento" && (
        <form onSubmit={handleSave} className="d-flex flex-column gap-4">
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
              <div className="col-12 col-md-6">
                <label className="form-label small fw-semibold">
                  Nombre de contacto
                </label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Ej. Guadalupe Vidal / Recepción"
                  value={form.nombre_contacto_negocio}
                  onChange={(e) =>
                    handleFieldChange("nombre_contacto_negocio", e.target.value)
                  }
                />
              </div>

              <div className="col-12 col-md-6">
                <label className="form-label small fw-semibold">
                  Número de contacto
                </label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Ej. +52 33 1806 3508"
                  value={form.numero_contacto_negocio}
                  onChange={(e) =>
                    handleFieldChange("numero_contacto_negocio", e.target.value)
                  }
                />
              </div>

              <div className="col-12">
                <label className="form-label small fw-semibold">
                  Mensaje default (primer mensaje con el que contestará el robot)
                </label>
                <textarea
                  className="form-control"
                  rows={3}
                  placeholder="Ej. ¡Hola! 👋 Gracias por comunicarte con nosotros. ¿En qué servicio te podemos ayudar hoy?"
                  value={form.mensaje_default}
                  onChange={(e) => handleFieldChange("mensaje_default", e.target.value)}
                />
              </div>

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
                  <option value="Enfocado a cierre de cita / venta">
                    Enfocado a cierre de cita / venta
                  </option>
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

              <div className="col-12">
                <label className="form-label small fw-semibold">
                  Negociación / Oferta (<code>negociacion_oferta</code>)
                </label>
                <textarea
                  className="form-control"
                  rows={3}
                  placeholder="Ej. Margen máximo de descuento 10% en pago de contado, meses sin intereses, bono de bienvenida..."
                  value={form.negociacion_oferta}
                  onChange={(e) => handleFieldChange("negociacion_oferta", e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Items dinámicos para el JSON (llave + textarea) */}
          <div className="hot-card p-3 p-md-4">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
              <div>
                <h5 className="fw-bold mb-0">
                  <i className="bi bi-braces text-warning me-2"></i>
                  Ítems personalizados para JSON
                </h5>
                <p className="text-secondary small mb-0 mt-1">
                  Agrega pares de <strong>llave</strong> y su contenido para armar el JSON puntual de este cliente.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-outline-warning btn-sm"
                onClick={handleAddJsonItem}
                title="Agregar nuevo ítem"
              >
                <i className="bi bi-plus-lg me-1"></i>
                Agregar ítem
              </button>
            </div>

            <div className="row g-3">
              {(Array.isArray(form.items_json) ? form.items_json : []).length === 0 ? (
                <div className="col-12">
                  <div className="text-center text-secondary small py-3 border rounded-3">
                    Sin ítems personalizados. Haz clic en &ldquo;+ Agregar ítem&rdquo;.
                  </div>
                </div>
              ) : (
                (Array.isArray(form.items_json) ? form.items_json : []).map((item, idx) => (
                  <div key={item.id} className="col-12 col-md-6 col-lg-4">
                    <div className="border rounded-3 p-3 h-100">
                      <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                        <div className="flex-grow-1">
                          <label className="form-label small fw-semibold mb-1">
                            Llave #{idx + 1}
                          </label>
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Ej. promociones, sucursales..."
                            value={item.llave}
                            onChange={(e) =>
                              handleJsonItemChange(item.id, "llave", e.target.value)
                            }
                          />
                        </div>
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm align-self-end"
                          onClick={() => handleRemoveJsonItem(item.id)}
                          title="Quitar ítem"
                        >
                          <i className="bi bi-trash"></i>
                        </button>
                      </div>
                      <div>
                        <textarea
                          className="form-control form-control-sm"
                          rows={2}
                          placeholder="Contenido o respuesta asociada a esta llave..."
                          value={item.valor}
                          onChange={(e) =>
                            handleJsonItemChange(item.id, "valor", e.target.value)
                          }
                        />
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Negociación y ofertas (JSON) */}
          <div className="hot-card p-3 p-md-4">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
              <div>
                <h5 className="fw-bold mb-0">
                  <i className="bi bi-tags text-warning me-2"></i>
                  Negociación y ofertas (<code>negociacion_ofertas</code>)
                </h5>
                <p className="text-secondary small mb-0 mt-1">
                  Define escenarios, descuentos o promociones que el agente puede ofrecer y sus límites.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-outline-warning btn-sm"
                onClick={handleAddNegociacionItem}
                title="Agregar nueva oferta o regla de negociación"
              >
                <i className="bi bi-plus-lg me-1"></i>
                Agregar oferta
              </button>
            </div>

            <div className="d-flex flex-column gap-3">
              {(Array.isArray(form.negociacion_ofertas) ? form.negociacion_ofertas : []).length ===
              0 ? (
                <div className="text-center text-secondary small py-3 border rounded-3">
                  Sin reglas de negociación ni ofertas. Haz clic en &ldquo;+ Agregar oferta&rdquo;.
                </div>
              ) : (
                (Array.isArray(form.negociacion_ofertas) ? form.negociacion_ofertas : []).map(
                  (item, idx) => (
                    <div key={item.id} className="border rounded-3 p-3">
                      <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                        <span className="small fw-semibold text-secondary">
                          Oferta / Regla #{idx + 1}
                        </span>
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm"
                          onClick={() => handleRemoveNegociacionItem(item.id)}
                          title="Quitar oferta"
                        >
                          <i className="bi bi-trash"></i>
                        </button>
                      </div>
                      <div className="row g-2">
                        <div className="col-12 col-md-4">
                          <label className="form-label small fw-semibold mb-1">Escenario</label>
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Ej. Pago de contado / Cliente recurrente"
                            value={item.escenario || ""}
                            onChange={(e) =>
                              handleNegociacionItemChange(item.id, "escenario", e.target.value)
                            }
                          />
                        </div>
                        <div className="col-12 col-md-4">
                          <label className="form-label small fw-semibold mb-1">
                            Oferta o beneficio
                          </label>
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Ej. 10% descuento o 3 MSI"
                            value={item.oferta || ""}
                            onChange={(e) =>
                              handleNegociacionItemChange(item.id, "oferta", e.target.value)
                            }
                          />
                        </div>
                        <div className="col-12 col-md-4">
                          <label className="form-label small fw-semibold mb-1">
                            Límite / condición
                          </label>
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Ej. Mínimo $5,000 MXN, válido este mes"
                            value={item.limite || ""}
                            onChange={(e) =>
                              handleNegociacionItemChange(item.id, "limite", e.target.value)
                            }
                          />
                        </div>
                      </div>
                    </div>
                  )
                )
              )}
            </div>
          </div>

          <div className="hot-card p-3 p-md-4">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
              <div>
                <h5 className="fw-bold mb-0">
                  <i className="bi bi-share text-info me-2"></i>
                  Redes Sociales y Canales de Origen
                </h5>
                <p className="text-secondary small mb-0 mt-1">
                  Registra los nombres de sus redes e identificadores (`page_id`, `phone_number_id`, `ig_business_id`) para saber de dónde llega cada mensaje.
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
                              onChange={(e) =>
                                handleNetworkChange(row.id, "url", e.target.value)
                              }
                            />
                          </td>
                          <td>
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              placeholder={`Ej. ${meta.placeholderId}`}
                              value={row.external_account_id}
                              onChange={(e) =>
                                handleNetworkChange(
                                  row.id,
                                  "external_account_id",
                                  e.target.value
                                )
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
      )}

      {/* TAB 3: Compras */}
      {activeTab === "compras" && (
        <div className="d-flex flex-column gap-4">
          <div className="row g-3">
            <div className="col-6 col-md-4">
              <div className="hot-card p-3">
                <div className="small text-secondary">Compras registradas</div>
                <div className="fs-4 fw-bold">{compras.length}</div>
              </div>
            </div>
            <div className="col-6 col-md-4">
              <div className="hot-card p-3">
                <div className="small text-secondary">Total facturado (MXN)</div>
                <div className="fs-4 fw-bold text-success">
                  ${totalComprasMxn.toLocaleString("es-MX")} MXN
                </div>
              </div>
            </div>
          </div>

          <form onSubmit={handleAddCompra} className="hot-card p-3 p-md-4">
            <h6 className="fw-bold mb-3">
              <i className="bi bi-plus-circle text-success me-2"></i>
              Registrar compra / servicio contratado
            </h6>
            <div className="row g-2 align-items-end">
              <div className="col-12 col-md-4">
                <label className="form-label small text-secondary">Concepto / Plan</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Ej. Plan Mensual CRM + Agente IA"
                  value={newCompra.concepto}
                  onChange={(e) =>
                    setNewCompra((p) => ({ ...p, concepto: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="col-6 col-md-2">
                <label className="form-label small text-secondary">Monto (MXN)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className="form-control form-control-sm"
                  placeholder="4500"
                  value={newCompra.monto_mxn}
                  onChange={(e) =>
                    setNewCompra((p) => ({ ...p, monto_mxn: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="col-6 col-md-2">
                <label className="form-label small text-secondary">Fecha</label>
                <input
                  type="date"
                  className="form-control form-control-sm"
                  value={newCompra.fecha}
                  onChange={(e) =>
                    setNewCompra((p) => ({ ...p, fecha: e.target.value }))
                  }
                />
              </div>
              <div className="col-6 col-md-2">
                <label className="form-label small text-secondary">Estatus</label>
                <select
                  className="form-select form-select-sm"
                  value={newCompra.estatus}
                  onChange={(e) =>
                    setNewCompra((p) => ({ ...p, estatus: e.target.value }))
                  }
                >
                  <option value="Pagado">Pagado</option>
                  <option value="Pendiente">Pendiente</option>
                </select>
              </div>
              <div className="col-6 col-md-2">
                <button type="submit" className="btn btn-success btn-sm w-100">
                  <i className="bi bi-plus-lg me-1"></i>Agregar
                </button>
              </div>
            </div>
          </form>

          <div className="hot-card p-3">
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0 small">
                <thead>
                  <tr className="text-secondary">
                    <th>ID</th>
                    <th>Concepto / Servicio</th>
                    <th>Fecha</th>
                    <th>Método</th>
                    <th>Vigencia</th>
                    <th className="text-end">Monto</th>
                    <th>Estatus</th>
                  </tr>
                </thead>
                <tbody>
                  {compras.map((c) => (
                    <tr key={c.id_compra}>
                      <td className="text-secondary">#{c.id_compra}</td>
                      <td className="fw-semibold">{c.concepto}</td>
                      <td>{c.fecha}</td>
                      <td>{c.metodo_pago}</td>
                      <td>{c.vigencia}</td>
                      <td className="text-end fw-semibold text-success">
                        ${Number(c.monto_mxn || 0).toLocaleString("es-MX")} MXN
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            c.estatus === "Pagado"
                              ? "bg-success bg-opacity-25 text-success"
                              : "bg-warning bg-opacity-25 text-warning"
                          }`}
                        >
                          {c.estatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Agentes & Consumo */}
      {activeTab === "monitoreo" && (
        <div className="d-flex flex-column gap-3">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
            <h5 className="fw-bold mb-0">
              <i className="bi bi-robot text-info me-2"></i>
              Agentes dedicados al cliente ({linkedAgents.length})
            </h5>
            <button
              type="button"
              className="btn btn-outline-info btn-sm"
              onClick={() => navigate("/crm/agentes-monitoring/consulta")}
            >
              <i className="bi bi-box-arrow-up-right me-1"></i>
              Ir a Agentes Monitoring
            </button>
          </div>

          {linkedAgents.length === 0 ? (
            <div className="hot-card p-5 text-center">
              <i className="bi bi-robot fs-1 text-secondary opacity-50 d-block mb-2"></i>
              <h6 className="fw-bold mb-1">
                Este cliente no tiene un agente totalmente dedicado
              </h6>
              <p className="text-secondary small mb-3">
                Puedes crear y enlazar un agente exclusivo para este cliente desde Agentes Monitoring.
              </p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => navigate("/crm/agentes-monitoring/consulta")}
              >
                <i className="bi bi-plus-circle me-1"></i>
                Crear o asignar agente
              </button>
            </div>
          ) : (
            <div className="row g-3">
              {linkedAgents.map((profile) => {
                const sessionsCount = profile.stats?.sessionsCount ?? 0;
                const messagesCount = profile.stats?.messagesCount ?? 0;
                const reqToday = profile.metricsToday?.requests ?? 0;
                const msgToday = profile.metricsToday?.messages ?? 0;
                const platforms = Array.isArray(profile.platforms) ? profile.platforms : [];
                const costUsd =
                  profile.stats?.actualCostUsd > 0
                    ? profile.stats.actualCostUsd
                    : profile.stats?.estimatedCostUsd ?? 0;

                return (
                  <div key={profile.id} className="col-12 col-md-6 col-xl-4">
                    <div
                      className="hot-card p-3 h-100 d-flex flex-column justify-content-between gap-3"
                      style={
                        profile.isActive
                          ? { borderColor: "rgba(34, 197, 94, 0.45)" }
                          : undefined
                      }
                    >
                      <div>
                        <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                          <div>
                            <h5 className="fw-bold mb-1">{profile.name || profile.id}</h5>
                            <div className="d-flex flex-wrap gap-1">
                              {profile.isActive && (
                                <span className="badge bg-success bg-opacity-25 text-success">
                                  active
                                </span>
                              )}
                              {profile.hasEnv && (
                                <span className="badge bg-secondary bg-opacity-25 text-secondary">
                                  env
                                </span>
                              )}
                              <span className="badge bg-info bg-opacity-25 text-info">
                                {profile.id}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="d-flex align-items-center justify-content-between small mb-2">
                          <span
                            className={`fw-semibold ${
                              profile.gatewayStatus === "running"
                                ? "text-success"
                                : "text-danger"
                            }`}
                          >
                            ● Gateway {profile.gatewayStatus || "stopped"}
                          </span>
                          {profile.version && (
                            <span className="badge bg-secondary bg-opacity-25 text-secondary">
                              {profile.version}
                            </span>
                          )}
                        </div>

                        <div className="d-flex flex-wrap align-items-center gap-2 mb-2 small">
                          <span className="badge bg-primary bg-opacity-25 text-primary">
                            <i className="bi bi-gear me-1"></i>
                            {profile.model || "—"}
                          </span>
                          <span className="badge bg-warning bg-opacity-25 text-warning">
                            <i className="bi bi-lightning-fill me-1"></i>
                            {profile.skillsCount ?? 0} skills
                          </span>
                        </div>

                        {platforms.length > 0 && (
                          <div className="d-flex flex-wrap gap-1 mb-3">
                            {platforms.map((pl) => (
                              <span
                                key={pl.name}
                                className={`badge ${
                                  pl.state === "connected"
                                    ? "bg-success bg-opacity-25 text-success"
                                    : "bg-secondary bg-opacity-25 text-secondary"
                                }`}
                              >
                                {pl.name}: {pl.state}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="row g-2 text-center mb-2">
                          <div className="col-4">
                            <div className="border rounded-2 p-2">
                              <div className="small text-secondary">Sesiones</div>
                              <div className="fw-bold">{sessionsCount}</div>
                            </div>
                          </div>
                          <div className="col-4">
                            <div className="border rounded-2 p-2">
                              <div className="small text-secondary">Mensajes</div>
                              <div className="fw-bold text-info">
                                {messagesCount.toLocaleString("es-MX")}
                              </div>
                            </div>
                          </div>
                          <div className="col-4">
                            <div className="border rounded-2 p-2">
                              <div className="small text-secondary">Hoy (req/msg)</div>
                              <div className="fw-bold">
                                {reqToday}/{msgToday}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="d-flex justify-content-between small text-secondary mt-2">
                          <span>Puerto: {profile.port || "—"}</span>
                          <span>Consumo: ${Number(costUsd).toFixed(4)} USD</span>
                        </div>
                      </div>

                      <div className="d-flex gap-2">
                        <button
                          type="button"
                          className="btn btn-outline-info btn-sm flex-fill"
                          onClick={() => navigate("/crm/agentes-monitoring/sesiones")}
                        >
                          <i className="bi bi-collection me-1"></i>Sesiones
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline-success btn-sm flex-fill"
                          onClick={() => navigate("/crm/agentes-monitoring/mensajes")}
                        >
                          <i className="bi bi-chat-dots me-1"></i>Mensajes
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: Actividad & Mensajes */}
      {activeTab === "actividad" && (
        <div className="hot-card p-3 p-md-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <h5 className="fw-bold mb-0">
              <i className="bi bi-chat-dots text-success me-2"></i>
              Últimas Interacciones por Canal (Maqueta)
            </h5>
            <button
              type="button"
              className="btn btn-outline-success btn-sm"
              onClick={() => navigate("/crm/agentes-monitoring/mensajes")}
            >
              <i className="bi bi-box-arrow-up-right me-1"></i>
              Ver todas las conversaciones
            </button>
          </div>
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 small">
              <thead>
                <tr className="text-secondary">
                  <th>Canal</th>
                  <th>Usuario / Remitente</th>
                  <th>Resumen de conversación</th>
                  <th>Agente</th>
                  <th>Fecha</th>
                </tr>
              </thead>
              <tbody>
                {DUMMY_ACTIVITY.map((act) => (
                  <tr key={act.id}>
                    <td>
                      <span className="badge bg-info bg-opacity-25 text-info">
                        {act.canal}
                      </span>
                    </td>
                    <td className="fw-semibold">{act.usuario}</td>
                    <td>{act.resumen}</td>
                    <td>
                      <code>{act.agente}</code>
                    </td>
                    <td className="text-secondary">{act.fecha}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
