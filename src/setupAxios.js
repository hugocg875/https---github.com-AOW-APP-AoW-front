import axios from 'axios';
import { API_ROUTE } from './data/CONSTANTS';

/**
 * Resolver de baseURL:
 * - Si el navegador llega por IP LAN (192.168.x.x / 10.x / 172.16–31.x), forzamos http://<IP>:3333
 * - Si no, usamos REACT_APP_API_ROUTE (si existe) o API_ROUTE (CONSTANTS)
 */
function resolveBaseURL() {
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

  if (isIPv4 || isPrivateLAN) return `http://${host}:3333`;
  return env || API_ROUTE;
}

const BASE_URL = resolveBaseURL();

// [AoW][Axios][BOOT] — INSERTADO AQUÍ
try {
  const origin = typeof window !== 'undefined' ? window.location.origin : '(no window)';
  console.groupCollapsed('[AoW][Axios][BOOT]');
  console.log('origin            =', origin);
  console.log('BASE_URL          =', BASE_URL);
  console.log('withCredentials   =', axios.defaults.withCredentials);
  console.log('document.cookie   =', (typeof document !== 'undefined' ? document.cookie : '(no DOM)'));
  console.groupEnd();
} catch {}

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

  // [AoW][Axios][REQ]
  try {
    const method = (config.method || 'get').toUpperCase();
    const base = (config.baseURL || BASE_URL || '');
    const url   = `${base}${config.url || ''}`;

    const auth = (config.headers?.Authorization || '').toString();
    const maskedAuth = auth
      ? auth.replace(/^(Bearer\s+).+$/i, (_, p) => p + '***' + auth.slice(-6))
      : '(none)';

    console.groupCollapsed('[AoW][Axios][REQ]', method, url);
    console.log('withCredentials =', config.withCredentials ?? axios.defaults.withCredentials);
    console.log('Authorization   =', maskedAuth);
    console.log('Headers         =', config.headers);
    console.log('Cookies(before) =', (typeof document !== 'undefined' ? document.cookie : '(no DOM)'));
    console.groupEnd();
  } catch {}

  return config;
});

// ---- RESPONSE ----
// Guarda token tras login y gestiona 401 de forma segura
axios.interceptors.response.use(
  (response) => {
    try {
      const url = response?.config?.url || '';
      const body = response?.data;
      
      // [AoW][Axios][RES] — INSERTADO AQUÍ (antes de persistir token)
      try {
        const urlFull = `${response?.config?.baseURL || BASE_URL}${response?.config?.url || ''}`;
        console.groupCollapsed('[AoW][Axios][RES]', response?.status, urlFull);
        console.log('data             =', response?.data);
        console.log('Cookies(after)   =', (typeof document !== 'undefined' ? document.cookie : '(no DOM)'));
        console.groupEnd();

        if (/\/auth\/login(?:\?.*)?$/.test(urlFull)) {
          const hasToken = !!(response?.data?.data?.token);
          console.log('[AoW][Axios][RES]/auth/login → token en payload =', hasToken);
        }
      } catch {}


      // Si venimos de /auth/login y el backend devuelve token → persistirlo
      if (/\/auth\/login(?:\?.*)?$/.test(url) && body?.data?.token) {
        const token = body.data.token;
        try {
          localStorage.setItem('token', token);
        } catch (_) {}
        // Aseguramos el header para siguientes llamadas en esta sesión
        axios.defaults.headers.common.Authorization = `Bearer ${token}`;
      }
    } catch (_) {}
    return response;
  },
  (error) => {

    // [AoW][Axios][ERR] — INSERTADO AQUÍ
    try {
      const cfg = error?.config || {};
      const base = cfg.baseURL || BASE_URL || '';
      const url  = `${base}${cfg.url || ''}`;

      console.group('[AoW][Axios][ERR]', url);
      console.log('message     =', error?.message);
      console.log('code        =', error?.code);
      console.log('isAxiosErr  =', !!error?.isAxiosError);
      if (error?.response) {
        console.log('status      =', error.response.status);
        console.log('headers     =', error.response.headers);
        console.log('data        =', error.response.data);
      } else {
        console.log('NO response (posible CORS/network/preflight bloqueado)');
      }
      console.log('Cookies(now)=', (typeof document !== 'undefined' ? document.cookie : '(no DOM)'));
      console.groupEnd();
    } catch {}

    const status = error?.response?.status;

    if (status === 401) {
      // Token inválido/expirado → limpiar y dejar que la app gestione redirección
      try {
        localStorage.removeItem('token');
      } catch (_) {}
      delete axios.defaults.headers.common.Authorization;
    }

    // CORS / red: deja que lo gestione la llamada (no tocar cabeceras aquí)
    return Promise.reject(error);
  }
);

// Exposición del “resolutor” de base (útil en reducers, etc.)
export function getApiBase() {
  return BASE_URL;
}

export default axios;
