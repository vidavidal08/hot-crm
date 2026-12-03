import api from "./api";

export const categoriasService = {
  async getCategorias() {
    const response = await api.get("/clientes/categorias");
    return Array.isArray(response.data) ? response.data : [];
  },

  async createCategoria(payload) {
    const response = await api.post("/clientes/categorias", payload);
    return response.data;
  },
};

export default categoriasService;
