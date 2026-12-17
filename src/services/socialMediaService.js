import api from "./api";

export const socialMediaService = {
  async getFacebookClientes(idCliente) {
    const params = idCliente && idCliente !== "todos" ? { id_cliente: idCliente } : {};
    const response = await api.get("/social-media/facebook/clientes", { params });
    return Array.isArray(response.data) ? response.data : [];
  },
};

export default socialMediaService;
