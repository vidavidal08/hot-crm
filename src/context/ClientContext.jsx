import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import api from "../services/api";
import categoriasService from "../services/categoriasService";
import { useAuth } from "./AuthContext";

const STORAGE_KEY = "hot_crm_selected_client";

const ClientContext = createContext();

export function ClientProvider({ children }) {
  const { user } = useAuth();
  const [clients, setClients] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loadingClients, setLoadingClients] = useState(false);
  const [selectedClientId, setSelectedClientId] = useState(
    () => localStorage.getItem(STORAGE_KEY) || "todos"
  );

  const selectClient = (clientId) => {
    const value = clientId ? String(clientId) : "todos";
    setSelectedClientId(value);
    localStorage.setItem(STORAGE_KEY, value);
  };

  const refreshClients = useCallback(async () => {
    if (!user) {
      setClients([]);
      setCategories([]);
      return;
    }

    setLoadingClients(true);
    try {
      const [clientsRes, catsData] = await Promise.all([
        api.get("/clientes"),
        categoriasService.getCategorias(),
      ]);
      setClients(Array.isArray(clientsRes.data) ? clientsRes.data : []);
      setCategories(catsData);
    } catch (error) {
      console.error("Error cargando clientes:", error);
    } finally {
      setLoadingClients(false);
    }
  }, [user]);

  useEffect(() => {
    refreshClients();
  }, [refreshClients]);

  const createClient = async (payload) => {
    const res = await api.post("/clientes", payload);
    const created = res.data;
    setClients((prev) => [created, ...prev]);
    return created;
  };

  const refreshCategories = useCallback(async () => {
    if (!user) return [];
    const data = await categoriasService.getCategorias();
    setCategories(data);
    return data;
  }, [user]);

  const createCategory = async (payload) => {
    const created = await categoriasService.createCategoria(payload);
    setCategories((prev) => [...prev, created]);
    return created;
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
        categories,
        loadingClients,
        refreshClients,
        refreshCategories,
        createClient,
        createCategory,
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
