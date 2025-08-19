import axios from 'axios';
import { API_ROUTE } from './data/CONSTANTS';

// Base URL alineada con tu detección (LAN / dev / prod)
axios.defaults.baseURL = API_ROUTE;
// Si tu backend usa cookies de sesión, déjalo a true.
// Si usas JWT por header Authorization, puedes dejarlo en false.
axios.defaults.withCredentials = true;

// ---- REQUEST ----
axios.interceptors.request.use((config) => {
  // ⛔️ No metas cabeceras inventadas que rompan CORS
  // Nada de: config.headers['x-silent-error'] = '1'

  // Adjunta el token si lo usas por header (opcional)
  const token = localStorage.getItem('token');
  if (token && !(config.headers && config.headers.Authorization)) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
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
  return axios.defaults.baseURL;
}

export default axios;
