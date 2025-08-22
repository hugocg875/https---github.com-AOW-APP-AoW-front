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
// - Blindajes añadidos:
//     * En LAN (móvil USB / IP 192.168.x.x): si REACT_APP_API_ROUTE o getApiBase()
//       resuelven a localhost, se ignoran y se usa API_ROUTE (CONSTANTS) → IP:3333.
//     * Evitamos /auth/me prematuro en rutas públicas.
//     * Tras login hacemos retry corto de /auth/me (latencia de cookie).
//     * Si hay token, mandamos siempre Authorization: Bearer <jwt>.
// ---------------------------------------------

import { API_ROUTE } from '../../data/CONSTANTS';
import { getApiBase } from '../../setupAxios';
import { decodeToken } from '../../utils/TokenUtils';
import axios from 'axios';

// [AoW][AUTH] helper
const mask = (v) => {
  if (!v) return '(none)';
  const s = String(v);
  return s.length > 10 ? '***' + s.slice(-6) : '***';
};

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
// (env var -> setupAxios -> CONSTANTS) con arreglo LAN
// ---------------------------------------------
function computeBaseURL() {
  const envRoute = (process.env.REACT_APP_API_ROUTE || '').trim();
  const fromSetup = (typeof getApiBase === 'function' ? getApiBase() : '') || '';
  const fallback  = API_ROUTE || '';

  const host = (typeof window !== 'undefined' ? window.location.hostname : '') || '';
  const isIPv4 = /^\d{1,3}(\.\d{1,3}){3}$/.test(host);
  // En LAN: si el host es IP, forzamos http://<IP>:3333
  if (isIPv4) {
    return `http://${host}:3333`;
  }
  
  const envIsLocalhost   = /(^|\/\/)(localhost|127\.0\.0\.1)(:|\/|$)/i.test(envRoute);
  const setupIsLocalhost = /(^|\/\/)(localhost|127\.0\.0\.1)(:|\/|$)/i.test(fromSetup);

  // En LAN (host IP) ignoramos tanto env=localhost como getApiBase()=localhost
  let chosen;
  if (isIPv4) {
    chosen = (!envIsLocalhost ? envRoute : '') || (!setupIsLocalhost ? fromSetup : '') || fallback;
  } else {
    chosen = envRoute || fromSetup || fallback;
  }
  return (chosen || '').replace(/\/$/, '');
}

const baseURL = computeBaseURL();

// [AoW][AUTH][BOOT] — baseURL efectivo
try {
  console.groupCollapsed('[AoW][AUTH][BOOT]');
  console.log('location     =', typeof window !== 'undefined' ? window.location.origin : '(no window)');
  console.log('baseURL      =', baseURL);
  console.log('API_ROUTE    =', API_ROUTE);
  console.groupEnd();
} catch {}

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

  // [AoW][FETCH][REQ]
  try {
    const m = (opts.method || 'GET').toUpperCase();
    const auth = headers.Authorization || '';
    console.groupCollapsed('[AoW][FETCH][REQ]', m, url);
    console.log('withCredentials =', 'include'); // fetch usa 'credentials: include'
    console.log('Authorization   =', auth ? auth.replace(/^(Bearer\s+).+$/i, (_, p)=> p + mask(auth)) : '(none)');
    console.log('Headers         =', headers);
    console.groupEnd();
  } catch {}

  const res = await fetch(url, {
    credentials: 'include',
    headers,
    ...opts,
  });

  // [AoW][FETCH][RES]
  try {
    console.groupCollapsed('[AoW][FETCH][RES]', res.status, url);
    console.log('ok/type/redirected =', res.ok, res.type, res.redirected);
    console.log('url(final)         =', res.url);
    console.groupEnd();
  } catch {}

  return res;
}

// util espera breve
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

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
  // [AoW][AUTH][BOOT] entrada
  try {
    const t = localStorage.getItem('token');
    console.groupCollapsed('[AoW][AUTH][BOOT] start');
    console.log('path       =', path);
    console.log('token(pre) =', mask(t));
    console.groupEnd();
  } catch {}

  if (PUBLIC_PATHS_RE.test(path)) {
    dispatch({ type: AUTH_BOOT_DONE });
    // [AoW][AUTH][BOOT] skip rutas públicas
    console.log('[AoW][AUTH][BOOT] skip (ruta pública):', path);
    return;
  }

  try {
    const res = await fetchJSON(`${baseURL}${ENDPOINTS.ME}`, { method: 'GET' });
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    const data = await res.json().catch(() => ({}));

    // Soportar ambos formatos del back antiguo:
    //  a) { user } o { data: { user } }
    //  b) { token } o { data: { token } }  (token con el usuario codificado)
    const inlineUser = data?.user ?? data?.data?.user ?? null;
    const encoded    = data?.token ?? data?.data?.token ?? null;
    const userObj    = inlineUser || (encoded ? (() => { try { return decodeToken(encoded); } catch { return null; } })() : null);

    const payload = userObj ? { user: userObj } : data;
    // [AoW][AUTH][BOOT] éxito
    console.log('[AoW][AUTH][BOOT] OK → user?', !!(payload?.user));
    dispatch(loginOk(payload));
    return payload;
  } catch (e) {
    // [AoW][AUTH][BOOT] fallo
    console.log('[AoW][AUTH][BOOT] FAIL →', e?.message || e);
    dispatch(logoutOk());
    return null;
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

  // [AoW][AUTH][ME] entrada
  try {
    const t = localStorage.getItem('token');
    console.groupCollapsed('[AoW][AUTH][ME] start', opts?._attempt ? `attempt=${opts._attempt}` : '');
    console.log('force      =', !!opts.force);
    console.log('path       =', path, 'isPublic=', isPublic);
    console.log('hasJwt     =', hasJwt, 'token(mask)=', mask(t));
    console.groupEnd();
  } catch {}

  if (isPublic && !hasJwt && !opts.force) {
    console.log('[AoW][AUTH][ME] skip (pública sin JWT)');
    return null;
  }

  try {
    const res = await fetchJSON(`${baseURL}${ENDPOINTS.ME}`, { method: 'GET' });
    console.log('[AoW][AUTH][ME] res.status =', res.status);
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    const data = await res.json().catch(() => ({}));
    dispatch(loginOk(data));
    console.log('[AoW][AUTH][ME] OK → user?', !!(data?.user || data?.data?.user));
    return data;
  } catch (e) {
    console.log('[AoW][AUTH][ME] FAIL →', e?.message || e);
    dispatch(logoutOk());
    return null;
  }
};

