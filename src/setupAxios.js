import axios from 'axios';
import { API_ROUTE } from './data/CONSTANTS';

axios.defaults.withCredentials = true;
axios.defaults.baseURL = API_ROUTE;

axios.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ⬇️ Interceptor de respuesta para silenciar aborts/pollers
axios.interceptors.response.use(
  (response) => response,
  (err) => {
    const cfg = err?.config || {};
    const aborted =
      err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED';

    // señales de silencio soportadas
    const silentHeader = cfg?.headers?.['X-Silent-Error'] === '1';
    const silentMeta   = cfg?.meta?.silent === true;
    const silentFlag   = cfg?.__silent === true;

    const silent = aborted || silentHeader || silentMeta || silentFlag;

    if (!silent) {
      const method = (cfg.method || '').toUpperCase();
      const url    = cfg.url || '';
      const status = err?.response?.status;
      // evita toasts aquí: solo un log afinado
      console.error('[Axios]', status ?? '', method, url, err?.message || err);
    }

    return Promise.reject(err);
  }
);
