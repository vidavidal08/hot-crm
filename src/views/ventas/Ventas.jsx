import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import HotTable from "../../componentes/HotTable";
import Paginador from "../../componentes/Paginador";
import { useClient } from "../../context/ClientContext";
import api from "../../services/api";

const STORAGE_KEY = "hot_crm_ventas_v1";

const SERVICES = [
  {
    id: "web_express",
    label: "Páginas web express",
    shortLabel: "Páginas web express",
    defaultPrice: 750,
    period: "año",
    placeholder: "750 ($750/año)",
  },
  {
    id: "web_dominio",
    label: "Páginas web con dominio propio",
    shortLabel: "Páginas web con dominio propio",
    defaultPrice: 1500,
    period: "año",
    placeholder: "$1500",
  },
  {
    id: "publicidad",
    label: "Servicios de publicidad",
    shortLabel: "Servicios de publicidad",
    defaultPrice: 750,
    period: "mes",
    placeholder: "$750",
  },
];

function computeNextAnnualCutoffDate() {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatDate(iso) {
  if (!iso) return "—";
  const parsed = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString("es-MX");
}

function getDueBadge(fechaProximoPago) {
  if (!fechaProximoPago) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(`${fechaProximoPago}T00:00:00`);
  if (Number.isNaN(due.getTime())) return null;
  const diffDays = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) {
    return { text: `Vencido (${Math.abs(diffDays)}d)`, cls: "bg-danger bg-opacity-25 text-danger" };
  }
  if (diffDays <= 7) {
    return {
      text: diffDays === 0 ? "Vence hoy" : `En ${diffDays}d`,
      cls: "bg-warning bg-opacity-25 text-warning",
    };
  }
  return null;
}

