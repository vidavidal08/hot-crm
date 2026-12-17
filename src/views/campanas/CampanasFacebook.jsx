import { useCallback, useEffect, useMemo, useState } from "react";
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
  const [modalTab, setModalTab] = useState("config");
  const [saving, setSaving] = useState(false);

  const [titulo, setTitulo] = useState("");
  const [idCliente, setIdCliente] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [crearEnMeta, setCrearEnMeta] = useState(true);
  const [objective, setObjective] = useState("OUTCOME_LEADS");
  const [metaStatus, setMetaStatus] = useState("PAUSED");
  const [adAccountId, setAdAccountId] = useState("");
  const [specialAdCategory, setSpecialAdCategory] = useState("NONE");
  const [metaCampaignId, setMetaCampaignId] = useState("");

  const specialAdCategoriesList = useMemo(
    () => (specialAdCategory && specialAdCategory !== "NONE" ? [specialAdCategory] : []),
    [specialAdCategory]
  );

  const backendPayload = useMemo(() => {
    const payload = {
      titulo_campana: titulo.trim(),
      id_cliente: idCliente ? Number(idCliente) : null,
      descripcion: descripcion.trim() || undefined,
      crear_en_meta: crearEnMeta,
    };
    if (crearEnMeta) {
      payload.objective = objective;
      payload.status = metaStatus;
      payload.special_ad_categories = specialAdCategoriesList;
      if (adAccountId.trim()) {
        payload.ad_account_id = adAccountId.trim();
      }
    } else if (metaCampaignId.trim()) {
      payload.meta_campaign_id = metaCampaignId.trim();
    }
    return payload;
  }, [
    titulo,
    idCliente,
    descripcion,
    crearEnMeta,
    objective,
    metaStatus,
    specialAdCategoriesList,
    adAccountId,
    metaCampaignId,
  ]);

  const metaApiPayload = useMemo(
    () => ({
      name: titulo.trim() || "(sin título)",
      objective,
      status: metaStatus,
      special_ad_categories: specialAdCategoriesList,
      is_adset_budget_sharing_enabled: false,
    }),
    [titulo, objective, metaStatus, specialAdCategoriesList]
  );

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
    setModalTab("config");
    setTitulo("");
    setIdCliente(
      selectedClientId && selectedClientId !== "all" ? String(selectedClientId) : ""
    );
    setDescripcion("");
    setCrearEnMeta(true);
    setObjective("OUTCOME_LEADS");
    setMetaStatus("PAUSED");
    setAdAccountId("");
    setSpecialAdCategory("NONE");
    setMetaCampaignId("");
    setShowModal(true);
  };

  const handleCopyJson = async (obj, label) => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(obj, null, 2));
      toast.success(`${label} copiado al portapapeles.`);
    } catch {
      toast.error("No se pudo copiar al portapapeles.");
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!titulo.trim()) {
      setModalTab("config");
      toast.error("Ingresa el título de la campaña.");
      return;
    }
    if (!idCliente) {
      setModalTab("config");
      toast.error("Selecciona un cliente.");
      return;
    }

    setSaving(true);
    try {
      const { data } = await api.post("/campanas-facebook", backendPayload);
      setCampaigns((prev) => [data, ...prev]);
      setShowModal(false);
      toast.success(
        data?.meta_campaign_id
          ? `Campaña creada (Meta ID: ${data.meta_campaign_id}).`
          : "Campaña creada correctamente."
      );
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
                      <td className="fw-semibold">
                        <div>{c.titulo_campana}</div>
                        {c.meta_campaign_id && (
                          <span className="badge bg-primary bg-opacity-25 text-info border border-info border-opacity-25 mt-1">
                            Meta ID: {c.meta_campaign_id}
                          </span>
                        )}
                      </td>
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
          <div className="modal-dialog modal-lg modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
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
                <div className="modal-body">
                  <ul className="nav nav-tabs mb-3">
                    <li className="nav-item">
                      <button
                        type="button"
                        className={`nav-link ${modalTab === "config" ? "active fw-semibold" : ""}`}
                        onClick={() => setModalTab("config")}
                      >
                        <i className="bi bi-sliders me-1"></i>
                        Configuración
                      </button>
                    </li>
                    <li className="nav-item">
                      <button
                        type="button"
                        className={`nav-link ${modalTab === "payload" ? "active fw-semibold" : ""}`}
                        onClick={() => setModalTab("payload")}
                      >
                        <i className="bi bi-braces me-1"></i>
                        Payload
                      </button>
                    </li>
                  </ul>

                  {modalTab === "config" ? (
                    <div className="d-flex flex-column gap-3">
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
                          rows={3}
                          placeholder="Describe el objetivo, oferta o notas de esta campaña..."
                          value={descripcion}
                          onChange={(e) => setDescripcion(e.target.value)}
                        />
                      </div>

                      <div className="border rounded p-3 bg-dark bg-opacity-25">
                        <div className="form-check form-switch mb-2">
                          <input
                            className="form-check-input"
                            type="checkbox"
                            id="switchCrearEnMeta"
                            checked={crearEnMeta}
                            onChange={(e) => setCrearEnMeta(e.target.checked)}
                          />
                          <label className="form-check-label fw-semibold small" htmlFor="switchCrearEnMeta">
                            Crear también en Meta Ads (Facebook Marketing API)
                          </label>
                        </div>

                        {crearEnMeta ? (
                          <div className="row g-2 mt-1">
                            <div className="col-md-6">
                              <label className="form-label small fw-semibold">Objetivo (Meta Ads)</label>
                              <select
                                className="form-select form-select-sm"
                                value={objective}
                                onChange={(e) => setObjective(e.target.value)}
                              >
                                <option value="OUTCOME_LEADS">OUTCOME_LEADS (Clientes potenciales)</option>
                                <option value="OUTCOME_ENGAGEMENT">OUTCOME_ENGAGEMENT (Mensajes / Interacción)</option>
                                <option value="OUTCOME_SALES">OUTCOME_SALES (Ventas)</option>
                                <option value="OUTCOME_TRAFFIC">OUTCOME_TRAFFIC (Tráfico)</option>
                                <option value="OUTCOME_AWARENESS">OUTCOME_AWARENESS (Reconocimiento)</option>
                                <option value="OUTCOME_APP_PROMOTION">OUTCOME_APP_PROMOTION (Apps)</option>
                              </select>
                            </div>

                            <div className="col-md-6">
                              <label className="form-label small fw-semibold">Estado inicial</label>
                              <select
                                className="form-select form-select-sm"
                                value={metaStatus}
                                onChange={(e) => setMetaStatus(e.target.value)}
                              >
                                <option value="PAUSED">PAUSED (Pausada - Recomendado)</option>
                                <option value="ACTIVE">ACTIVE (Activa)</option>
                              </select>
                            </div>

                            <div className="col-md-6">
                              <label className="form-label small fw-semibold">
                                Ad Account ID <span className="text-secondary fw-normal">(opcional)</span>
                              </label>
                              <input
                                type="text"
                                className="form-control form-control-sm"
                                placeholder="act_1234567890 (usa .env si está vacío)"
                                value={adAccountId}
                                onChange={(e) => setAdAccountId(e.target.value)}
                              />
                            </div>

                            <div className="col-md-6">
                              <label className="form-label small fw-semibold">Categoría especial</label>
                              <select
                                className="form-select form-select-sm"
                                value={specialAdCategory}
                                onChange={(e) => setSpecialAdCategory(e.target.value)}
                              >
                                <option value="NONE">Ninguna ([])</option>
                                <option value="CREDIT">CREDIT (Crédito)</option>
                                <option value="EMPLOYMENT">EMPLOYMENT (Empleo)</option>
                                <option value="HOUSING">HOUSING (Vivienda)</option>
                                <option value="ISSUES_ELECTIONS_POLITICS">ISSUES_ELECTIONS_POLITICS</option>
                              </select>
                            </div>
                          </div>
                        ) : (
                          <div className="mt-2">
                            <label className="form-label small fw-semibold">
                              Meta Campaign ID <span className="text-secondary fw-normal">(opcional si ya existe en Meta)</span>
                            </label>
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              placeholder="Ej. 120210000000000"
                              value={metaCampaignId}
                              onChange={(e) => setMetaCampaignId(e.target.value)}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="d-flex flex-column gap-3">
                      <div>
                        <div className="d-flex align-items-center justify-content-between mb-1">
                          <span className="small fw-semibold text-info">
                            1. Payload al Backend (<code>POST /api/campanas-facebook</code>)
                          </span>
                          <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm py-0 px-2"
                            onClick={() => handleCopyJson(backendPayload, "Payload Backend")}
                          >
                            <i className="bi bi-clipboard me-1"></i>Copiar
                          </button>
                        </div>
                        <pre
                          className="p-3 rounded border bg-dark text-light small mb-0"
                          style={{ maxHeight: 210, overflow: "auto" }}
                        >
                          {JSON.stringify(backendPayload, null, 2)}
                        </pre>
                      </div>

                      <div>
                        <div className="d-flex align-items-center justify-content-between mb-1">
                          <span className="small fw-semibold text-primary">
                            2. Payload a Meta Ads (
                            <code>
                              POST /{adAccountId.trim() || "act_{META_AD_ACCOUNT_ID}"}/campaigns
                            </code>
                            )
                          </span>
                          <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm py-0 px-2"
                            disabled={!crearEnMeta}
                            onClick={() => handleCopyJson(metaApiPayload, "Payload Meta Ads")}
                          >
                            <i className="bi bi-clipboard me-1"></i>Copiar
                          </button>
                        </div>
                        {crearEnMeta ? (
                          <pre
                            className="p-3 rounded border bg-dark text-light small mb-0"
                            style={{ maxHeight: 180, overflow: "auto" }}
                          >
                            {JSON.stringify(metaApiPayload, null, 2)}
                          </pre>
                        ) : (
                          <div className="alert alert-secondary py-2 small mb-0">
                            Desactivado: solo se guardará la campaña localmente en PostgreSQL.
                          </div>
                        )}
                      </div>
                    </div>
                  )}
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
