import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../services/api";
import ServiciosNegocioPanel from "./ServiciosNegocioPanel";
import { useClient } from "../../context/ClientContext";
import { fetchHermesProfiles } from "../../services/hermesProfiles";

const PLATFORMS = [
  { id: "facebook", label: "Facebook", placeholderId: "page_id", dbField: "facebook_url" },
  { id: "whatsapp", label: "WhatsApp", placeholderId: "phone_number_id", dbField: "whatsapp_url" },
  { id: "instagram", label: "Instagram", placeholderId: "ig_business_id", dbField: "instagram_url" },
  { id: "tiktok", label: "TikTok", placeholderId: "tiktok_id", dbField: "tiktok_url" },
  { id: "linkedin", label: "LinkedIn", placeholderId: "org_id", dbField: null },
  { id: "web", label: "Sitio Web", placeholderId: "domain", dbField: "sitio_web_url" },
  { id: "blog", label: "Blog", placeholderId: "tiene_blog", dbField: "blog_url" },
];

const PLATFORM_TO_COLUMN = {
  facebook: "facebook_url",
  whatsapp: "whatsapp_url",
  instagram: "instagram_url",
  tiktok: "tiktok_url",
  web: "sitio_web_url",
  blog: "blog_url",
};

const PLATFORM_TO_ID_COLUMN = {
  facebook: "page_id_facebook",
  whatsapp: "phone_id_whatsapp",
  instagram: "account_id_instagram",
  tiktok: "account_id_tiktok",
};

