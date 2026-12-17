import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../services/api";
import { useClient } from "../../context/ClientContext";

const ORIGEN_OPTIONS = [
  { value: "facebook", label: "Facebook" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "instagram", label: "Instagram" },
  { value: "messenger", label: "Messenger" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "organico", label: "Orgánico" },
  { value: "manual", label: "Manual" },
];

const DEFAULT_STAGES = [
  {
    id: "nuevo_cliente",
    label: "Nuevo cliente",
    color: "#0dcaf0",
    bg: "rgba(13, 202, 240, 0.16)",
    border: "rgba(13, 202, 240, 0.35)",
    icon: "bi-person-plus-fill",
    capiEvent: "LeadSubmitted",
  },
  {
    id: "nuevo_pedido",
    label: "Nuevo pedido",
    color: "#6f42c1",
    bg: "rgba(111, 66, 193, 0.18)",
    border: "rgba(111, 66, 193, 0.38)",
    icon: "bi-bag-plus-fill",
    capiEvent: "OrderCreated",
  },
  {
    id: "pago_pendiente",
    label: "Pago pendiente",
    color: "#ffc107",
    bg: "rgba(255, 193, 7, 0.16)",
    border: "rgba(255, 193, 7, 0.35)",
    icon: "bi-hourglass-split",
    capiEvent: "InitiateCheckout",
  },
  {
    id: "pagado",
    label: "Pagado",
    color: "#20c997",
    bg: "rgba(32, 201, 151, 0.16)",
    border: "rgba(32, 201, 151, 0.35)",
    icon: "bi-cash-coin",
    capiEvent: "Purchase",
  },
  {
    id: "pedido_completado",
    label: "Pedido completado",
    color: "#198754",
    bg: "rgba(25, 135, 84, 0.18)",
    border: "rgba(25, 135, 84, 0.4)",
    icon: "bi-check-circle-fill",
    capiEvent: "OrderCompleted",
  },
];

