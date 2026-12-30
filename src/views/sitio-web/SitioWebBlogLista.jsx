import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../services/api";
import { useClient } from "../../context/ClientContext";
import HotTable from "../../componentes/HotTable";
import { fetchUsdToMxnRate } from "../../services/exchangeRate";
import {
  formatCostMxn,
  formatCostUsd,
  formatFechaEs,
} from "../social-media/publicacionesUtils";

const ESTADO_META = {
  borrador: { label: "Borrador", badgeClass: "bg-secondary text-white" },
  aprobado: { label: "Aprobado", badgeClass: "bg-info text-dark" },
  publicado: { label: "Publicado", badgeClass: "bg-success text-white" },
};

function getBlogDateStr(blog) {
  const raw = blog?.fecha_publicacion || blog?.fecha_creacion;
  return raw ? String(raw).slice(0, 10) : "";
}

export default function SitioWebBlogLista() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { clients, selectedClientId } = useClient();

  const paramClienteId = searchParams.get("clienteId");
  const paramFecha = searchParams.get("fecha") || "";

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

  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mxnRate, setMxnRate] = useState(null);
  const [filterFecha, setFilterFecha] = useState(paramFecha);
  const [filterEstado, setFilterEstado] = useState("todos");

  useEffect(() => {
    setFilterFecha(paramFecha);
  }, [paramFecha]);

  useEffect(() => {
    let active = true;
    fetchUsdToMxnRate()
      .then((rate) => {
        if (active) setMxnRate(rate);
      })
      .catch(() => {
        // Si falla el tipo de cambio, se muestra "-" en MXN
      });
    return () => {
      active = false;
    };
  }, []);

  const fetchBlogs = useCallback(async () => {
    if (!resolvedClientId) {
      setBlogs([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.get("/blogs", {
        params: { limit: 100, idCliente: resolvedClientId },
      });
      const list = Array.isArray(data?.blogs) ? data.blogs : [];
      setBlogs(list);
    } catch (err) {
      toast.error(
        err?.response?.data?.message ||
          "No se pudieron cargar las publicaciones del blog."
      );
      setBlogs([]);
    } finally {
      setLoading(false);
    }
  }, [resolvedClientId]);

  useEffect(() => {
    fetchBlogs();
  }, [fetchBlogs]);

  const handleFechaChange = (val) => {
    setFilterFecha(val);
    const next = new URLSearchParams(searchParams);
    if (val) {
      next.set("fecha", val);
    } else {
      next.delete("fecha");
    }
    if (resolvedClientId) next.set("clienteId", resolvedClientId);
    setSearchParams(next, { replace: true });
  };

  const filteredBlogs = useMemo(() => {
    return blogs.filter((b) => {
      if (filterFecha && getBlogDateStr(b) !== filterFecha) return false;
      if (filterEstado !== "todos" && b.estado !== filterEstado) return false;
      return true;
    });
  }, [blogs, filterFecha, filterEstado]);

  const openDetail = useCallback(
    (blog) => {
      const targetId = blog.id_blog;
      const qs = new URLSearchParams();
      if (resolvedClientId) qs.set("clienteId", resolvedClientId);
      if (filterFecha) qs.set("fecha", filterFecha);
      navigate(`/crm/sitio-web/blog/publicaciones/${targetId}?${qs.toString()}`, {
        state: {
          blog,
          clienteId: resolvedClientId,
          fecha: filterFecha,
        },
      });
    },
    [navigate, resolvedClientId, filterFecha]
  );

  const columns = useMemo(
    () => [
      {
        key: "titulo",
        label: "Artículo (Título / Slug)",
        sticky: true,
        sortValue: (row) => row.titulo || "",
        headerStyle: { minWidth: 260, maxWidth: 380 },
        cellStyle: { minWidth: 260, maxWidth: 380 },
        render: (row) => (
          <div>
            <div className="fw-semibold text-truncate" style={{ maxWidth: 360 }}>
              {row.titulo || "(Sin título)"}
              {row.generado_por_ia && (
                <span className="badge bg-info bg-opacity-25 text-info ms-2">
                  IA
                </span>
              )}
            </div>
            {row.slug && (
              <div
                className="text-secondary text-truncate"
                style={{ maxWidth: 360, fontSize: "0.78rem" }}
              >
                /{row.slug}
              </div>
            )}
          </div>
        ),
      },
      {
        key: "categoria",
        label: "Categoría",
        sortValue: (row) => row.categoria || "",
        render: (row) =>
          row.categoria ? (
            <span className="badge bg-info bg-opacity-25 text-info border border-info border-opacity-25">
              {row.categoria}
            </span>
          ) : (
            <span className="text-secondary small">General</span>
          ),
      },
      {
        key: "autor",
        label: "Autor",
        sortValue: (row) => row.autor || "",
        render: (row) => (
          <span className="small text-light">
            {row.autor || "Equipo Hot Marketing Digital"}
          </span>
        ),
      },
      {
        key: "fecha",
        label: "Fecha",
        sortValue: (row) => getBlogDateStr(row),
        render: (row) => {
          const d = getBlogDateStr(row);
          return (
            <div className="text-nowrap small text-secondary">
              {d ? formatFechaEs(d) : "Sin fecha"}
            </div>
          );
        },
      },
      {
        key: "imagenes",
        label: "Imágenes",
        align: "center",
        sortValue: (row) => (Array.isArray(row.imagenes) ? row.imagenes.length : 0),
        render: (row) => {
          const count = Array.isArray(row.imagenes) ? row.imagenes.length : 0;
          return <span className="badge bg-dark border border-secondary">{count}</span>;
        },
      },
      {
        key: "estado",
        label: "Estado",
        sortValue: (row) => row.estado || "",
        render: (row) => {
          const meta = ESTADO_META[row.estado] || ESTADO_META.borrador;
          return <span className={`badge ${meta.badgeClass}`}>{meta.label}</span>;
        },
      },
      {
        key: "costo_usd",
        label: "Costo (USD)",
        align: "end",
        sortValue: (row) =>
          row.costo_usd !== null && row.costo_usd !== undefined
            ? Number(row.costo_usd)
            : -1,
        render: (row) => {
          const cost =
            row.costo_usd !== null && row.costo_usd !== undefined
              ? Number(row.costo_usd)
              : null;
          return (
            <span className="small text-nowrap text-light">
              {formatCostUsd(cost)}
            </span>
          );
        },
      },
      {
        key: "costo_mxn",
        label: "Costo (MXN)",
        align: "end",
        sortValue: (row) =>
          row.costo_usd !== null && row.costo_usd !== undefined && mxnRate
            ? Number(row.costo_usd) * mxnRate
            : -1,
        render: (row) => {
          const cost =
            row.costo_usd !== null && row.costo_usd !== undefined
              ? Number(row.costo_usd)
              : null;
          return (
            <span className="small text-nowrap text-warning fw-semibold">
              {formatCostMxn(cost, mxnRate)}
            </span>
          );
        },
      },
      {
        key: "acciones",
        label: "Detalle",
        align: "end",
        sortable: false,
        render: (row) => (
          <button
            type="button"
            className="btn btn-sm btn-outline-warning text-nowrap"
            onClick={(e) => {
              e.stopPropagation();
              openDetail(row);
            }}
          >
            <i className="bi bi-box-arrow-up-right me-1"></i>
            Ver detalle
          </button>
        ),
      },
    ],
    [openDetail, mxnRate]
  );

  const clientName =
    activeClient?.nombre_comercial ||
    activeClient?.nombre_negocio ||
    activeClient?.nombre_contacto ||
    (resolvedClientId ? `Cliente #${resolvedClientId}` : "Sin cliente");

  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm"
          onClick={() => navigate("/crm/sitio-web/blog")}
        >
          <i className="bi bi-arrow-left me-1"></i>
          Volver al Calendario
        </button>

        <button
          type="button"
          className="btn btn-outline-secondary btn-sm"
          onClick={fetchBlogs}
          disabled={loading}
        >
          <i className={`bi bi-arrow-clockwise me-1 ${loading ? "spin" : ""}`}></i>
          Actualizar
        </button>
      </div>

      <div className="hot-card p-3 p-md-4 mb-4">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div>
            <h4 className="fw-bold mb-1 d-flex align-items-center gap-2">
              <i className="bi bi-journal-richtext text-warning"></i>
              <span>Publicaciones del Blog — {clientName}</span>
            </h4>
            <p className="text-secondary small mb-0">
              {filterFecha
                ? `Mostrando artículos del ${formatFechaEs(filterFecha)}. Haz clic en una fila para ver el detalle o editar.`
                : "Mostrando todos los artículos guardados del cliente. Haz clic en una fila para ver el detalle o editar."}
            </p>
          </div>

          <span className="badge bg-dark text-white border border-secondary px-3 py-2">
            {filteredBlogs.length}{" "}
            {filteredBlogs.length === 1 ? "artículo" : "artículos"}
          </span>
        </div>
      </div>

      <div className="hot-card p-3 p-md-4">
        <HotTable
          columns={columns}
          data={filteredBlogs}
          rowKey="id_blog"
          loading={loading}
          loadingText="Cargando artículos del blog..."
          emptyText={
            filterFecha
              ? "No hay artículos para esta fecha con los filtros seleccionados."
              : "No hay artículos para mostrar."
          }
          searchable={true}
          searchPlaceholder="Buscar por título, slug, categoría, autor..."
          searchKeys={["titulo", "slug", "categoria", "autor", "extracto", "estado"]}
          onRowClick={openDetail}
          rowStyle={{ cursor: "pointer" }}
          rowTitle="Clic para ver el detalle del artículo"
          toolbarRight={
            <div className="d-flex flex-wrap align-items-center gap-2">
              <div className="d-flex align-items-center gap-1">
                <input
                  type="date"
                  className="form-control form-control-sm"
                  style={{ width: 150 }}
                  value={filterFecha}
                  onChange={(e) => handleFechaChange(e.target.value)}
                  title="Filtrar por fecha"
                />
                {filterFecha && (
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    onClick={() => handleFechaChange("")}
                    title="Ver todas las fechas"
                  >
                    Todas
                  </button>
                )}
              </div>

              <select
                className="form-select form-select-sm"
                style={{ width: 145 }}
                value={filterEstado}
                onChange={(e) => setFilterEstado(e.target.value)}
                aria-label="Filtrar por estado"
              >
                <option value="todos">Todos los estados</option>
                <option value="borrador">Borrador</option>
                <option value="aprobado">Aprobado</option>
                <option value="publicado">Publicado</option>
              </select>
            </div>
          }
        />
      </div>
    </div>
  );
}
