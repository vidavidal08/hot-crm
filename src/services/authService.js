// authService.js - Hot CRM (Hot Marketing Digital)
import api from "./api";

const TOKEN_KEY = "hot_crm_token";
const USER_KEY = "hot_crm_user";

function saveSession(user, token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  }
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export const authService = {
  async login({ email, password }) {
    const identifier = (email || "").trim();
    const isEmail = identifier.includes("@");
    const payload = isEmail
      ? { email: identifier.toLowerCase(), password }
      : { cellphone: identifier, password };

    try {
      const response = await api.post("/auth/login", payload);

      const data = response.data || {};
      const token = data.token || data.access_token || data.jwt || "";
      if (!token || !data.user) {
        return {
          success: false,
          error: "Respuesta inválida del servidor de autenticación.",
        };
      }

      saveSession(data.user, token);

      return {
        success: true,
        data: { user: data.user, token },
      };
    } catch (error) {
      let errorMessage = "Correo o contraseña incorrectos.";

      if (error.response) {
        const backendMessage = error.response.data?.message || error.response.data?.error;
        if (backendMessage) {
          errorMessage = Array.isArray(backendMessage) ? backendMessage.join(", ") : backendMessage;
        } else if (error.response.status === 401) {
          errorMessage = "Credenciales inválidas.";
        } else if (error.response.status === 404) {
          errorMessage = "El endpoint /api/auth/login no está disponible.";
        } else {
          errorMessage = `Error del servidor (${error.response.status}).`;
        }
      } else if (error.request) {
        errorMessage = "No se pudo conectar con el servidor. Verifica que la API esté activa.";
      }

      return {
        success: false,
        error: errorMessage,
        statusCode: error.response?.status,
      };
    }
  },

  logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },

  getCurrentUser() {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  getToken() {
    return localStorage.getItem(TOKEN_KEY);
  },

  isAuthenticated() {
    return Boolean(this.getToken() && this.getCurrentUser());
  },
};

export default authService;
