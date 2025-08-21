// ---------------------------------------------
// AuthReducer.js  (bootstrap /auth/me, rutas públicas incl. '/')
// ---------------------------------------------
//
// - Este reducer gestiona el estado de autenticación.
// - Asume que el backend expone las rutas bajo el prefijo `/auth`:
//     POST   /auth/login
//     GET    /auth/me
//     DELETE /auth/logout
//
// - BaseURL se resuelve en este orden:
//     1) REACT_APP_API_ROUTE (si está definida)
//     2) setupAxios.getApiBase() (si está cargado setupAxios)
//     3) API_ROUTE de CONSTANTS
//
// - En producción/preview el backend debe tener CORS con credenciales
//   y cookies SameSite=None; Secure; Domain=.angelsonwatch.com.
//
// ---------------------------------------------

import { API_ROUTE } from '../../data/CONSTANTS';
import { getApiBase } from '../../setupAxios';

// ---------------------------------------------
// Estado inicial
// ---------------------------------------------
const initialState = {
  ready: false,
  isLoading: false,
  isSuccess: false,
  isError: false,
  message: null,
  user: null,
  token: null,
};

// ---------------------------------------------
// Tipos
// ---------------------------------------------
const AUTH_BOOT_START   = 'auth/BOOT_START';
const AUTH_BOOT_SUCCESS = 'auth/BOOT_SUCCESS';
const AUTH_BOOT_DONE    = 'auth/BOOT_DONE';
const AUTH_LOGIN_OK     = 'auth/LOGIN_OK';
const AUTH_LOGOUT_OK    = 'auth/LOGOUT_OK';
const AUTH_ERROR        = 'auth/ERROR';

// ---------------------------------------------
// Reducer
// ---------------------------------------------
export default function authReducer(state = initialState, action) {
  switch (action.type) {
    case AUTH_BOOT_START:
      return { ...state, isLoading: true, isError: false, message: null };

    case AUTH_BOOT_SUCCESS:
      return {
        ...state,
        isLoading: false,
        ready: true,
        user: pickUser(action.payload),
        token: action.payload?.token ?? state.token ?? null,
        isSuccess: true,
        isError: false,
        message: null,
      };

    case AUTH_BOOT_DONE:
      return { ...state, isLoading: false, ready: true, user: null, token: null, isSuccess: false };

    case AUTH_LOGIN_OK:
      return {
        ...state,
        isLoading: false,
        ready: true,
        user: pickUser(action.payload),
        token: action.payload?.token ?? null,
        isSuccess: true,
        isError: false,
        message: null,
      };

    case AUTH_LOGOUT_OK:
      return { ...state, isLoading: false, ready: true, user: null, token: null, isSuccess: false, isError: false, message: null };

    case AUTH_ERROR:
      return { ...state, isLoading: false, isError: true, isSuccess: false, message: action.payload ?? null };

    default:
      return state;
  }
}

// ---------------------------------------------
// Resolución robusta de baseURL según entorno
// (env var -> setupAxios -> CONSTANTS)
// ---------------------------------------------
const baseURL = (
  (process.env.REACT_APP_API_ROUTE || '').trim() ||
  (typeof getApiBase === 'function' ? getApiBase() : '') ||
  API_ROUTE ||
  ''
).replace(/\/$/, ''); // sin trailing slash

// ---------------------------------------------
// Endpoints normalizados (backend montado en /auth/*)
// ---------------------------------------------
const ENDPOINTS = {
  ME: '/auth/me',
  LOGIN: '/auth/login',
  LOGOUT: '/auth/logout',
};

// Rutas públicas donde NO lanzamos bootstrap
const PUBLIC_PATHS_RE = /^\/($|login|signin|forgot|reset)/i;

// ---------------------------------------------
// Helpers
// ---------------------------------------------
function pickUser(obj) {
  if (!obj) return null;
  if (obj.user) return obj.user;
  if (obj.data?.user) return obj.data.user;
  if (obj.data) return obj.data;
  return obj;
}

function isNetworkError(err) {
  if (!err) return false;
  const msg = String(err.message || err);
  return (
    err.name === 'TypeError' ||
    /NetworkError|Failed to fetch|ERR_CONNECTION|ECONNREFUSED|ENOTFOUND/i.test(msg)
  );
}

