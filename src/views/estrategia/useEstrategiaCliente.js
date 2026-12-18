import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import api from "../../services/api";
import { useClient } from "../../context/ClientContext";

export function useEstrategiaCliente() {
  const { clients, selectedClientId, setSelectedClientId } = useClient();

  const resolvedClientId =
    selectedClientId && selectedClientId !== "all"
      ? String(selectedClientId)
      : clients[0]?.id_cliente
        ? String(clients[0].id_cliente)
        : "";

  const [estrategia, setEstrategia] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchEstrategia = useCallback(async () => {
    if (!resolvedClientId) {
      setEstrategia(null);
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.get(`/estrategia/${resolvedClientId}`);
      setEstrategia(data);
    } catch (err) {
      toast.error(
        err.response?.data?.message || "No se pudo cargar la estrategia del cliente."
      );
    } finally {
      setLoading(false);
    }
  }, [resolvedClientId]);

  useEffect(() => {
    fetchEstrategia();
  }, [fetchEstrategia]);

  const savePartial = async (payload, successMsg = "Estrategia guardada.") => {
    if (!resolvedClientId) {
      toast.error("Selecciona un cliente primero.");
      return null;
    }
    setSaving(true);
    try {
      const { data } = await api.put(`/estrategia/${resolvedClientId}`, payload);
      setEstrategia(data);
      toast.success(successMsg);
      return data;
    } catch (err) {
      toast.error(
        err.response?.data?.message || "No se pudo guardar la estrategia."
      );
      return null;
    } finally {
      setSaving(false);
    }
  };

  const activeClient = clients.find(
    (c) => String(c.id_cliente) === String(resolvedClientId)
  );

  return {
    clients,
    resolvedClientId,
    setSelectedClientId,
    activeClient,
    estrategia,
    loading,
    saving,
    savePartial,
  };
}
