import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../services/api";
import { useClient } from "../../context/ClientContext";
import { formatFechaEs } from "../social-media/publicacionesUtils";

const ESTADO_META = {
  borrador: { label: "Borrador", badgeClass: "bg-secondary text-white" },
  aprobado: { label: "Aprobado", badgeClass: "bg-info text-dark" },
  publicado: { label: "Publicado", badgeClass: "bg-success text-white" },
};

function slugifyClient(text) {
  return (text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

function toDraft(blog) {
  if (!blog) return null;
  const imgs =
    Array.isArray(blog.imagenes) && blog.imagenes.length
      ? blog.imagenes.map((i) => ({
          url: i.url || "",
          alt: i.alt || "",
          tipo: i.tipo || "contenido",
        }))
      : [{ url: "", alt: "", tipo: "portada" }];

  return {
    id_blog: blog.id_blog,
    id_cliente: blog.id_cliente,
    url_sitio_web: blog.url_sitio_web || "",
    categoria: blog.categoria || "",
    autor: blog.autor || "Equipo Hot Marketing Digital",
    titulo: blog.titulo || "",
    slug: blog.slug || "",
    extracto: blog.extracto || "",
    texto: blog.texto || "",
    estado: blog.estado || "borrador",
    generado_por_ia: Boolean(blog.generado_por_ia),
    cta_texto: blog.cta_texto || "",
    cta_url: blog.cta_url || "",
    fecha_publicacion: blog.fecha_publicacion || "",
    fecha_creacion: blog.fecha_creacion || "",
    imagenes: imgs,
  };
}

export default function SitioWebBlogDetalle() {
  const { blogId } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { clients, selectedClientId } = useClient();

  const stateBlog = location.state?.blog || null;
  const paramClienteId = searchParams.get("clienteId") || location.state?.clienteId;
  const paramFecha = searchParams.get("fecha") || location.state?.fecha || "";

  const resolvedClientId = useMemo(() => {
    if (paramClienteId) return String(paramClienteId);
    if (
      selectedClientId &&
      selectedClientId !== "all" &&
      selectedClientId !== "todos"
    ) {
      return String(selectedClientId);
    }
    return clients[0]?.id_cliente ? String(clients[0].id_cliente) : "";
  }, [paramClienteId, selectedClientId, clients]);

  const activeClient = useMemo(
    () =>
      clients.find((c) => String(c.id_cliente) === String(resolvedClientId)) ||
      null,
    [clients, resolvedClientId]
  );

  const [blog, setBlog] = useState(stateBlog);
  const [draft, setDraft] = useState(() => toDraft(stateBlog));
  const [loading, setLoading] = useState(!stateBlog);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const backToListUrl = useMemo(() => {
    const qs = new URLSearchParams();
    if (resolvedClientId) qs.set("clienteId", resolvedClientId);
    if (paramFecha) qs.set("fecha", paramFecha);
    const queryStr = qs.toString();
    return `/crm/sitio-web/blog/publicaciones${queryStr ? `?${queryStr}` : ""}`;
  }, [resolvedClientId, paramFecha]);

  const loadBlog = useCallback(async () => {
    if (stateBlog && String(stateBlog.id_blog) === String(blogId)) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const params = { limit: 100 };
      if (resolvedClientId) params.idCliente = resolvedClientId;
      const { data } = await api.get("/blogs", { params });
      const list = Array.isArray(data?.blogs) ? data.blogs : [];
      const found = list.find((b) => String(b.id_blog) === String(blogId)) || null;
      setBlog(found);
      setDraft(toDraft(found));
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "No se pudo cargar el artículo."
      );
      setBlog(null);
      setDraft(null);
    } finally {
      setLoading(false);
    }
  }, [blogId, resolvedClientId, stateBlog]);

  useEffect(() => {
    loadBlog();
  }, [loadBlog]);

  const handleStartEdit = () => {
    setDraft(toDraft(blog));
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setDraft(toDraft(blog));
    setIsEditing(false);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!draft?.titulo?.trim() || !draft?.texto?.trim()) {
      toast.error("El título y el contenido son obligatorios.");
      return;
    }

    const cleanImages = (draft.imagenes || [])
      .filter((img) => img?.url?.trim())
      .map((img) => ({
        url: img.url.trim(),
        alt: (img.alt || "").trim(),
        tipo: img.tipo || "contenido",
      }));

    const payload = {
      id_cliente: resolvedClientId || blog?.id_cliente || undefined,
      url_sitio_web: draft.url_sitio_web.trim() || undefined,
      categoria: draft.categoria.trim() || undefined,
      autor: draft.autor.trim() || undefined,
      titulo: draft.titulo.trim(),
      slug: draft.slug.trim() || slugifyClient(draft.titulo),
      extracto: draft.extracto.trim() || undefined,
      texto: draft.texto.trim(),
      imagenes: cleanImages,
      estado: draft.estado,
      generado_por_ia: Boolean(draft.generado_por_ia),
      cta_texto: draft.cta_texto.trim() || undefined,
      cta_url: draft.cta_url.trim() || undefined,
    };

    setSaving(true);
    try {
      const { data } = await api.put(`/blogs/${blogId}`, payload);
      const updated = data?.blog || { ...blog, ...payload };
      setBlog(updated);
      setDraft(toDraft(updated));
      setIsEditing(false);
      toast.success("Artículo actualizado correctamente.");
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "No se pudo guardar el artículo."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleEstado = async (nextEstado) => {
    setSaving(true);
    try {
      const { data } = await api.put(`/blogs/${blogId}`, { estado: nextEstado });
      const updated = data?.blog || { ...blog, estado: nextEstado };
      setBlog(updated);
      setDraft(toDraft(updated));
      toast.success(`Estado actualizado a ${nextEstado}.`);
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "No se pudo actualizar el estado."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`¿Eliminar "${blog?.titulo || "este artículo"}"?`)) return;
    setDeleting(true);
    try {
      await api.delete(`/blogs/${blogId}`);
      toast.success("Artículo eliminado.");
      navigate(backToListUrl);
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "No se pudo eliminar el artículo."
      );
      setDeleting(false);
    }
  };

  const handleImageChange = (index, field, value) => {
    setDraft((prev) => {
      const next = [...(prev?.imagenes || [])];
      next[index] = { ...next[index], [field]: value };
      return { ...prev, imagenes: next };
    });
  };

  const addImageRow = () => {
    setDraft((prev) => ({
      ...prev,
      imagenes: [...(prev?.imagenes || []), { url: "", alt: "", tipo: "contenido" }],
    }));
  };

  const removeImageRow = (index) => {
    setDraft((prev) => {
      const next = (prev?.imagenes || []).filter((_, i) => i !== index);
      return {
        ...prev,
        imagenes: next.length ? next : [{ url: "", alt: "", tipo: "portada" }],
      };
    });
  };

  const clientName =
    activeClient?.nombre_comercial ||
    activeClient?.nombre_negocio ||
    activeClient?.nombre_contacto ||
    (resolvedClientId ? `Cliente #${resolvedClientId}` : "");

  if (loading) {
    return (
      <div className="container-fluid px-3 px-lg-4 py-5 text-center text-secondary">
        <div className="spinner-border text-warning mb-3" role="status"></div>
        <p className="mb-0">Cargando detalle del artículo...</p>
      </div>
    );
  }

  if (!blog) {
    return (
      <div className="container-fluid px-3 px-lg-4 py-5">
        <div className="hot-card p-4 text-center">
          <i className="bi bi-journal-x text-warning fs-1 d-block mb-2"></i>
          <h5 className="text-white mb-2">Artículo no encontrado</h5>
          <p className="text-secondary small mb-3">
            No se encontró el artículo #{blogId} para este cliente.
          </p>
          <button
            type="button"
            className="btn btn-outline-warning btn-sm"
            onClick={() => navigate(backToListUrl)}
          >
            <i className="bi bi-arrow-left me-1"></i>
            Volver a la lista
          </button>
        </div>
      </div>
    );
  }

  const estadoMeta = ESTADO_META[blog.estado] || ESTADO_META.borrador;
  const rawDate = blog.fecha_publicacion || blog.fecha_creacion;
  const dateStr = rawDate ? String(rawDate).slice(0, 10) : "";
  const images = Array.isArray(blog.imagenes) ? blog.imagenes.filter((i) => i?.url) : [];

  return (
    <div className="container-fluid px-3 px-lg-4 py-4 pb-5">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div className="d-flex flex-wrap align-items-center gap-2">
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={() => navigate(backToListUrl)}
          >
            <i className="bi bi-arrow-left me-1"></i>
            Volver a la lista
          </button>
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={() => navigate("/crm/sitio-web/blog")}
          >
            <i className="bi bi-calendar3 me-1"></i>
            Calendario
          </button>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2">
          {!isEditing && (
            <>
              {blog.estado !== "publicado" ? (
                <button
                  type="button"
                  className="btn btn-success btn-sm"
                  disabled={saving}
                  onClick={() => handleToggleEstado("publicado")}
                >
                  <i className="bi bi-send-check me-1"></i>
                  Publicar
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-outline-warning btn-sm"
                  disabled={saving}
                  onClick={() => handleToggleEstado("borrador")}
                >
                  <i className="bi bi-pause-circle me-1"></i>
                  Pasar a borrador
                </button>
              )}
              <button
                type="button"
                className="btn btn-info btn-sm fw-semibold"
                onClick={handleStartEdit}
              >
                <i className="bi bi-pencil me-1"></i>
                Editar
              </button>
              <button
                type="button"
                className="btn btn-outline-danger btn-sm"
                disabled={deleting}
                onClick={handleDelete}
              >
                <i className="bi bi-trash me-1"></i>
                Eliminar
              </button>
            </>
          )}
        </div>
      </div>

      {isEditing && draft ? (
        <form onSubmit={handleSave} className="hot-card p-3 p-md-4 d-flex flex-column gap-3">
          <div className="d-flex justify-content-between align-items-center border-bottom border-secondary border-opacity-25 pb-2">
            <h5 className="fw-bold text-white mb-0">
              <i className="bi bi-pencil-square text-info me-2"></i>
              Editando artículo #{blog.id_blog}
            </h5>
            <div className="d-flex gap-2">
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                onClick={handleCancelEdit}
                disabled={saving}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="btn btn-sm btn-info fw-semibold"
                disabled={saving}
              >
                {saving ? "Guardando..." : "Guardar cambios"}
              </button>
            </div>
          </div>

          <div className="row g-3">
            <div className="col-12 col-md-8">
              <label className="form-label small text-secondary mb-1">Título *</label>
              <input
                type="text"
                className="form-control bg-black text-white border-secondary border-opacity-50"
                value={draft.titulo}
                onChange={(e) => setDraft((p) => ({ ...p, titulo: e.target.value }))}
                required
              />
            </div>
            <div className="col-12 col-md-4">
              <label className="form-label small text-secondary mb-1">Slug</label>
              <input
                type="text"
                className="form-control bg-black text-white border-secondary border-opacity-50"
                value={draft.slug}
                onChange={(e) => setDraft((p) => ({ ...p, slug: e.target.value }))}
              />
            </div>

            <div className="col-12 col-md-4">
              <label className="form-label small text-secondary mb-1">Categoría</label>
              <input
                type="text"
                className="form-control bg-black text-white border-secondary border-opacity-50"
                value={draft.categoria}
                onChange={(e) => setDraft((p) => ({ ...p, categoria: e.target.value }))}
              />
            </div>
            <div className="col-12 col-md-4">
              <label className="form-label small text-secondary mb-1">Autor</label>
              <input
                type="text"
                className="form-control bg-black text-white border-secondary border-opacity-50"
                value={draft.autor}
                onChange={(e) => setDraft((p) => ({ ...p, autor: e.target.value }))}
              />
            </div>
            <div className="col-12 col-md-4">
              <label className="form-label small text-secondary mb-1">Estado</label>
              <select
                className="form-select bg-black text-white border-secondary border-opacity-50"
                value={draft.estado}
                onChange={(e) => setDraft((p) => ({ ...p, estado: e.target.value }))}
              >
                <option value="borrador">Borrador</option>
                <option value="aprobado">Aprobado</option>
                <option value="publicado">Publicado</option>
              </select>
            </div>

            <div className="col-12">
              <label className="form-label small text-secondary mb-1">Extracto / Meta description</label>
              <input
                type="text"
                className="form-control bg-black text-white border-secondary border-opacity-50"
                value={draft.extracto}
                onChange={(e) => setDraft((p) => ({ ...p, extracto: e.target.value }))}
              />
            </div>

            <div className="col-12">
              <label className="form-label small text-secondary mb-1">Contenido (Markdown o HTML) *</label>
              <textarea
                rows={12}
                className="form-control bg-black text-white border-secondary border-opacity-50 font-monospace"
                value={draft.texto}
                onChange={(e) => setDraft((p) => ({ ...p, texto: e.target.value }))}
                required
              />
            </div>

            <div className="col-12 col-md-6">
              <label className="form-label small text-secondary mb-1">Texto del CTA</label>
              <input
                type="text"
                className="form-control bg-black text-white border-secondary border-opacity-50"
                value={draft.cta_texto}
                onChange={(e) => setDraft((p) => ({ ...p, cta_texto: e.target.value }))}
              />
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label small text-secondary mb-1">URL del CTA</label>
              <input
                type="text"
                className="form-control bg-black text-white border-secondary border-opacity-50"
                value={draft.cta_url}
                onChange={(e) => setDraft((p) => ({ ...p, cta_url: e.target.value }))}
              />
            </div>

            <div className="col-12">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <label className="form-label small text-secondary mb-0">Imágenes</label>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-info"
                  onClick={addImageRow}
                >
                  + Imagen
                </button>
              </div>
              <div className="d-flex flex-column gap-2">
                {(draft.imagenes || []).map((img, idx) => (
                  <div className="border border-secondary border-opacity-25 rounded p-2" key={idx}>
                    <div className="row g-2 align-items-center">
                      <div className="col-12 col-md-5">
                        <input
                          type="text"
                          className="form-control form-control-sm bg-black text-white border-secondary border-opacity-50"
                          placeholder="URL imagen (https://...)"
                          value={img.url}
                          onChange={(e) => handleImageChange(idx, "url", e.target.value)}
                        />
                      </div>
                      <div className="col-12 col-md-4">
                        <input
                          type="text"
                          className="form-control form-control-sm bg-black text-white border-secondary border-opacity-50"
                          placeholder="Alt SEO"
                          value={img.alt}
                          onChange={(e) => handleImageChange(idx, "alt", e.target.value)}
                        />
                      </div>
                      <div className="col-8 col-md-2">
                        <select
                          className="form-select form-select-sm bg-black text-white border-secondary border-opacity-50"
                          value={img.tipo}
                          onChange={(e) => handleImageChange(idx, "tipo", e.target.value)}
                        >
                          <option value="portada">Portada</option>
                          <option value="contenido">Interna</option>
                        </select>
                      </div>
                      <div className="col-4 col-md-1 text-end">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => removeImageRow(idx)}
                        >
                          <i className="bi bi-trash"></i>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </form>
      ) : (
        <div className="row g-4">
          <div className="col-12 col-lg-8">
            <div className="hot-card p-3 p-md-4">
              <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                <span className={`badge ${estadoMeta.badgeClass}`}>
                  {estadoMeta.label}
                </span>
                {blog.generado_por_ia && (
                  <span className="badge bg-info bg-opacity-25 text-info">
                    Generado con IA
                  </span>
                )}
                {blog.categoria && (
                  <span className="badge bg-dark border border-info text-info">
                    {blog.categoria}
                  </span>
                )}
                {dateStr && (
                  <span className="small text-secondary ms-auto">
                    <i className="bi bi-calendar3 me-1"></i>
                    {formatFechaEs(dateStr)}
                  </span>
                )}
              </div>

              <h3 className="fw-bold text-white mb-1">{blog.titulo}</h3>
              {blog.slug && (
                <div className="small text-secondary mb-3">
                  Slug: <code className="text-info">/{blog.slug}</code>
                </div>
              )}

              {blog.extracto && (
                <div className="p-3 rounded bg-black bg-opacity-50 border border-secondary border-opacity-25 mb-3">
                  <div className="small text-secondary fw-semibold mb-1">
                    Extracto / Meta description
                  </div>
                  <div className="text-light">{blog.extracto}</div>
                </div>
              )}

              <div className="mb-3">
                <div className="small text-secondary fw-semibold mb-2">
                  Contenido del artículo
                </div>
                <pre
                  className="p-3 rounded bg-black bg-opacity-50 border border-secondary border-opacity-25 text-light mb-0"
                  style={{ whiteSpace: "pre-wrap", fontFamily: "inherit", lineHeight: 1.6 }}
                >
                  {blog.texto}
                </pre>
              </div>

              {(blog.cta_texto || blog.cta_url) && (
                <div className="p-3 rounded bg-warning bg-opacity-10 border border-warning border-opacity-25">
                  <div className="small text-warning fw-semibold mb-1">
                    Llamado a la acción (CTA)
                  </div>
                  <div className="text-white">{blog.cta_texto || "-"}</div>
                  {blog.cta_url && (
                    <div className="small text-info mt-1">{blog.cta_url}</div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="col-12 col-lg-4 d-flex flex-column gap-4">
            <div className="hot-card p-3 p-md-4">
              <h6 className="fw-bold text-white mb-3">
                <i className="bi bi-info-circle text-warning me-2"></i>
                Metadata
              </h6>
              <div className="d-flex flex-column gap-2 small">
                {clientName && (
                  <div className="d-flex justify-content-between gap-2">
                    <span className="text-secondary">Cliente:</span>
                    <span className="text-white text-end">{clientName}</span>
                  </div>
                )}
                <div className="d-flex justify-content-between gap-2">
                  <span className="text-secondary">ID Artículo:</span>
                  <span className="text-white font-monospace">#{blog.id_blog}</span>
                </div>
                <div className="d-flex justify-content-between gap-2">
                  <span className="text-secondary">Autor:</span>
                  <span className="text-white text-end">
                    {blog.autor || "Equipo Hot Marketing Digital"}
                  </span>
                </div>
                {blog.url_sitio_web && (
                  <div className="d-flex justify-content-between gap-2">
                    <span className="text-secondary">Sitio web:</span>
                    <span className="text-info text-end text-truncate" style={{ maxWidth: 200 }}>
                      {blog.url_sitio_web}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="hot-card p-3 p-md-4">
              <h6 className="fw-bold text-white mb-3">
                <i className="bi bi-images text-info me-2"></i>
                Imágenes ({images.length})
              </h6>
              {images.length === 0 ? (
                <p className="small text-secondary mb-0">
                  Sin imágenes adjuntas.
                </p>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {images.map((img, idx) => (
                    <div
                      key={idx}
                      className="border border-secondary border-opacity-25 rounded p-2 bg-black bg-opacity-50"
                    >
                      <img
                        src={img.url}
                        alt={img.alt || blog.titulo}
                        className="img-fluid rounded mb-2 w-100"
                        style={{ maxHeight: 180, objectFit: "cover" }}
                      />
                      <div className="d-flex justify-content-between align-items-center small">
                        <span className="badge bg-secondary">{img.tipo || "contenido"}</span>
                        <span className="text-secondary text-truncate ms-2" title={img.alt}>
                          {img.alt || "Sin alt"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
