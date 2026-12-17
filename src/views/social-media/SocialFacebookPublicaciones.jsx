import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../services/api";
import { useClient } from "../../context/ClientContext";

export default function SocialFacebookPublicaciones() {
  const { clienteId } = useParams();
  const navigate = useNavigate();
  const { clients } = useClient();

  const clientFromContext = useMemo(
    () => clients.find((c) => String(c.id_cliente) === String(clienteId)) || null,
    [clients, clienteId]
  );

  const [clientInfo, setClientInfo] = useState(clientFromContext);
  const [redes, setRedes] = useState(null);
  const [loadingInfo, setLoadingInfo] = useState(true);

  const [message, setMessage] = useState("");
  const [link, setLink] = useState("");
  const [mediaMode, setMediaMode] = useState("none"); // 'none' | 'file' | 'url'
  const [mediaUrl, setMediaUrl] = useState("");
  const [mediaUrlType, setMediaUrlType] = useState("image"); // 'image' | 'video'
  const [videoTitle, setVideoTitle] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState("");
  const [publishNow, setPublishNow] = useState(true);
  const [scheduledAt, setScheduledAt] = useState("");
  const [publishing, setPublishing] = useState(false);

  const [feedPosts, setFeedPosts] = useState([]);
  const [loadingFeed, setLoadingFeed] = useState(false);

  useEffect(() => {
    let active = true;
    const loadClientDetails = async () => {
      setLoadingInfo(true);
      try {
        const [cliRes, redesRes] = await Promise.allSettled([
          api.get(`/clientes/${clienteId}`),
          api.get(`/clientes/${clienteId}/redes-sociales`),
        ]);
        if (!active) return;
        if (cliRes.status === "fulfilled" && cliRes.value.data) {
          setClientInfo(cliRes.value.data);
        }
        if (redesRes.status === "fulfilled" && redesRes.value.data) {
          setRedes(redesRes.value.data);
        }
      } finally {
        if (active) setLoadingInfo(false);
      }
    };
    loadClientDetails();
    return () => {
      active = false;
    };
  }, [clienteId]);

  const pageId = redes?.page_id_facebook?.trim() || "";

  const fetchFeed = useCallback(async () => {
    setLoadingFeed(true);
    try {
      const params = { limit: 10 };
      if (pageId) params.pageId = pageId;
      const { data } = await api.get("/meta/facebook/page/feed", { params });
      setFeedPosts(Array.isArray(data?.data) ? data.data : []);
    } catch {
      setFeedPosts([]);
    } finally {
      setLoadingFeed(false);
    }
  }, [pageId]);

  useEffect(() => {
    if (!loadingInfo) {
      fetchFeed();
    }
  }, [loadingInfo, fetchFeed]);

  useEffect(() => {
    return () => {
      if (filePreview) URL.revokeObjectURL(filePreview);
    };
  }, [filePreview]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (filePreview) URL.revokeObjectURL(filePreview);
    setSelectedFile(file);
    if (file) {
      setFilePreview(URL.createObjectURL(file));
    } else {
      setFilePreview("");
    }
  };

  const handlePublish = async (e) => {
    e.preventDefault();
    if (mediaMode === "none" && !message.trim() && !link.trim()) {
      toast.error("Escribe un texto o agrega un enlace para publicar.");
      return;
    }
    if (mediaMode === "file" && !selectedFile) {
      toast.error("Selecciona una imagen o un video.");
      return;
    }
    if (mediaMode === "url" && !mediaUrl.trim()) {
      toast.error("Ingresa la URL de la imagen o video.");
      return;
    }
    if (!publishNow && !scheduledAt) {
      toast.error("Selecciona la fecha y hora para programar la publicación.");
      return;
    }

    setPublishing(true);
    try {
      const formData = new FormData();
      if (pageId) formData.append("pageId", pageId);
      if (message.trim()) formData.append("message", message.trim());
      formData.append("published", String(publishNow));
      if (!publishNow && scheduledAt) {
        formData.append("scheduledPublishTime", new Date(scheduledAt).toISOString());
      }

      if (mediaMode === "none") {
        formData.append("mediaType", "none");
        if (link.trim()) formData.append("link", link.trim());
      } else if (mediaMode === "file" && selectedFile) {
        formData.append("file", selectedFile);
        if (selectedFile.type.startsWith("video/") && videoTitle.trim()) {
          formData.append("title", videoTitle.trim());
        }
      } else if (mediaMode === "url") {
        formData.append("mediaType", mediaUrlType);
        formData.append("mediaUrl", mediaUrl.trim());
        if (mediaUrlType === "video" && videoTitle.trim()) {
          formData.append("title", videoTitle.trim());
        }
      }

      const { data } = await api.post("/meta/facebook/page/publish", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      toast.success(
        publishNow
          ? `Publicado en Facebook${data?.id ? ` (ID: ${data.id})` : ""}.`
          : "Publicación programada en Facebook."
      );
      setMessage("");
      setLink("");
      setMediaUrl("");
      setVideoTitle("");
      setSelectedFile(null);
      if (filePreview) URL.revokeObjectURL(filePreview);
      setFilePreview("");
      fetchFeed();
    } catch (err) {
      const errMsg = err.response?.data?.message || "No se pudo publicar en Facebook.";
      toast.error(Array.isArray(errMsg) ? errMsg.join(", ") : errMsg);
    } finally {
      setPublishing(false);
    }
  };

  const displayName =
    clientInfo?.nombre_comercial ||
    clientInfo?.nombre_contacto ||
    `Cliente #${clienteId}`;

  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm"
          onClick={() => navigate("/crm/social-media/facebook")}
        >
          <i className="bi bi-arrow-left me-1"></i>
          Volver a Social Media — Facebook
        </button>

        <button
          type="button"
          className="btn btn-outline-warning btn-sm"
          onClick={() => navigate(`/crm/clientes/${clienteId}/detalle`)}
        >
          <i className="bi bi-person-vcard me-1"></i>
          Ver detalle del cliente
        </button>
      </div>

      <div className="hot-card p-3 p-md-4 mb-4">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div>
            <h4 className="fw-bold mb-1 d-flex align-items-center gap-2">
              <i className="bi bi-facebook text-primary"></i>
              <span>Publicaciones — {displayName}</span>
            </h4>
            <p className="text-secondary small mb-0">
              Realiza publicaciones de texto, imagen o video directamente en la página de Facebook.
              {pageId ? (
                <>
                  {" "}
                  · Page ID: <code className="text-info">{pageId}</code>
                </>
              ) : (
                <> · Usando <code>FACEBOOK_PAGE_ID</code> por defecto del backend</>
              )}
            </p>
          </div>

          {redes?.facebook_url && (
            <a
              href={redes.facebook_url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline-primary btn-sm"
            >
              <i className="bi bi-box-arrow-up-right me-1"></i>
              Abrir página en Facebook
            </a>
          )}
        </div>
      </div>

      <div className="row g-4">
        {/* Formulario: Realizar una publicación */}
        <div className="col-12 col-lg-7">
          <div className="hot-card p-4">
            <h5 className="fw-bold mb-3">
              <i className="bi bi-pencil-square text-warning me-2"></i>
              Realizar una publicación
            </h5>

            <form onSubmit={handlePublish} className="d-flex flex-column gap-3">
              <div>
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <label className="form-label small fw-semibold mb-0">
                    Texto de la publicación
                  </label>
                  <span className="text-secondary" style={{ fontSize: "0.75rem" }}>
                    {message.length} caracteres
                  </span>
                </div>
                <textarea
                  className="form-control"
                  rows={5}
                  placeholder="¿Qué quieres compartir hoy en Facebook?"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </div>

              <div>
                <label className="form-label small fw-semibold">
                  Multimedia (Imagen o Video)
                </label>
                <div className="btn-group btn-group-sm w-100 mb-2" role="group">
                  <button
                    type="button"
                    className={`btn ${
                      mediaMode === "none" ? "btn-warning text-dark fw-semibold" : "btn-outline-secondary"
                    }`}
                    onClick={() => setMediaMode("none")}
                  >
                    <i className="bi bi-card-text me-1"></i>Solo texto / enlace
                  </button>
                  <button
                    type="button"
                    className={`btn ${
                      mediaMode === "file" ? "btn-warning text-dark fw-semibold" : "btn-outline-secondary"
                    }`}
                    onClick={() => setMediaMode("file")}
                  >
                    <i className="bi bi-upload me-1"></i>Subir imagen o video
                  </button>
                  <button
                    type="button"
                    className={`btn ${
                      mediaMode === "url" ? "btn-warning text-dark fw-semibold" : "btn-outline-secondary"
                    }`}
                    onClick={() => setMediaMode("url")}
                  >
                    <i className="bi bi-link-45deg me-1"></i>Desde URL
                  </button>
                </div>

                {mediaMode === "none" && (
                  <div>
                    <label className="form-label small text-secondary">
                      Enlace adjunto (opcional)
                    </label>
                    <input
                      type="url"
                      className="form-control form-control-sm"
                      placeholder="https://hot-marketing-digital.com"
                      value={link}
                      onChange={(e) => setLink(e.target.value)}
                    />
                  </div>
                )}

                {mediaMode === "file" && (
                  <div className="border rounded p-3 bg-dark bg-opacity-25">
                    <input
                      type="file"
                      className="form-control form-control-sm mb-2"
                      accept="image/*,video/*"
                      onChange={handleFileChange}
                    />
                    {selectedFile && (
                      <div className="mt-2">
                        <div className="small text-secondary mb-2">
                          Archivo: <strong>{selectedFile.name}</strong> (
                          {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB)
                        </div>
                        {selectedFile.type.startsWith("video/") ? (
                          <>
                            <video
                              src={filePreview}
                              controls
                              className="w-100 rounded mb-2"
                              style={{ maxHeight: 260 }}
                            />
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              placeholder="Título del video (opcional)"
                              value={videoTitle}
                              onChange={(e) => setVideoTitle(e.target.value)}
                            />
                          </>
                        ) : (
                          <img
                            src={filePreview}
                            alt="Vista previa"
                            className="img-fluid rounded border border-secondary-subtle"
                            style={{ maxHeight: 260, objectFit: "contain" }}
                          />
                        )}
                      </div>
                    )}
                  </div>
                )}

                {mediaMode === "url" && (
                  <div className="border rounded p-3 bg-dark bg-opacity-25 d-flex flex-column gap-2">
                    <div className="row g-2">
                      <div className="col-4">
                        <select
                          className="form-select form-select-sm"
                          value={mediaUrlType}
                          onChange={(e) => setMediaUrlType(e.target.value)}
                        >
                          <option value="image">Imagen</option>
                          <option value="video">Video</option>
                        </select>
                      </div>
                      <div className="col-8">
                        <input
                          type="url"
                          className="form-control form-control-sm"
                          placeholder="https://.../archivo.jpg o .mp4"
                          value={mediaUrl}
                          onChange={(e) => setMediaUrl(e.target.value)}
                        />
                      </div>
                    </div>
                    {mediaUrlType === "video" && (
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="Título del video (opcional)"
                        value={videoTitle}
                        onChange={(e) => setVideoTitle(e.target.value)}
                      />
                    )}
                  </div>
                )}
              </div>

              <div className="border rounded p-3 bg-dark bg-opacity-25">
                <div className="form-check form-switch">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    id="switchPublishNow"
                    checked={publishNow}
                    onChange={(e) => setPublishNow(e.target.checked)}
                  />
                  <label className="form-check-label small fw-semibold" htmlFor="switchPublishNow">
                    Publicar inmediatamente
                  </label>
                </div>
                {!publishNow && (
                  <div className="mt-2">
                    <label className="form-label small text-secondary">
                      Fecha y hora programada
                    </label>
                    <input
                      type="datetime-local"
                      className="form-control form-control-sm"
                      value={scheduledAt}
                      onChange={(e) => setScheduledAt(e.target.value)}
                    />
                  </div>
                )}
              </div>

              <div className="d-flex justify-content-end">
                <button
                  type="submit"
                  className="btn btn-primary fw-semibold px-4"
                  disabled={publishing}
                >
                  <i className="bi bi-send-fill me-2"></i>
                  {publishing
                    ? "Publicando..."
                    : publishNow
                      ? "Publicar en Facebook"
                      : "Programar publicación"}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Publicaciones recientes */}
        <div className="col-12 col-lg-5">
          <div className="hot-card p-4 h-100">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <h5 className="fw-bold mb-0">
                <i className="bi bi-clock-history text-info me-2"></i>
                Publicaciones recientes
              </h5>
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                onClick={fetchFeed}
                disabled={loadingFeed}
                title="Actualizar feed"
              >
                <i className="bi bi-arrow-clockwise"></i>
              </button>
            </div>

            {loadingFeed ? (
              <div className="text-center text-secondary small py-5">
                Cargando publicaciones de la página...
              </div>
            ) : feedPosts.length === 0 ? (
              <div className="text-center text-secondary small py-5">
                No hay publicaciones recientes para mostrar o falta configurar el Page Access Token.
              </div>
            ) : (
              <div className="d-flex flex-column gap-3" style={{ maxHeight: 540, overflowY: "auto" }}>
                {feedPosts.map((post) => (
                  <div
                    key={post.id}
                    className="border border-secondary border-opacity-25 rounded-3 p-3 bg-dark bg-opacity-25"
                  >
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <span className="text-secondary" style={{ fontSize: "0.75rem" }}>
                        {post.created_time
                          ? new Date(post.created_time).toLocaleString("es-MX")
                          : "—"}
                      </span>
                      {post.permalink_url && (
                        <a
                          href={post.permalink_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="small text-info text-decoration-none"
                        >
                          Ver en FB <i className="bi bi-box-arrow-up-right ms-1"></i>
                        </a>
                      )}
                    </div>
                    <p className="small mb-0" style={{ whiteSpace: "pre-line" }}>
                      {post.message || "(Publicación multimedia sin texto)"}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