async function fetchJSON(url, opts = {}) {
  const headers = { Accept: 'application/json', ...(opts.headers || {}) };
  try {
    const t = localStorage.getItem('token');
    if (t && !headers.Authorization) headers.Authorization = `Bearer ${t}`;
  } catch {}
  const res = await fetch(url, {
    credentials: 'include',
    headers,
    ...opts,
  });
  return res;
}

// ---------------------------------------------
// Thunks
// ---------------------------------------------
let bootOnce = false;

/**
 * Bootstrap de autenticación:
 * - No se ejecuta en rutas públicas (/, /login, etc.).
 * - Intenta GET /auth/me; si 2xx, inicializa sesión; si no, marca listo sin usuario.
 */
export const bootstrapAuth = () => async (dispatch) => {
  if (bootOnce) return;
  bootOnce = true;

  dispatch({ type: AUTH_BOOT_START });

  const path = window.location?.pathname || '';
  if (PUBLIC_PATHS_RE.test(path)) {
    dispatch({ type: AUTH_BOOT_DONE });
    return;
  }

  try {
    const res = await fetchJSON(`${baseURL}${ENDPOINTS.ME}`, { method: 'GET' });
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    const data = await res.json().catch(() => ({}));
    dispatch({ type: AUTH_BOOT_SUCCESS, payload: data });
  } catch {
    dispatch({ type: AUTH_BOOT_DONE });
  }
};

export const loginOk  = (payload) => ({ type: AUTH_LOGIN_OK,  payload });
export const logoutOk = ()           => ({ type: AUTH_LOGOUT_OK });

/**
 * Obtiene el usuario actual (GET /auth/me).
 * - En pantallas públicas evita la llamada salvo que se fuerce (p.ej., tras login).
 */
export const getMe = (opts = {}) => async (dispatch) => {
  const path = window.location?.pathname || '';
  const hasJwt = !!localStorage.getItem('token');
  const isPublic = PUBLIC_PATHS_RE.test(path);

  if (isPublic && !hasJwt && !opts.force) {
    // Evita /auth/me en pantallas públicas salvo que se fuerce explícitamente.
    return null;
  }

  try {
    const res = await fetchJSON(`${baseURL}${ENDPOINTS.ME}`, { method: 'GET' });
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    const data = await res.json().catch(() => ({}));
    dispatch(loginOk(data));
    return data;
  } catch {
    dispatch(logoutOk());
    return null;
  }
};

/**
 * Login (POST /auth/login) + getMe forzado.
 */
export const loginUser = ({ email, password }) => async (dispatch) => {
  try {
    const res = await fetchJSON(`${baseURL}${ENDPOINTS.LOGIN}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      // 4xx -> credenciales inválidas
      throw new Error(`${res.status} ${res.statusText}`);
    }

    // Intenta leer token (si el back lo envía) y guardarlo
    const body = await res.json().catch(() => null);
    const tk =
      body?.token ??
      (typeof body?.data === 'string' ? body.data : body?.data?.token);
    if (tk) {
      try { localStorage.setItem('token', tk); } catch {}
    }
    // Tras login, forzamos /auth/me (ahora viajando cookie y/o JWT)
    const me = await dispatch(getMe({ force: true }));
    return me;
  } catch (e) {
    if (isNetworkError(e)) {
      dispatch({
        type: AUTH_ERROR,
        payload: `No se puede conectar con la API (${baseURL}). Verifica que el backend esté levantado y CORS permita credenciales.`,
      });
    } else {
      dispatch({ type: AUTH_ERROR, payload: 'Email o contraseña incorrectos.' });
    }
    // Dejamos el estado limpio (sin usuario)
    dispatch(logoutOk());
    return null;
  }
};

/**
 * Logout (DELETE /auth/logout) – ignora 404/red.
 */
export const logout = () => async (dispatch) => {
  try {
    await fetchJSON(`${baseURL}${ENDPOINTS.LOGOUT}`, { method: 'DELETE' });
  } catch {
    // ignoramos errores de red/404 en logout
  } finally {
    try { localStorage.removeItem('token'); } catch {}
    dispatch(logoutOk());
  }
};

/**
 * Limpia flags y usuario.
 */
export const reset = () => (dispatch) => {
  dispatch(logoutOk()); // limpia user + flags
};
