const mode = import.meta.env.VITE_MODE_ENV;

const rawSocketUrl =
  mode === "production"
    ? import.meta.env.VITE_API_SOCKET_URL_PROD
    : import.meta.env.VITE_API_SOCKET_URL_DEV;

const API_SOCKET_URL = (rawSocketUrl || "").replace(/\/+$/, "");

const rawApiUrl =
  (mode === "production"
    ? import.meta.env.VITE_API_URL_PROD
    : import.meta.env.VITE_API_URL_DEV) ||
  import.meta.env.VITE_API_URL ||
  `${API_SOCKET_URL}/api`;

export const API_URL = (rawApiUrl || "").replace(/\/+$/, "");

export default API_SOCKET_URL;
