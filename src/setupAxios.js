import axios from 'axios';
import { API_ROUTE } from './data/CONSTANTS';

/**
 * Resolver de baseURL:
 * - Si el navegador llega por IP LAN (192.168.x.x / 10.x / 172.16–31.x), forzamos http://<IP>:3333
 * - Si no, usamos REACT_APP_API_ROUTE (si existe) o API_ROUTE (CONSTANTS)
 */
function resolveBaseURL() {
  // Cambio temporal: forzar backend local para pruebas.
  // Para deshacerlo, poner en false o eliminar estas dos líneas.
  const FORCE_LOCAL_API = true;
  if (FORCE_LOCAL_API) return 'http://localhost:3333';

  const env = (process.env.REACT_APP_API_ROUTE || '').trim();

  const host =
    (typeof window !== 'undefined' ? window.location.hostname : '') || '';

  const isIPv4 =
    /^\d{1,3}(\.\d{1,3}){3}$/.test(host) ||
    /^localhost$/i.test(host) ||
    /^127\.0\.0\.1$/.test(host);

  const isPrivateLAN =
    /^10\.\d+\.\d+\.\d+$/.test(host) ||
    /^192\.168\.\d+\.\d+$/.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+$/.test(host);

  if (isIPv4 || isPrivateLAN) return `https://api.angelsonwatch.com`;
  return env || API_ROUTE;
}

const BASE_URL = resolveBaseURL();

// Base URL alineada con tu detección (LAN / dev / prod)
axios.defaults.baseURL = BASE_URL;

// Si tu backend usa cookies de sesión, déjalo a true.
// (Seguimos enviando JWT por Authorization para los endpoints protegidos)
axios.defaults.withCredentials = true;

// ---- REQUEST ----
axios.interceptors.request.use((config) => {
  // Adjunta el token si existe y no se ha puesto manualmente
  try {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers = config.headers || {};
      if (!config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
  } catch (_) {}

  return config;
});

// ---- RESPONSE ----
// Guarda token tras login y tras cambio de centro; gestiona 401 de forma segura
axios.interceptors.response.use(
  (response) => {
    try {
      const url = response?.config?.url || '';
      const body = response?.data;

      // Si venimos de /auth/login y el backend devuelve token → persistirlo
      if (/\/auth\/login(?:\?.*)?$/.test(url) && body?.data?.token) {
        const token = body.data.token;
        try {
          localStorage.setItem('token', token);
        } catch (_) {}
        // Aseguramos el header para siguientes llamadas en esta sesión
        axios.defaults.headers.common.Authorization = `Bearer ${token}`;
      }

      // Cambio de centro: refrescar token con selectedCenter actualizado
      if (/\/update\/selectedCenter\/[^/]+$/i.test(url) && body?.data?.token) {
        const token = body.data.token;
        try {
          localStorage.setItem('token', token);
        } catch (_) {}
        axios.defaults.headers.common.Authorization = `Bearer ${token}`;
      }
    } catch (_) {}
    return response;
  },
  (error) => {
    const status = error?.response?.status;

    if (status === 401) {
      // Token inválido/expirado → limpiar y dejar que la app gestione redirección
      try {
        localStorage.removeItem('token');
      } catch (_) {}
      delete axios.defaults.headers.common.Authorization;
    }

    // Deja que cada llamada maneje su propio error
    return Promise.reject(error);
  }
);

// Exposición del “resolutor” de base (útil en reducers, etc.)
export function getApiBase() {
  return BASE_URL;
}

export default axios;
