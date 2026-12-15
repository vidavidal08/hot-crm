import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import Paginador from "../../componentes/Paginador";
import { useClient } from "../../context/ClientContext";
import api from "../../services/api";

export default function HotScannerZona() {
  const { clients, selectedClientId, selectedClient, isAllClients, selectClient } = useClient();

  const [form, setForm] = useState({
    query: "",
    ciudad: "",
    pais: "México",
    limite: 20,
  });

  const [results, setResults] = useState([]);
  const [savedProspects, setSavedProspects] = useState([]);
  const [activeTab, setActiveTab] = useState("results");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [loading, setLoading] = useState(false);
  const [loadingSaved, setLoadingSaved] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);

  const loadSavedProspects = useCallback(async () => {
    setLoadingSaved(true);
    try {
      const params = !isAllClients && selectedClientId ? { id_cliente: selectedClientId } : {};
      const res = await api.get("/business-scraper/prospectos", { params });
      setSavedProspects(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error("Error cargando prospeccion_google_maps:", error);
    } finally {
      setLoadingSaved(false);
    }
  }, [isAllClients, selectedClientId]);

  useEffect(() => {
    loadSavedProspects();
  }, [loadSavedProspects]);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const buildPayload = () => {
    const payload = {
      limite: Math.min(Math.max(Number(form.limite) || 20, 1), 60),
    };
    if (form.query.trim()) payload.query = form.query.trim();
    if (form.ciudad.trim()) payload.ciudad = form.ciudad.trim();
    if (form.pais.trim()) payload.pais = form.pais.trim();
    if (!isAllClients && selectedClientId) {
      payload.id_cliente = Number(selectedClientId);
    }
    return payload;
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!form.query.trim() && !form.ciudad.trim()) {
      toast.error('Ingresa una búsqueda en "Query" (ej. "dentistas en Michoacán").');
      return;
    }

    setLoading(true);
    try {
      const payload = buildPayload();
      const response = await api.post("/business-scraper/search", payload);
      const data = Array.isArray(response.data) ? response.data : [];
      setResults(data);
      setActiveTab("results");
      setCurrentPage(1);

      if (data.length === 0) {
        toast("No se encontraron negocios para esa búsqueda.");
      } else {
        toast.success(`Se encontraron y guardaron ${data.length} negocios.`);
        loadSavedProspects();
      }
    } catch (error) {
      const msg = error.response?.data?.message;
      toast.error(
        Array.isArray(msg) ? msg.join(", ") : msg || "Error al consultar Google Maps."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleExportCsv = async () => {
    if (!form.query.trim() && !form.ciudad.trim()) {
      toast.error("Ingresa los parámetros de búsqueda para exportar CSV.");
      return;
    }

    setExportingCsv(true);
    try {
      const payload = buildPayload();
      const response = await api.post("/business-scraper/search/csv", payload, {
        responseType: "blob",
      });

      const blob = new Blob([response.data], { type: "text/csv;charset=utf-8;" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `leads_google_maps_${Date.now()}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success("CSV descargado correctamente.");
    } catch (error) {
      toast.error("No se pudo descargar el CSV.");
    } finally {
      setExportingCsv(false);
    }
  };

  const displayedRows = activeTab === "results" ? results : savedProspects;
  const totalPages = Math.max(1, Math.ceil(displayedRows.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRows = displayedRows.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
        <div>
          <h3 className="fw-bold mb-1">
            <i className="bi bi-geo-alt-fill text-warning me-2"></i>
            Hot Scanner · Búsqueda por zona (Google Maps)
          </h3>
          <p className="text-secondary small mb-0">
            Extrae negocios desde Google Places API y guárdalos automáticamente en{" "}
            <code>prospeccion_google_maps</code>.
          </p>
        </div>

        <div className="d-flex align-items-center gap-2">
          <label className="small text-secondary fw-semibold mb-0">Cliente:</label>
          <select
            className="form-select form-select-sm"
            style={{ minWidth: "220px" }}
            value={selectedClientId}
            onChange={(e) => selectClient(e.target.value)}
          >
            <option value="todos">Sin cliente específico (General)</option>
            {clients.map((c) => (
              <option key={c.id_cliente} value={c.id_cliente}>
                #{c.id_cliente} · {c.nombre_comercial || c.nombre_contacto}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="hot-card p-4 mb-4">
        <form onSubmit={handleSearch}>
          <div className="row g-3">
            <div className="col-12 col-md-5">
              <label className="form-label small fw-semibold">
                Query (Búsqueda libre)
              </label>
              <input
                type="text"
                className="form-control"
                placeholder="Ej. dentistas en Michoacán"
                value={form.query}
                onChange={(e) => handleChange("query", e.target.value)}
              />
            </div>

            <div className="col-12 col-md-3">
              <label className="form-label small fw-semibold">Ciudad / Estado</label>
              <input
                type="text"
                className="form-control"
                placeholder="Ej. Michoacán"
                value={form.ciudad}
                onChange={(e) => handleChange("ciudad", e.target.value)}
              />
            </div>

            <div className="col-12 col-md-2">
              <label className="form-label small fw-semibold">País</label>
              <input
                type="text"
                className="form-control"
                placeholder="Ej. México"
                value={form.pais}
                onChange={(e) => handleChange("pais", e.target.value)}
              />
            </div>

            <div className="col-12 col-md-2">
              <label className="form-label small fw-semibold">Límite (1-60)</label>
              <input
                type="number"
                min={1}
                max={60}
                className="form-control"
                value={form.limite}
                onChange={(e) => handleChange("limite", e.target.value)}
              />
            </div>
          </div>

          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-4">
            <div className="small text-secondary">
              {selectedClient ? (
                <span>
                  Se guardará vinculado al cliente{" "}
                  <strong>
                    #{selectedClient.id_cliente} ({selectedClient.nombre_comercial})
                  </strong>
                  .
                </span>
              ) : (
                <span>Se guardará en la tabla sin cliente asignado (general).</span>
              )}
            </div>

            <div className="d-flex gap-2">
              <button
                type="button"
                className="btn btn-outline-success"
                onClick={handleExportCsv}
                disabled={exportingCsv || loading}
              >
                <i className="bi bi-file-earmark-spreadsheet me-1"></i>
                {exportingCsv ? "Exportando..." : "Exportar CSV"}
              </button>

              <button
                type="submit"
                className="btn btn-hot-flame px-4"
                disabled={loading}
              >
                <i className="bi bi-search me-2"></i>
                {loading ? "Buscando..." : "Buscar y Guardar"}
              </button>
            </div>
          </div>
        </form>
      </div>

      <div className="hot-card p-4">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <div className="btn-group" role="group">
            <button
              type="button"
              className={`btn btn-sm ${
                activeTab === "results" ? "btn-warning fw-semibold" : "btn-outline-secondary"
              }`}
              onClick={() => {
                setActiveTab("results");
                setCurrentPage(1);
              }}
            >
              Última búsqueda ({results.length})
            </button>
            <button
              type="button"
              className={`btn btn-sm ${
                activeTab === "saved" ? "btn-warning fw-semibold" : "btn-outline-secondary"
              }`}
              onClick={() => {
                setActiveTab("saved");
                setCurrentPage(1);
              }}
            >
              Guardados en BD ({savedProspects.length})
            </button>
          </div>

          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            onClick={loadSavedProspects}
            disabled={loadingSaved}
          >
            <i className="bi bi-arrow-clockwise me-1"></i>
            {loadingSaved ? "Actualizando..." : "Recargar BD"}
          </button>
        </div>

        {displayedRows.length === 0 ? (
          <div className="text-center text-secondary py-5 small">
            {activeTab === "results"
              ? "Realiza una búsqueda para ver los resultados de Google Maps aquí."
              : "Aún no hay prospectos guardados en prospeccion_google_maps para esta selección."}
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle small mb-0">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Tipo de negocio</th>
                  <th>Dirección</th>
                  <th>Teléfono</th>
                  <th>Sitio web</th>
                  <th>Valoración</th>
                  <th>Reseñas</th>
                  <th>Ciudad</th>
                  <th>País</th>
                </tr>
              </thead>
              <tbody>
                {paginatedRows.map((item, idx) => (
                  <tr key={item.id || `${item.nombre}-${idx}`}>
                    <td className="fw-semibold">{item.nombre}</td>
                    <td>
                      <span className="badge text-bg-secondary">
                        {item.tipo_negocio || "—"}
                      </span>
                    </td>
                    <td style={{ minWidth: "220px" }}>{item.direccion || "—"}</td>
                    <td className="text-nowrap">{item.telefono || "—"}</td>
                    <td style={{ maxWidth: "220px" }}>
                      {item.web ? (
                        <a
                          href={item.web}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={item.web}
                          className="text-info text-decoration-none d-inline-flex align-items-center gap-1 text-truncate"
                          style={{ maxWidth: "200px" }}
                        >
                          <i className="bi bi-box-arrow-up-right flex-shrink-0"></i>
                          <span className="text-truncate">{item.web}</span>
                        </a>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="text-nowrap">
                      {item.valoracion !== null && item.valoracion !== undefined ? (
                        <span className="text-warning fw-semibold">
                          ★ {item.valoracion}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td>{item.num_resenas ?? 0}</td>
                    <td>{item.ciudad || "—"}</td>
                    <td>{item.pais || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Paginador
          totalItems={displayedRows.length}
          currentPage={safePage}
          pageSize={pageSize}
          pageSizeOptions={[5, 10, 20]}
          onPageChange={setCurrentPage}
          onPageSizeChange={(newSize) => {
            setPageSize(newSize);
            setCurrentPage(1);
          }}
        />
      </div>
    </div>
  );
}