/**
 * Login (POST /auth/login) + getMe forzado con retry corto.
 */
export const loginUser = ({ email, password }) => async (dispatch) => {
  try {
    // [AoW][AUTH][LOGIN] entrada
    try {
      const t = localStorage.getItem('token');
      console.groupCollapsed('[AoW][AUTH][LOGIN] start');
      console.log('email       =', email);
      console.log('pwd.len     =', typeof password === 'string' ? password.length : '(n/a)');
      console.log('token(pre)  =', mask(t));
      console.log('baseURL     =', baseURL);
      console.groupEnd();
    } catch {}

    const res = await fetchJSON(`${baseURL}${ENDPOINTS.LOGIN}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      throw new Error(`${res.status} ${res.statusText}`);
    }

    // Intenta leer el cuerpo
    const body = await res.json().catch(() => null);

    // [AoW][AUTH][LOGIN] persist token si vino en el body
    try {
      const token =
        body?.token ??
        body?.data?.token ??
        (typeof body?.data === 'string' ? body.data : null);

      if (token) {
        try { localStorage.setItem('token', token); } catch {}
        try { axios.defaults.headers.common.Authorization = `Bearer ${token}`; } catch {}
        console.log('[AoW][AUTH][LOGIN] token persisted →', '***' + String(token).slice(-6));

        // dispara /auth/me inmediatamente ya con Authorization
        const me = await dispatch(getMe({ force: true, _attempt: 'after-login-token' }));
        if (me) return me;
      }
    } catch {}

    // [AoW][AUTH][LOGIN] body recibido
    try {
      const tNow = localStorage.getItem('token');
      console.groupCollapsed('[AoW][AUTH][LOGIN] body');
      console.log('keys(body)  =', body ? Object.keys(body) : '(null)');
      console.log('has user?   =', !!(body?.user || body?.data?.user));
      console.log('has token?  =', !!(body?.token || body?.data?.token || (typeof body?.data === 'string')));
      console.log('token(now)  =', mask(tNow));
      console.groupEnd();
    } catch {}

    // 1) Si el back ya devuelve el usuario en claro, úsalo (flujo antiguo)
    const inlineUser = body?.user ?? body?.data?.user ?? null;

    // 2) Si devuelve un token con el usuario codificado, decodifícalo
    const encoded = body?.token ?? body?.data?.token ?? (typeof body?.data === 'string' ? body.data : null);
    const decodedUser = (!inlineUser && encoded) ? (() => { try { return decodeToken(encoded); } catch { return null; } })() : null;

    if (inlineUser || decodedUser) {
      const payload = { user: inlineUser || decodedUser };
      dispatch(loginOk(payload));   // ✅ ya estás dentro, sin esperar a /auth/me
      return payload;
    }

    // 3) Fallback: si no vino user, esperamos un pelín y probamos /auth/me (cookie)
    const max = 8;
    const delay = 300;
    await sleep(delay);
    for (let i = 0; i < max; i++) {
      console.log('[AoW][AUTH][LOGIN] retry getMe attempt', i + 1, 'of', max);
      const me = await dispatch(getMe({ force: true, _attempt: i + 1 }));
      if (me) {
        console.log('[AoW][AUTH][LOGIN] retry getMe → OK en intento', i + 1);
        return me;
      }
      await sleep(delay);
    }
    // Si no hay usuario, error
    dispatch({ type: AUTH_ERROR, payload: 'No se pudo establecer la sesión (cloud). Inténtalo de nuevo.' });
    return null;
  } catch (e) {
    console.log('[AoW][AUTH][LOGIN] FAIL →', e?.message || e);
    if (isNetworkError(e)) {
      dispatch({
        type: AUTH_ERROR,
        payload: `No se puede conectar con la API (${baseURL}). Verifica que el backend esté levantado y CORS permita credenciales.`,
      });
    } else {
      dispatch({ type: AUTH_ERROR, payload: 'Email o contraseña incorrectos.' });
    }
    dispatch(logoutOk());
    return null;
  }
};

/**
 * Logout (DELETE /auth/logout) – ignora 404/red.
 */
export const logout = () => async (dispatch) => {
  console.log('[AoW][AUTH][LOGOUT] start');
  try {
    await fetchJSON(`${baseURL}${ENDPOINTS.LOGOUT}`, { method: 'DELETE' });
  } catch {
  } finally {
    try { localStorage.removeItem('token'); } catch {}
    console.log('[AoW][AUTH][LOGOUT] done (token removed)');
    dispatch(logoutOk());
  }
};

/**
 * Limpia flags y usuario.
 */
export const reset = () => (dispatch) => {
  console.log('[AoW][AUTH][RESET]');
  dispatch(logoutOk());
};
