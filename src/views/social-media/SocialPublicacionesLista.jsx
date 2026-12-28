import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../services/api";
import { fetchUsdToMxnRate } from "../../services/exchangeRate";
import { useClient } from "../../context/ClientContext";
import HotTable from "../../componentes/HotTable";
import {
  CHANNEL_META,
  formatCostMxn,
  formatCostUsd,
  formatFechaEs,
  formatHora12h,
  mapDbRowToPost,
} from "./publicacionesUtils";

const ESTADO_META = {
  borrador: { label: "Borrador", badgeClass: "bg-secondary text-white" },
  programado: { label: "Programado", badgeClass: "bg-info text-dark" },
  publicado: { label: "Publicado", badgeClass: "bg-success text-white" },
};

export default function SocialPublicacionesLista() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { clients, selectedClientId } = useClient();

  const paramClienteId = searchParams.get("clienteId");
  const paramFecha = searchParams.get("fecha") || "";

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

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mxnRate, setMxnRate] = useState(null);
  const [filterFecha, setFilterFecha] = useState(paramFecha);
  const [filterCanal, setFilterCanal] = useState("todos");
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

  const fetchPosts = useCallback(async () => {
    if (!resolvedClientId) {
      setPosts([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.get(`/publicaciones-calendario/${resolvedClientId}`);
      const rows = Array.isArray(data) ? data : [];
      setPosts(rows.map(mapDbRowToPost));
    } catch (err) {
      toast.error(err.response?.data?.message || "No se pudieron cargar las publicaciones.");
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }, [resolvedClientId]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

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

  const filteredPosts = useMemo(() => {
    return posts.filter((p) => {
      if (filterFecha && p.fecha !== filterFecha) return false;
      if (filterCanal !== "todos" && p.canal !== filterCanal) return false;
      if (filterEstado !== "todos" && p.estado !== filterEstado) return false;
      return true;
    });
  }, [posts, filterFecha, filterCanal, filterEstado]);

  const totalCostUsd = useMemo(() => {
    let sum = 0;
    let hasAny = false;
    for (const p of filteredPosts) {
      if (typeof p.costo_usd === "number" && Number.isFinite(p.costo_usd)) {
        sum += p.costo_usd;
        hasAny = true;
      }
    }
    return hasAny ? sum : null;
  }, [filteredPosts]);

  const openDetail = useCallback(
    (post) => {
      const targetId = post.id_publicacion || post.id;
      const qs = new URLSearchParams();
      if (resolvedClientId) qs.set("clienteId", resolvedClientId);
      if (filterFecha) qs.set("fecha", filterFecha);
      navigate(
        `/crm/social-media/generar-contenido/publicaciones/${targetId}?${qs.toString()}`,
        {
          state: {
            post,
            clienteId: resolvedClientId,
            fecha: filterFecha,
          },
        }
      );
    },
    [navigate, resolvedClientId, filterFecha]
  );

  const columns = useMemo(
    () => [
      {
        key: "hook",
        label: "Publicación (Hook / Copy)",
        sticky: true,
        sortValue: (row) => row.hook || row.copy || "",
        headerStyle: { minWidth: 260, maxWidth: 360 },
        cellStyle: { minWidth: 260, maxWidth: 360 },
        render: (row) => (
          <div>
            <div className="fw-semibold text-truncate" style={{ maxWidth: 340 }}>
              {row.hook || row.titulo || "(Sin título)"}
            </div>
            {row.copy && (
              <div
                className="text-secondary text-truncate"
                style={{ maxWidth: 340, fontSize: "0.78rem" }}
              >
                {row.copy}
              </div>
            )}
          </div>
        ),
      },
      {
        key: "servicio_nombre",
        label: "Servicio / Producto",
        sortValue: (row) => row.servicio_nombre || "",
        render: (row) =>
          row.servicio_nombre ? (
            <span className="badge bg-info bg-opacity-15 text-info border border-info border-opacity-25">
              {row.servicio_nombre}
            </span>
          ) : (
            <span className="text-secondary small">General</span>
          ),
      },
      {
        key: "canal",
        label: "Red",
        sortValue: (row) => row.canal,
        render: (row) => {
          const ch = CHANNEL_META[row.canal] || CHANNEL_META.facebook;
          return (
            <span className={`badge ${ch.badgeClass}`}>
              <i className={`bi ${ch.icon} me-1`}></i>
              {ch.short}
            </span>
          );
        },
      },
      {
        key: "fecha",
        label: "Fecha y hora",
        sortValue: (row) => `${row.fecha || ""} ${row.hora || ""}`,
        render: (row) => (
          <div className="text-nowrap">
            <div className="small text-secondary">
              {row.fecha ? formatFechaEs(row.fecha) : "Sin fecha"}
            </div>
            <div className="fw-bold text-warning d-flex align-items-center gap-1" style={{ fontSize: "1rem" }}>
              <i className="bi bi-clock" style={{ fontSize: "0.85rem" }}></i>
              <span>{formatHora12h(row.hora)}</span>
            </div>
          </div>
        ),
      },
      {
        key: "buyer_persona",
        label: "Buyer Persona",
        render: (row) => (
          <span className="badge bg-primary bg-opacity-75 text-white">
            {row.buyer_persona || "General"}
          </span>
        ),
      },
      {
        key: "objetivo",
        label: "Objetivo",
        render: (row) => (
          <span className="badge bg-secondary text-white">
            {row.objetivo || "Atracción"}
          </span>
        ),
      },
      {
        key: "estado",
        label: "Estado",
        render: (row) => {
          const meta = ESTADO_META[row.estado] || ESTADO_META.borrador;
          return <span className={`badge ${meta.badgeClass}`}>{meta.label}</span>;
        },
      },
      {
        key: "tokens",
        label: "Tokens (In / Out)",
        align: "end",
        sortValue: (row) =>
          typeof row.tokens_input === "number" || typeof row.tokens_output === "number"
            ? (row.tokens_input || 0) + (row.tokens_output || 0)
            : -1,
        render: (row) => {
          const hasIn = typeof row.tokens_input === "number" && Number.isFinite(row.tokens_input);
          const hasOut = typeof row.tokens_output === "number" && Number.isFinite(row.tokens_output);
          if (!hasIn && !hasOut) {
            return <span className="text-secondary font-monospace small">—</span>;
          }
          return (
            <span className="text-nowrap font-monospace small text-light">
              {hasIn ? row.tokens_input.toLocaleString("es-MX") : "—"}
              <span className="text-secondary mx-1">/</span>
              {hasOut ? row.tokens_output.toLocaleString("es-MX") : "—"}
            </span>
          );
        },
      },
      {
        key: "costo_usd",
        label: "Costo (USD)",
        align: "end",
        sortValue: (row) =>
          typeof row.costo_usd === "number" ? row.costo_usd : -1,
        render: (row) => (
          <span className="text-nowrap font-monospace small text-warning">
            {formatCostUsd(row.costo_usd)}
          </span>
        ),
      },
      {
        key: "costo_mxn",
        label: mxnRate ? `Costo (MXN) · TC $${mxnRate.toFixed(2)}` : "Costo (MXN)",
        align: "end",
        sortValue: (row) =>
          typeof row.costo_usd === "number" && mxnRate
            ? row.costo_usd * mxnRate
            : -1,
        render: (row) => (
          <span className="text-nowrap font-monospace small text-info">
            {formatCostMxn(row.costo_usd, mxnRate)}
          </span>
        ),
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
          onClick={() => navigate("/crm/social-media/generar-contenido")}
        >
          <i className="bi bi-arrow-left me-1"></i>
          Volver al Calendario
        </button>

        <button
          type="button"
          className="btn btn-outline-secondary btn-sm"
          onClick={fetchPosts}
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
              <i className="bi bi-table text-warning"></i>
              <span>
                Publicaciones — {clientName}
              </span>
            </h4>
            <p className="text-secondary small mb-0">
              {filterFecha
                ? `Mostrando publicaciones del ${formatFechaEs(filterFecha)}. Haz clic en una fila para ver el detalle, editar o previsualizar en Facebook.`
                : "Mostrando todas las publicaciones guardadas del cliente. Haz clic en una fila para ver el detalle, editar o previsualizar en Facebook."}
            </p>
          </div>

          <div className="d-flex flex-wrap align-items-center gap-2">
            {totalCostUsd !== null && (
              <span
                className="badge bg-dark text-white border border-warning px-3 py-2 font-monospace"
                title="Costo acumulado de las publicaciones mostradas"
              >
                Costo total: {formatCostUsd(totalCostUsd)}
                {mxnRate ? ` · ${formatCostMxn(totalCostUsd, mxnRate)}` : ""}
              </span>
            )}
            <span className="badge bg-dark text-white border border-secondary px-3 py-2">
              {filteredPosts.length}{" "}
              {filteredPosts.length === 1 ? "publicación" : "publicaciones"}
            </span>
          </div>
        </div>
      </div>

      <div className="hot-card p-3 p-md-4">
        <HotTable
          columns={columns}
          data={filteredPosts}
          rowKey="id"
          loading={loading}
          loadingText="Cargando publicaciones..."
          emptyText={
            filterFecha
              ? "No hay publicaciones para esta fecha con los filtros seleccionados."
              : "No hay publicaciones para mostrar."
          }
          searchable={true}
          searchPlaceholder="Buscar por hook, copy, buyer persona, objetivo..."
          searchKeys={["hook", "copy", "titulo", "buyer_persona", "objetivo", "canal", "estado"]}
          onRowClick={openDetail}
          rowStyle={{ cursor: "pointer" }}
          rowTitle="Clic para ver el detalle de la publicación"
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
                value={filterCanal}
                onChange={(e) => setFilterCanal(e.target.value)}
                aria-label="Filtrar por red social"
              >
                <option value="todos">Todas las redes</option>
                {Object.entries(CHANNEL_META).map(([key, meta]) => (
                  <option key={key} value={key}>
                    {meta.label}
                  </option>
                ))}
              </select>

              <select
                className="form-select form-select-sm"
                style={{ width: 140 }}
                value={filterEstado}
                onChange={(e) => setFilterEstado(e.target.value)}
                aria-label="Filtrar por estado"
              >
                <option value="todos">Todos los estados</option>
                <option value="borrador">Borrador</option>
                <option value="programado">Programado</option>
                <option value="publicado">Publicado</option>
              </select>
            </div>
          }
        />
      </div>
    </div>
  );
}
