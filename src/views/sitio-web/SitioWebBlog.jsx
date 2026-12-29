import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import api from "../../services/api";
import { useClient } from "../../context/ClientContext";

const ESTADO_META = {
  borrador: { badge: "secondary", label: "Borrador" },
  aprobado: { badge: "info", label: "Aprobado" },
  publicado: { badge: "success", label: "Publicado" },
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

const EMPTY_FORM = {
  url_sitio_web: "",
  titulo: "",
  slug: "",
  extracto: "",
  texto: "",
  estado: "borrador",
  generado_por_ia: false,
  cta_texto: "",
  cta_url: "",
  imagenes: [{ url: "", alt: "", tipo: "portada" }],
};

export default function SitioWebBlog() {
  const { clients, selectedClientId } = useClient();

  const resolvedClientId = useMemo(() => {
    if (
      selectedClientId &&
      selectedClientId !== "all" &&
      selectedClientId !== "todos"
    ) {
      return Number(selectedClientId);
    }
    return clients[0]?.id_cliente ? Number(clients[0].id_cliente) : null;
  }, [selectedClientId, clients]);

  const activeClient = useMemo(
    () =>
      clients.find((c) => Number(c.id_cliente) === Number(resolvedClientId)) ||
      null,
    [clients, resolvedClientId]
  );

  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [filterEstado, setFilterEstado] = useState("todos");
  const [configuredUrl, setConfiguredUrl] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const fetchBlogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = { limit: 100 };
      if (resolvedClientId) params.idCliente = resolvedClientId;
      if (filterEstado !== "todos") params.estado = filterEstado;

      const { data } = await api.get("/posicionamiento-web/blogs", { params });
      const list = Array.isArray(data?.blogs) ? data.blogs : [];
      setBlogs(list);
      const url = data?.configuredUrl || "";
      setConfiguredUrl(url);
      if (!editingId) {
        setForm((prev) => ({
          ...prev,
          url_sitio_web: prev.url_sitio_web || url,
        }));
      }
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "No se pudieron cargar los blogs."
      );
      setBlogs([]);
    } finally {
      setLoading(false);
    }
  }, [resolvedClientId, filterEstado, editingId]);

  useEffect(() => {
    fetchBlogs();
  }, [fetchBlogs]);

  useEffect(() => {
    setEditingId(null);
    setSlugTouched(false);
    setForm({ ...EMPTY_FORM, url_sitio_web: configuredUrl || "" });
  }, [resolvedClientId]); // eslint-disable-line react-hooks/exhaustive-deps

  const resetForm = (urlOverride = configuredUrl) => {
    setEditingId(null);
    setSlugTouched(false);
    setForm({
      ...EMPTY_FORM,
      url_sitio_web: urlOverride || "",
    });
  };

  const handleTituloChange = (value) => {
    setForm((prev) => ({
      ...prev,
      titulo: value,
      slug: slugTouched ? prev.slug : slugifyClient(value),
    }));
  };

  const handleImageChange = (index, field, value) => {
    setForm((prev) => {
      const next = [...prev.imagenes];
      next[index] = { ...next[index], [field]: value };
      return { ...prev, imagenes: next };
    });
  };

  const addImageRow = () => {
    setForm((prev) => ({
      ...prev,
      imagenes: [...prev.imagenes, { url: "", alt: "", tipo: "contenido" }],
    }));
  };

  const removeImageRow = (index) => {
    setForm((prev) => {
      const next = prev.imagenes.filter((_, i) => i !== index);
      return {
        ...prev,
        imagenes: next.length ? next : [{ url: "", alt: "", tipo: "portada" }],
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.titulo.trim() || !form.texto.trim()) {
      toast.error("El título y el texto del artículo son obligatorios.");
      return;
    }

    const cleanImages = (form.imagenes || [])
      .filter((img) => img?.url?.trim())
      .map((img) => ({
        url: img.url.trim(),
        alt: (img.alt || "").trim(),
        tipo: img.tipo || "contenido",
      }));

    const payload = {
      id_cliente: resolvedClientId || undefined,
      url_sitio_web: form.url_sitio_web.trim() || undefined,
      titulo: form.titulo.trim(),
      slug: form.slug.trim() || undefined,
      extracto: form.extracto.trim() || undefined,
      texto: form.texto.trim(),
      imagenes: cleanImages,
      estado: form.estado,
      generado_por_ia: Boolean(form.generado_por_ia),
      cta_texto: form.cta_texto.trim() || undefined,
      cta_url: form.cta_url.trim() || undefined,
    };

    setSaving(true);
    try {
      if (editingId) {
        await api.put(`/posicionamiento-web/blogs/${editingId}`, payload);
        toast.success("Publicación actualizada.");
      } else {
        await api.post("/posicionamiento-web/blogs", payload);
        toast.success("Publicación creada en el blog.");
      }
      resetForm(form.url_sitio_web || configuredUrl);
      await fetchBlogs();
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "No se pudo guardar la publicación."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (blog) => {
    setEditingId(blog.id_blog);
    setSlugTouched(true);
    const imgs =
      Array.isArray(blog.imagenes) && blog.imagenes.length
        ? blog.imagenes.map((i) => ({
            url: i.url || "",
            alt: i.alt || "",
            tipo: i.tipo || "contenido",
          }))
        : [{ url: "", alt: "", tipo: "portada" }];
    setForm({
      url_sitio_web: blog.url_sitio_web || configuredUrl || "",
      titulo: blog.titulo || "",
      slug: blog.slug || "",
      extracto: blog.extracto || "",
      texto: blog.texto || "",
      estado: blog.estado || "borrador",
      generado_por_ia: Boolean(blog.generado_por_ia),
      cta_texto: blog.cta_texto || "",
      cta_url: blog.cta_url || "",
      imagenes: imgs,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleToggleEstado = async (blog, nextEstado) => {
    try {
      await api.put(`/posicionamiento-web/blogs/${blog.id_blog}`, {
        estado: nextEstado,
      });
      toast.success(`Estado actualizado a ${nextEstado}.`);
      await fetchBlogs();
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "No se pudo actualizar el estado."
      );
    }
  };

  const handleDelete = async (blog) => {
    if (!window.confirm(`¿Eliminar "${blog.titulo}"?`)) return;
    try {
      await api.delete(`/posicionamiento-web/blogs/${blog.id_blog}`);
      toast.success("Publicación eliminada.");
      if (editingId === blog.id_blog) resetForm();
      await fetchBlogs();
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "No se pudo eliminar la publicación."
      );
    }
  };

  return (
    <div className="container-fluid py-4 pb-5">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
        <div>
          <h4 className="mb-1 text-white">
            <i className="bi bi-journal-richtext me-2 text-info"></i>
            Blog SEO / GEO — Sitio Web
          </h4>
          <p className="text-secondary small mb-0">
            Crea y administra artículos gancho para atraer tráfico orgánico desde
            Google y asistentes de IA.
          </p>
        </div>
        {activeClient && (
          <span className="badge bg-warning bg-opacity-10 text-warning border border-warning border-opacity-25 px-3 py-2">
            <i className="bi bi-briefcase me-1"></i>
            Cliente activo: {activeClient.nombre_comercial || activeClient.nombre}
          </span>
        )}
      </div>

      {/* Formulario de alta / edición */}
      <div className="card bg-dark border-secondary border-opacity-25 mb-4">
        <div className="card-header border-secondary border-opacity-25 d-flex justify-content-between align-items-center">
          <span className="fw-semibold text-white">
            <i className={`bi ${editingId ? "bi-pencil-square" : "bi-plus-circle"} me-2 text-info`}></i>
            {editingId ? `Editando publicación #${editingId}` : "Nueva publicación del blog"}
          </span>
          {editingId && (
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              onClick={() => resetForm()}
            >
              Cancelar edición
            </button>
          )}
        </div>
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label text-secondary small">
                  Título del artículo *
                </label>
                <input
                  type="text"
                  className="form-control bg-black text-white border-secondary border-opacity-50"
                  placeholder="Ej. Cómo hacer que ChatGPT recomiende tu negocio"
                  value={form.titulo}
                  onChange={(e) => handleTituloChange(e.target.value)}
                  required
                />
              </div>

              <div className="col-md-3">
                <label className="form-label text-secondary small">
                  Slug (URL amigable)
                </label>
                <input
                  type="text"
                  className="form-control bg-black text-white border-secondary border-opacity-50"
                  placeholder="como-aparecer-en-chatgpt"
                  value={form.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setForm((prev) => ({ ...prev, slug: e.target.value }));
                  }}
                />
              </div>

              <div className="col-md-3">
                <label className="form-label text-secondary small">
                  URL del sitio web *
                </label>
                <input
                  type="text"
                  className="form-control bg-black text-white border-secondary border-opacity-50"
                  placeholder="https://www.ejemplo.com/"
                  value={form.url_sitio_web}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, url_sitio_web: e.target.value }))
                  }
                />
              </div>

              <div className="col-md-8">
                <label className="form-label text-secondary small">
                  Extracto / Meta description (opcional)
                </label>
                <input
                  type="text"
                  className="form-control bg-black text-white border-secondary border-opacity-50"
                  placeholder="Resumen breve para tarjetas y buscadores..."
                  value={form.extracto}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, extracto: e.target.value }))
                  }
                />
              </div>

              <div className="col-md-2">
                <label className="form-label text-secondary small">Estado</label>
                <select
                  className="form-select bg-black text-white border-secondary border-opacity-50"
                  value={form.estado}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, estado: e.target.value }))
                  }
                >
                  <option value="borrador">Borrador</option>
                  <option value="aprobado">Aprobado</option>
                  <option value="publicado">Publicado</option>
                </select>
              </div>

              <div className="col-md-2 d-flex align-items-end pb-2">
                <div className="form-check form-switch">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    id="blogGeneradoIA"
                    checked={form.generado_por_ia}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        generado_por_ia: e.target.checked,
                      }))
                    }
                  />
                  <label
                    className="form-check-label text-light small"
                    htmlFor="blogGeneradoIA"
                  >
                    Generado por IA
                  </label>
                </div>
              </div>

              <div className="col-12">
                <label className="form-label text-secondary small">
                  Contenido del artículo (Markdown o HTML) *
                </label>
                <textarea
                  rows={7}
                  className="form-control bg-black text-white border-secondary border-opacity-50 font-monospace"
                  placeholder="Escribe aquí el cuerpo del blog..."
                  value={form.texto}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, texto: e.target.value }))
                  }
                  required
                />
              </div>

              {/* Imágenes */}
              <div className="col-12">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <label className="form-label text-secondary small mb-0">
                    Imágenes (portada / contenido)
                  </label>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-info"
                    onClick={addImageRow}
                  >
                    <i className="bi bi-plus-lg me-1"></i>
                    Agregar imagen
                  </button>
                </div>
                <div className="d-flex flex-column gap-2">
                  {form.imagenes.map((img, idx) => (
                    <div className="row g-2 align-items-center" key={idx}>
                      <div className="col-md-6">
                        <input
                          type="text"
                          className="form-control form-control-sm bg-black text-white border-secondary border-opacity-50"
                          placeholder="URL de la imagen (https://...)"
                          value={img.url}
                          onChange={(e) =>
                            handleImageChange(idx, "url", e.target.value)
                          }
                        />
                      </div>
                      <div className="col-md-3">
                        <input
                          type="text"
                          className="form-control form-control-sm bg-black text-white border-secondary border-opacity-50"
                          placeholder="Texto alt (SEO)"
                          value={img.alt}
                          onChange={(e) =>
                            handleImageChange(idx, "alt", e.target.value)
                          }
                        />
                      </div>
                      <div className="col-md-2">
                        <select
                          className="form-select form-select-sm bg-black text-white border-secondary border-opacity-50"
                          value={img.tipo}
                          onChange={(e) =>
                            handleImageChange(idx, "tipo", e.target.value)
                          }
                        >
                          <option value="portada">Portada</option>
                          <option value="contenido">Contenido</option>
                        </select>
                      </div>
                      <div className="col-md-1 text-end">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => removeImageRow(idx)}
                          title="Quitar imagen"
                        >
                          <i className="bi bi-trash"></i>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* CTA / Gancho */}
              <div className="col-md-5">
                <label className="form-label text-secondary small">
                  Texto del CTA / Gancho (opcional)
                </label>
                <input
                  type="text"
                  className="form-control bg-black text-white border-secondary border-opacity-50"
                  placeholder="Ej. Solicita tu auditoría gratuita"
                  value={form.cta_texto}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, cta_texto: e.target.value }))
                  }
                />
              </div>

              <div className="col-md-5">
                <label className="form-label text-secondary small">
                  URL del CTA (opcional)
                </label>
                <input
                  type="text"
                  className="form-control bg-black text-white border-secondary border-opacity-50"
                  placeholder="https://www.ejemplo.com/contacto"
                  value={form.cta_url}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, cta_url: e.target.value }))
                  }
                />
              </div>

              <div className="col-md-2 d-flex align-items-end">
                <button
                  type="submit"
                  className="btn btn-primary w-100"
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2"></span>
                      Guardando...
                    </>
                  ) : editingId ? (
                    "Guardar cambios"
                  ) : (
                    "Crear publicación"
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* Lista de publicaciones */}
      <div className="card bg-dark border-secondary border-opacity-25">
        <div className="card-header border-secondary border-opacity-25 d-flex flex-wrap justify-content-between align-items-center gap-2">
          <span className="fw-semibold text-white">
            <i className="bi bi-list-ul me-2 text-info"></i>
            Publicaciones ({blogs.length})
          </span>
          <div className="d-flex align-items-center gap-2">
            <select
              className="form-select form-select-sm bg-black text-white border-secondary border-opacity-50"
              style={{ width: "auto" }}
              value={filterEstado}
              onChange={(e) => setFilterEstado(e.target.value)}
            >
              <option value="todos">Todos los estados</option>
              <option value="borrador">Borradores</option>
              <option value="aprobado">Aprobados</option>
              <option value="publicado">Publicados</option>
            </select>
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              onClick={fetchBlogs}
              disabled={loading}
            >
              <i className="bi bi-arrow-clockwise"></i>
            </button>
          </div>
        </div>
        <div className="table-responsive">
          <table className="table table-dark table-hover align-middle mb-0">
            <thead>
              <tr className="text-secondary small">
                <th>ID</th>
                <th>Título / Slug</th>
                <th>Sitio Web</th>
                <th>Imágenes</th>
                <th>Estado</th>
                <th>Fecha</th>
                <th className="text-end">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center text-secondary py-4">
                    Cargando publicaciones...
                  </td>
                </tr>
              ) : blogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center text-secondary py-4">
                    Aún no hay publicaciones para este cliente. Crea la primera
                    arriba.
                  </td>
                </tr>
              ) : (
                blogs.map((b) => {
                  const meta = ESTADO_META[b.estado] || ESTADO_META.borrador;
                  const imgCount = Array.isArray(b.imagenes)
                    ? b.imagenes.length
                    : 0;
                  return (
                    <tr key={b.id_blog}>
                      <td className="text-secondary">#{b.id_blog}</td>
                      <td>
                        <div className="fw-semibold text-white">
                          {b.titulo}
                          {b.generado_por_ia && (
                            <span className="badge bg-info bg-opacity-25 text-info ms-2">
                              IA
                            </span>
                          )}
                        </div>
                        <div className="small text-secondary">/{b.slug}</div>
                      </td>
                      <td className="small text-secondary">
                        {b.url_sitio_web}
                      </td>
                      <td className="small text-secondary">{imgCount}</td>
                      <td>
                        <span className={`badge bg-${meta.badge}`}>
                          {meta.label}
                        </span>
                      </td>
                      <td className="small text-secondary">
                        {b.fecha_creacion
                          ? new Date(b.fecha_creacion).toLocaleDateString("es-MX")
                          : "-"}
                      </td>
                      <td className="text-end">
                        <div className="btn-group btn-group-sm">
                          {b.estado !== "publicado" ? (
                            <button
                              type="button"
                              className="btn btn-outline-success"
                              title="Publicar"
                              onClick={() => handleToggleEstado(b, "publicado")}
                            >
                              <i className="bi bi-send-check"></i>
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-outline-warning"
                              title="Pasar a borrador"
                              onClick={() => handleToggleEstado(b, "borrador")}
                            >
                              <i className="bi bi-pause-circle"></i>
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-outline-info"
                            title="Editar"
                            onClick={() => handleEdit(b)}
                          >
                            <i className="bi bi-pencil"></i>
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-danger"
                            title="Eliminar"
                            onClick={() => handleDelete(b)}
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
    </div>
  );
}
