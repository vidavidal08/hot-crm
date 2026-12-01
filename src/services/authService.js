// authService.js - Hot CRM (Hot Marketing Digital)
import api from "./api";

const TOKEN_KEY = "hot_crm_token";
const USER_KEY = "hot_crm_user";

// Acceso temporal mientras se desarrolla el backend (/api/auth/login)
const TEMP_LOCAL_USER = {
  id_usuario: 1,
  email: "vidavidal08@gmail.com",
  password: "admin",
  name: "Guadalupe Vidal Cruz",
  celular: "3318063508",
  role: "admin",
};

function saveSession(user, token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  }
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export const authService = {
  async login({ email, password }) {
    const normalizedEmail = (email || "").trim().toLowerCase();

    if (normalizedEmail === TEMP_LOCAL_USER.email && password === TEMP_LOCAL_USER.password) {
      const user = {
        id_usuario: TEMP_LOCAL_USER.id_usuario,
        email: TEMP_LOCAL_USER.email,
        name: TEMP_LOCAL_USER.name,
        celular: TEMP_LOCAL_USER.celular,
        role: TEMP_LOCAL_USER.role,
      };
      const token = "local-hot-crm-token";
      saveSession(user, token);
      return {
        success: true,
        data: { user, token },
      };
    }

    try {
      const response = await api.post("/auth/login", { email: normalizedEmail, password });

      const data = response.data || {};
      const token = data.token || data.access_token || data.jwt || "";
      const user = data.user || {
        email: normalizedEmail,
        name: data.name || "Administrador",
        role: data.role || "admin",
      };

      saveSession(user, token);

      return {
        success: true,
        data: { user, token },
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

  /**
   * Acceso local de demostración mientras se conecta el backend real.
   */
  loginDemo(email) {
    const user = {
      email: email || "admin@hotmarketingdigital.com",
      name: "Equipo Hot Marketing",
      role: "admin",
    };
    const token = "demo-hot-crm-token";
    localStorage.setItem("hot_crm_token", token);
    localStorage.setItem("hot_crm_user", JSON.stringify(user));
    return { success: true, data: { user, token } };
  },

  logout() {
    localStorage.removeItem("hot_crm_token");
    localStorage.removeItem("hot_crm_user");
  },

  getCurrentUser() {
    try {
      const raw = localStorage.getItem("hot_crm_user");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  getToken() {
    return localStorage.getItem("hot_crm_token");
  },

  isAuthenticated() {
    return Boolean(this.getToken() && this.getCurrentUser());
  },
};

export default authService;
