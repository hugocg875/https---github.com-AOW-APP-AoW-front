// ---------------------------------------------
// AuthReducer.js  (robusto + compatible)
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
// Helpers
// ---------------------------------------------
const baseURL = (
  (process.env.REACT_APP_API_ROUTE || '').trim() ||
  (typeof getApiBase === 'function' ? getApiBase() : '') ||
  API_ROUTE ||
  ''
).replace(/\/$/, '');

function pickUser(obj) {
  if (!obj) return null;
  if (obj.user) return obj.user;
  if (obj.data?.user) return obj.data.user;
  if (obj.data) return obj.data;
  return obj;
}

async function fetchJSON(url, opts = {}) {
  const res = await fetch(url, {
    credentials: 'include',
    headers: { Accept: 'application/json', ...(opts.headers || {}) },
    ...opts,
  });
  return res;
}

/** Prueba en orden varias rutas hasta encontrar una 2xx. */
async function tryPaths(method, paths, body) {
  let lastErr;
  for (const p of paths) {
    try {
      const res = await fetchJSON(`${baseURL}${p}`, {
        method,
        ...(body
          ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
          : {}),
      });
      if (res.ok) return res;
      lastErr = res;
    } catch (e) {
      lastErr = e;
    }
  }
  if (lastErr instanceof Response) {
    const t = await lastErr.text().catch(() => '');
    throw new Error(`${lastErr.status} ${lastErr.statusText} @ ${lastErr.url}\n${t}`);
  }
  throw lastErr || new Error('Network error');
}

// ---------------------------------------------
// Thunks
// ---------------------------------------------
let bootOnce = false;

export const bootstrapAuth = () => async (dispatch) => {
  if (bootOnce) return;
  bootOnce = true;

  dispatch({ type: AUTH_BOOT_START });

  try {
    const res = await tryPaths('GET', ['/me', '/auth/me', '/authUser/me', '/users/me']);
    let data = {};
    try { data = await res.json(); } catch {}
    dispatch({ type: AUTH_BOOT_SUCCESS, payload: data });
  } catch {
    dispatch({ type: AUTH_BOOT_DONE });
  }
};

export const loginOk  = (payload) => ({ type: AUTH_LOGIN_OK,  payload });
export const logoutOk = ()           => ({ type: AUTH_LOGOUT_OK });

export const getMe = () => async (dispatch) => {
  try {
    const res = await tryPaths('GET', ['/me', '/auth/me', '/authUser/me', '/users/me']);
    let data = {};
    try { data = await res.json(); } catch {}
    dispatch(loginOk(data));
    return data;
  } catch {
    dispatch(logoutOk());
    return null;
  }
};

export const loginUser = ({ email, password }) => async (dispatch) => {
  try {
    const bodyCandidates = [{ email, password }, { username: email, password }];

    let ok = false;
    let lastError;
    for (const body of bodyCandidates) {
      try {
        const res = await tryPaths('POST', [
          '/login',            // backend real
          '/auth/login',
          '/authUser/login',
          '/users/login',
          '/api/login',
        ], body);
        if (res.ok) { ok = true; break; }
      } catch (e) {
        lastError = e;
      }
    }
    if (!ok) throw lastError || new Error('Login failed');

    const me = await dispatch(getMe());
    return me;
  } catch (e) {
    dispatch(logoutOk());
    dispatch({ type: AUTH_ERROR, payload: 'Incorrect email or password' });
    return null;
  }
};

export const logout = () => async (dispatch) => {
  try {
    await tryPaths('DELETE', ['/logout', '/auth/logout', '/authUser/logout', '/users/logout']);
  } catch {
    // ignoramos errores de red/404 en logout
  } finally {
    dispatch(logoutOk());
  }
};

export const reset = () => (dispatch) => {
  dispatch(logoutOk()); // limpia user + flags
};
