import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import Paginador from "../componentes/Paginador";
import { useClient } from "../context/ClientContext";

const INITIAL_FORM = {
  nombre_contacto: "",
  nombre_comercial: "",
  rfc: "",
  numero_celular: "",
  correo: "",
  pais: "México",
  id_categoria_negocio: "",
  notas: "",
};

export default function Clientes({ t }) {
  const navigate = useNavigate();
  const {
    clients,
    categories,
    loadingClients,
    selectedClientId,
    isAllClients,
    createClient,
    createCategory,
    refreshClients,
    refreshCategories,
  } = useClient();

  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);

  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [savingCategory, setSavingCategory] = useState(false);
  const [categorySearch, setCategorySearch] = useState("");
  const [categoryDropdownOpen, setCategoryDropdownOpen] = useState(false);

  const scopedClients = isAllClients
    ? clients
    : clients.filter((c) => String(c.id_cliente) === String(selectedClientId));

  const filtered = scopedClients.filter((c) => {
    const q = search.toLowerCase();
    return (
      (c.nombre_contacto || "").toLowerCase().includes(q) ||
      (c.nombre_comercial || "").toLowerCase().includes(q) ||
      (c.correo || "").toLowerCase().includes(q) ||
      (c.rfc || "").toLowerCase().includes(q)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleOpenModal = () => {
    setForm(INITIAL_FORM);
    setShowNewCategory(false);
    setNewCategoryName("");
    setCategorySearch("");
    setCategoryDropdownOpen(false);
    setShowModal(true);
    refreshCategories().catch(() => {});
  };

  const normalizeText = (str) =>
    (str || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

  const filteredCategories = categories.filter((cat) =>
    normalizeText(cat.nombre).includes(normalizeText(categorySearch))
  );

  const handleCreateCategory = async () => {
    if (!newCategoryName.trim()) {
      toast.error("Escribe el nombre de la categoría.");
      return;
    }
    setSavingCategory(true);
    try {
      const created = await createCategory({ nombre: newCategoryName.trim() });
      handleField("id_categoria_negocio", String(created.id_categoria_negocio));
      setCategorySearch(created.nombre);
      setNewCategoryName("");
      setShowNewCategory(false);
      setCategoryDropdownOpen(false);
      toast.success("Categoría creada.");
    } catch (error) {
      const msg = error.response?.data?.message;
      toast.error(Array.isArray(msg) ? msg.join(", ") : msg || "No se pudo crear la categoría.");
    } finally {
      setSavingCategory(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.nombre_contacto.trim()) {
      toast.error("El nombre de contacto es obligatorio.");
      return;
    }

    const payload = {
      nombre_contacto: form.nombre_contacto.trim(),
    };
    if (form.nombre_comercial.trim()) payload.nombre_comercial = form.nombre_comercial.trim();
    if (form.rfc.trim()) payload.rfc = form.rfc.trim().toUpperCase();
    if (form.numero_celular.trim()) payload.numero_celular = form.numero_celular.trim();
    if (form.correo.trim()) payload.correo = form.correo.trim().toLowerCase();
    if (form.pais.trim()) payload.pais = form.pais.trim();
    if (form.notas.trim()) payload.notas = form.notas.trim();
    if (form.id_categoria_negocio) {
      payload.id_categoria_negocio = Number(form.id_categoria_negocio);
    }

    setSaving(true);
    try {
      await createClient(payload);
      setShowModal(false);
      setCurrentPage(1);
      toast.success("Cliente dado de alta correctamente.");
    } catch (error) {
      const msg = error.response?.data?.message;
      toast.error(Array.isArray(msg) ? msg.join(", ") : msg || "Error al guardar el cliente.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
        <div>
          <h3 className="fw-bold mb-1">
            <i className="bi bi-building-check text-warning me-2"></i>
            {t.clients}
          </h3>
          <p className="text-secondary small mb-0">
            Directorio real de clientes conectado a PostgreSQL (<code>clientes</code>)
          </p>
        </div>

        <div className="d-flex flex-wrap gap-2">
          <input
            type="search"
            className="form-control"
            placeholder="Buscar cliente, empresa, RFC o correo..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            style={{ maxWidth: "280px" }}
          />
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={refreshClients}
            disabled={loadingClients}
            title="Recargar"
          >
            <i className="bi bi-arrow-clockwise"></i>
          </button>
          <button
            type="button"
            className="btn btn-hot-flame px-3 text-nowrap"
            onClick={handleOpenModal}
          >
            <i className="bi bi-plus-lg me-1"></i>
            Nuevo cliente
          </button>
        </div>
      </div>

      <div className="hot-card p-3 p-md-4">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr className="text-secondary small">
                <th>ID</th>
                <th>Nombre comercial</th>
                <th>Contacto</th>
                <th>RFC</th>
                <th>Categoría</th>
                <th>Celular</th>
                <th>Correo</th>
                <th>País</th>
                <th>Fecha alta</th>
                <th className="text-center">Información cliente</th>
              </tr>
            </thead>
            <tbody>
              {loadingClients ? (
                <tr>
                  <td colSpan="10" className="text-center text-secondary py-4">
                    Cargando clientes...
                  </td>
                </tr>
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan="10" className="text-center text-secondary py-4">
                    {clients.length === 0
                      ? 'Aún no hay clientes registrados. Haz clic en "Nuevo cliente" para dar de alta el primero.'
                      : "No se encontraron clientes con ese criterio."}
                  </td>
                </tr>
              ) : (
                paginated.map((client) => (
                  <tr key={client.id_cliente}>
                    <td className="text-secondary small">#{client.id_cliente}</td>
                    <td className="fw-semibold">{client.nombre_comercial || "—"}</td>
                    <td>{client.nombre_contacto}</td>
                    <td className="small text-secondary">{client.rfc || "—"}</td>
                    <td>
                      {client.categoria ? (
                        <span className="badge rounded-pill text-bg-dark border border-warning-subtle">
                          {client.categoria}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="text-nowrap">{client.numero_celular || "—"}</td>
                    <td className="text-secondary">{client.correo || "—"}</td>
                    <td>{client.pais || "—"}</td>
                    <td className="small text-secondary text-nowrap">
                      {client.fecha_alta
                        ? new Date(client.fecha_alta).toLocaleDateString("es-MX")
                        : "—"}
                    </td>
                    <td className="text-center">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-info"
                        onClick={() => navigate(`/crm/clientes/${client.id_cliente}/detalle`)}
                        title="Ver detalles y conocimiento del negocio"
                        aria-label="Información cliente"
                      >
                        <i className="bi bi-eye"></i>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Paginador
          totalItems={filtered.length}
          currentPage={safePage}
          pageSize={pageSize}
          pageSizeOptions={[5, 10, 20]}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
        />
      </div>

      {showModal && (
        <>
          <div className="modal-backdrop fade show" onClick={() => setShowModal(false)}></div>
          <div className="modal fade show d-block" tabIndex="-1" role="dialog">
            <div className="modal-dialog modal-lg modal-dialog-centered">
              <div className="modal-content hot-card border border-warning-subtle">
                <div className="modal-header">
                  <h5 className="modal-title fw-bold">
                    <i className="bi bi-person-plus-fill text-warning me-2"></i>
                    Nuevo cliente
                  </h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setShowModal(false)}
                    aria-label="Cerrar"
                  ></button>
                </div>

                <form onSubmit={handleSubmit}>
                  <div className="modal-body">
                    <div className="row g-3">
                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">
                          Nombre de contacto <span className="text-danger">*</span>
                        </label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="Ej. Dra. Sofía Navarro"
                          value={form.nombre_contacto}
                          onChange={(e) => handleField("nombre_contacto", e.target.value)}
                          required
                        />
                      </div>

                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">Nombre comercial</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="Ej. Clínica Dental Aurora"
                          value={form.nombre_comercial}
                          onChange={(e) => handleField("nombre_comercial", e.target.value)}
                        />
                      </div>

                      <div className="col-12 col-md-4">
                        <label className="form-label small fw-semibold">RFC</label>
                        <input
                          type="text"
                          className="form-control text-uppercase"
                          placeholder="Ej. CNA210415AB1"
                          value={form.rfc}
                          onChange={(e) => handleField("rfc", e.target.value)}
                        />
                      </div>

                      <div className="col-12 col-md-4">
                        <label className="form-label small fw-semibold">Número de celular</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="Ej. 3312457890"
                          value={form.numero_celular}
                          onChange={(e) => handleField("numero_celular", e.target.value)}
                        />
                      </div>

                      <div className="col-12 col-md-4">
                        <label className="form-label small fw-semibold">Correo electrónico</label>
                        <input
                          type="email"
                          className="form-control"
                          placeholder="contacto@empresa.com"
                          value={form.correo}
                          onChange={(e) => handleField("correo", e.target.value)}
                        />
                      </div>

                      <div className="col-12 col-md-5">
                        <label className="form-label small fw-semibold">País</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="México"
                          value={form.pais}
                          onChange={(e) => handleField("pais", e.target.value)}
                        />
                      </div>

                      <div className="col-12 col-md-7">
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <label className="form-label small fw-semibold mb-0">
                            Categoría de negocio
                          </label>
                          <button
                            type="button"
                            className="btn btn-link btn-sm p-0 text-warning text-decoration-none"
                            onClick={() => setShowNewCategory((v) => !v)}
                          >
                            {showNewCategory ? "Cancelar" : "+ Nueva categoría"}
                          </button>
                        </div>

                        {showNewCategory ? (
                          <div className="input-group">
                            <input
                              type="text"
                              className="form-control"
                              placeholder="Nombre de la categoría"
                              value={newCategoryName}
                              onChange={(e) => setNewCategoryName(e.target.value)}
                            />
                            <button
                              type="button"
                              className="btn btn-outline-warning"
                              onClick={handleCreateCategory}
                              disabled={savingCategory}
                            >
                              {savingCategory ? "..." : "Guardar"}
                            </button>
                          </div>
                        ) : (
                          <div className="position-relative">
                            <div className="input-group">
                              <input
                                type="text"
                                className="form-control"
                                placeholder="Escribe para filtrar categoría..."
                                value={categorySearch}
                                onFocus={() => setCategoryDropdownOpen(true)}
                                onBlur={() => {
                                  setTimeout(() => setCategoryDropdownOpen(false), 150);
                                }}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setCategorySearch(val);
                                  setCategoryDropdownOpen(true);
                                  if (!val.trim()) {
                                    handleField("id_categoria_negocio", "");
                                  }
                                }}
                              />
                              {(categorySearch || form.id_categoria_negocio) && (
                                <button
                                  type="button"
                                  className="btn btn-outline-secondary"
                                  title="Limpiar categoría"
                                  onClick={() => {
                                    setCategorySearch("");
                                    handleField("id_categoria_negocio", "");
                                    setCategoryDropdownOpen(true);
                                  }}
                                >
                                  <i className="bi bi-x-lg"></i>
                                </button>
                              )}
                              <button
                                type="button"
                                className="btn btn-outline-secondary"
                                onClick={() => setCategoryDropdownOpen((v) => !v)}
                                aria-label="Desplegar categorías"
                              >
                                <i className="bi bi-chevron-down"></i>
                              </button>
                            </div>

                            {categoryDropdownOpen && (
                              <div
                                className="list-group position-absolute w-100 shadow-lg mt-1"
                                style={{
                                  zIndex: 1060,
                                  maxHeight: "220px",
                                  overflowY: "auto",
                                }}
                              >
                                <button
                                  type="button"
                                  className={`list-group-item list-group-item-action small ${
                                    !form.id_categoria_negocio ? "active" : ""
                                  }`}
                                  onMouseDown={() => {
                                    handleField("id_categoria_negocio", "");
                                    setCategorySearch("");
                                    setCategoryDropdownOpen(false);
                                  }}
                                >
                                  Sin categoría
                                </button>
                                {filteredCategories.length === 0 ? (
                                  <div className="list-group-item small text-secondary">
                                    No se encontraron categorías con ese filtro.
                                  </div>
                                ) : (
                                  filteredCategories.map((cat) => (
                                    <button
                                      key={cat.id_categoria_negocio}
                                      type="button"
                                      className={`list-group-item list-group-item-action small ${
                                        String(form.id_categoria_negocio) ===
                                        String(cat.id_categoria_negocio)
                                          ? "active"
                                          : ""
                                      }`}
                                      onMouseDown={() => {
                                        handleField(
                                          "id_categoria_negocio",
                                          String(cat.id_categoria_negocio)
                                        );
                                        setCategorySearch(cat.nombre);
                                        setCategoryDropdownOpen(false);
                                      }}
                                    >
                                      {cat.nombre}
                                    </button>
                                  ))
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="col-12">
                        <label className="form-label small fw-semibold">Notas</label>
                        <textarea
                          rows={2}
                          className="form-control"
                          placeholder="Observaciones o detalles del cliente..."
                          value={form.notas}
                          onChange={(e) => handleField("notas", e.target.value)}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="modal-footer">
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => setShowModal(false)}
                      disabled={saving}
                    >
                      Cancelar
                    </button>
                    <button type="submit" className="btn btn-hot-flame px-4" disabled={saving}>
                      {saving ? "Guardando..." : "Guardar cliente"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
