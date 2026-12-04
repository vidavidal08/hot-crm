const PROD_SOCKET_FALLBACK = "https://api-hot-crm.hot-marketing-digital.com";
const PROD_API_FALLBACK = "https://api-hot-crm.hot-marketing-digital.com/api";

const mode =
  import.meta.env.VITE_MODE_ENV ||
  (import.meta.env.PROD ? "production" : "development");

const rawSocketUrl =
  mode === "production"
    ? import.meta.env.VITE_API_SOCKET_URL_PROD || PROD_SOCKET_FALLBACK
    : import.meta.env.VITE_API_SOCKET_URL_DEV;

const API_SOCKET_URL = (rawSocketUrl || "").replace(/\/+$/, "");

const rawApiUrl =
  (mode === "production"
    ? import.meta.env.VITE_API_URL_PROD || PROD_API_FALLBACK
    : import.meta.env.VITE_API_URL_DEV) ||
  import.meta.env.VITE_API_URL ||
  `${API_SOCKET_URL}/api`;

export const API_URL = (rawApiUrl || "").replace(/\/+$/, "");

export default API_SOCKET_URL;