function mapRedesSocialesRecordToRows(record) {
  if (!record || typeof record !== "object") return [];
  const entries = [
    {
      plataforma: "facebook",
      url: record.facebook_url || "",
      external_account_id: record.page_id_facebook || "",
    },
    {
      plataforma: "whatsapp",
      url: record.whatsapp_url || "",
      external_account_id: record.phone_id_whatsapp || "",
    },
    {
      plataforma: "instagram",
      url: record.instagram_url || "",
      external_account_id: record.account_id_instagram || "",
    },
    {
      plataforma: "tiktok",
      url: record.tiktok_url || "",
      external_account_id: record.account_id_tiktok || "",
    },
    {
      plataforma: "web",
      url: record.sitio_web_url || "",
      external_account_id: "",
      tiene_blog: Boolean(record.tiene_blog),
    },
    ...(record.blog_url || record.tiene_blog
      ? [
          {
            plataforma: "blog",
            url: record.blog_url || "",
            external_account_id: "",
            tiene_blog: Boolean(record.tiene_blog),
          },
        ]
      : []),
  ].filter(
    (item) =>
      String(item.url).trim() !== "" ||
      String(item.external_account_id).trim() !== "" ||
      Boolean(item.tiene_blog)
  );

  return entries.map((item, idx) => ({
    id: Date.now() + idx,
    plataforma: item.plataforma,
    nombre_red: "",
    url: item.url,
    external_account_id: item.external_account_id,
    tiene_blog: Boolean(item.tiene_blog),
  }));
}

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
  items_json: [],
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
  { id: "conocimiento", label: "Conocimiento Negocio", icon: "bi-journal-richtext" },
  { id: "redes", label: "Links Redes", icon: "bi-share" },
  { id: "servicios", label: "Detallar Servicios", icon: "bi-box-seam" },
  { id: "compras", label: "Compras", icon: "bi-bag-check" },
  { id: "monitoreo", label: "Agentes & Consumo", icon: "bi-robot" }
  // { id: "actividad", label: "Actividad & Mensajes", icon: "bi-chat-dots" },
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
  const [savingSocialRowId, setSavingSocialRowId] = useState(null);
  const [socialToDelete, setSocialToDelete] = useState(null);
  const [deletingSocial, setDeletingSocial] = useState(false);
  const [newJsonItem, setNewJsonItem] = useState({ llave: "", valor: "" });
  const [savingJsonItemId, setSavingJsonItemId] = useState(null);
  const [form, setForm] = useState(EMPTY_KNOWLEDGE);
  const [compras, setCompras] = useState([]);
  const [loadingCompras, setLoadingCompras] = useState(true);

  useEffect(() => {
    fetchHermesProfiles().then(setProfiles);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const loadConocimiento = async () => {
      try {
        const { data } = await api.get(`/clientes/${id}/conocimiento`);
        if (!cancelled && data) {
          setForm((prev) => ({
            ...EMPTY_KNOWLEDGE,
            ...data,
            items_json: Array.isArray(data.items_json)
              ? data.items_json.filter(
                  (it) =>
                    String(it?.llave ?? "").trim() !== "" ||
                    String(it?.valor ?? "").trim() !== ""
                )
              : [],
            redes_sociales: prev.redes_sociales,
          }));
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
          const parsed = JSON.parse(saved);
          setForm((prev) => ({
            ...EMPTY_KNOWLEDGE,
            ...parsed,
            redes_sociales: prev.redes_sociales,
          }));
        } else {
          setForm((prev) => ({
            ...EMPTY_KNOWLEDGE,
            redes_sociales: prev.redes_sociales,
          }));
        }
      } catch {
        setForm((prev) => ({
          ...EMPTY_KNOWLEDGE,
          redes_sociales: prev.redes_sociales,
        }));
      }
    };

    const loadCompras = async () => {
      setLoadingCompras(true);
      try {
        const { data } = await api.get("/ventas", {
          params: { id_cliente: Number(id) },
        });
        if (!cancelled) {
          setCompras(Array.isArray(data) ? data : []);
        }
      } catch {
        if (!cancelled) {
          setCompras([]);
        }
      } finally {
        if (!cancelled) {
          setLoadingCompras(false);
        }
      }
    };

    const loadRedesSociales = async () => {
      try {
        const { data } = await api.get(`/clientes/${id}/redes-sociales`);
        if (!cancelled && data) {
          const rows = Array.isArray(data)
            ? data
            : mapRedesSocialesRecordToRows(data);
          setForm((prev) => ({ ...prev, redes_sociales: rows }));
          localStorage.setItem(`hot_crm_redes_sociales_${id}`, JSON.stringify(data));
          return;
        }
      } catch {
        // Fallback si el endpoint de redes_sociales aún no está desplegado
      }

      if (cancelled) return;
      try {
        const savedSocial = localStorage.getItem(`hot_crm_redes_sociales_${id}`);
        if (savedSocial) {
          const parsed = JSON.parse(savedSocial);
          const rows = Array.isArray(parsed)
            ? parsed
            : mapRedesSocialesRecordToRows(parsed);
          setForm((prev) => ({ ...prev, redes_sociales: rows }));
        }
      } catch {
        // Ignorar fallback local inválido
      }
    };

    loadConocimiento();
    loadRedesSociales();
    loadCompras();

    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    if (activeTab !== "conocimiento") return;
    let cancelled = false;
    api
      .get(`/clientes/${id}/redes-sociales`)
      .then(({ data }) => {
        if (!cancelled && data) {
          const rows = Array.isArray(data)
            ? data
            : mapRedesSocialesRecordToRows(data);
          setForm((prev) => ({ ...prev, redes_sociales: rows }));
          localStorage.setItem(`hot_crm_redes_sociales_${id}`, JSON.stringify(data));
        }
      })
      .catch(() => { });
    return () => {
      cancelled = true;
    };
  }, [activeTab, id]);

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
      redes_sociales: prev.redes_sociales.map((item) => {
        if (item.id !== rowId) return item;
        if (field === "plataforma" && value === "blog" && item.tiene_blog === undefined) {
          return { ...item, [field]: value, tiene_blog: true };
        }
        return { ...item, [field]: value };
      }),
    }));
  };

  const handleRemoveNetwork = (rowId) => {
    setForm((prev) => ({
      ...prev,
      redes_sociales: prev.redes_sociales.filter((item) => item.id !== rowId),
    }));
  };

  const handleConfirmDeleteSocial = async () => {
    if (!socialToDelete) return;
    const row = socialToDelete;
    const col = PLATFORM_TO_COLUMN[row.plataforma];
    const idCol = PLATFORM_TO_ID_COLUMN[row.plataforma];

    setDeletingSocial(true);
    try {
      if (col) {
        await api.delete(`/clientes/${id}/redes-sociales`, {
          params: { campo: col },
        });
      }
      if (idCol) {
        await api.delete(`/clientes/${id}/redes-sociales`, {
          params: { campo: idCol },
        });
      }
      const nextRows = form.redes_sociales.filter((item) => item.id !== row.id);
      setForm((prev) => ({
        ...prev,
        redes_sociales: nextRows,
      }));
      const nextPayload = buildRedesSocialesPayload(nextRows);
      localStorage.setItem(`hot_crm_redes_sociales_${id}`, JSON.stringify(nextPayload));
      setSocialToDelete(null);
      toast.success("Red social eliminada.");
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      toast.error(`No se pudo eliminar de redes_sociales: ${msg}`);
    } finally {
      setDeletingSocial(false);
    }
  };

  const buildRedesSocialesPayload = (rows) => {
    const record = {
      id_cliente: Number(id),
      facebook_url: null,
      page_id_facebook: null,
      instagram_url: null,
      account_id_instagram: null,
      tiktok_url: null,
      account_id_tiktok: null,
      whatsapp_url: null,
      phone_id_whatsapp: null,
      sitio_web_url: null,
      blog_url: null,
      tiene_blog: false,
    };
    for (const row of rows) {
      const col = PLATFORM_TO_COLUMN[row.plataforma];
      if (col && row.url && String(row.url).trim()) {
        record[col] = String(row.url).trim();
      }
      const idCol = PLATFORM_TO_ID_COLUMN[row.plataforma];
      if (idCol && row.external_account_id && String(row.external_account_id).trim()) {
        record[idCol] = String(row.external_account_id).trim();
      }
      if (row.plataforma === "web" || row.plataforma === "blog") {
        if (row.tiene_blog) {
          record.tiene_blog = true;
        }
      }
    }
    return record;
  };

  const handleSaveSocialRow = async (row) => {
    const col = PLATFORM_TO_COLUMN[row.plataforma];
    if (!col) {
      toast.error(
        `La plataforma "${row.plataforma}" aún no tiene columna asignada en redes_sociales.`
      );
      return;
    }
    const hasUrl = Boolean(row.url && String(row.url).trim());
    const hasExternalId = Boolean(
      row.external_account_id && String(row.external_account_id).trim()
    );
    const isWebOrBlog = row.plataforma === "web" || row.plataforma === "blog";
    if (!hasUrl && !hasExternalId && !isWebOrBlog) {
      toast.error("Ingresa la URL o el ID del canal antes de guardar.");
      return;
    }

    const payload = buildRedesSocialesPayload(form.redes_sociales);
    setSavingSocialRowId(row.id);
    try {
      await api.put(`/clientes/${id}/redes-sociales`, payload);
      localStorage.setItem(`hot_crm_redes_sociales_${id}`, JSON.stringify(payload));
      toast.success("Red social guardada en redes_sociales.");
    } catch (err) {
      localStorage.setItem(`hot_crm_redes_sociales_${id}`, JSON.stringify(payload));
      const msg = err.response?.data?.message || err.message;
      toast.error(`No se pudo guardar en redes_sociales: ${msg}`);
    } finally {
      setSavingSocialRowId(null);
    }
  };

  const syncItemsJsonState = (nextItems) => {
    setForm((prev) => {
      const updated = { ...prev, items_json: nextItems };
      localStorage.setItem(`hot_crm_conocimiento_${id}`, JSON.stringify(updated));
      return updated;
    });
  };

  const handleAddJsonItem = async () => {
    const llave = newJsonItem.llave.trim();
    const valor = newJsonItem.valor.trim();
    if (!llave) {
      toast.warning("Ingresa el nombre de la llave antes de agregar.");
      return;
    }

    setSavingJsonItemId("new");
    try {
      const { data } = await api.post(`/clientes/${id}/conocimiento/items`, {
        llave,
        valor,
      });
      const nextItems = Array.isArray(data?.items_json)
        ? data.items_json
        : [
            ...(Array.isArray(form.items_json) ? form.items_json : []),
            { id: Date.now(), llave, valor },
          ];
      syncItemsJsonState(nextItems);
      setNewJsonItem({ llave: "", valor: "" });
      toast.success("Ítem agregado y guardado en PostgreSQL.");
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      toast.error(`No se pudo guardar el ítem en PostgreSQL: ${msg}`);
    } finally {
      setSavingJsonItemId(null);
    }
  };

  const handleJsonItemChange = (itemId, field, value) => {
    setForm((prev) => ({
      ...prev,
      items_json: (Array.isArray(prev.items_json) ? prev.items_json : []).map((it) =>
        it.id === itemId ? { ...it, [field]: value } : it
      ),
    }));
  };

  const handleSaveJsonItemRow = async (item) => {
    const llave = String(item?.llave ?? "").trim();
    const valor = String(item?.valor ?? "").trim();
    if (!llave) {
      toast.warning("La llave no puede estar vacía.");
      return;
    }

    setSavingJsonItemId(item.id);
    try {
      const { data } = await api.put(
        `/clientes/${id}/conocimiento/items/${item.id}`,
        { llave, valor }
      );
      if (Array.isArray(data?.items_json)) {
        syncItemsJsonState(data.items_json);
      }
      toast.success("Ítem actualizado en PostgreSQL.");
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      toast.error(`No se pudo actualizar el ítem: ${msg}`);
    } finally {
      setSavingJsonItemId(null);
    }
  };

  const handleRemoveJsonItem = async (itemId) => {
    setSavingJsonItemId(itemId);
    try {
      const { data } = await api.delete(
        `/clientes/${id}/conocimiento/items/${itemId}`
      );
      const nextItems = Array.isArray(data?.items_json)
        ? data.items_json
        : (Array.isArray(form.items_json) ? form.items_json : []).filter(
            (it) => it.id !== itemId
          );
      syncItemsJsonState(nextItems);
      toast.success("Ítem eliminado de PostgreSQL.");
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      toast.error(`No se pudo eliminar el ítem: ${msg}`);
    } finally {
      setSavingJsonItemId(null);
    }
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
      items_json: (Array.isArray(form.items_json) ? form.items_json : []).filter(
        (it) =>
          String(it?.llave ?? "").trim() !== "" ||
          String(it?.valor ?? "").trim() !== ""
      ),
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
  const totalComprasMxn = compras.reduce((acc, c) => acc + (Number(c.precio) || 0), 0);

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
                className={`nav-link d-flex align-items-center gap-2 ${activeTab === tab.id ? "active fw-semibold" : "text-secondary"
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

          {/* Items dinámicos para el JSON (agregar + tabla de llave y descripción) */}
          <div className="hot-card p-3 p-md-4">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
              <div>
                <h5 className="fw-bold mb-0">
                  <i className="bi bi-braces text-warning me-2"></i>
                  Ítems personalizados para JSON
                </h5>
                <p className="text-secondary small mb-0 mt-1">
                  Agrega pares de <strong>llave</strong> y su <strong>descripción</strong>; cada ítem nuevo se inserta directamente en el JSON guardado en PostgreSQL.
                </p>
              </div>
            </div>

            <div className="border rounded-3 p-3 mb-3">
              <div className="row g-2 align-items-end">
                <div className="col-12 col-md-4">
                  <label className="form-label small fw-semibold mb-1">
                    Nombre de la llave
                  </label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="Ej. promociones, sucursales..."
                    value={newJsonItem.llave}
                    onChange={(e) =>
                      setNewJsonItem((prev) => ({ ...prev, llave: e.target.value }))
                    }
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label small fw-semibold mb-1">
                    Descripción / Contenido
                  </label>
                  <textarea
                    className="form-control form-control-sm"
                    rows={1}
                    placeholder="Contenido o descripción asociada a esta llave..."
                    value={newJsonItem.valor}
                    onChange={(e) =>
                      setNewJsonItem((prev) => ({ ...prev, valor: e.target.value }))
                    }
                  />
                </div>
                <div className="col-12 col-md-2 d-grid">
                  <button
                    type="button"
                    className="btn btn-outline-warning btn-sm"
                    onClick={handleAddJsonItem}
                    disabled={savingJsonItemId === "new"}
                    title="Agregar e insertar en el JSON"
                  >
                    {savingJsonItemId === "new" ? (
                      <>
                        <span
                          className="spinner-border spinner-border-sm me-1"
                          role="status"
                          aria-hidden="true"
                        ></span>
                        Guardando...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-plus-lg me-1"></i>
                        Agregar ítem
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="table-responsive">
              <table className="table align-middle mb-0 small">
                <thead>
                  <tr className="text-secondary">
                    <th style={{ width: 55 }}>#</th>
                    <th style={{ minWidth: 190 }}>Llave</th>
                    <th style={{ minWidth: 280 }}>Descripción</th>
                    <th className="text-end" style={{ width: 140 }}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {(Array.isArray(form.items_json) ? form.items_json : []).length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center text-secondary py-4">
                        Sin ítems personalizados. Agrega una llave y su descripción arriba.
                      </td>
                    </tr>
                  ) : (
                    (Array.isArray(form.items_json) ? form.items_json : []).map((item, idx) => (
                      <tr key={item.id ?? idx}>
                        <td className="text-secondary fw-semibold">{idx + 1}</td>
                        <td>
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Ej. promociones"
                            value={item.llave ?? ""}
                            onChange={(e) =>
                              handleJsonItemChange(item.id, "llave", e.target.value)
                            }
                          />
                        </td>
                        <td>
                          <textarea
                            className="form-control form-control-sm"
                            rows={2}
                            placeholder="Descripción o contenido..."
                            value={item.valor ?? ""}
                            onChange={(e) =>
                              handleJsonItemChange(item.id, "valor", e.target.value)
                            }
                          />
                        </td>
                        <td className="text-end">
                          <div className="d-inline-flex align-items-center gap-1">
                            <button
                              type="button"
                              className="btn btn-outline-success btn-sm"
                              onClick={() => handleSaveJsonItemRow(item)}
                              disabled={savingJsonItemId === item.id}
                              title="Guardar cambios del ítem"
                            >
                              {savingJsonItemId === item.id ? (
                                <span
                                  className="spinner-border spinner-border-sm"
                                  role="status"
                                  aria-hidden="true"
                                ></span>
                              ) : (
                                <i className="bi bi-check-lg"></i>
                              )}
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm"
                              onClick={() => handleRemoveJsonItem(item.id)}
                              disabled={savingJsonItemId === item.id}
                              title="Eliminar ítem"
                            >
                              <i className="bi bi-trash"></i>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>



        </form>
      )}

      {/* TAB: Links Redes */}
      {activeTab === "redes" && (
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
                  <th style={{ minWidth: 210 }}>URL (opcional)</th>
                  <th style={{ minWidth: 210 }}>ID Canal / Webhook</th>
                  <th className="text-end" style={{ width: 140 }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {form.redes_sociales.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-center text-secondary py-4">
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
                            placeholder={
                              row.plataforma === "blog"
                                ? "https://tusitio.com/blog"
                                : "https://..."
                            }
                            value={row.url}
                            onChange={(e) =>
                              handleNetworkChange(row.id, "url", e.target.value)
                            }
                          />
                        </td>
                        <td>
                          {row.plataforma === "web" || row.plataforma === "blog" ? (
                            <div className="form-check form-switch d-flex align-items-center gap-2 mb-0">
                              <input
                                className="form-check-input"
                                type="checkbox"
                                role="switch"
                                id={`tiene-blog-${row.id}`}
                                checked={Boolean(row.tiene_blog)}
                                onChange={(e) =>
                                  handleNetworkChange(
                                    row.id,
                                    "tiene_blog",
                                    e.target.checked
                                  )
                                }
                              />
                              <label
                                className="form-check-label small"
                                htmlFor={`tiene-blog-${row.id}`}
                              >
                                {row.tiene_blog ? "Tiene Blog (Activo)" : "Sin Blog"}
                              </label>
                            </div>
                          ) : (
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
                          )}
                        </td>
                        <td className="text-end">
                          <div className="d-inline-flex align-items-center gap-1">
                            <button
                              type="button"
                              className="btn btn-outline-success btn-sm"
                              onClick={() => handleSaveSocialRow(row)}
                              disabled={savingSocialRowId === row.id}
                              title="Guardar en redes_sociales"
                            >
                              {savingSocialRowId === row.id ? (
                                <span
                                  className="spinner-border spinner-border-sm"
                                  role="status"
                                  aria-hidden="true"
                                ></span>
                              ) : (
                                <i className="bi bi-check-lg"></i>
                              )}
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-info btn-sm"
                              onClick={() =>
                                navigate(
                                  `/crm/clientes/${id}/configuracion?canal=${encodeURIComponent(
                                    row.plataforma || ""
                                  )}`
                                )
                              }
                              title="Configuración"
                            >
                              <i className="bi bi-gear"></i>
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm"
                              onClick={() => setSocialToDelete(row)}
                              disabled={savingSocialRowId === row.id}
                              title="Eliminar red"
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
      )}

      {/* TAB: Detallar Servicios */}
      {activeTab === "servicios" && (
        <ServiciosNegocioPanel clientId={id} />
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

          <div className="hot-card p-3">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
              <h6 className="fw-bold mb-0">
                <i className="bi bi-bag-check text-success me-2"></i>
                Servicios contratados / Ventas del cliente
              </h6>
              <button
                type="button"
                className="btn btn-outline-primary btn-sm"
                onClick={() => navigate("/crm/ventas")}
              >
                <i className="bi bi-cash-coin me-1"></i>
                Ir a Ventas
              </button>
            </div>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0 small">
                <thead>
                  <tr className="text-secondary">
                    <th>ID</th>
                    <th>Servicio</th>
                    <th>Periodo</th>
                    <th>Fecha venta</th>
                    <th>fecha_proximo_pago</th>
                    <th className="text-end">Precio</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingCompras ? (
                    <tr>
                      <td colSpan="6" className="text-center text-secondary py-4">
                        Cargando compras del cliente...
                      </td>
                    </tr>
                  ) : compras.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="text-center text-secondary py-4">
                        Este cliente aún no tiene ventas registradas.
                      </td>
                    </tr>
                  ) : (
                    compras.map((c) => (
                      <tr key={c.id_venta}>
                        <td className="text-secondary font-monospace">#{c.id_venta}</td>
                        <td className="fw-semibold">{c.servicio_nombre}</td>
                        <td>
                          <span className="text-body">{c.periodo}</span>
                        </td>
                        <td className="text-nowrap">{c.fecha_registro}</td>
                        <td className="text-nowrap fw-semibold">{c.fecha_proximo_pago}</td>
                        <td className="text-end fw-bold text-success text-nowrap">
                          ${Number(c.precio || 0).toLocaleString("es-MX")} MXN
                        </td>
                      </tr>
                    ))
                  )}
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
                            className={`fw-semibold ${profile.gatewayStatus === "running"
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
                                className={`badge ${pl.state === "connected"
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

      {/* Modal confirmar eliminación de red social */}
      {socialToDelete && (
        <>
          <div
            className="modal-backdrop fade show"
            onClick={() => !deletingSocial && setSocialToDelete(null)}
          ></div>
          <div className="modal fade show d-block" tabIndex="-1" role="dialog">
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content hot-card border border-danger-subtle">
                <div className="modal-header">
                  <h5 className="modal-title fw-bold">
                    <i className="bi bi-exclamation-triangle-fill text-danger me-2"></i>
                    Confirmar eliminación
                  </h5>
                  <button
                    type="button"
                    className="btn-close"
                    aria-label="Cerrar"
                    disabled={deletingSocial}
                    onClick={() => setSocialToDelete(null)}
                  ></button>
                </div>
                <div className="modal-body">
                  <p className="mb-1">
                    ¿Deseas borrar{" "}
                    <strong>
                      {(PLATFORMS.find((p) => p.id === socialToDelete.plataforma) || PLATFORMS[0]).label}
                    </strong>{" "}
                    de este cliente?
                  </p>
                  {socialToDelete.url && (
                    <p className="small text-secondary mb-0 text-break">
                      URL: <code>{socialToDelete.url}</code>
                    </p>
                  )}
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    disabled={deletingSocial}
                    onClick={() => setSocialToDelete(null)}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    disabled={deletingSocial}
                    onClick={handleConfirmDeleteSocial}
                  >
                    {deletingSocial ? (
                      <>
                        <span
                          className="spinner-border spinner-border-sm me-1"
                          role="status"
                          aria-hidden="true"
                        ></span>
                        Borrando...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-trash me-1"></i>
                        Sí, borrar
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
