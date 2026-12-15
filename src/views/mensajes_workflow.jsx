import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../services/api";
import { useClient } from "../context/ClientContext";

function createEmptyStep(order = 1) {
  return {
    localId: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    orden: order,
    titulo: order === 1 ? "Paso 1" : `Paso ${order}`,
    condicion_evento: "",
    mensaje_accion: "",
    delay_minutos: 0,
    evento_capi: "",
  };
}

function createEmptyWorkflow(defaultClienteId = "", defaultCampanaId = "") {
  const initialOrigen = defaultCampanaId
    ? [{ tipo: "campana_id", valor: String(defaultCampanaId) }]
    : [];

  return {
    id_workflow: null,
    id_cliente: defaultClienteId,
    nombre: "",
    origen_disparador: initialOrigen,
    mensaje_bienvenida: "",
    pasos: [],
  };
}

export default function MensajesWorkflow() {
  const { id, campanaId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { clients, selectedClientId } = useClient();

  const rawClienteId =
    id ||
    searchParams.get("clienteId") ||
    (selectedClientId && selectedClientId !== "all" ? selectedClientId : "");
  const clienteId =
    rawClienteId && rawClienteId !== "all" ? String(rawClienteId) : "";
  const campana = searchParams.get("campana");
  const canal = searchParams.get("canal");

  const client = clients.find((c) => String(c.id_cliente) === clienteId);
  const displayName =
    client?.nombre_comercial ||
    client?.nombre_contacto ||
    (clienteId ? `Cliente #${clienteId}` : "Todos los clientes");

  const showBackToConfig = Boolean(campanaId || id);
  const queryStr = searchParams.toString();
  const backTarget = campanaId
    ? `/crm/campanas/facebook/${campanaId}/configuracion${queryStr ? `?${queryStr}` : ""}`
    : `/crm/clientes/${clienteId}/configuracion${queryStr ? `?${queryStr}` : ""}`;

  const [workflows, setWorkflows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(() =>
    createEmptyWorkflow(clienteId, campanaId || "")
  );

  // Estado temporal para agregar items al JSON de origen_disparador
  const [newOrigenTipo, setNewOrigenTipo] = useState("campana_id");
  const [newOrigenValor, setNewOrigenValor] = useState("");

  // Modal de Steps (pasos_secuencia)
  const [stepsWorkflow, setStepsWorkflow] = useState(null);
  const [stepsList, setStepsList] = useState([]);
  const [savingSteps, setSavingSteps] = useState(false);

  const fetchWorkflows = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (clienteId) params.id_cliente = clienteId;
      if (campanaId) params.campana_id_meta = campanaId;

      const { data } = await api.get("/mensajes-workflow", {
        params: Object.keys(params).length ? params : undefined,
      });
      setWorkflows(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error(
        err.response?.data?.message || "No se pudieron cargar los workflows."
      );
    } finally {
      setLoading(false);
    }
  }, [clienteId, campanaId]);

  useEffect(() => {
    fetchWorkflows();
  }, [fetchWorkflows]);

  const openCreateModal = () => {
    setForm(createEmptyWorkflow(clienteId, campanaId || ""));
    setNewOrigenTipo("campana_id");
    setNewOrigenValor("");
    setShowModal(true);
  };

  const openEditModal = (wf) => {
    const mappedPasos = Array.isArray(wf.pasos)
      ? wf.pasos.map((p, idx) => ({
          localId: p.id_paso || `${Date.now()}-${idx}`,
          orden: p.orden ?? idx + 1,
          titulo: p.titulo || `Paso ${idx + 1}`,
          condicion_evento: p.condicion_evento || "",
          mensaje_accion: p.mensaje_accion || "",
          delay_minutos: p.delay_minutos ?? 0,
          evento_capi: p.evento_capi || "",
        }))
      : [];

    setForm({
      id_workflow: wf.id_workflow,
      id_cliente: wf.id_cliente ? String(wf.id_cliente) : "",
      nombre: wf.nombre || "",
      origen_disparador: Array.isArray(wf.origen_disparador)
        ? wf.origen_disparador
        : [],
      mensaje_bienvenida: wf.mensaje_bienvenida || "",
      pasos: mappedPasos,
    });
    setNewOrigenTipo("campana_id");
    setNewOrigenValor("");
    setShowModal(true);
  };

  const handleAddOrigenItem = () => {
    const valor = newOrigenValor.trim();
    if (!valor) return;

    setForm((prev) => ({
      ...prev,
      origen_disparador: [
        ...prev.origen_disparador,
        { tipo: newOrigenTipo, valor },
      ],
    }));
    setNewOrigenValor("");
  };

  const handleRemoveOrigenItem = (indexToRemove) => {
    setForm((prev) => ({
      ...prev,
      origen_disparador: prev.origen_disparador.filter(
        (_, idx) => idx !== indexToRemove
      ),
    }));
  };

  const handleDelete = async (idWorkflow) => {
    if (!window.confirm("¿Eliminar este workflow y todos sus pasos?")) return;
    try {
      await api.delete(`/mensajes-workflow/${idWorkflow}`);
      setWorkflows((prev) => prev.filter((w) => w.id_workflow !== idWorkflow));
      toast.success("Workflow eliminado.");
    } catch (err) {
      toast.error(
        err.response?.data?.message || "No se pudo eliminar el workflow."
      );
    }
  };

  const openStepsModal = (wf) => {
    const mapped =
      Array.isArray(wf.pasos) && wf.pasos.length > 0
        ? wf.pasos.map((p, idx) => ({
            localId: p.id_paso || `${Date.now()}-${idx}`,
            orden: p.orden ?? idx + 1,
            titulo: p.titulo || `Paso ${idx + 1}`,
            condicion_evento: p.condicion_evento || "",
            mensaje_accion: p.mensaje_accion || "",
            delay_minutos: p.delay_minutos ?? 0,
            evento_capi: p.evento_capi || "",
          }))
        : [createEmptyStep(1)];
    setStepsWorkflow(wf);
    setStepsList(mapped);
  };

  const handleAddStep = () => {
    setStepsList((prev) => [...prev, createEmptyStep(prev.length + 1)]);
  };

  const handleStepChange = (localId, field, value) => {
    setStepsList((prev) =>
      prev.map((p) => (p.localId === localId ? { ...p, [field]: value } : p))
    );
  };

  const handleRemoveStep = (localId) => {
    setStepsList((prev) => prev.filter((p) => p.localId !== localId));
  };

  const handleSaveSteps = async (e) => {
    e.preventDefault();
    if (!stepsWorkflow) return;

    const invalidStep = stepsList.find(
      (p) => !p.titulo.trim() || !p.mensaje_accion.trim()
    );
    if (invalidStep) {
      toast.error("Cada paso debe tener título y mensaje/acción.");
      return;
    }

    setSavingSteps(true);
    try {
      await api.put(`/mensajes-workflow/${stepsWorkflow.id_workflow}`, {
        id_cliente: stepsWorkflow.id_cliente || null,
        nombre: stepsWorkflow.nombre,
        origen_disparador: Array.isArray(stepsWorkflow.origen_disparador)
          ? stepsWorkflow.origen_disparador
          : [],
        mensaje_bienvenida: stepsWorkflow.mensaje_bienvenida,
        pasos: stepsList.map((p, idx) => ({
          orden: idx + 1,
          titulo: p.titulo.trim(),
          condicion_evento:
            p.condicion_evento.trim() || "Al iniciar conversación",
          mensaje_accion: p.mensaje_accion.trim(),
          delay_minutos: Number(p.delay_minutos) || 0,
          evento_capi: p.evento_capi || null,
        })),
      });
      toast.success("Pasos guardados correctamente.");
      setStepsWorkflow(null);
      await fetchWorkflows();
    } catch (err) {
      toast.error(
        err.response?.data?.message || "No se pudieron guardar los pasos."
      );
    } finally {
      setSavingSteps(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.nombre.trim()) {
      toast.error("Ingresa el nombre del workflow.");
      return;
    }
    if (!form.mensaje_bienvenida.trim()) {
      toast.error("Ingresa el mensaje de bienvenida.");
      return;
    }

    // Si el usuario escribió un valor en el input de origen pero no presionó "+ Agregar", lo incluimos
    const finalOrigen = [...form.origen_disparador];
    if (newOrigenValor.trim()) {
      finalOrigen.push({ tipo: newOrigenTipo, valor: newOrigenValor.trim() });
    }

    const payload = {
      id_cliente: form.id_cliente ? Number(form.id_cliente) : null,
      nombre: form.nombre.trim(),
      origen_disparador: finalOrigen,
      mensaje_bienvenida: form.mensaje_bienvenida.trim(),
      pasos: form.pasos.map((p, idx) => ({
        orden: idx + 1,
        titulo: p.titulo.trim(),
        condicion_evento:
          p.condicion_evento.trim() || "Al iniciar conversación",
        mensaje_accion: p.mensaje_accion.trim(),
        delay_minutos: Number(p.delay_minutos) || 0,
        evento_capi: p.evento_capi || null,
      })),
    };

    setSaving(true);
    try {
      if (form.id_workflow) {
        await api.put(`/mensajes-workflow/${form.id_workflow}`, payload);
        toast.success("Workflow actualizado correctamente.");
      } else {
        await api.post("/mensajes-workflow", payload);
        toast.success("Workflow creado correctamente.");
      }
      setShowModal(false);
      await fetchWorkflows();
    } catch (err) {
      toast.error(
        err.response?.data?.message || "No se pudo guardar el workflow."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container-fluid px-3 px-lg-4 py-4 pb-5">
      {showBackToConfig && (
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
      )}

      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
        <div>
          <h2 className="fw-bold mb-1">
            <i className="bi bi-diagram-3-fill text-primary me-2"></i>
            Mensajes y Workflow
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
            ) : null}
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary btn-sm d-flex align-items-center gap-2"
          onClick={openCreateModal}
        >
          <i className="bi bi-plus-lg"></i>
          <span>Agregar Workflow</span>
        </button>
      </div>

      <div className="hot-card p-3 p-md-4">
        {loading ? (
          <div className="text-center py-5 text-secondary">
            <div className="spinner-border spinner-border-sm me-2" role="status" />
            Cargando workflows...
          </div>
        ) : workflows.length === 0 ? (
          <div className="text-center py-5">
            <i className="bi bi-diagram-3 fs-1 text-secondary d-block mb-2"></i>
            <h6 className="fw-semibold mb-1">Aún no hay workflows registrados</h6>
            <p className="text-secondary small mb-0">
              Usa el botón superior derecho para agregar tu primer workflow.
            </p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr className="text-secondary small">
                  <th>Nombre</th>
                  <th>Cliente</th>
                  <th>Origen / Disparador</th>
                  <th className="text-center">Pasos</th>
                  <th className="text-end">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {workflows.map((wf) => {
                  const clientLabel =
                    wf.nombre_comercial ||
                    wf.nombre_contacto ||
                    (wf.id_cliente ? `Cliente #${wf.id_cliente}` : "Global");
                  const origenes = Array.isArray(wf.origen_disparador)
                    ? wf.origen_disparador
                    : [];

                  return (
                    <tr key={wf.id_workflow}>
                      <td>
                        <div className="fw-semibold">{wf.nombre}</div>
                        <div
                          className="text-secondary small text-truncate"
                          style={{ maxWidth: 280 }}
                        >
                          {wf.mensaje_bienvenida}
                        </div>
                      </td>
                      <td className="small">{clientLabel}</td>
                      <td>
                        {origenes.length === 0 ? (
                          <span className="badge bg-secondary bg-opacity-25 text-light">
                            Default (General)
                          </span>
                        ) : (
                          <div className="d-flex flex-wrap gap-1">
                            {origenes.map((item, idx) => (
                              <span
                                key={idx}
                                className={`badge ${
                                  item.tipo === "campana_id"
                                    ? "bg-primary bg-opacity-25 text-primary"
                                    : "bg-info bg-opacity-25 text-info"
                                }`}
                              >
                                {item.tipo === "campana_id"
                                  ? `Id campaña: ${item.valor}`
                                  : `Frase: ${item.valor}`}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="text-center">
                        <button
                          type="button"
                          className="btn btn-outline-info btn-sm"
                          onClick={() => openStepsModal(wf)}
                        >
                          <i className="bi bi-diagram-3 me-1"></i>
                          Step ({wf.pasos?.length || 0})
                        </button>
                      </td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-2">
                          <button
                            type="button"
                            className="btn btn-outline-primary btn-sm"
                            onClick={() => openEditModal(wf)}
                          >
                            <i className="bi bi-pencil me-1"></i>
                            Editar
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm"
                            title="Eliminar workflow"
                            onClick={() => handleDelete(wf.id_workflow)}
                          >
                            <i className="bi bi-trash"></i>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div
          className="modal d-block"
          tabIndex="-1"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.65)" }}
        >
          <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
            <div className="modal-content hot-card border-secondary border-opacity-25">
              <form onSubmit={handleSave}>
                <div className="modal-header border-secondary border-opacity-25">
                  <h5 className="modal-title fw-bold">
                    <i className="bi bi-diagram-3-fill text-primary me-2"></i>
                    {form.id_workflow ? "Editar Workflow" : "Agregar Workflow"}
                  </h5>
                  <button
                    type="button"
                    className="btn-close btn-close-white"
                    onClick={() => !saving && setShowModal(false)}
                  />
                </div>

                <div className="modal-body d-flex flex-column gap-4">
                  <div className="row g-3">
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-semibold">
                        Nombre del workflow *
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        value={form.nombre}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            nombre: e.target.value,
                          }))
                        }
                        required
                      />
                    </div>

                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-semibold">
                        Cliente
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
                      >
                        <option value="">Global (Todos los clientes)</option>
                        {clients.map((c) => (
                          <option key={c.id_cliente} value={String(c.id_cliente)}>
                            {c.nombre_comercial ||
                              c.nombre_contacto ||
                              `Cliente #${c.id_cliente}`}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="col-12">
                      <label className="form-label small fw-semibold">
                        Origen / Disparador (Id campaña o frase)
                      </label>
                      <div className="border border-secondary border-opacity-25 rounded-3 p-3">
                        <div className="row g-2 align-items-center mb-2">
                          <div className="col-12 col-sm-4 col-md-3">
                            <select
                              className="form-select form-select-sm"
                              value={newOrigenTipo}
                              onChange={(e) => setNewOrigenTipo(e.target.value)}
                            >
                              <option value="campana_id">Id campaña</option>
                              <option value="frase">Frase</option>
                            </select>
                          </div>
                          <div className="col-8 col-sm-6 col-md-7">
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              value={newOrigenValor}
                              onChange={(e) => setNewOrigenValor(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  handleAddOrigenItem();
                                }
                              }}
                            />
                          </div>
                          <div className="col-4 col-sm-2">
                            <button
                              type="button"
                              className="btn btn-outline-primary btn-sm w-100"
                              onClick={handleAddOrigenItem}
                            >
                              <i className="bi bi-plus-lg me-1"></i>
                              Agregar
                            </button>
                          </div>
                        </div>

                        {form.origen_disparador.length === 0 ? (
                          <div className="text-secondary small">
                            Sin origen específico (se guardará como Default / General:{" "}
                            <code>[]</code>)
                          </div>
                        ) : (
                          <div className="d-flex flex-column gap-2">
                            <div className="d-flex flex-wrap gap-2">
                              {form.origen_disparador.map((item, idx) => (
                                <span
                                  key={idx}
                                  className={`badge d-inline-flex align-items-center gap-2 py-2 px-2 ${
                                    item.tipo === "campana_id"
                                      ? "bg-primary bg-opacity-25 text-primary"
                                      : "bg-info bg-opacity-25 text-info"
                                  }`}
                                >
                                  <span>
                                    {item.tipo === "campana_id"
                                      ? `Id campaña: ${item.valor}`
                                      : `Frase: ${item.valor}`}
                                  </span>
                                  <button
                                    type="button"
                                    className="btn-close btn-close-white"
                                    style={{ fontSize: "0.6rem" }}
                                    onClick={() => handleRemoveOrigenItem(idx)}
                                  />
                                </span>
                              ))}
                            </div>
                            <pre
                              className="mb-0 p-2 rounded bg-dark bg-opacity-50 text-secondary small"
                              style={{ fontSize: "0.75rem" }}
                            >
                              {JSON.stringify(form.origen_disparador)}
                            </pre>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="col-12">
                      <label className="form-label small fw-semibold">
                        Mensaje de bienvenida *
                      </label>
                      <textarea
                        className="form-control"
                        rows={3}
                        value={form.mensaje_bienvenida}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            mensaje_bienvenida: e.target.value,
                          }))
                        }
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="modal-footer border-secondary border-opacity-25">
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    onClick={() => setShowModal(false)}
                    disabled={saving}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    disabled={saving}
                  >
                    <i className="bi bi-check-lg me-1"></i>
                    {saving ? "Guardando..." : "Guardar workflow"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {stepsWorkflow && (
        <div
          className="modal d-block"
          tabIndex="-1"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.65)" }}
        >
          <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
            <div className="modal-content hot-card border-secondary border-opacity-25">
              <form onSubmit={handleSaveSteps}>
                <div className="modal-header border-secondary border-opacity-25">
                  <h5 className="modal-title fw-bold">
                    <i className="bi bi-diagram-3 text-info me-2"></i>
                    Steps — {stepsWorkflow.nombre}
                  </h5>
                  <button
                    type="button"
                    className="btn-close btn-close-white"
                    onClick={() => !savingSteps && setStepsWorkflow(null)}
                  />
                </div>

                <div className="modal-body d-flex flex-column gap-3">
                  <div className="d-flex align-items-center justify-content-between">
                    <span className="text-secondary small">
                      Secuencia de mensajes para este workflow
                    </span>
                    <button
                      type="button"
                      className="btn btn-outline-primary btn-sm"
                      onClick={handleAddStep}
                    >
                      <i className="bi bi-plus-lg me-1"></i>
                      Agregar paso
                    </button>
                  </div>

                  {stepsList.length === 0 ? (
                    <div className="text-center text-secondary py-4 small">
                      Sin pasos configurados.
                    </div>
                  ) : (
                    stepsList.map((paso, index) => (
                      <div
                        key={paso.localId}
                        className="border border-secondary border-opacity-25 rounded-3 p-3"
                      >
                        <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                          <span className="badge bg-primary bg-opacity-10 text-primary">
                            Paso #{index + 1}
                          </span>
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm"
                            title="Eliminar paso"
                            onClick={() => handleRemoveStep(paso.localId)}
                          >
                            <i className="bi bi-trash"></i>
                          </button>
                        </div>
                        <div className="row g-3">
                          <div className="col-12 col-md-4">
                            <label className="form-label small fw-semibold">
                              Título del paso *
                            </label>
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              value={paso.titulo}
                              onChange={(e) =>
                                handleStepChange(
                                  paso.localId,
                                  "titulo",
                                  e.target.value
                                )
                              }
                              required
                            />
                          </div>
                          <div className="col-12 col-md-4">
                            <label className="form-label small fw-semibold">
                              Condición / Evento
                            </label>
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              value={paso.condicion_evento}
                              onChange={(e) =>
                                handleStepChange(
                                  paso.localId,
                                  "condicion_evento",
                                  e.target.value
                                )
                              }
                            />
                          </div>
                          <div className="col-6 col-md-2">
                            <label className="form-label small fw-semibold">
                              Espera (min)
                            </label>
                            <input
                              type="number"
                              min={0}
                              className="form-control form-control-sm"
                              value={paso.delay_minutos}
                              onChange={(e) =>
                                handleStepChange(
                                  paso.localId,
                                  "delay_minutos",
                                  e.target.value
                                )
                              }
                            />
                          </div>
                          <div className="col-6 col-md-2">
                            <label className="form-label small fw-semibold">
                              Evento Meta CAPI
                            </label>
                            <select
                              className="form-select form-select-sm"
                              value={paso.evento_capi}
                              onChange={(e) =>
                                handleStepChange(
                                  paso.localId,
                                  "evento_capi",
                                  e.target.value
                                )
                              }
                            >
                              <option value="">Ninguno</option>
                              <option value="Lead">Lead (Calificado)</option>
                              <option value="Purchase">Purchase (Venta)</option>
                            </select>
                          </div>
                          <div className="col-12">
                            <label className="form-label small fw-semibold">
                              Mensaje / Acción *
                            </label>
                            <textarea
                              className="form-control form-control-sm"
                              rows={2}
                              value={paso.mensaje_accion}
                              onChange={(e) =>
                                handleStepChange(
                                  paso.localId,
                                  "mensaje_accion",
                                  e.target.value
                                )
                              }
                              required
                            />
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="modal-footer border-secondary border-opacity-25">
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    onClick={() => setStepsWorkflow(null)}
                    disabled={savingSteps}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    disabled={savingSteps}
                  >
                    <i className="bi bi-check-lg me-1"></i>
                    {savingSteps ? "Guardando..." : "Guardar steps"}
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
