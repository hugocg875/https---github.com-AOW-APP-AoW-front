import axios from 'axios';
import { API_ROUTE } from './data/CONSTANTS';

/**
 * Resolver de baseURL:
 * - Si el navegador llega por IP LAN (192.168.x.x), forzamos http://<IP>:3333
 * - Si no, usamos REACT_APP_API_ROUTE (si existe) o API_ROUTE (CONSTANTS)
 */
function resolveBaseURL() {
  const env = (process.env.REACT_APP_API_ROUTE || '').trim();
  const host = (typeof window !== 'undefined' ? window.location.hostname : '') || '';
  const isIPv4 = /^\d{1,3}(\.\d{1,3}){3}$/.test(host);
  if (isIPv4) return `http://${host}:3333`;
  return env || API_ROUTE;
}

const BASE_URL = resolveBaseURL();

// Base URL alineada con tu detección (LAN / dev / prod)
axios.defaults.baseURL = BASE_URL;
// Si tu backend usa cookies de sesión, déjalo a true.
// Si usas JWT por header Authorization, puedes dejarlo en false.
axios.defaults.withCredentials = true;

// ---- REQUEST ----
axios.interceptors.request.use((config) => {
  // ⛔️ No metas cabeceras inventadas que rompan CORS
  // Nada de: config.headers['x-silent-error'] = '1'

  // Adjunta el token si lo usas por header (opcional)
  try {
    const token = localStorage.getItem('token');
    if (token && !(config.headers && config.headers.Authorization)) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {}
  return config;
});

// ---- RESPONSE ----
axios.interceptors.response.use(
  (res) => res,
  (error) => {
    // 401 → token inválido/expirado: limpias y sigues
    if (error?.response?.status === 401) {
      try { localStorage.removeItem('token'); } catch {}
    }
    // CORS / red: deja que lo gestione la llamada (no toques cabeceras)
    return Promise.reject(error);
  }
);

// Exposición del “resolutor” de base (para usar en reducers, etc.)
export function getApiBase() {
  return BASE_URL;
}

export default axios;
