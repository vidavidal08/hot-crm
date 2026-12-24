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

  async searchUnsplashPhotos({ query, count = 8, page = 1, orientation } = {}) {
    const params = { query, count, page };
    if (orientation) params.orientation = orientation;
    const { data } = await api.get("/unsplash/search", { params });
    return data;
  },

  async getRandomUnsplashPhotos({ query, count = 4, orientation } = {}) {
    const params = { count };
    if (query) params.query = query;
    if (orientation) params.orientation = orientation;
    const { data } = await api.get("/unsplash/random", { params });
    return data;
  },
};

export function appendFacebookMediaToFormData(formData, post) {
  const formato = (post?.formato || "texto").toLowerCase();
  const localFiles = Array.isArray(post?.localFiles) ? post.localFiles : [];
  const mediaUrls = Array.isArray(post?.media_urls)
    ? post.media_urls.filter(Boolean)
    : post?.media_url
      ? [post.media_url]
      : [];

  if (formato === "imagenes") {
    if (localFiles.length > 1) {
      formData.append("mediaType", "carousel");
      localFiles.forEach((f) => formData.append("files", f));
      return;
    }
    if (localFiles.length === 1) {
      formData.append("mediaType", "image");
      formData.append("file", localFiles[0]);
      return;
    }
    if (mediaUrls.length > 1) {
      formData.append("mediaType", "carousel");
      formData.append("mediaUrls", JSON.stringify(mediaUrls));
      return;
    }
    if (mediaUrls.length === 1) {
      formData.append("mediaType", "image");
      formData.append("mediaUrl", mediaUrls[0]);
      return;
    }
    formData.append("mediaType", "none");
    return;
  }

  if (formato === "video" || formato === "reel") {
    if (localFiles.length > 0) {
      formData.append("mediaType", formato);
      formData.append("file", localFiles[0]);
      return;
    }
    const videoUrl = (post?.media_url || mediaUrls[0] || "").trim();
    if (videoUrl) {
      formData.append("mediaType", formato);
      formData.append("mediaUrl", videoUrl);
      return;
    }
    formData.append("mediaType", "none");
    return;
  }

  formData.append("mediaType", "none");
}

export default socialMediaService;
