import api from "./api";

export const socialMediaService = {
  async getFacebookClientes(idCliente) {
    const params = idCliente && idCliente !== "todos" ? { id_cliente: idCliente } : {};
    try {
      const response = await api.get("/social-media/facebook/clientes", { params });
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      if (error?.response?.status !== 404) {
        throw error;
      }

      // Fallback si el backend aún no tiene desplegado /social-media/facebook/clientes
      const clientsRes = await api.get("/clientes");
      const rawClients = Array.isArray(clientsRes.data) ? clientsRes.data : [];
      const filtered =
        idCliente && idCliente !== "todos"
          ? rawClients.filter((c) => String(c.id_cliente) === String(idCliente))
          : rawClients;

      const enriched = await Promise.all(
        filtered.map(async (client) => {
          const [conocimientoRes, redesRes] = await Promise.allSettled([
            api.get(`/clientes/${client.id_cliente}/conocimiento`),
            api.get(`/clientes/${client.id_cliente}/redes-sociales`),
          ]);
          const conocimiento =
            conocimientoRes.status === "fulfilled" ? conocimientoRes.value.data : null;
          const redes = redesRes.status === "fulfilled" ? redesRes.value.data : null;

          return {
            ...client,
            logo_url: conocimiento?.logo_url || null,
            nombre_negocio: conocimiento?.nombre_negocio || null,
            facebook_url: redes?.facebook_url || null,
            page_id_facebook: redes?.page_id_facebook || null,
          };
        })
      );

      return enriched;
    }
  },
};

export default socialMediaService;
