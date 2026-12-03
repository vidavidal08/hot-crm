import { useClient } from "../../context/ClientContext";

export default function ClientHeaderBar({ sidebarCollapsed = false, onToggleSidebar }) {
  const { clients, selectedClientId, selectedClient, isAllClients, selectClient } = useClient();

  return (
    <header className="hot-context-header px-3 px-lg-4 py-2 d-flex flex-wrap align-items-center justify-content-between gap-2">
      <div className="d-flex align-items-center gap-2">
        {onToggleSidebar && (
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm d-none d-lg-inline-flex align-items-center justify-content-center"
            onClick={onToggleSidebar}
            title={sidebarCollapsed ? "Mostrar menú" : "Contraer menú"}
            aria-label={sidebarCollapsed ? "Mostrar menú" : "Contraer menú"}
          >
            <i className="bi bi-list fs-5"></i>
          </button>
        )}
        <span className="badge rounded-pill text-bg-dark border border-warning-subtle px-3 py-2">
          <i className="bi bi-briefcase-fill text-warning me-2"></i>
          {isAllClients ? "Vista global: Todos los clientes" : `Cliente activo: ${selectedClient.nombre_comercial}`}
        </span>
      </div>

      <div className="d-flex align-items-center gap-2">
        <label htmlFor="global-client-select" className="small fw-semibold text-secondary mb-0 text-nowrap">
          Cliente:
        </label>
        <select
          id="global-client-select"
          className="form-select form-select-sm"
          style={{ minWidth: "230px" }}
          value={selectedClientId}
          onChange={(e) => selectClient(e.target.value)}
        >
          <option value="todos">Todos</option>
          {clients.map((client) => (
            <option key={client.id_cliente} value={String(client.id_cliente)}>
              {client.nombre_comercial}
            </option>
          ))}
        </select>
      </div>
    </header>
  );
}
