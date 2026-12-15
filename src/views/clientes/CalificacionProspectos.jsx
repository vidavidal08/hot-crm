import { useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { useClient } from "../../context/ClientContext";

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

function formatShortDate(iso) {
  if (!iso) return "—";
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("es-MX", { day: "2-digit", month: "short" });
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

  const storageKey = `hot_crm_kanban_prospectos_${campanaId || clienteId || "global"}`;

  const [prospects, setProspects] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignorar fallback inválido
    }
    return createInitialProspects();
  });

  const [collapsedCols, setCollapsedCols] = useState({});
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverStage, setDragOverStage] = useState(null);
  const [searchText, setSearchText] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    etapa: DEFAULT_STAGES[0].id,
    nombre: "",
    contacto: "",
    canal: "Facebook",
    ctwa_clid: "",
    monto: "",
    fecha: new Date().toISOString().slice(0, 10),
    notas: "",
  });

  const persistProspects = (nextList) => {
    setProspects(nextList);
    localStorage.setItem(storageKey, JSON.stringify(nextList));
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
    setForm({
      etapa: stageId,
      nombre: "",
      contacto: "",
      canal: canal === "whatsapp" ? "WhatsApp" : "Facebook",
      ctwa_clid: "",
      monto: "",
      fecha: new Date().toISOString().slice(0, 10),
      notas: "",
    });
    setShowModal(true);
  };

  const openEditModal = (p) => {
    setEditingId(p.id);
    setForm({
      etapa: p.etapa || DEFAULT_STAGES[0].id,
      nombre: p.nombre || "",
      contacto: p.contacto || "",
      canal: p.canal || "Facebook",
      ctwa_clid: p.ctwa_clid || "",
      monto: p.monto !== undefined && p.monto !== null ? String(p.monto) : "",
      fecha: p.fecha || new Date().toISOString().slice(0, 10),
      notas: p.notas || "",
    });
    setShowModal(true);
  };

  const handleSaveProspect = (e) => {
    e.preventDefault();
    if (!form.nombre.trim()) {
      toast.error("Ingresa el nombre del prospecto.");
      return;
    }

    const record = {
      id: editingId || `pros-${Date.now()}`,
      etapa: form.etapa,
      nombre: form.nombre.trim(),
      contacto: form.contacto.trim(),
      canal: form.canal,
      ctwa_clid: form.ctwa_clid.trim(),
      monto: form.monto ? Number(form.monto) : null,
      fecha: form.fecha || new Date().toISOString().slice(0, 10),
      notas: form.notas.trim(),
    };

    if (editingId) {
      persistProspects(prospects.map((p) => (p.id === editingId ? record : p)));
      toast.success("Prospecto actualizado.");
    } else {
      persistProspects([record, ...prospects]);
      toast.success("Prospecto agregado al tablero.");
    }
    setShowModal(false);
  };

  const handleDeleteProspect = (prospectId) => {
    persistProspects(prospects.filter((p) => p.id !== prospectId));
    toast.success("Prospecto eliminado.");
  };

  const handleMoveStage = (prospectId, targetStageId) => {
    const targetStage = DEFAULT_STAGES.find((s) => s.id === targetStageId);
    const current = prospects.find((p) => p.id === prospectId);
    if (!current || current.etapa === targetStageId) return;

    persistProspects(
      prospects.map((p) => (p.id === prospectId ? { ...p, etapa: targetStageId } : p))
    );
    if (targetStage) {
      toast.success(
        `Movido a "${targetStage.label}"${
          current.ctwa_clid ? ` (CAPI: ${targetStage.capiEvent})` : ""
        }`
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
                {stageItems.length === 0 ? (
                  <div className="text-center text-secondary small py-4 opacity-75">
                    Arrastra un prospecto aquí
                  </div>
                ) : (
                  stageItems.map((item) => (
                    <div
                      key={item.id}
                      draggable
                      onDragStart={() => setDraggedId(item.id)}
                      onDragEnd={() => {
                        setDraggedId(null);
                        setDragOverStage(null);
                      }}
                      className="rounded-3 p-3 border border-secondary border-opacity-25"
                      style={{
                        cursor: "grab",
                        backgroundColor: "rgba(255, 255, 255, 0.02)",
                      }}
                    >
                      <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                        <div className="fw-semibold text-body">{item.nombre}</div>
                        <div className="d-inline-flex gap-1">
                          <button
                            type="button"
                            className="btn btn-sm btn-link text-secondary p-0"
                            title="Editar prospecto"
                            onClick={() => openEditModal(item)}
                          >
                            <i className="bi bi-pencil"></i>
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-link text-danger p-0 ms-1"
                            title="Eliminar prospecto"
                            onClick={() => handleDeleteProspect(item.id)}
                          >
                            <i className="bi bi-trash"></i>
                          </button>
                        </div>
                      </div>

                      {item.notas && (
                        <p className="small text-secondary mb-2" style={{ fontSize: "0.78rem" }}>
                          {item.notas}
                        </p>
                      )}

                      <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                        {item.canal && (
                          <span
                            className="badge fw-normal"
                            style={{
                              backgroundColor: "rgba(13, 202, 240, 0.14)",
                              color: "#0dcaf0",
                              fontSize: "0.7rem",
                            }}
                          >
                            {item.canal}
                          </span>
                        )}
                        {item.monto ? (
                          <span className="small fw-bold text-success">
                            ${Number(item.monto).toLocaleString("es-MX")} MXN
                          </span>
                        ) : null}
                        <span
                          className="badge fw-normal font-monospace"
                          style={{
                            backgroundColor: stage.bg,
                            color: stage.color,
                            fontSize: "0.68rem",
                          }}
                        >
                          {stage.capiEvent}
                        </span>
                      </div>

                      {item.ctwa_clid && (
                        <div
                          className="small text-secondary text-truncate mb-2"
                          style={{ fontSize: "0.72rem" }}
                          title={`ctwa_clid: ${item.ctwa_clid}`}
                        >
                          <i className="bi bi-link-45deg me-1 text-info"></i>
                          <code>ctwa_clid: {item.ctwa_clid}</code>
                        </div>
                      )}

                      <div className="d-flex align-items-center justify-content-between gap-2 pt-2 border-top border-secondary border-opacity-10">
                        <span className="small text-secondary text-nowrap" style={{ fontSize: "0.75rem" }}>
                          <i className="bi bi-calendar3 me-1"></i>
                          {formatShortDate(item.fecha)}
                        </span>
                        <select
                          className="form-select form-select-sm py-0"
                          style={{ width: "auto", fontSize: "0.72rem" }}
                          value={item.etapa}
                          onChange={(e) => handleMoveStage(item.id, e.target.value)}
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

                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">Canal</label>
                        <select
                          className="form-select"
                          value={form.canal}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, canal: e.target.value }))
                          }
                        >
                          <option value="Facebook">Facebook</option>
                          <option value="WhatsApp">WhatsApp</option>
                          <option value="Instagram">Instagram</option>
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
                    <button type="submit" className="btn btn-warning fw-semibold">
                      <i className="bi bi-check-lg me-1"></i>
                      Guardar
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
