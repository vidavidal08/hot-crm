import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../services/api";
import { useClient } from "../../context/ClientContext";

const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const MONTH_NAMES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

const ESTADO_META = {
  borrador: { badge: "secondary", label: "Borrador" },
  aprobado: { badge: "info", label: "Aprobado" },
  publicado: { badge: "success", label: "Publicado" },
};

const TIPO_ARTICULO_OPTIONS = [
  { value: "guia_practica", label: "Guía práctica / Paso a paso (SEO + GEO)" },
  { value: "comparativa", label: "Comparativa / Mejores opciones" },
  { value: "solucion_problema", label: "Solución a problema / Caso de uso" },
  { value: "faq", label: "Preguntas frecuentes (FAQ)" },
];

function toDateInputValue(date) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function buildCalendarGrid(year, month) {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const totalDays = lastDay.getDate();

  const cells = [];
  for (let i = 0; i < startOffset; i += 1) cells.push(null);
  for (let day = 1; day <= totalDays; day += 1) {
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    cells.push({ day, dateStr });
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function slugifyClient(text) {
  return (text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

const EMPTY_MANUAL_FORM = {
  url_sitio_web: "",
  categoria: "",
  autor: "Equipo Hot Marketing Digital",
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
  const { clients, selectedClientId, selectClient } = useClient();

  const blogEnabledClients = useMemo(
    () => clients.filter((c) => Boolean(c.tiene_blog || c.blog_url)),
    [clients]
  );

  const resolvedClientId = useMemo(() => {
    if (
      selectedClientId &&
      selectedClientId !== "all" &&
      selectedClientId !== "todos"
    ) {
      return Number(selectedClientId);
    }
    if (blogEnabledClients[0]?.id_cliente) {
      return Number(blogEnabledClients[0].id_cliente);
    }
    return clients[0]?.id_cliente ? Number(clients[0].id_cliente) : null;
  }, [selectedClientId, clients, blogEnabledClients]);

  const activeClient = useMemo(
    () =>
      clients.find((c) => Number(c.id_cliente) === Number(resolvedClientId)) ||
      null,
    [clients, resolvedClientId]
  );

  // Modo del panel izquierdo: "ia" | "manual"
  const [panelMode, setPanelMode] = useState("ia");

  // Datos del cliente para IA
  const [buyerPersonas, setBuyerPersonas] = useState([]);
  const [servicios, setServicios] = useState([]);

  // Estado del generador IA
  const [aiForm, setAiForm] = useState({
    buyerPersonaId: "",
    servicioId: "",
    tipoArticulo: "guia_practica",
    keyword: "",
    cantidadArticulos: 2,
    fechaInicio: toDateInputValue(new Date()),
    cantidadImagenes: 1,
    origenMedia: "unsplash",
    fotoReferenteUrl: "",
    detallesExtra: "",
    agentEngine: "/antigravity",
  });
  const [generating, setGenerating] = useState(false);

  // Estado del editor manual + listado
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [filterEstado, setFilterEstado] = useState("todos");
  const [configuredUrl, setConfiguredUrl] = useState("");
  const [tieneBlogServer, setTieneBlogServer] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [manualForm, setManualForm] = useState(EMPTY_MANUAL_FORM);

  // Calendario mensual
  const now = new Date();
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth());
  const [selectedDay, setSelectedDay] = useState(null);

  const calendarCells = useMemo(
    () => buildCalendarGrid(calYear, calMonth),
    [calYear, calMonth]
  );

  const fetchClientContext = useCallback(async () => {
    if (!resolvedClientId) {
      setBuyerPersonas([]);
      setServicios([]);
      return;
    }
    try {
      const [bpRes, srvRes] = await Promise.all([
        api.get(`/estrategia/${resolvedClientId}/buyer-personas`).catch(() => ({ data: [] })),
        api.get(`/clientes/${resolvedClientId}/servicios`).catch(() => ({ data: [] })),
      ]);
      const bpList = Array.isArray(bpRes?.data)
        ? bpRes.data
        : Array.isArray(bpRes?.data?.buyerPersonas)
          ? bpRes.data.buyerPersonas
          : [];
      const srvList = Array.isArray(srvRes?.data)
        ? srvRes.data
        : Array.isArray(srvRes?.data?.servicios)
          ? srvRes.data.servicios
          : [];
      setBuyerPersonas(bpList);
      setServicios(srvList);
    } catch {
      setBuyerPersonas([]);
      setServicios([]);
    }
  }, [resolvedClientId]);

  const fetchBlogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = { limit: 100 };
      if (resolvedClientId) params.idCliente = resolvedClientId;
      if (filterEstado !== "todos") params.estado = filterEstado;

      const { data } = await api.get("/blogs", { params });
      const list = Array.isArray(data?.blogs) ? data.blogs : [];
      setBlogs(list);
      const url = data?.configuredUrl || "";
      setConfiguredUrl(url);
      if (typeof data?.tieneBlog === "boolean") {
        setTieneBlogServer(data.tieneBlog);
      }
      if (!editingId) {
        setManualForm((prev) => ({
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
    fetchClientContext();
  }, [fetchClientContext]);

  useEffect(() => {
    fetchBlogs();
  }, [fetchBlogs]);

  useEffect(() => {
    setEditingId(null);
    setSlugTouched(false);
    setSelectedDay(null);
    setTieneBlogServer(null);
    setManualForm({ ...EMPTY_MANUAL_FORM, url_sitio_web: configuredUrl || "" });
    setAiForm((prev) => ({ ...prev, buyerPersonaId: "", servicioId: "" }));
  }, [resolvedClientId]); // eslint-disable-line react-hooks/exhaustive-deps

  const clientHasBlog = useMemo(() => {
    if (tieneBlogServer !== null) return tieneBlogServer;
    return Boolean(activeClient?.tiene_blog || activeClient?.blog_url);
  }, [tieneBlogServer, activeClient]);

  const blogsByDate = useMemo(() => {
    const map = {};
    for (const b of blogs) {
      const rawDate = b.fecha_publicacion || b.fecha_creacion;
      if (!rawDate) continue;
      const dateKey = String(rawDate).slice(0, 10);
      if (!map[dateKey]) map[dateKey] = [];
      map[dateKey].push(b);
    }
    return map;
  }, [blogs]);

  const resetManualForm = (urlOverride = configuredUrl) => {
    setEditingId(null);
    setSlugTouched(false);
    setManualForm({
      ...EMPTY_MANUAL_FORM,
      url_sitio_web: urlOverride || "",
    });
  };

  const handleTituloChange = (value) => {
    setManualForm((prev) => ({
      ...prev,
      titulo: value,
      slug: slugTouched ? prev.slug : slugifyClient(value),
    }));
  };

  const handleImageChange = (index, field, value) => {
    setManualForm((prev) => {
      const next = [...prev.imagenes];
      next[index] = { ...next[index], [field]: value };
      return { ...prev, imagenes: next };
    });
  };

  const addImageRow = () => {
    setManualForm((prev) => ({
      ...prev,
      imagenes: [...prev.imagenes, { url: "", alt: "", tipo: "contenido" }],
    }));
  };

  const removeImageRow = (index) => {
    setManualForm((prev) => {
      const next = prev.imagenes.filter((_, i) => i !== index);
      return {
        ...prev,
        imagenes: next.length ? next : [{ url: "", alt: "", tipo: "portada" }],
      };
    });
  };

  const handleGenerateIA = async (e) => {
    e.preventDefault();
    if (!resolvedClientId) {
      toast.error("Selecciona un cliente primero.");
      return;
    }
    setGenerating(true);
    try {
      const { data } = await api.post("/blogs/generar", {
        id_cliente: resolvedClientId,
        url_sitio_web: configuredUrl || manualForm.url_sitio_web || undefined,
        buyer_persona_id: aiForm.buyerPersonaId
          ? Number(aiForm.buyerPersonaId)
          : undefined,
        servicio_id: aiForm.servicioId ? Number(aiForm.servicioId) : undefined,
        tipo_articulo: aiForm.tipoArticulo,
        keyword: aiForm.keyword.trim() || undefined,
        cantidad_articulos: Number(aiForm.cantidadArticulos) || 1,
        fecha_inicio: aiForm.fechaInicio,
        cantidad_imagenes: Math.max(1, Number(aiForm.cantidadImagenes) || 1),
        origen_media: aiForm.origenMedia,
        foto_referente_url:
          aiForm.origenMedia === "url"
            ? aiForm.fotoReferenteUrl.trim() || undefined
            : undefined,
        detalles_extra: aiForm.detallesExtra.trim() || undefined,
        motor: aiForm.agentEngine,
      });
      toast.success(
        data?.message || "Borradores de blog generados correctamente."
      );
      await fetchBlogs();
    } catch (err) {
      const status = err?.response?.status;
      if (status === 404) {
        toast.error(
          "El endpoint de generación IA (/blogs/generar) aún no está disponible. Puedes crear publicaciones en la pestaña 'Alta manual'."
        );
      } else {
        toast.error(
          err?.response?.data?.message ||
            "No se pudieron generar los artículos con IA."
        );
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmitManual = async (e) => {
    e.preventDefault();
    if (!manualForm.titulo.trim() || !manualForm.texto.trim()) {
      toast.error("El título y el texto del artículo son obligatorios.");
      return;
    }

    const cleanImages = (manualForm.imagenes || [])
      .filter((img) => img?.url?.trim())
      .map((img) => ({
        url: img.url.trim(),
        alt: (img.alt || "").trim(),
        tipo: img.tipo || "contenido",
      }));

    const payload = {
      id_cliente: resolvedClientId || undefined,
      url_sitio_web: manualForm.url_sitio_web.trim() || undefined,
      categoria: manualForm.categoria.trim() || undefined,
      autor: manualForm.autor.trim() || undefined,
      titulo: manualForm.titulo.trim(),
      slug: manualForm.slug.trim() || undefined,
      extracto: manualForm.extracto.trim() || undefined,
      texto: manualForm.texto.trim(),
      imagenes: cleanImages,
      estado: manualForm.estado,
      generado_por_ia: Boolean(manualForm.generado_por_ia),
      cta_texto: manualForm.cta_texto.trim() || undefined,
      cta_url: manualForm.cta_url.trim() || undefined,
    };

    setSaving(true);
    try {
      if (editingId) {
        await api.put(`/blogs/${editingId}`, payload);
        toast.success("Publicación actualizada.");
      } else {
        await api.post("/blogs", payload);
        toast.success("Publicación creada en el blog.");
      }
      resetManualForm(manualForm.url_sitio_web || configuredUrl);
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
    setPanelMode("manual");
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
    setManualForm({
      url_sitio_web: blog.url_sitio_web || configuredUrl || "",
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
      imagenes: imgs,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleToggleEstado = async (blog, nextEstado) => {
    try {
      await api.put(`/blogs/${blog.id_blog}`, {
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
      await api.delete(`/blogs/${blog.id_blog}`);
      toast.success("Publicación eliminada.");
      if (editingId === blog.id_blog) resetManualForm();
      await fetchBlogs();
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "No se pudo eliminar la publicación."
      );
    }
  };

  const prevMonth = () => {
    if (calMonth === 0) {
      setCalMonth(11);
      setCalYear((y) => y - 1);
    } else {
      setCalMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (calMonth === 11) {
      setCalMonth(0);
      setCalYear((y) => y + 1);
    } else {
      setCalMonth((m) => m + 1);
    }
  };

  const visibleBlogs = useMemo(() => {
    if (!selectedDay) return blogs;
    return blogs.filter((b) => {
      const rawDate = b.fecha_publicacion || b.fecha_creacion;
      return rawDate && String(rawDate).slice(0, 10) === selectedDay;
    });
  }, [blogs, selectedDay]);

  return (
    <div className="container-fluid py-4 pb-5">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
        <div>
          <h4 className="mb-1 text-white">
            <i className="bi bi-journal-richtext me-2 text-warning"></i>
            Sitio Web — Blog SEO / GEO
          </h4>
          <p className="text-secondary small mb-0">
            Genera artículos con IA orientados a Buyer Persona y Servicio, o
            da de alta publicaciones manualmente para el sitio web del cliente.
          </p>
        </div>
        <div className="d-flex flex-wrap align-items-center gap-2">
          {blogEnabledClients.length > 0 && (
            <select
              className="form-select form-select-sm bg-black text-white border-secondary border-opacity-50"
              style={{ width: "auto" }}
              value={
                blogEnabledClients.some(
                  (c) => Number(c.id_cliente) === Number(resolvedClientId)
                )
                  ? String(resolvedClientId)
                  : ""
              }
              onChange={(e) => {
                if (e.target.value) selectClient(e.target.value);
              }}
              title="Sitios con blog activado"
            >
              <option value="" disabled>
                Sitios con blog ({blogEnabledClients.length})
              </option>
              {blogEnabledClients.map((c) => (
                <option key={c.id_cliente} value={c.id_cliente}>
                  {c.nombre_comercial || c.nombre_contacto} — {c.blog_url || c.sitio_web_url || "Blog activo"}
                </option>
              ))}
            </select>
          )}
          {configuredUrl && (
            <span className="badge bg-info bg-opacity-10 text-info border border-info border-opacity-25 px-3 py-2">
              <i className="bi bi-globe2 me-1"></i>
              {configuredUrl}
            </span>
          )}
          {activeClient && (
            <span className="badge bg-warning bg-opacity-10 text-warning border border-warning border-opacity-25 px-3 py-2">
              <i className="bi bi-briefcase me-1"></i>
              Cliente: {activeClient.nombre_comercial || activeClient.nombre}
            </span>
          )}
        </div>
      </div>

      {resolvedClientId && !loading && !clientHasBlog ? (
        <div className="card bg-dark border-warning border-opacity-50">
          <div className="card-body py-5 text-center">
            <i className="bi bi-journal-x text-warning fs-1 d-block mb-3"></i>
            <h5 className="text-white mb-2">
              Esta página del cliente no tiene blog activado
            </h5>
            <p className="text-secondary small mx-auto mb-4" style={{ maxWidth: 540 }}>
              El sitio web de{" "}
              <strong className="text-light">
                {activeClient?.nombre_comercial ||
                  activeClient?.nombre_contacto ||
                  `Cliente #${resolvedClientId}`}
              </strong>{" "}
              no tiene habilitada la opción de Blog. Activa el switch{" "}
              <strong className="text-info">Tiene Blog</strong> en la sección de
              Canales / Sitio Web de su ficha para poder generar y publicar artículos.
            </p>
            <div className="d-flex flex-wrap justify-content-center gap-2">
              <Link
                to={`/crm/clientes/${resolvedClientId}/detalle`}
                className="btn btn-warning fw-semibold"
              >
                <i className="bi bi-sliders me-1"></i>
                Activar Blog en ficha del cliente
              </Link>
              {blogEnabledClients.map((c) => (
                <button
                  key={c.id_cliente}
                  type="button"
                  className="btn btn-outline-info"
                  onClick={() => selectClient(String(c.id_cliente))}
                >
                  <i className="bi bi-globe2 me-1"></i>
                  Ir a {c.nombre_comercial || c.nombre_contacto}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
      <div className="row g-4">
        {/* Columna izquierda: Generador IA / Alta manual */}
        <div className="col-12 col-lg-4">
          <div className="card bg-dark border-secondary border-opacity-25">
            <div className="card-header border-secondary border-opacity-25 p-2">
              <div className="btn-group w-100" role="group">
                <button
                  type="button"
                  className={`btn btn-sm ${
                    panelMode === "ia" ? "btn-warning fw-semibold" : "btn-outline-secondary text-light"
                  }`}
                  onClick={() => setPanelMode("ia")}
                >
                  <i className="bi bi-stars me-1"></i>
                  Generar con IA
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${
                    panelMode === "manual" ? "btn-info fw-semibold" : "btn-outline-secondary text-light"
                  }`}
                  onClick={() => setPanelMode("manual")}
                >
                  <i className={`bi ${editingId ? "bi-pencil-square" : "bi-plus-circle"} me-1`}></i>
                  {editingId ? `Editando #${editingId}` : "Alta manual"}
                </button>
              </div>
            </div>

            <div className="card-body">
              {panelMode === "ia" ? (
                <form onSubmit={handleGenerateIA} className="d-flex flex-column gap-3">
                  <div>
                    <label className="form-label small fw-semibold text-secondary mb-1">
                      Canal destino
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm bg-black text-info border-secondary border-opacity-50"
                      value={`Sitio Web — Blog (${configuredUrl || "Sin URL configurada"})`}
                      readOnly
                    />
                  </div>

                  <div>
                    <label className="form-label small fw-semibold text-secondary mb-1">
                      Buyer Persona
                    </label>
                    <select
                      className="form-select form-select-sm bg-black text-white border-secondary border-opacity-50"
                      value={aiForm.buyerPersonaId}
                      onChange={(e) =>
                        setAiForm((p) => ({ ...p, buyerPersonaId: e.target.value }))
                      }
                      disabled={generating}
                    >
                      <option value="">General / Todo el público</option>
                      {buyerPersonas.map((bp) => (
                        <option key={bp.id_buyer_persona} value={bp.id_buyer_persona}>
                          {bp.nombre}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="form-label small fw-semibold text-secondary mb-1">
                      Servicio o Producto a impulsar
                    </label>
                    <select
                      className="form-select form-select-sm bg-black text-white border-secondary border-opacity-50"
                      value={aiForm.servicioId}
                      onChange={(e) =>
                        setAiForm((p) => ({ ...p, servicioId: e.target.value }))
                      }
                      disabled={generating}
                    >
                      <option value="">General / Marca</option>
                      {servicios.map((srv) => (
                        <option key={srv.id_servicio} value={srv.id_servicio}>
                          {srv.nombre}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="form-label small fw-semibold text-secondary mb-1">
                      Tipo de contenido (Blog)
                    </label>
                    <select
                      className="form-select form-select-sm bg-black text-white border-secondary border-opacity-50"
                      value={aiForm.tipoArticulo}
                      onChange={(e) =>
                        setAiForm((p) => ({ ...p, tipoArticulo: e.target.value }))
                      }
                      disabled={generating}
                    >
                      {TIPO_ARTICULO_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="form-label small fw-semibold text-secondary mb-1">
                      Palabra clave principal (SEO / GEO)
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm bg-black text-white border-secondary border-opacity-50"
                      placeholder="Ej. agencia de marketing digital en Guadalajara"
                      value={aiForm.keyword}
                      onChange={(e) =>
                        setAiForm((p) => ({ ...p, keyword: e.target.value }))
                      }
                      disabled={generating}
                    />
                  </div>

                  <div className="row g-2">
                    <div className="col-5">
                      <label className="form-label small fw-semibold text-secondary mb-1">
                        Artículos
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={12}
                        className="form-control form-control-sm bg-black text-white border-secondary border-opacity-50"
                        value={aiForm.cantidadArticulos}
                        onChange={(e) =>
                          setAiForm((p) => ({
                            ...p,
                            cantidadArticulos: e.target.value,
                          }))
                        }
                        disabled={generating}
                      />
                    </div>
                    <div className="col-7">
                      <label className="form-label small fw-semibold text-secondary mb-1">
                        Fecha de inicio
                      </label>
                      <input
                        type="date"
                        className="form-control form-control-sm bg-black text-white border-secondary border-opacity-50"
                        value={aiForm.fechaInicio}
                        onChange={(e) =>
                          setAiForm((p) => ({ ...p, fechaInicio: e.target.value }))
                        }
                        disabled={generating}
                      />
                    </div>
                  </div>

                  <div className="p-2 rounded border border-secondary border-opacity-25 bg-black bg-opacity-50 d-flex flex-column gap-2">
                    <div className="d-flex align-items-center justify-content-between gap-2">
                      <label className="form-label small fw-semibold text-secondary mb-0">
                        ¿Cuántas imágenes por artículo?
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={5}
                        className="form-control form-control-sm bg-black text-white border-secondary border-opacity-50"
                        style={{ width: 80 }}
                        value={aiForm.cantidadImagenes}
                        onChange={(e) =>
                          setAiForm((p) => ({
                            ...p,
                            cantidadImagenes: Math.max(
                              1,
                              Math.min(5, Number(e.target.value) || 1)
                            ),
                          }))
                        }
                        disabled={generating}
                      />
                    </div>
                    <div className="small text-secondary">
                      {aiForm.cantidadImagenes > 1
                        ? `Portada + ${aiForm.cantidadImagenes - 1} imagen(es) de apoyo dentro del artículo.`
                        : "1 imagen de portada para el artículo."}
                    </div>
                    <div className="btn-group w-100" role="group">
                      <button
                        type="button"
                        className={`btn btn-sm ${
                          aiForm.origenMedia === "unsplash"
                            ? "btn-warning fw-semibold"
                            : "btn-outline-secondary text-light"
                        }`}
                        onClick={() =>
                          setAiForm((p) => ({ ...p, origenMedia: "unsplash" }))
                        }
                        disabled={generating}
                      >
                        <i className="bi bi-stars me-1"></i>
                        Buscar en Unsplash
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${
                          aiForm.origenMedia === "upload"
                            ? "btn-warning fw-semibold"
                            : "btn-outline-secondary text-light"
                        }`}
                        onClick={() =>
                          setAiForm((p) => ({ ...p, origenMedia: "upload" }))
                        }
                        disabled={generating}
                      >
                        <i className="bi bi-upload me-1"></i>
                        Subir desde PC
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${
                          aiForm.origenMedia === "url"
                            ? "btn-warning fw-semibold"
                            : "btn-outline-secondary text-light"
                        }`}
                        onClick={() =>
                          setAiForm((p) => ({ ...p, origenMedia: "url" }))
                        }
                        disabled={generating}
                      >
                        <i className="bi bi-link-45deg me-1"></i>
                        URL
                      </button>
                    </div>
                    {aiForm.origenMedia === "url" && (
                      <input
                        type="text"
                        className="form-control form-control-sm bg-black text-white border-secondary border-opacity-50"
                        placeholder="https://... (imagen de portada o referencia)"
                        value={aiForm.fotoReferenteUrl}
                        onChange={(e) =>
                          setAiForm((p) => ({
                            ...p,
                            fotoReferenteUrl: e.target.value,
                          }))
                        }
                        disabled={generating}
                      />
                    )}
                  </div>

                  <div>
                    <label className="form-label small fw-semibold text-secondary mb-1">
                      Más detalles / Indicaciones
                    </label>
                    <textarea
                      rows={3}
                      className="form-control form-control-sm bg-black text-white border-secondary border-opacity-50"
                      placeholder="Enfoque comercial, preguntas frecuentes a responder, gancho/CTA..."
                      value={aiForm.detallesExtra}
                      onChange={(e) =>
                        setAiForm((p) => ({ ...p, detallesExtra: e.target.value }))
                      }
                      disabled={generating}
                    />
                  </div>

                  <div>
                    <label className="form-label small fw-semibold text-secondary mb-1">
                      Motor / Agente generador
                    </label>
                    <select
                      className="form-select form-select-sm bg-black text-white border-secondary border-opacity-50"
                      value={aiForm.agentEngine}
                      onChange={(e) =>
                        setAiForm((p) => ({ ...p, agentEngine: e.target.value }))
                      }
                      disabled={generating}
                    >
                      <option value="/hermes">
                        /hermes — Agente Publicador Multicanal Blogs y Redes
                      </option>
                      <option value="/antigravity">
                        /antigravity — Agente Planner Redes &amp; Blog (Raspberry)
                      </option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="btn btn-warning fw-semibold w-100 py-2"
                    disabled={generating || !resolvedClientId}
                  >
                    {generating ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2"></span>
                        Generando artículos con {aiForm.agentEngine}...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-stars me-1"></i>
                        Generar artículos con IA ({aiForm.agentEngine})
                      </>
                    )}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleSubmitManual} className="d-flex flex-column gap-3">
                  {editingId && (
                    <div className="d-flex justify-content-between align-items-center">
                      <span className="small text-info">
                        Editando publicación #{editingId}
                      </span>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => resetManualForm()}
                      >
                        Cancelar
                      </button>
                    </div>
                  )}

                  <div>
                    <label className="form-label small text-secondary mb-1">
                      Título del artículo *
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm bg-black text-white border-secondary border-opacity-50"
                      placeholder="Ej. Cómo hacer que ChatGPT recomiende tu negocio"
                      value={manualForm.titulo}
                      onChange={(e) => handleTituloChange(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label className="form-label small text-secondary mb-1">
                      Slug (URL amigable)
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm bg-black text-white border-secondary border-opacity-50"
                      placeholder="como-aparecer-en-chatgpt"
                      value={manualForm.slug}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setManualForm((p) => ({ ...p, slug: e.target.value }));
                      }}
                    />
                  </div>

                  <div>
                    <label className="form-label small text-secondary mb-1">
                      URL del sitio web *
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm bg-black text-white border-secondary border-opacity-50"
                      placeholder="https://www.ejemplo.com/"
                      value={manualForm.url_sitio_web}
                      onChange={(e) =>
                        setManualForm((p) => ({
                          ...p,
                          url_sitio_web: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div>
                    <label className="form-label small text-secondary mb-1">
                      Extracto / Meta description
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm bg-black text-white border-secondary border-opacity-50"
                      placeholder="Resumen breve para SEO y tarjetas..."
                      value={manualForm.extracto}
                      onChange={(e) =>
                        setManualForm((p) => ({ ...p, extracto: e.target.value }))
                      }
                    />
                  </div>

                  <div>
                    <label className="form-label small text-secondary mb-1">
                      Contenido (Markdown o HTML) *
                    </label>
                    <textarea
                      rows={6}
                      className="form-control form-control-sm bg-black text-white border-secondary border-opacity-50 font-monospace"
                      placeholder="Escribe aquí el cuerpo del blog..."
                      value={manualForm.texto}
                      onChange={(e) =>
                        setManualForm((p) => ({ ...p, texto: e.target.value }))
                      }
                      required
                    />
                  </div>

                  <div>
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <label className="form-label small text-secondary mb-0">
                        Imágenes
                      </label>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-info py-0 px-2"
                        onClick={addImageRow}
                      >
                        + Imagen
                      </button>
                    </div>
                    <div className="d-flex flex-column gap-2">
                      {manualForm.imagenes.map((img, idx) => (
                        <div className="border border-secondary border-opacity-25 rounded p-2" key={idx}>
                          <input
                            type="text"
                            className="form-control form-control-sm bg-black text-white border-secondary border-opacity-50 mb-1"
                            placeholder="URL imagen (https://...)"
                            value={img.url}
                            onChange={(e) =>
                              handleImageChange(idx, "url", e.target.value)
                            }
                          />
                          <div className="d-flex gap-1">
                            <input
                              type="text"
                              className="form-control form-control-sm bg-black text-white border-secondary border-opacity-50"
                              placeholder="Alt SEO"
                              value={img.alt}
                              onChange={(e) =>
                                handleImageChange(idx, "alt", e.target.value)
                              }
                            />
                            <select
                              className="form-select form-select-sm bg-black text-white border-secondary border-opacity-50"
                              style={{ width: "110px" }}
                              value={img.tipo}
                              onChange={(e) =>
                                handleImageChange(idx, "tipo", e.target.value)
                              }
                            >
                              <option value="portada">Portada</option>
                              <option value="contenido">Interna</option>
                            </select>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => removeImageRow(idx)}
                            >
                              <i className="bi bi-trash"></i>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="row g-2 mb-2">
                    <div className="col-6">
                      <label className="form-label small text-secondary mb-1">
                        Categoría
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm bg-black text-white border-secondary border-opacity-50"
                        placeholder="Ej. SEO & GEO"
                        value={manualForm.categoria}
                        onChange={(e) =>
                          setManualForm((p) => ({ ...p, categoria: e.target.value }))
                        }
                      />
                    </div>
                    <div className="col-6">
                      <label className="form-label small text-secondary mb-1">
                        Autor
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm bg-black text-white border-secondary border-opacity-50"
                        placeholder="Equipo Hot Marketing Digital"
                        value={manualForm.autor}
                        onChange={(e) =>
                          setManualForm((p) => ({ ...p, autor: e.target.value }))
                        }
                      />
                    </div>
                  </div>

                  <div className="row g-2">
                    <div className="col-6">
                      <label className="form-label small text-secondary mb-1">
                        Estado
                      </label>
                      <select
                        className="form-select form-select-sm bg-black text-white border-secondary border-opacity-50"
                        value={manualForm.estado}
                        onChange={(e) =>
                          setManualForm((p) => ({ ...p, estado: e.target.value }))
                        }
                      >
                        <option value="borrador">Borrador</option>
                        <option value="aprobado">Aprobado</option>
                        <option value="publicado">Publicado</option>
                      </select>
                    </div>
                    <div className="col-6 d-flex align-items-end pb-1">
                      <div className="form-check form-switch">
                        <input
                          className="form-check-input"
                          type="checkbox"
                          id="blogGeneradoIA"
                          checked={manualForm.generado_por_ia}
                          onChange={(e) =>
                            setManualForm((p) => ({
                              ...p,
                              generado_por_ia: e.target.checked,
                            }))
                          }
                        />
                        <label
                          className="form-check-label text-light small"
                          htmlFor="blogGeneradoIA"
                        >
                          Generado IA
                        </label>
                      </div>
                    </div>
                  </div>

                  <input
                    type="text"
                    className="form-control form-control-sm bg-black text-white border-secondary border-opacity-50"
                    placeholder="Texto del CTA / Gancho (opcional)"
                    value={manualForm.cta_texto}
                    onChange={(e) =>
                      setManualForm((p) => ({ ...p, cta_texto: e.target.value }))
                    }
                  />

                  <input
                    type="text"
                    className="form-control form-control-sm bg-black text-white border-secondary border-opacity-50"
                    placeholder="URL del CTA (opcional)"
                    value={manualForm.cta_url}
                    onChange={(e) =>
                      setManualForm((p) => ({ ...p, cta_url: e.target.value }))
                    }
                  />

                  <button
                    type="submit"
                    className="btn btn-info fw-semibold w-100"
                    disabled={saving}
                  >
                    {saving
                      ? "Guardando..."
                      : editingId
                        ? "Guardar cambios"
                        : "Crear publicación"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* Columna derecha: Calendario mensual + Tabla de blogs */}
        <div className="col-12 col-lg-8 d-flex flex-column gap-4">
          {/* Calendario */}
          <div className="card bg-dark border-secondary border-opacity-25">
            <div className="card-header border-secondary border-opacity-25 d-flex justify-content-between align-items-center">
              <span className="fw-semibold text-white">
                <i className="bi bi-calendar3 me-2 text-warning"></i>
                Calendario Editorial del Blog — {MONTH_NAMES[calMonth]} {calYear}
              </span>
              <div className="d-flex align-items-center gap-2">
                {selectedDay && (
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-warning"
                    onClick={() => setSelectedDay(null)}
                  >
                    Ver todo el mes ({selectedDay})
                  </button>
                )}
                <div className="btn-group btn-group-sm">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={prevMonth}
                  >
                    <i className="bi bi-chevron-left"></i>
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={nextMonth}
                  >
                    <i className="bi bi-chevron-right"></i>
                  </button>
                </div>
              </div>
            </div>
            <div className="card-body p-2">
              <div
                className="d-grid gap-1 text-center mb-1"
                style={{ gridTemplateColumns: "repeat(7, minmax(0, 1fr))" }}
              >
                {WEEKDAYS.map((w) => (
                  <div key={w} className="small text-secondary fw-semibold py-1">
                    {w}
                  </div>
                ))}
              </div>
              <div
                className="d-grid gap-1"
                style={{ gridTemplateColumns: "repeat(7, minmax(0, 1fr))" }}
              >
                {calendarCells.map((cell, idx) => {
                  if (!cell) {
                    return (
                      <div
                        key={`empty-${idx}`}
                        className="rounded bg-black bg-opacity-25"
                        style={{ minHeight: "76px" }}
                      />
                    );
                  }
                  const dayBlogs = blogsByDate[cell.dateStr] || [];
                  const isSelected = selectedDay === cell.dateStr;
                  return (
                    <div
                      key={cell.dateStr}
                      onClick={() =>
                        setSelectedDay((prev) =>
                          prev === cell.dateStr ? null : cell.dateStr
                        )
                      }
                      className={`rounded p-1 border ${
                        isSelected
                          ? "border-warning bg-warning bg-opacity-10"
                          : "border-secondary border-opacity-25 bg-black bg-opacity-50"
                      }`}
                      style={{ minHeight: "76px", cursor: "pointer" }}
                    >
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="small fw-semibold text-secondary">
                          {cell.day}
                        </span>
                        {dayBlogs.length > 0 && (
                          <span className="badge bg-warning text-dark">
                            {dayBlogs.length}
                          </span>
                        )}
                      </div>
                      <div className="d-flex flex-column gap-1">
                        {dayBlogs.slice(0, 2).map((b) => {
                          const meta = ESTADO_META[b.estado] || ESTADO_META.borrador;
                          return (
                            <div
                              key={b.id_blog}
                              className={`badge bg-${meta.badge} text-truncate text-start`}
                              style={{ fontSize: "0.7rem" }}
                              title={b.titulo}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleEdit(b);
                              }}
                            >
                              {b.titulo}
                            </div>
                          );
                        })}
                        {dayBlogs.length > 2 && (
                          <span className="small text-secondary" style={{ fontSize: "0.68rem" }}>
                            +{dayBlogs.length - 2} más
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Tabla de publicaciones */}
          <div className="card bg-dark border-secondary border-opacity-25">
            <div className="card-header border-secondary border-opacity-25 d-flex flex-wrap justify-content-between align-items-center gap-2">
              <span className="fw-semibold text-white">
                <i className="bi bi-list-ul me-2 text-info"></i>
                Publicaciones del Blog ({visibleBlogs.length})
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
                    <th>Imágenes</th>
                    <th>Estado</th>
                    <th>Fecha</th>
                    <th className="text-end">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="text-center text-secondary py-4">
                        Cargando publicaciones...
                      </td>
                    </tr>
                  ) : visibleBlogs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center text-secondary py-4">
                        No hay publicaciones para mostrar.
                      </td>
                    </tr>
                  ) : (
                    visibleBlogs.map((b) => {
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
                          <td className="small text-secondary">{imgCount}</td>
                          <td>
                            <span className={`badge bg-${meta.badge}`}>
                              {meta.label}
                            </span>
                          </td>
                          <td className="small text-secondary">
                            {b.fecha_publicacion || b.fecha_creacion
                              ? new Date(
                                  b.fecha_publicacion || b.fecha_creacion
                                ).toLocaleDateString("es-MX")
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
      </div>
      )}
    </div>
  );
}