function createInitialProspects() {
  const today = new Date().toISOString().slice(0, 10);
  return [
    {
      id: "demo-1",
      etapa: "nuevo_cliente",
      nombre: "Taquería El Güero",
      contacto: "+52 33 1800 1122",
      canal: "Facebook",
      ctwa_clid: "Afw9xK2mQp_sample_01",
      monto: 750,
      fecha: today,
      notas: "Preguntó por Página Web Express",
    },
    {
      id: "demo-2",
      etapa: "nuevo_pedido",
      nombre: "Estética Bella Vista",
      contacto: "+52 33 2450 8899",
      canal: "WhatsApp",
      ctwa_clid: "Afw9xK2mQp_sample_02",
      monto: 1500,
      fecha: today,
      notas: "Envió fotos y ubicación para demo",
    },
    {
      id: "demo-3",
      etapa: "pago_pendiente",
      nombre: "Ferretería Los Altos",
      contacto: "+52 33 3911 4400",
      canal: "Facebook",
      ctwa_clid: "Afw9xK2mQp_sample_03",
      monto: 750,
      fecha: today,
      notas: "Esperando comprobante de transferencia",
    },
  ];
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

  const [prospects, setProspects] = useState([]);
  const [loadingProspects, setLoadingProspects] = useState(true);
  const [campaigns, setCampaigns] = useState([]);
  const [saving, setSaving] = useState(false);

  const [collapsedCols, setCollapsedCols] = useState({});
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverStage, setDragOverStage] = useState(null);
  const [searchText, setSearchText] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    id_cf: campanaId ? String(campanaId) : "",
    etapa: DEFAULT_STAGES[0].id,
    nombre: "",
    contacto: "",
    origen: canal ? canal.toLowerCase() : "facebook",
    ctwa_clid: "",
    monto: "",
    fecha: new Date().toISOString().slice(0, 10),
    notas: "",
  });

  const [messagesModalProspect, setMessagesModalProspect] = useState(null);
  const [prospectMessages, setProspectMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);

  const [activeTab, setActiveTab] = useState("kanban");
  const [allMessages, setAllMessages] = useState([]);
  const [loadingAllMessages, setLoadingAllMessages] = useState(false);
  const [origenFilter, setOrigenFilter] = useState("");

  const fetchProspects = useCallback(async () => {
    setLoadingProspects(true);
    try {
      const params = {};
      if (campanaId) params.id_cf = Number(campanaId);
      else if (clienteId) params.id_cliente = Number(clienteId);
      const { data } = await api.get("/campanas-facebook/prospeccion-clientes", {
        params,
      });
      setProspects(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error(
        err.response?.data?.message || "No se pudieron cargar los prospectos."
      );
    } finally {
      setLoadingProspects(false);
    }
  }, [campanaId, clienteId]);

  const fetchCampaigns = useCallback(async () => {
    if (campanaId || !clienteId) return;
    try {
      const { data } = await api.get("/campanas-facebook", {
        params: { id_cliente: Number(clienteId) },
      });
      setCampaigns(Array.isArray(data) ? data : []);
    } catch {
      // Ignorar si no hay campañas aún
    }
  }, [campanaId, clienteId]);

  const fetchAllMessages = useCallback(async () => {
    setLoadingAllMessages(true);
    try {
      const params = {};
      if (campanaId) params.id_cf = Number(campanaId);
      else if (clienteId) params.id_cliente = Number(clienteId);
      if (origenFilter) params.origen = origenFilter;
      if (searchText.trim()) params.search = searchText.trim();
      const { data } = await api.get(
        "/campanas-facebook/prospeccion-clientes/mensajes",
        { params }
      );
      setAllMessages(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error(
        err.response?.data?.message || "No se pudieron cargar las conversaciones."
      );
    } finally {
      setLoadingAllMessages(false);
    }
  }, [campanaId, clienteId, origenFilter, searchText]);

  useEffect(() => {
    fetchProspects();
    fetchCampaigns();
  }, [fetchProspects, fetchCampaigns]);

  useEffect(() => {
    if (activeTab === "conversaciones") {
      fetchAllMessages();
    }
  }, [activeTab, fetchAllMessages]);

  const handleDeleteProspectMessages = async (prospectId, prospectName) => {
    if (
      !window.confirm(
        `¿Borrar todos los mensajes de "${prospectName || `#${prospectId}`}"? Esta acción no se puede deshacer.`
      )
    ) {
      return;
    }
    try {
      await api.delete(
        `/campanas-facebook/prospeccion-clientes/${prospectId}/mensajes`
      );
      if (messagesModalProspect?.id_prospecto === prospectId) {
        setProspectMessages([]);
      }
      setAllMessages((prev) =>
        prev.filter((m) => m.id_prospecto !== prospectId)
      );
      setProspects((prev) =>
        prev.map((p) =>
          p.id_prospecto === prospectId ? { ...p, ultimo_mensaje: null } : p
        )
      );
      toast.success("Mensajes del prospecto eliminados.");
    } catch (err) {
      toast.error(
        err.response?.data?.message || "No se pudieron borrar los mensajes."
      );
    }
  };

  const handleClearAllMessages = async () => {
    if (
      !window.confirm(
        "¿Vaciar TODOS los mensajes guardados de esta vista? Esta acción no se puede deshacer."
      )
    ) {
      return;
    }
    try {
      const params = {};
      if (campanaId) params.id_cf = Number(campanaId);
      else if (clienteId) params.id_cliente = Number(clienteId);
      const { data } = await api.delete(
        "/campanas-facebook/prospeccion-clientes/mensajes",
        { params }
      );
      setAllMessages([]);
      setProspects((prev) => prev.map((p) => ({ ...p, ultimo_mensaje: null })));
      toast.success(`Mensajes eliminados (${data?.deleted ?? 0}).`);
    } catch (err) {
      toast.error(
        err.response?.data?.message || "No se pudieron vaciar los mensajes."
      );
    }
  };

  const handleExportMessagesCsv = () => {
    if (allMessages.length === 0) {
      toast.error("No hay mensajes para exportar.");
      return;
    }
    const escapeCsv = (val) => {
      const str = val === null || val === undefined ? "" : String(val);
      return `"${str.replace(/"/g, '""')}"`;
    };
    const headers = [
      "ID Mensaje",
      "Fecha",
      "ID Prospecto",
      "Prospecto",
      "Contacto",
      "Origen",
      "Etapa",
      "Direccion",
      "Tipo",
      "Mensaje",
      "ctwa_clid",
      "Campana",
    ];
    const rows = allMessages.map((m) => [
      m.id_mensaje,
      m.fecha_mensaje ? new Date(m.fecha_mensaje).toISOString() : "",
      m.id_prospecto,
      m.nombre_prospecto || "",
      m.contacto || "",
      m.origen || "",
      m.etapa || "",
      m.direccion || "",
      m.tipo_mensaje || "",
      m.contenido || "",
      m.ctwa_clid || "",
      m.titulo_campana || "",
    ]);
    const csvContent =
      "\uFEFF" +
      [headers, ...rows].map((r) => r.map(escapeCsv).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `conversaciones_${campanaId || clienteId || "general"}_${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("CSV descargado.");
  };

  const openMessagesModal = async (prospect) => {
    setMessagesModalProspect(prospect);
    setProspectMessages([]);
    setLoadingMessages(true);
    try {
      const { data } = await api.get(
        `/campanas-facebook/prospeccion-clientes/${prospect.id_prospecto}/mensajes`
      );
      setProspectMessages(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error(
        err.response?.data?.message || "No se pudieron cargar los mensajes."
      );
    } finally {
      setLoadingMessages(false);
    }
  };

  const filteredProspects = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return prospects;
    return prospects.filter(
      (p) =>
        String(p.nombre || "").toLowerCase().includes(q) ||
        String(p.contacto || "").toLowerCase().includes(q) ||
        String(p.ctwa_clid || "").toLowerCase().includes(q) ||
        String(p.notas || "").toLowerCase().includes(q)
    );
  }, [prospects, searchText]);

  const toggleCollapse = (stageId) => {
    setCollapsedCols((prev) => ({ ...prev, [stageId]: !prev[stageId] }));
  };

  const openCreateModal = (stageId = DEFAULT_STAGES[0].id) => {
    setEditingId(null);
    const defaultOrigen =
      canal && ORIGEN_OPTIONS.some((o) => o.value === canal.toLowerCase())
        ? canal.toLowerCase()
        : "manual";
    setForm({
      id_cf: campanaId
        ? String(campanaId)
        : campaigns[0]?.id_cf
          ? String(campaigns[0].id_cf)
          : "",
      etapa: stageId,
      nombre: "",
      contacto: "",
      origen: defaultOrigen,
      ctwa_clid: "",
      monto: "",
      fecha: new Date().toISOString().slice(0, 10),
      notas: "",
    });
    setShowModal(true);
  };

  const openEditModal = (p) => {
    setEditingId(p.id_prospecto);
    setForm({
      id_cf: p.id_cf ? String(p.id_cf) : campanaId ? String(campanaId) : "",
      etapa: p.etapa || DEFAULT_STAGES[0].id,
      nombre: p.nombre || "",
      contacto: p.contacto || "",
      origen: p.origen || "manual",
      ctwa_clid: p.ctwa_clid || "",
      monto: p.monto !== undefined && p.monto !== null ? String(p.monto) : "",
      fecha: p.fecha ? String(p.fecha).slice(0, 10) : new Date().toISOString().slice(0, 10),
      notas: p.notas || "",
    });
    setShowModal(true);
  };

  const handleSaveProspect = async (e) => {
    e.preventDefault();
    if (!form.nombre.trim()) {
      toast.error("Ingresa el nombre del prospecto.");
      return;
    }
    if (!form.id_cf) {
      toast.error("Selecciona una campaña.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        id_cf: Number(form.id_cf),
        etapa: form.etapa,
        nombre: form.nombre.trim(),
        contacto: form.contacto.trim() || undefined,
        origen: form.origen,
        ctwa_clid: form.ctwa_clid.trim() || undefined,
        monto: form.monto !== "" ? Number(form.monto) : undefined,
        fecha: form.fecha || undefined,
        notas: form.notas.trim() || undefined,
      };

      if (editingId) {
        const { data } = await api.patch(
          `/campanas-facebook/prospeccion-clientes/${editingId}`,
          payload
        );
        setProspects((prev) =>
          prev.map((p) => (p.id_prospecto === editingId ? data : p))
        );
        toast.success("Prospecto actualizado.");
      } else {
        const { data } = await api.post(
          "/campanas-facebook/prospeccion-clientes",
          payload
        );
        setProspects((prev) => [data, ...prev]);
        toast.success("Prospecto guardado en base de datos.");
      }
      setShowModal(false);
    } catch (err) {
      toast.error(
        err.response?.data?.message || "No se pudo guardar el prospecto."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProspect = async (prospectId) => {
    if (!window.confirm("¿Eliminar este prospecto?")) return;
    try {
      await api.delete(`/campanas-facebook/prospeccion-clientes/${prospectId}`);
      setProspects((prev) =>
        prev.filter((p) => p.id_prospecto !== prospectId)
      );
      toast.success("Prospecto eliminado.");
    } catch (err) {
      toast.error(
        err.response?.data?.message || "No se pudo eliminar el prospecto."
      );
    }
  };

  const handleMoveStage = async (prospectId, targetStageId) => {
    const targetStage = DEFAULT_STAGES.find((s) => s.id === targetStageId);
    const current = prospects.find((p) => p.id_prospecto === prospectId);
    if (!current || current.etapa === targetStageId) return;

    const previousStage = current.etapa;
    setProspects((prev) =>
      prev.map((p) =>
        p.id_prospecto === prospectId ? { ...p, etapa: targetStageId } : p
      )
    );

    try {
      const { data } = await api.patch(
        `/campanas-facebook/prospeccion-clientes/${prospectId}/etapa`,
        {
          etapa: targetStageId,
          monto:
            current.monto !== undefined && current.monto !== null
              ? Number(current.monto)
              : undefined,
        }
      );

      if (data?.prospecto) {
        setProspects((prev) =>
          prev.map((p) =>
            p.id_prospecto === prospectId ? data.prospecto : p
          )
        );
      }

      if (targetStage) {
        if (data?.capi?.sent) {
          toast.success(
            `Movido a "${targetStage.label}" · Meta CAPI (${data.capi.eventName}) enviado`
          );
        } else {
          toast.success(
            `Movido a "${targetStage.label}" (BD guardada${
              data?.capi?.reason ? ` · CAPI: ${data.capi.reason}` : ""
            })`
          );
        }
      }
    } catch (err) {
      setProspects((prev) =>
        prev.map((p) =>
          p.id_prospecto === prospectId ? { ...p, etapa: previousStage } : p
        )
      );
      toast.error(
        err.response?.data?.message || "No se pudo mover el prospecto."
      );
    }
  };

  const handleDropOnStage = (e, stageId) => {
    e.preventDefault();
    setDragOverStage(null);
    if (draggedId) {
      handleMoveStage(draggedId, stageId);
      setDraggedId(null);
    }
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

      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <h2 className="fw-bold mb-1">
            <i className="bi bi-kanban-fill text-warning me-2"></i>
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
            ) : null}{" "}
            · Parámetro Meta: <code className="text-info">ctwa_clid</code>
          </p>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2">
          <div className="input-group input-group-sm" style={{ width: 250 }}>
            <span className="input-group-text">
              <i className="bi bi-search"></i>
            </span>
            <input
              type="text"
              className="form-control"
              placeholder="Buscar prospecto o ctwa_clid..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
          </div>
          <button
            type="button"
            className="btn btn-warning btn-sm fw-semibold text-nowrap"
            onClick={() => openCreateModal(DEFAULT_STAGES[0].id)}
          >
            <i className="bi bi-plus-lg me-1"></i>
            Nuevo prospecto
          </button>
        </div>
      </div>

      {/* Pestañas: Tablero Kanban / Conversaciones */}
      <ul className="nav nav-tabs mb-3">
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${activeTab === "kanban" ? "active fw-semibold" : ""}`}
            onClick={() => setActiveTab("kanban")}
          >
            <i className="bi bi-kanban me-1"></i>
            Tablero Kanban
          </button>
        </li>
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${activeTab === "conversaciones" ? "active fw-semibold" : ""}`}
            onClick={() => setActiveTab("conversaciones")}
          >
            <i className="bi bi-chat-left-text me-1"></i>
            Conversaciones
          </button>
        </li>
      </ul>

      {activeTab === "kanban" ? (
      <>
      {/* Tablero Kanban */}
      <div
        className="d-flex gap-3 pb-3"
        style={{ overflowX: "auto", alignItems: "flex-start", minHeight: 520 }}
      >
        {DEFAULT_STAGES.map((stage) => {
          const stageItems = filteredProspects.filter((p) => p.etapa === stage.id);
          const isCollapsed = Boolean(collapsedCols[stage.id]);
          const isDragOver = dragOverStage === stage.id;

          if (isCollapsed) {
            return (
              <div
                key={stage.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverStage(stage.id);
                }}
                onDragLeave={() => setDragOverStage(null)}
                onDrop={(e) => handleDropOnStage(e, stage.id)}
                onClick={() => toggleCollapse(stage.id)}
                title={`Expandir ${stage.label}`}
                className="hot-card d-flex flex-column align-items-center py-3 px-2 flex-shrink-0"
                style={{
                  width: 52,
                  minHeight: 260,
                  cursor: "pointer",
                  borderColor: isDragOver ? stage.color : stage.border,
                  backgroundColor: stage.bg,
                }}
              >
                <span
                  className="badge rounded-pill mb-3"
                  style={{ backgroundColor: stage.color, color: "#111" }}
                >
                  {stageItems.length}
                </span>
                <i className={`bi ${stage.icon} mb-3`} style={{ color: stage.color }}></i>
                <span
                  className="fw-bold small text-uppercase"
                  style={{
                    writingMode: "vertical-rl",
                    transform: "rotate(180deg)",
                    color: stage.color,
                    letterSpacing: "0.06em",
                  }}
                >
                  {stage.label}
                </span>
              </div>
            );
          }

          return (
            <div
              key={stage.id}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverStage(stage.id);
              }}
              onDragLeave={() => setDragOverStage(null)}
              onDrop={(e) => handleDropOnStage(e, stage.id)}
              className="hot-card p-3 flex-shrink-0 d-flex flex-column gap-2"
              style={{
                width: 295,
                minHeight: 460,
                border: isDragOver ? `2px dashed ${stage.color}` : undefined,
              }}
            >
              {/* Encabezado de columna */}
              <div className="pb-2 border-bottom border-secondary border-opacity-25">
                <div className="d-flex align-items-center justify-content-between gap-2">
                  <div className="d-flex align-items-center gap-2 min-w-0">
                    <span
                      className="badge d-inline-flex align-items-center gap-1 fw-semibold"
                      style={{
                        backgroundColor: stage.bg,
                        color: stage.color,
                        border: `1px solid ${stage.border}`,
                      }}
                    >
                      <i className={`bi ${stage.icon}`}></i>
                      <span>{stage.label}</span>
                    </span>
                    <span className="small fw-bold text-secondary">{stageItems.length}</span>
                  </div>

                  <div className="d-inline-flex align-items-center gap-1">
                    <button
                      type="button"
                      className="btn btn-sm btn-link text-secondary p-1"
                      title="Colapsar columna"
                      onClick={() => toggleCollapse(stage.id)}
                    >
                      <i className="bi bi-arrows-collapse-vertical"></i>
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-link text-secondary p-1"
                      title={`Agregar en ${stage.label}`}
                      onClick={() => openCreateModal(stage.id)}
                    >
                      <i className="bi bi-plus-lg"></i>
                    </button>
                  </div>
                </div>
                <div className="mt-1 d-flex align-items-center gap-1">
                  <span className="text-secondary" style={{ fontSize: "0.7rem" }}>
                    Evento Meta:
                  </span>
                  <code style={{ fontSize: "0.7rem", color: stage.color }}>
                    {stage.capiEvent}
                  </code>
                </div>
              </div>

              {/* Tarjetas de prospectos */}
              <div className="d-flex flex-column gap-2 flex-grow-1">
                {loadingProspects ? (
                  <div className="text-center text-secondary small py-4 opacity-75">
                    Cargando prospectos...
                  </div>
                ) : stageItems.length === 0 ? (
                  <div className="text-center text-secondary small py-4 opacity-75">
                    Arrastra un prospecto aquí
                  </div>
                ) : (
                  stageItems.map((item) => (
                    <div
                      key={item.id_prospecto}
                      draggable
                      onDragStart={() => setDraggedId(item.id_prospecto)}
                      onDragEnd={() => {
                        setDraggedId(null);
                        setDragOverStage(null);
                      }}
                      className="rounded-3 p-2 px-3 border border-secondary border-opacity-25"
                      style={{
                        cursor: "grab",
                        backgroundColor: "rgba(255, 255, 255, 0.02)",
                      }}
                    >
                      <div className="d-flex align-items-center justify-content-between gap-2 mb-1">
                        <div className="fw-semibold text-body small text-truncate">
                          {item.nombre}
                        </div>
                        <div className="d-inline-flex gap-1 flex-shrink-0">
                          <button
                            type="button"
                            className="btn btn-sm btn-link text-info p-0"
                            title="Ver mensajes"
                            onClick={() => openMessagesModal(item)}
                          >
                            <i className="bi bi-chat-dots" style={{ fontSize: "0.78rem" }}></i>
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-link text-secondary p-0 ms-1"
                            title="Editar prospecto"
                            onClick={() => openEditModal(item)}
                          >
                            <i className="bi bi-pencil" style={{ fontSize: "0.75rem" }}></i>
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-link text-danger p-0 ms-1"
                            title="Eliminar prospecto"
                            onClick={() => handleDeleteProspect(item.id_prospecto)}
                          >
                            <i className="bi bi-trash" style={{ fontSize: "0.75rem" }}></i>
                          </button>
                        </div>
                      </div>

                      <div className="d-flex align-items-center justify-content-between gap-2 mb-1">
                        <span className="small text-secondary text-truncate" style={{ fontSize: "0.78rem" }}>
                          <i className="bi bi-whatsapp text-success me-1"></i>
                          {item.contacto || "—"}
                        </span>
                        {item.origen && (
                          <span
                            className="badge fw-normal flex-shrink-0 text-capitalize"
                            style={{
                              backgroundColor: "rgba(13, 202, 240, 0.14)",
                              color: "#0dcaf0",
                              fontSize: "0.68rem",
                            }}
                          >
                            {item.origen}
                          </span>
                        )}
                      </div>

                      {item.ctwa_clid && (
                        <div
                          className="small text-secondary text-truncate mb-1"
                          style={{ fontSize: "0.7rem" }}
                          title={`ctwa_clid: ${item.ctwa_clid}`}
                        >
                          <code>ctwa_clid: {item.ctwa_clid}</code>
                        </div>
                      )}

                      <div className="pt-1 border-top border-secondary border-opacity-10">
                        <select
                          className="form-select form-select-sm py-0"
                          style={{ fontSize: "0.72rem" }}
                          value={item.etapa}
                          onChange={(e) => handleMoveStage(item.id_prospecto, e.target.value)}
                          title="Mover de etapa"
                        >
                          {DEFAULT_STAGES.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <button
                type="button"
                className="btn btn-sm btn-link text-decoration-none text-start px-1 mt-1"
                style={{ color: stage.color }}
                onClick={() => openCreateModal(stage.id)}
              >
                <i className="bi bi-plus-lg me-1"></i>
                Agregar prospecto
              </button>
            </div>
          );
        })}
      </div>
      </>
      ) : (
        <div className="hot-card p-3">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <div className="d-flex flex-wrap align-items-center gap-2">
              <select
                className="form-select form-select-sm"
                style={{ width: 170 }}
                value={origenFilter}
                onChange={(e) => setOrigenFilter(e.target.value)}
              >
                <option value="">Todos los orígenes</option>
                {ORIGEN_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={fetchAllMessages}
                disabled={loadingAllMessages}
              >
                <i className="bi bi-arrow-clockwise me-1"></i>
                Actualizar
              </button>
            </div>

            <div className="d-flex flex-wrap align-items-center gap-2">
              <button
                type="button"
                className="btn btn-outline-success btn-sm"
                onClick={handleExportMessagesCsv}
                disabled={allMessages.length === 0}
              >
                <i className="bi bi-file-earmark-spreadsheet me-1"></i>
                Exportar CSV
              </button>
              <button
                type="button"
                className="btn btn-outline-danger btn-sm"
                onClick={handleClearAllMessages}
                disabled={allMessages.length === 0}
                title="Borrar todos los mensajes de esta vista"
              >
                <i className="bi bi-trash me-1"></i>
                Vaciar mensajes
              </button>
            </div>
          </div>

          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 small">
              <thead>
                <tr>
                  <th style={{ width: 145 }}>Fecha</th>
                  <th>Prospecto</th>
                  <th>Contacto</th>
                  <th style={{ width: 100 }}>Origen</th>
                  <th style={{ width: 120 }}>Etapa</th>
                  <th style={{ width: 95 }}>Dirección</th>
                  <th>Mensaje</th>
                  <th>ctwa_clid</th>
                  <th style={{ width: 70 }} className="text-end">
                    Borrar
                  </th>
                </tr>
              </thead>
              <tbody>
                {loadingAllMessages ? (
                  <tr>
                    <td colSpan={9} className="text-center text-secondary py-4">
                      Cargando conversaciones...
                    </td>
                  </tr>
                ) : allMessages.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center text-secondary py-4">
                      No hay mensajes registrados todavía.
                    </td>
                  </tr>
                ) : (
                  allMessages.map((m) => (
                    <tr key={m.id_mensaje}>
                      <td className="text-secondary text-nowrap">
                        {m.fecha_mensaje
                          ? new Date(m.fecha_mensaje).toLocaleString("es-MX")
                          : "—"}
                      </td>
                      <td className="fw-semibold">{m.nombre_prospecto || "—"}</td>
                      <td className="text-secondary">{m.contacto || "—"}</td>
                      <td>
                        <span className="badge bg-info bg-opacity-10 text-info text-capitalize">
                          {m.origen}
                        </span>
                      </td>
                      <td className="text-secondary">{m.etapa}</td>
                      <td>
                        <span
                          className={`badge ${
                            m.direccion === "saliente"
                              ? "bg-primary bg-opacity-25 text-primary"
                              : "bg-success bg-opacity-25 text-success"
                          } text-capitalize`}
                        >
                          {m.direccion}
                        </span>
                      </td>
                      <td style={{ maxWidth: 320 }}>{m.contenido || "—"}</td>
                      <td className="text-secondary" style={{ maxWidth: 160 }}>
                        <div className="text-truncate" title={m.ctwa_clid || ""}>
                          {m.ctwa_clid ? <code>{m.ctwa_clid}</code> : "—"}
                        </div>
                      </td>
                      <td className="text-end">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          title="Borrar mensajes de este prospecto"
                          onClick={() =>
                            handleDeleteProspectMessages(
                              m.id_prospecto,
                              m.nombre_prospecto
                            )
                          }
                        >
                          <i className="bi bi-trash"></i>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal para agregar / editar prospecto */}
      {showModal && (
        <>
          <div
            className="modal-backdrop fade show"
            onClick={() => setShowModal(false)}
          ></div>
          <div className="modal fade show d-block" tabIndex="-1" role="dialog">
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content hot-card border border-warning-subtle">
                <div className="modal-header">
                  <h5 className="modal-title fw-bold">
                    <i className="bi bi-person-lines-fill text-warning me-2"></i>
                    {editingId ? "Editar prospecto" : "Nuevo prospecto"}
                  </h5>
                  <button
                    type="button"
                    className="btn-close"
                    aria-label="Cerrar"
                    onClick={() => setShowModal(false)}
                  ></button>
                </div>

                <form onSubmit={handleSaveProspect}>
                  <div className="modal-body d-flex flex-column gap-3">
                    <div className="row g-3">
                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">
                          Nombre / Negocio *
                        </label>
                        <input
                          type="text"
                          className="form-control"
                          value={form.nombre}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, nombre: e.target.value }))
                          }
                          required
                        />
                      </div>

                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">
                          Etiqueta / Etapa
                        </label>
                        <select
                          className="form-select"
                          value={form.etapa}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, etapa: e.target.value }))
                          }
                        >
                          {DEFAULT_STAGES.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">
                          Teléfono / Contacto
                        </label>
                        <input
                          type="text"
                          className="form-control"
                          value={form.contacto}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, contacto: e.target.value }))
                          }
                        />
                      </div>

                      {!campanaId && (
                        <div className="col-12">
                          <label className="form-label small fw-semibold">
                            Campaña *
                          </label>
                          <select
                            className="form-select"
                            value={form.id_cf}
                            onChange={(e) =>
                              setForm((prev) => ({ ...prev, id_cf: e.target.value }))
                            }
                            required
                          >
                            <option value="">Selecciona una campaña...</option>
                            {campaigns.map((c) => (
                              <option key={c.id_cf} value={c.id_cf}>
                                {c.titulo_campana}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">Origen</label>
                        <select
                          className="form-select"
                          value={form.origen}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, origen: e.target.value }))
                          }
                        >
                          {ORIGEN_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="col-12">
                        <label className="form-label small fw-semibold">
                          ctwa_clid (Identificador de clic Meta)
                        </label>
                        <input
                          type="text"
                          className="form-control font-monospace"
                          value={form.ctwa_clid}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, ctwa_clid: e.target.value }))
                          }
                        />
                      </div>

                      <div className="col-6">
                        <label className="form-label small fw-semibold">
                          Monto (MXN)
                        </label>
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          className="form-control"
                          value={form.monto}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, monto: e.target.value }))
                          }
                        />
                      </div>

                      <div className="col-6">
                        <label className="form-label small fw-semibold">Fecha</label>
                        <input
                          type="date"
                          className="form-control"
                          value={form.fecha}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, fecha: e.target.value }))
                          }
                        />
                      </div>

                      <div className="col-12">
                        <label className="form-label small fw-semibold">Notas</label>
                        <textarea
                          className="form-control"
                          rows={2}
                          value={form.notas}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, notas: e.target.value }))
                          }
                        />
                      </div>
                    </div>
                  </div>

                  <div className="modal-footer">
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => setShowModal(false)}
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="btn btn-warning fw-semibold"
                      disabled={saving}
                    >
                      <i className="bi bi-check-lg me-1"></i>
                      {saving ? "Guardando..." : "Guardar"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Modal de historial de mensajes */}
      {messagesModalProspect && (
        <>
          <div
            className="modal-backdrop fade show"
            onClick={() => setMessagesModalProspect(null)}
          ></div>
          <div className="modal fade show d-block" tabIndex="-1" role="dialog">
            <div className="modal-dialog modal-dialog-centered modal-dialog-scrollable">
              <div className="modal-content hot-card border border-info-subtle">
                <div className="modal-header">
                  <div>
                    <h5 className="modal-title fw-bold mb-0">
                      <i className="bi bi-chat-dots text-info me-2"></i>
                      {messagesModalProspect.nombre}
                    </h5>
                    <small className="text-secondary">
                      {messagesModalProspect.contacto || "—"} · Origen:{" "}
                      {messagesModalProspect.origen}
                    </small>
                  </div>
                  <div className="d-flex align-items-center gap-2">
                    {prospectMessages.length > 0 && (
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        title="Borrar mensajes de este prospecto"
                        onClick={() =>
                          handleDeleteProspectMessages(
                            messagesModalProspect.id_prospecto,
                            messagesModalProspect.nombre
                          )
                        }
                      >
                        <i className="bi bi-trash"></i>
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn-close"
                      aria-label="Cerrar"
                      onClick={() => setMessagesModalProspect(null)}
                    ></button>
                  </div>
                </div>
                <div className="modal-body d-flex flex-column gap-2">
                  {loadingMessages ? (
                    <div className="text-center text-secondary small py-4">
                      Cargando mensajes...
                    </div>
                  ) : prospectMessages.length === 0 ? (
                    <div className="text-center text-secondary small py-4">
                      Aún no hay mensajes registrados en la base de datos para este prospecto.
                    </div>
                  ) : (
                    prospectMessages.map((m) => (
                      <div
                        key={m.id_mensaje}
                        className={`p-2 px-3 rounded-3 border ${
                          m.direccion === "saliente"
                            ? "border-primary border-opacity-50 ms-4"
                            : "border-secondary border-opacity-25 me-4"
                        }`}
                      >
                        <div className="d-flex justify-content-between gap-2 mb-1">
                          <span className="badge bg-secondary bg-opacity-25 text-info text-capitalize">
                            {m.direccion} · {m.origen}
                          </span>
                          <span className="text-secondary" style={{ fontSize: "0.7rem" }}>
                            {m.fecha_mensaje
                              ? new Date(m.fecha_mensaje).toLocaleString("es-MX")
                              : ""}
                          </span>
                        </div>
                        <div className="small">{m.contenido || "(sin texto)"}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
