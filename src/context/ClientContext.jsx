import { createContext, useContext, useMemo, useState } from "react";

const STORAGE_KEY = "hot_crm_selected_client";

const INITIAL_CLIENTS = [
  {
    id_cliente: 1,
    nombre_contacto: "Dra. Sofía Navarro",
    nombre_comercial: "Clínica Dental Aurora",
    rfc: "CNA210415AB1",
    numero_celular: "3312457890",
    correo: "contacto@clinicaaurora.mx",
    pais: "México",
    categoria: "Salud y Belleza",
  },
  {
    id_cliente: 2,
    nombre_contacto: "Ing. Carlos Méndez",
    nombre_comercial: "Inmobiliaria Torre Sur",
    rfc: "ITS190822KL4",
    numero_celular: "5548901234",
    correo: "ventas@torresur.com",
    pais: "México",
    categoria: "Bienes Raíces",
  },
];

const ClientContext = createContext();

export function ClientProvider({ children }) {
  const [clients, setClients] = useState(INITIAL_CLIENTS);
  const [selectedClientId, setSelectedClientId] = useState(
    () => localStorage.getItem(STORAGE_KEY) || "todos"
  );

  const selectClient = (clientId) => {
    const value = clientId ? String(clientId) : "todos";
    setSelectedClientId(value);
    localStorage.setItem(STORAGE_KEY, value);
  };

  const selectedClient = useMemo(() => {
    if (selectedClientId === "todos") return null;
    return clients.find((c) => String(c.id_cliente) === String(selectedClientId)) || null;
  }, [clients, selectedClientId]);

  const isAllClients = selectedClientId === "todos" || !selectedClient;

  return (
    <ClientContext.Provider
      value={{
        clients,
        setClients,
        selectedClientId: isAllClients ? "todos" : String(selectedClient.id_cliente),
        selectedClient,
        isAllClients,
        selectClient,
      }}
    >
      {children}
    </ClientContext.Provider>
  );
}

export const useClient = () => useContext(ClientContext);
