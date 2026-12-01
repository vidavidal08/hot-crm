import { useState } from "react";
import { useClient } from "../context/ClientContext";

export default function Clientes({ t }) {
  const { clients, selectedClientId, isAllClients } = useClient();
  const [search, setSearch] = useState("");

  const scopedClients = isAllClients
    ? clients
    : clients.filter((c) => String(c.id_cliente) === String(selectedClientId));

  const filtered = scopedClients.filter(
    (c) =>
      c.nombre_contacto.toLowerCase().includes(search.toLowerCase()) ||
      c.nombre_comercial.toLowerCase().includes(search.toLowerCase()) ||
      c.correo.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
        <div>
          <h3 className="fw-bold mb-1">
            <i className="bi bi-building-check text-warning me-2"></i>
            {t.clients}
          </h3>
          <p className="text-secondary small mb-0">
            Directorio de clientes y categorías de negocio
          </p>
        </div>

        <div className="d-flex gap-2">
          <input
            type="search"
            className="form-control"
            placeholder="Buscar cliente, empresa o correo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ maxWidth: "280px" }}
          />
          <button type="button" className="btn btn-hot-flame px-3 text-nowrap">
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
                <th>Nombre comercial</th>
                <th>Contacto</th>
                <th>Categoría</th>
                <th>Celular</th>
                <th>Correo</th>
                <th>País</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((client) => (
                <tr key={client.id_cliente}>
                  <td className="fw-semibold">{client.nombre_comercial}</td>
                  <td>{client.nombre_contacto}</td>
                  <td>
                    <span className="badge rounded-pill text-bg-dark border border-warning-subtle">
                      {client.categoria}
                    </span>
                  </td>
                  <td>{client.numero_celular}</td>
                  <td className="text-secondary">{client.correo}</td>
                  <td>{client.pais}</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan="6" className="text-center text-secondary py-4">
                    No se encontraron clientes con ese criterio.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
