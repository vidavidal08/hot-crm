import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../services/api";
import { appendFacebookMediaToFormData } from "../../services/socialMediaService";
import { fetchUsdToMxnRate } from "../../services/exchangeRate";
import PostMediaManager from "./components/PostMediaManager";
import { useClient } from "../../context/ClientContext";
import {
  CHANNEL_META,
  buildFullText,
  formatCostMxn,
  formatCostUsd,
  formatFechaEs,
  mapDbRowToPost,
  toDateInputValue,
  toDbTimeValue,
  toTimeInputValue,
} from "./publicacionesUtils";

export default function SocialPublicacionDetalle() {
  const { postId } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { clients, selectedClientId } = useClient();

  const statePost = location.state?.post || null;
  const paramClienteId = searchParams.get("clienteId") || location.state?.clienteId;
  const paramFecha = searchParams.get("fecha") || location.state?.fecha || "";

  const resolvedClientId = useMemo(() => {
    if (paramClienteId) return String(paramClienteId);
    if (selectedClientId && selectedClientId !== "all" && selectedClientId !== "todos") {
      return String(selectedClientId);
    }
    return clients[0]?.id_cliente ? String(clients[0].id_cliente) : "";
  }, [paramClienteId, selectedClientId, clients]);

  const activeClient = useMemo(
    () => clients.find((c) => String(c.id_cliente) === String(resolvedClientId)) || null,
    [clients, resolvedClientId]
  );

  const [post, setPost] = useState(statePost);
  const [draft, setDraft] = useState(statePost);
  const [loading, setLoading] = useState(!statePost);
  const [pageIdFacebook, setPageIdFacebook] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [isPreview, setIsPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [mxnRate, setMxnRate] = useState(null);

  useEffect(() => {
    let active = true;
    fetchUsdToMxnRate()
      .then((rate) => {
        if (active) setMxnRate(rate);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const todayStr = useMemo(() => toDateInputValue(new Date()), []);

  const backToListUrl = useMemo(() => {
    const qs = new URLSearchParams();
    if (resolvedClientId) qs.set("clienteId", resolvedClientId);
    if (paramFecha) qs.set("fecha", paramFecha);
    const queryStr = qs.toString();
    return `/crm/social-media/generar-contenido/publicaciones${queryStr ? `?${queryStr}` : ""}`;
  }, [resolvedClientId, paramFecha]);

  const loadData = useCallback(async () => {
    if (!resolvedClientId) {
      setLoading(false);
      return;
    }
    if (!statePost) setLoading(true);
    try {
      const requests = [api.get(`/clientes/${resolvedClientId}/redes-sociales`)];
      if (!statePost) {
        requests.push(api.get(`/publicaciones-calendario/${resolvedClientId}`));
      }

      const [redesRes, calRes] = await Promise.allSettled(requests);

      if (redesRes.status === "fulfilled") {
        setPageIdFacebook(redesRes.value.data?.page_id_facebook?.trim() || "");
      }

      if (calRes && calRes.status === "fulfilled") {
        const rows = Array.isArray(calRes.value.data) ? calRes.value.data : [];
        const matched = rows.find(
          (r) => String(r.id_publicacion) === String(postId) || `db-${r.id_publicacion}` === String(postId)
        );
        if (matched) {
          const mapped = mapDbRowToPost(matched);
          setPost(mapped);
          setDraft(mapped);
        } else {
          setPost(null);
          setDraft(null);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [resolvedClientId, postId, statePost]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activePost = isEditing ? draft : post;

  const handleStartEdit = () => {
    setDraft(post);
    setIsPreview(false);
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setDraft(post);
    setIsEditing(false);
  };

  const handleTogglePreview = () => {
    setIsPreview((prev) => !prev);
  };

  const updateDraftField = (field, value) => {
    setDraft((prev) => (prev ? { ...prev, [field]: value } : prev));
  };

  const handleSaveChanges = async () => {
    if (!draft?.id_publicacion || !resolvedClientId) return;
    setSaving(true);
    try {
      const { data } = await api.put(
        `/publicaciones-calendario/${resolvedClientId}/${draft.id_publicacion}`,
        {
          fecha_programada: draft.fecha,
          hora_programada: toDbTimeValue(draft.hora),
          clasificacion: draft.objetivo,
          buyer_persona_nombre: draft.buyer_persona,
          titulo: draft.hook?.slice(0, 120) || draft.titulo || "",
          hook: draft.hook,
          copy: draft.copy,
          cta: draft.cta,
          hashtags: draft.hashtags,
          idea_visual: draft.idea_visual,
          formato: draft.formato || "texto",
          cantidad_imagenes: Number(draft.cantidad_imagenes || 0),
          origen_media: draft.origen_media || null,
          media_url: draft.media_url || null,
          media_urls: Array.isArray(draft.media_urls) ? draft.media_urls : [],
        }
      );
      const updated = { ...mapDbRowToPost(data), localFiles: draft.localFiles || [] };
      setPost(updated);
      setDraft(updated);
      setIsEditing(false);
      toast.success("Cambios guardados en el calendario.");
    } catch (err) {
      toast.error(err.response?.data?.message || "No se pudieron guardar los cambios.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!post || !resolvedClientId) return;
    try {
      if (post.id_publicacion) {
        await api.delete(
          `/publicaciones-calendario/${resolvedClientId}/${post.id_publicacion}`
        );
      }
      toast.success("Publicación eliminada del calendario.");
      navigate(backToListUrl);
    } catch (err) {
      toast.error(err.response?.data?.message || "No se pudo eliminar la publicación.");
    }
  };

  const handleCopy = async () => {
    if (!activePost) return;
    try {
      await navigator.clipboard.writeText(buildFullText(activePost));
      toast.success("Texto copiado al portapapeles.");
    } catch {
      toast.error("No se pudo copiar el texto.");
    }
  };

  const handlePublishFacebook = async (publishNow) => {
    const target = activePost;
    if (!target) return;
    const fullMessage = buildFullText(target);
    if (!fullMessage.trim()) {
      toast.error("El post está vacío.");
      return;
    }
    if (!publishNow && !target.fecha) {
      toast.error("Asigna una fecha válida para programar.");
      return;
    }

    setPublishing(true);
    try {
      const formData = new FormData();
      if (pageIdFacebook) formData.append("pageId", pageIdFacebook);
      formData.append("message", fullMessage);
      appendFacebookMediaToFormData(formData, target);
      formData.append("published", String(publishNow));

      if (!publishNow && target.fecha) {
        const horaUso = toTimeInputValue(target.hora);
        const scheduledDate = new Date(`${target.fecha}T${horaUso}:00`);
        if (scheduledDate.getTime() <= Date.now() + 10 * 60 * 1000) {
          toast.error(
            "Para programar en Facebook, la fecha/hora debe ser al menos 15 min en el futuro."
          );
          setPublishing(false);
          return;
        }
        formData.append("scheduledPublishTime", scheduledDate.toISOString());
      }

      const { data } = await api.post("/meta/facebook/page/publish", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const nextEstado = publishNow ? "publicado" : "programado";
      if (target.id_publicacion && resolvedClientId) {
        await api.put(
          `/publicaciones-calendario/${resolvedClientId}/${target.id_publicacion}`,
          {
            fecha_programada: target.fecha,
            hora_programada: toDbTimeValue(target.hora),
            hook: target.hook,
            copy: target.copy,
            cta: target.cta,
            hashtags: target.hashtags,
            idea_visual: target.idea_visual,
            formato: target.formato || "texto",
            cantidad_imagenes: Number(target.cantidad_imagenes || 0),
            origen_media: target.origen_media || null,
            media_url: target.media_url || null,
            media_urls: Array.isArray(target.media_urls) ? target.media_urls : [],
            estado: nextEstado,
            external_post_id: data?.id ? String(data.id) : null,
          }
        );
      }

      const updatedPost = {
        ...target,
        estado: nextEstado,
        external_post_id: data?.id || target.external_post_id,
      };
      setPost(updatedPost);
      setDraft(updatedPost);
      setIsEditing(false);

      toast.success(
        publishNow
          ? `Publicado en Facebook${data?.id ? ` (ID: ${data.id})` : ""}.`
          : "Publicación programada en Facebook."
      );
    } catch (err) {
      const errMsg = err.response?.data?.message || "No se pudo publicar en Facebook.";
      toast.error(Array.isArray(errMsg) ? errMsg.join(", ") : errMsg);
    } finally {
      setPublishing(false);
    }
  };

  if (loading) {
    return (
      <div className="container-fluid px-3 px-lg-4 py-4">
        <div className="hot-card p-5 text-center text-secondary">
          <div className="spinner-border text-warning mb-3" role="status"></div>
          <div className="small">Cargando detalle de la publicación...</div>
        </div>
      </div>
    );
  }

  if (!activePost) {
    return (
      <div className="container-fluid px-3 px-lg-4 py-4">
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm mb-3"
          onClick={() => navigate(backToListUrl)}
        >
          <i className="bi bi-arrow-left me-1"></i>
          Volver a la tabla
        </button>
        <div className="hot-card p-5 text-center text-secondary">
          <i className="bi bi-file-earmark-x fs-1 d-block mb-2 opacity-50"></i>
          <div className="fw-semibold mb-1">Publicación no encontrada</div>
          <div className="small">Es posible que haya sido eliminada o pertenezca a otro cliente.</div>
        </div>
      </div>
    );
  }

  const ch = CHANNEL_META[activePost.canal] || CHANNEL_META.facebook;
  const clientDisplayName =
    activeClient?.nombre_comercial || activeClient?.nombre_contacto || "Tu Página de Facebook";

  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm"
          onClick={() => navigate(backToListUrl)}
        >
          <i className="bi bi-arrow-left me-1"></i>
          Volver a la tabla
        </button>

        <div className="d-flex flex-wrap align-items-center gap-2">
          {/* Ojito: Vista previa FB */}
          <button
            type="button"
            className={`btn btn-sm ${isPreview ? "btn-warning text-dark fw-semibold" : "btn-outline-secondary"}`}
            onClick={handleTogglePreview}
            title="Ver preview de cómo se ve en Facebook"
          >
            <i className="bi bi-eye me-1"></i>
            {isPreview ? "Cerrar preview FB" : "Preview FB"}
          </button>

          {/* Botón Editar */}
          {!isEditing ? (
            <button
              type="button"
              className="btn btn-sm btn-warning text-dark fw-semibold"
              onClick={handleStartEdit}
            >
              <i className="bi bi-pencil-square me-1"></i>
              Editar
            </button>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                onClick={handleCancelEdit}
                disabled={saving}
              >
                Cancelar
              </button>
              {activePost.id_publicacion && (
                <button
                  type="button"
                  className="btn btn-sm btn-warning text-dark fw-semibold"
                  onClick={handleSaveChanges}
                  disabled={saving}
                >
                  <i className="bi bi-save me-1"></i>
                  {saving ? "Guardando..." : "Guardar cambios"}
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Encabezado de metadatos */}
      <div className="hot-card p-3 p-md-4 mb-4">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex flex-wrap align-items-center gap-2">
            <span className={`badge ${ch.badgeClass}`}>
              <i className={`bi ${ch.icon} me-1`}></i>
              {ch.label}
            </span>
            {activePost.buyer_persona && (
              <span className="badge bg-primary text-white">{activePost.buyer_persona}</span>
            )}
            {activePost.objetivo && (
              <span className="badge bg-secondary text-white">{activePost.objetivo}</span>
            )}
            {activePost.estado !== "borrador" ? (
              <span className="badge bg-success">
                {activePost.estado === "publicado" ? "Publicado" : "Programado"}
              </span>
            ) : (
              <span className="badge bg-dark border border-secondary text-secondary">Borrador</span>
            )}
            {typeof activePost.costo_usd === "number" && (
              <span className="badge bg-dark border border-warning text-warning font-monospace">
                {formatCostUsd(activePost.costo_usd)}
                {mxnRate ? ` · ${formatCostMxn(activePost.costo_usd, mxnRate)}` : ""}
              </span>
            )}
          </div>

          <div className="text-secondary small">
            <i className="bi bi-calendar3 me-1 text-warning"></i>
            {activePost.fecha ? formatFechaEs(activePost.fecha) : "Sin fecha"} ·{" "}
            {activePost.hora || "10:00"} hrs
          </div>
        </div>
      </div>

      {/* Contenido principal: Preview FB / Edición / Detalle */}
      <div className="hot-card p-4">
        {isPreview ? (
          <div>
            <div className="d-flex align-items-center justify-content-between mb-3">
              <h6 className="fw-bold mb-0 text-warning">
                <i className="bi bi-facebook me-2"></i>
                Vista previa en Facebook
              </h6>
              <span className="small text-secondary">
                Así se verá tu publicación en el feed
              </span>
            </div>

            <div
              className="rounded-3 border border-secondary-subtle p-3 p-md-4 bg-body mx-auto"
              style={{ maxWidth: 620 }}
            >
              <div className="d-flex align-items-center gap-2 mb-3">
                <div
                  className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-bold flex-shrink-0"
                  style={{ width: 42, height: 42, fontSize: "1rem" }}
                >
                  {clientDisplayName.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="fw-bold lh-sm">{clientDisplayName}</div>
                  <div className="text-secondary" style={{ fontSize: "0.75rem" }}>
                    {activePost.fecha ? formatFechaEs(activePost.fecha) : "Sin fecha"} ·{" "}
                    {activePost.hora || "10:00"} hrs · <i className="bi bi-globe-americas"></i>
                  </div>
                </div>
              </div>

              <div
                className="mb-3"
                style={{ whiteSpace: "pre-wrap", fontSize: "0.95rem", lineHeight: 1.55 }}
              >
                {buildFullText(activePost) || "Sin contenido todavía."}
              </div>

              <PostMediaManager
                post={activePost}
                readOnlyPreview
                onChange={(patch) => setDraft((prev) => ({ ...(prev || {}), ...patch }))}
              />

              {activePost.idea_visual && (
                <div className="rounded border border-secondary-subtle p-2 bg-body-tertiary small text-secondary">
                  <i className="bi bi-image me-1 text-warning"></i>
                  <strong>Sugerencia visual:</strong> {activePost.idea_visual}
                </div>
              )}

              <div className="d-flex justify-content-between text-secondary small border-top border-secondary-subtle pt-2 mt-3">
                <span>
                  <i className="bi bi-hand-thumbs-up me-1"></i>Me gusta
                </span>
                <span>
                  <i className="bi bi-chat me-1"></i>Comentar
                </span>
                <span>
                  <i className="bi bi-share me-1"></i>Compartir
                </span>
              </div>
            </div>
          </div>
        ) : isEditing ? (
          <div className="d-flex flex-column gap-3">
            <div className="row g-3">
              <div className="col-12 col-sm-6 col-md-3">
                <label className="form-label small text-secondary mb-1">Fecha programada</label>
                <input
                  type="date"
                  min={todayStr}
                  className="form-control form-control-sm"
                  value={activePost.fecha}
                  onChange={(e) => updateDraftField("fecha", e.target.value)}
                />
              </div>
              <div className="col-12 col-sm-6 col-md-3">
                <label className="form-label small text-secondary mb-1">Hora</label>
                <input
                  type="time"
                  className="form-control form-control-sm"
                  value={activePost.hora || "10:00"}
                  onChange={(e) => updateDraftField("hora", e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="form-label small text-secondary mb-1">Hook (gancho inicial)</label>
              <input
                type="text"
                className="form-control form-control-sm fw-semibold"
                value={activePost.hook}
                onChange={(e) => updateDraftField("hook", e.target.value)}
              />
            </div>

            <div>
              <label className="form-label small text-secondary mb-1">Copy del post</label>
              <textarea
                className="form-control form-control-sm"
                rows={8}
                value={activePost.copy}
                onChange={(e) => updateDraftField("copy", e.target.value)}
              />
            </div>

            <div className="row g-3">
              <div className="col-12 col-md-6">
                <label className="form-label small text-secondary mb-1">CTA</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  value={activePost.cta}
                  onChange={(e) => updateDraftField("cta", e.target.value)}
                />
              </div>
              <div className="col-12 col-md-6">
                <label className="form-label small text-secondary mb-1">Hashtags</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  value={activePost.hashtags}
                  onChange={(e) => updateDraftField("hashtags", e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="form-label small text-secondary mb-1">Idea visual</label>
              <input
                type="text"
                className="form-control form-control-sm"
                value={activePost.idea_visual}
                onChange={(e) => updateDraftField("idea_visual", e.target.value)}
              />
            </div>

            <PostMediaManager
              post={activePost}
              onChange={(patch) => setDraft((prev) => ({ ...(prev || {}), ...patch }))}
            />
          </div>
        ) : (
          <div className="d-flex flex-column gap-3">
            <div>
              <div className="text-secondary small mb-1">Hook (gancho inicial)</div>
              <div className="fs-6 fw-semibold">{activePost.hook || "—"}</div>
            </div>

            <div>
              <div className="text-secondary small mb-1">Copy del post</div>
              <div
                className="p-3 rounded border border-secondary-subtle bg-body-tertiary"
                style={{ whiteSpace: "pre-wrap", lineHeight: 1.55 }}
              >
                {activePost.copy || "—"}
              </div>
            </div>

            <div className="row g-3">
              <div className="col-12 col-md-6">
                <div className="text-secondary small mb-1">CTA</div>
                <div className="p-2 rounded border border-secondary-subtle bg-body-tertiary small">
                  {activePost.cta || "—"}
                </div>
              </div>
              <div className="col-12 col-md-6">
                <div className="text-secondary small mb-1">Hashtags</div>
                <div className="p-2 rounded border border-secondary-subtle bg-body-tertiary small text-info">
                  {activePost.hashtags || "—"}
                </div>
              </div>
            </div>

            {activePost.idea_visual && (
              <div>
                <div className="text-secondary small mb-1">Idea visual</div>
                <div className="p-2 rounded border border-secondary-subtle bg-body-tertiary small">
                  <i className="bi bi-image me-1 text-warning"></i>
                  {activePost.idea_visual}
                </div>
              </div>
            )}

            <PostMediaManager
              post={activePost}
              readOnlyPreview
              onChange={() => {}}
            />
          </div>
        )}

        {/* Barra de acciones */}
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 border-top border-secondary-subtle pt-3 mt-4">
          <button
            type="button"
            className="btn btn-sm btn-danger"
            onClick={handleDelete}
          >
            <i className="bi bi-trash me-1"></i>
            Eliminar
          </button>

          <div className="d-flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              onClick={handleCopy}
            >
              <i className="bi bi-clipboard me-1"></i>
              Copiar
            </button>
            <button
              type="button"
              className="btn btn-sm btn-info"
              disabled={publishing}
              onClick={() => handlePublishFacebook(false)}
              title={`Programar en Facebook para ${activePost.fecha || "la fecha"} a las ${activePost.hora || "10:00"}`}
            >
              <i className="bi bi-calendar-event me-1"></i>
              Programar en FB
            </button>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              disabled={publishing}
              onClick={() => handlePublishFacebook(true)}
            >
              {publishing ? (
                <span className="spinner-border spinner-border-sm me-1" role="status"></span>
              ) : (
                <i className="bi bi-facebook me-1"></i>
              )}
              Publicar ahora en FB
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