export default function Ventas() {
  const navigate = useNavigate();
  const { clients, loadingClients } = useClient();

  const [ventas, setVentas] = useState([]);
  const [loadingVentas, setLoadingVentas] = useState(true);
  const [savingVenta, setSavingVenta] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingVentaId, setEditingVentaId] = useState(null);
  const [ventaToDelete, setVentaToDelete] = useState(null);
  const [deletingVenta, setDeletingVenta] = useState(false);

  const [serviceFilter, setServiceFilter] = useState("all");
  const [searchText, setSearchText] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [form, setForm] = useState({
    id_cliente: "",
    servicio_id: SERVICES[0].id,
    descripcion_item: "",
    precio: "",
    url: "",
    fecha_proximo_pago:
      SERVICES[0].period === "año" ? computeNextAnnualCutoffDate() : "",
  });

  const loadVentas = async () => {
    setLoadingVentas(true);
    try {
      const { data } = await api.get("/ventas");
      const list = Array.isArray(data) ? data : [];
      setVentas(list);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (err) {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) setVentas(JSON.parse(saved));
      } catch {
        // Ignorar fallback local
      }
      const msg = err.response?.data?.message || err.message;
      toast.error(`No se pudieron cargar las ventas: ${msg}`);
    } finally {
      setLoadingVentas(false);
    }
  };

  useEffect(() => {
    loadVentas();
  }, []);

  const selectedService =
    SERVICES.find((s) => s.id === form.servicio_id) || SERVICES[0];

  const isWebService =
    form.servicio_id === "web_express" || form.servicio_id === "web_dominio";

  const handleServiceChange = (nextServiceId) => {
    const svc = SERVICES.find((s) => s.id === nextServiceId) || SERVICES[0];
    const nextIsWeb = svc.id === "web_express" || svc.id === "web_dominio";
    setForm((prev) => ({
      ...prev,
      servicio_id: svc.id,
      url: nextIsWeb ? prev.url : "",
      fecha_proximo_pago:
        svc.period === "año" ? computeNextAnnualCutoffDate() : "",
    }));
  };

  const handleOpenModal = () => {
    setEditingVentaId(null);
    setForm({
      id_cliente: "",
      servicio_id: SERVICES[0].id,
      descripcion_item: "",
      precio: "",
      url: "",
      fecha_proximo_pago:
        SERVICES[0].period === "año" ? computeNextAnnualCutoffDate() : "",
    });
    setShowModal(true);
  };

  const handleOpenEditModal = (row) => {
    setEditingVentaId(row.id_venta);
    setForm({
      id_cliente: String(row.id_cliente ?? ""),
      servicio_id: row.servicio_id || SERVICES[0].id,
      descripcion_item: row.descripcion_item || "",
      precio: row.precio !== undefined && row.precio !== null ? String(row.precio) : "",
      url: row.url || "",
      fecha_proximo_pago: row.fecha_proximo_pago || "",
    });
    setShowModal(true);
  };

  const handleCreateVenta = async (e) => {
    e.preventDefault();
    if (!form.id_cliente) {
      toast.error("Selecciona un cliente para relacionar la venta.");
      return;
    }
    const precioNum = Number(form.precio);
    if (!form.precio || !Number.isFinite(precioNum) || precioNum <= 0) {
      toast.error("Ingresa un precio válido mayor a 0.");
      return;
    }
    if (!form.fecha_proximo_pago) {
      toast.error("Selecciona la fecha de próximo pago.");
      return;
    }

    setSavingVenta(true);
    try {
      const payload = {
        id_cliente: Number(form.id_cliente),
        servicio_id: selectedService.id,
        servicio_nombre: selectedService.label,
        descripcion_item: form.descripcion_item.trim() || undefined,
        precio: precioNum,
        periodo: selectedService.period,
        fecha_proximo_pago: form.fecha_proximo_pago,
      };
      if (isWebService && form.url.trim()) {
        payload.url = form.url.trim();
      }

      if (editingVentaId) {
        payload.descripcion_item = form.descripcion_item.trim();
        const { data } = await api.put(`/ventas/${editingVentaId}`, payload);
        setVentas((prev) => {
          const next = prev.map((v) => (v.id_venta === editingVentaId ? data : v));
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
          return next;
        });
        setShowModal(false);
        setEditingVentaId(null);
        toast.success("Venta actualizada en PostgreSQL.");
      } else {
        const { data } = await api.post("/ventas", payload);
        setVentas((prev) => {
          const next = [data, ...prev];
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
          return next;
        });
        setForm((prev) => ({
          ...prev,
          descripcion_item: "",
          precio: "",
          url: "",
          fecha_proximo_pago:
            selectedService.period === "año" ? computeNextAnnualCutoffDate() : "",
        }));
        setShowModal(false);
        setCurrentPage(1);
        toast.success("Venta registrada en PostgreSQL.");
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      toast.error(
        `No se pudo ${editingVentaId ? "actualizar" : "registrar"} la venta: ${msg}`
      );
    } finally {
      setSavingVenta(false);
    }
  };

  const handleConfirmDeleteVenta = async () => {
    if (!ventaToDelete) return;
    setDeletingVenta(true);
    try {
      await api.delete(`/ventas/${ventaToDelete.id_venta}`);
      setVentas((prev) => {
        const next = prev.filter((v) => v.id_venta !== ventaToDelete.id_venta);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        return next;
      });
      setVentaToDelete(null);
      toast.success("Venta eliminada.");
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      toast.error(`No se pudo eliminar la venta: ${msg}`);
    } finally {
      setDeletingVenta(false);
    }
  };

  const filteredVentas = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return ventas.filter((v) => {
      if (serviceFilter !== "all" && v.servicio_id !== serviceFilter) return false;
      if (!q) return true;
      return (
        String(v.cliente_nombre || "").toLowerCase().includes(q) ||
        String(v.cliente_contacto || "").toLowerCase().includes(q) ||
        String(v.servicio_nombre || "").toLowerCase().includes(q) ||
        String(v.descripcion_item || "").toLowerCase().includes(q) ||
        String(v.precio || "").toLowerCase().includes(q) ||
        String(v.fecha_proximo_pago || "").toLowerCase().includes(q)
      );
    });
  }, [ventas, serviceFilter, searchText]);

  const totalPages = Math.max(1, Math.ceil(filteredVentas.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedVentas = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredVentas.slice(start, start + pageSize);
  }, [filteredVentas, safePage, pageSize]);

  const totalIngresos = useMemo(
    () => filteredVentas.reduce((acc, v) => acc + (Number(v.precio) || 0), 0),
    [filteredVentas]
  );

  const serviceTotals = useMemo(() => {
    const acc = {
      web_express: { count: 0, amount: 0 },
      web_dominio: { count: 0, amount: 0 },
      publicidad: { count: 0, amount: 0 },
    };
    for (const v of filteredVentas) {
      if (acc[v.servicio_id]) {
        acc[v.servicio_id].count += 1;
        acc[v.servicio_id].amount += Number(v.precio) || 0;
      }
    }
    return acc;
  }, [filteredVentas]);

  const columns = useMemo(
    () => [
      {
        key: "id_venta",
        label: "ID",
        sortable: true,
        render: (row) => (
          <span className="text-secondary small font-monospace">
            #{String(row.id_venta).slice(-5)}
          </span>
        ),
      },
      {
        key: "cliente_nombre",
        label: "Cliente",
        sticky: true,
        sortable: true,
        render: (row) => (
          <div>
            <div className="fw-semibold">{row.cliente_nombre}</div>
            {row.cliente_contacto && row.cliente_contacto !== row.cliente_nombre && (
              <div className="small text-secondary">{row.cliente_contacto}</div>
            )}
          </div>
        ),
      },
      {
        key: "servicio_nombre",
        label: "Servicio",
        sortable: true,
        render: (row) => (
          <div>
            <span className="text-body">{row.servicio_nombre}</span>
            {row.url && (
              <div className="small">
                <a
                  href={row.url.startsWith("http") ? row.url : `https://${row.url}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-info text-decoration-none"
                >
                  <i className="bi bi-box-arrow-up-right me-1"></i>
                  {row.url}
                </a>
              </div>
            )}
          </div>
        ),
      },
      {
        key: "descripcion_item",
        label: "Descripción",
        sortable: true,
        render: (row) => (
          <span className="text-body small">
            {row.descripcion_item || <span className="text-secondary">—</span>}
          </span>
        ),
      },
      {
        key: "precio",
        label: "Precio",
        align: "end",
        sortable: true,
        sortValue: (row) => Number(row.precio) || 0,
        render: (row) => (
          <span className="fw-bold text-success text-nowrap">
            ${Number(row.precio || 0).toLocaleString("es-MX")} MXN
            <span className="text-secondary fw-normal small">/{row.periodo}</span>
          </span>
        ),
      },
      {
        key: "fecha_registro",
        label: "Fecha venta",
        sortable: true,
        render: (row) => (
          <span className="small text-secondary text-nowrap">
            {formatDate(row.fecha_registro)}
          </span>
        ),
      },
      {
        key: "fecha_proximo_pago",
        label: "fecha_proximo_pago",
        sortable: true,
        render: (row) => {
          const badge = getDueBadge(row.fecha_proximo_pago);
          return (
            <div className="d-flex align-items-center gap-2 text-nowrap">
              <span className="small fw-semibold">{formatDate(row.fecha_proximo_pago)}</span>
              {badge && (
                <span className={`badge rounded-pill ${badge.cls}`} style={{ fontSize: "0.7rem" }}>
                  {badge.text}
                </span>
              )}
            </div>
          );
        },
      },
      {
        key: "acciones",
        label: "Acciones",
        align: "center",
        sortable: false,
        resizable: false,
        render: (row) => (
          <div className="d-inline-flex align-items-center gap-1">
            <button
              type="button"
              className="btn btn-sm btn-outline-info"
              title="Ver detalle del cliente"
              onClick={() => navigate(`/crm/clientes/${row.id_cliente}/detalle`)}
            >
              <i className="bi bi-eye"></i>
            </button>
            <button
              type="button"
              className="btn btn-sm btn-outline-warning"
              title="Editar venta"
              onClick={() => handleOpenEditModal(row)}
            >
              <i className="bi bi-pencil"></i>
            </button>
            <button
              type="button"
              className="btn btn-sm btn-outline-danger"
              title="Eliminar venta"
              onClick={() => setVentaToDelete(row)}
            >
              <i className="bi bi-trash3"></i>
            </button>
          </div>
        ),
      },
    ],
    [navigate]
  );

  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <h2 className="fw-bold mb-1">
            <i className="bi bi-cash-coin me-2 text-success"></i>
            Ventas
          </h2>
          <p className="text-secondary small mb-0">
            Registra ventas por servicio, relaciónalas con un cliente y controla sus próximos pagos.
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <div className="hot-card px-3 py-2 text-center">
            <div className="text-secondary" style={{ fontSize: "0.72rem" }}>
              Total MXN
            </div>
            <div className="fw-bold fs-6 text-success">
              ${totalIngresos.toLocaleString("es-MX")}
            </div>
          </div>
          <div className="hot-card px-3 py-2 text-center">
            <div className="text-secondary" style={{ fontSize: "0.72rem" }}>
              Páginas web express
            </div>
            <div className="fw-bold fs-6">
              {serviceTotals.web_express.count}{" "}
              <span className="small fw-normal text-success">
                (${serviceTotals.web_express.amount.toLocaleString("es-MX")})
              </span>
            </div>
          </div>
          <div className="hot-card px-3 py-2 text-center">
            <div className="text-secondary" style={{ fontSize: "0.72rem" }}>
              Páginas web con dominio propio
            </div>
            <div className="fw-bold fs-6">
              {serviceTotals.web_dominio.count}{" "}
              <span className="small fw-normal text-success">
                (${serviceTotals.web_dominio.amount.toLocaleString("es-MX")})
              </span>
            </div>
          </div>
          <div className="hot-card px-3 py-2 text-center">
            <div className="text-secondary" style={{ fontSize: "0.72rem" }}>
              Servicios de publicidad
            </div>
            <div className="fw-bold fs-6">
              {serviceTotals.publicidad.count}{" "}
              <span className="small fw-normal text-success">
                (${serviceTotals.publicidad.amount.toLocaleString("es-MX")})
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabla con filtro por servicio + HotTable */}
      <div className="hot-card p-3 p-lg-4">
        <HotTable
          columns={columns}
          data={paginatedVentas}
          rowKey="id_venta"
          loading={loadingVentas}
          loadingText="Cargando ventas..."
          searchable
          searchPlaceholder="Buscar por cliente, servicio, precio o fecha..."
          searchValue={searchText}
          onSearchChange={(val) => {
            setSearchText(val);
            setCurrentPage(1);
          }}
          emptyText={
            ventas.length === 0
              ? "Aún no hay ventas registradas. Usa el botón 'Registrar nueva venta' para agregar la primera."
              : "No hay ventas que coincidan con el filtro seleccionado."
          }
          toolbarRight={
            <div className="d-flex flex-wrap align-items-center gap-2">
              <label
                htmlFor="ventas-service-filter"
                className="small text-secondary text-nowrap mb-0"
              >
                Filtrar servicio:
              </label>
              <select
                id="ventas-service-filter"
                className="form-select form-select-sm"
                style={{ width: "auto", minWidth: 220 }}
                value={serviceFilter}
                onChange={(e) => {
                  setServiceFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="all">Todos los servicios ({ventas.length})</option>
                {SERVICES.map((svc) => (
                  <option key={svc.id} value={svc.id}>
                    {svc.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-primary btn-sm text-nowrap"
                onClick={handleOpenModal}
              >
                <i className="bi bi-plus-circle me-1"></i>
                Registrar nueva venta
              </button>
            </div>
          }
        />

        <Paginador
          totalItems={filteredVentas.length}
          currentPage={safePage}
          pageSize={pageSize}
          pageSizeOptions={[5, 10, 20, 50]}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
        />
      </div>

      {/* Modal de alta de venta */}
      {showModal && (
        <>
          <div
            className="modal-backdrop fade show"
            onClick={() => !savingVenta && setShowModal(false)}
          ></div>
          <div className="modal fade show d-block" tabIndex="-1" role="dialog">
            <div className="modal-dialog modal-lg modal-dialog-centered">
              <div className="modal-content hot-card border border-warning-subtle">
                <div className="modal-header">
                  <h5 className="modal-title fw-bold">
                    <i
                      className={`bi ${
                        editingVentaId ? "bi-pencil-square text-warning" : "bi-plus-circle text-primary"
                      } me-2`}
                    ></i>
                    {editingVentaId ? "Editar venta" : "Registrar nueva venta"}
                  </h5>
                  <button
                    type="button"
                    className="btn-close"
                    aria-label="Cerrar"
                    disabled={savingVenta}
                    onClick={() => {
                      setShowModal(false);
                      setEditingVentaId(null);
                    }}
                  ></button>
                </div>
                <form onSubmit={handleCreateVenta}>
                  <div className="modal-body">
                    <div className="row g-3">
                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">
                          Cliente *
                        </label>
                        <select
                          className="form-select"
                          value={form.id_cliente}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              id_cliente: e.target.value,
                            }))
                          }
                          disabled={loadingClients}
                          required
                        >
                          <option value="">
                            {loadingClients
                              ? "Cargando clientes..."
                              : "Selecciona un cliente..."}
                          </option>
                          {clients.map((c) => {
                            const label = c.nombre_comercial
                              ? `${c.nombre_comercial}${c.nombre_contacto
                                ? ` (${c.nombre_contacto})`
                                : ""
                              }`
                              : c.nombre_contacto;
                            return (
                              <option key={c.id_cliente} value={c.id_cliente}>
                                {label}
                              </option>
                            );
                          })}
                        </select>
                      </div>

                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">
                          Servicio *
                        </label>
                        <select
                          className="form-select"
                          value={form.servicio_id}
                          onChange={(e) => handleServiceChange(e.target.value)}
                          required
                        >
                          {SERVICES.map((svc) => (
                            <option key={svc.id} value={svc.id}>
                              {svc.label}
                            </option>
                          ))}
                        </select>
                      </div>



                      <div className="col-12">
                        <label
                          htmlFor="venta-descripcion-item"
                          className="form-label small fw-semibold"
                        >
                          Descripción del ítem
                        </label>
                        <input
                          id="venta-descripcion-item"
                          name="descripcion_item"
                          type="text"
                          maxLength={500}
                          className="form-control"
                          placeholder="Ej. Landing page 5 secciones, dominio .com, campaña Meta Ads..."
                          value={form.descripcion_item}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              descripcion_item: e.target.value,
                            }))
                          }
                        />
                      </div>

                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">
                          Precio *
                        </label>
                        <input
                          type="number"
                          min="1"
                          step="0.01"
                          className="form-control"
                          placeholder={selectedService.placeholder}
                          value={form.precio}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              precio: e.target.value,
                            }))
                          }
                          required
                        />
                      </div>

                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">
                          Próxima fecha de corte *
                        </label>
                        <input
                          type="date"
                          className="form-control"
                          value={form.fecha_proximo_pago}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              fecha_proximo_pago: e.target.value,
                            }))
                          }
                          required
                        />
                      </div>
                    </div>
                  </div>
                  <div className="modal-footer">
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      disabled={savingVenta}
                      onClick={() => {
                        setShowModal(false);
                        setEditingVentaId(null);
                      }}
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={savingVenta}
                    >
                      {savingVenta ? (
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
                          <i className="bi bi-check-lg me-1"></i>
                          {editingVentaId ? "Guardar cambios" : "Guardar venta"}
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Modal de confirmación para eliminar venta */}
      {ventaToDelete && (
        <>
          <div
            className="modal-backdrop fade show"
            onClick={() => !deletingVenta && setVentaToDelete(null)}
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
                    disabled={deletingVenta}
                    onClick={() => setVentaToDelete(null)}
                  ></button>
                </div>
                <div className="modal-body">
                  <p className="mb-1">
                    ¿Deseas eliminar la venta{" "}
                    <strong>#{String(ventaToDelete.id_venta).slice(-5)}</strong> de{" "}
                    <strong>{ventaToDelete.cliente_nombre}</strong>?
                  </p>
                  <p className="small text-secondary mb-0">
                    Servicio: {ventaToDelete.servicio_nombre} · $
                    {Number(ventaToDelete.precio || 0).toLocaleString("es-MX")} MXN
                  </p>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    disabled={deletingVenta}
                    onClick={() => setVentaToDelete(null)}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    disabled={deletingVenta}
                    onClick={handleConfirmDeleteVenta}
                  >
                    {deletingVenta ? (
                      <>
                        <span
                          className="spinner-border spinner-border-sm me-1"
                          role="status"
                          aria-hidden="true"
                        ></span>
                        Eliminando...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-trash3 me-1"></i>
                        Sí, eliminar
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
