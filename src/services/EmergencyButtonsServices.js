// AoW-front/src/services/EmergencyButtonsServices.js
import axios from 'axios';
import { decodeToken, encodeToken } from '../utils/TokenUtils';
import { errorToast } from '../utils/toast';

/* ============================================================================
 * Cliente Axios (baseURL robusta)
 *  - Soporta REACT_APP_API_BASE y REACT_APP_API_ROUTE (tu .env actual)
 *  - Fallback: localhost:3001 en dev; en prod mismo host del front
 * ========================================================================== */
const API_BASE =
  process.env.REACT_APP_API_BASE ||
  process.env.REACT_APP_API_ROUTE ||
  (window.location.hostname === 'localhost'
    ? 'http://localhost:3001'
    : `${window.location.protocol}//${window.location.host}`);

const http = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
});

// Inyecta token en cada request (si existe)
http.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem('token') || '';
    if (token) config.headers.Authorization = `Bearer ${token}`;
  } catch {}
  return config;
});

/* ============================================================================
 * CRUD + utilidades EB
 * ========================================================================== */
export const getAllEmergencyButtons = async () => {
  try {
    const res = await http.get('/emergencybutton/all', {
      params: { _ts: Date.now() },
    });
    const token = res?.data?.data?.token;
    return token ? decodeToken(token) : (res?.data?.data ?? res?.data ?? []);
  } catch (error) {
    const message = error?.response?.data?.message || error.message || 'Fallo inesperado';
    errorToast('Error al obtener botones SOS', message);
    throw error;
  }
};

export const getEmergencyButtonById = async (emergencyButtonId) => {
  try {
    const res = await http.get(`/emergencybutton/id/${encodeURIComponent(emergencyButtonId)}`);
    const token = res?.data?.data?.token;
    return token ? decodeToken(token) : (res?.data?.data ?? res?.data ?? null);
  } catch (error) {
    const message = error?.response?.data?.message || error.message || 'Fallo inesperado';
    errorToast('Error al obtener botón SOS por ID', message);
    throw error;
  }
};

export const getEmergencyButtonByImei = async (imei) => {
  try {
    const id = String(imei || '').trim();
    const res = await http.get(`/emergencybutton/${encodeURIComponent(id)}`, {
      params: { _ts: Date.now() },
    });
    const token = res?.data?.data?.token;
    return token ? decodeToken(token) : (res?.data?.data ?? res?.data ?? null);
  } catch (error) {
    const message = error?.response?.data?.message || error.message || 'Fallo inesperado';
    errorToast('Error al obtener botón SOS por IMEI', message);
    throw error;
  }
};

export const getAllEmergencyButtonsToCenter = async (centerId) => {
  try {
    const res = await http.get(`/emergencybutton/all/${encodeURIComponent(centerId)}`, {
      params: { _ts: Date.now() },
    });
    const token = res?.data?.data?.token;
    return token ? decodeToken(token) : (res?.data?.data ?? res?.data ?? []);
  } catch (error) {
    const message = error?.response?.data?.message || error.message || 'Fallo inesperado';
    errorToast('Error al obtener botones SOS por centro', message);
    throw error;
  }
};

export const createEmergencyButton = async (data) => {
  try {
    const token = encodeToken(data);
    const res = await http.post('/emergencybutton/create', { token });
    return res.data;
  } catch (error) {
    const message = error?.response?.data?.message || error.message || 'Fallo inesperado';
    errorToast('Error al crear botón SOS', message);
    throw error;
  }
};

export const updateEmergencyButton = async (data) => {
  try {
    const { emergencyButtonId } = data || {};
    const token = encodeToken(data);
    const res = await http.patch(`/emergencybutton/update/${encodeURIComponent(emergencyButtonId)}`, { token });
    return res.data;
  } catch (error) {
    const message = error?.response?.data?.message || error.message || 'Fallo inesperado';
    errorToast('Error al actualizar botón SOS', message);
    throw error;
  }
};

export const deleteEmergencyButton = async (emergencyButtonId) => {
  try {
    const res = await http.delete(`/emergencybutton/delete/${encodeURIComponent(emergencyButtonId)}`);
    return res.data;
  } catch (error) {
    const message = error?.response?.data?.message || error.message || 'Fallo inesperado';
    errorToast('Error al eliminar botón SOS', message);
    throw error;
  }
};

export const assignEmergencyButton = async ({ emergencyButtonId, centerId, patientId }) => {
  try {
    const res = await http.patch(
      `/emergencybutton/assing/patientCenter/${encodeURIComponent(emergencyButtonId)}`,
      { centerId, patientId },
    );
    return res.data;
  } catch (error) {
    const message = error?.response?.data?.message || error.message || 'Fallo inesperado';
    errorToast('Error al asignar botón SOS', message);
    throw error;
  }
};

/* ------------------- Videollamada / Ajustes EB (usados en UI) ------------------- */

export const requestVideoCallEmergencyButton = async (imei) => {
  try {
    const res = await http.post(`/emergencybutton/socket/videocall/send-request/${encodeURIComponent(imei)}`);
    return res.data;
  } catch (error) {
    const message = error?.response?.data?.message || error.message || 'Fallo inesperado';
    errorToast('Error al solicitar videollamada SOS', message);
    throw error;
  }
};

export const setSOSNumbersEmergencyButton = async (imei, phoneNumbers) => {
  try {
    const res = await http.post(`/emergencybutton/socket/SOSNumberSetting/${encodeURIComponent(imei)}`, {
      phoneNumbers,
    });
    return res.data;
  } catch (error) {
    const message = error?.response?.data?.message || error.message || 'Fallo inesperado';
    errorToast('Error al configurar teléfonos SOS', message);
    throw error;
  }
};

export const setCenterSmsNumberEmergencyButton = async (imei, phoneNumber) => {
  try {
    const res = await http.post(`/emergencybutton/socket/SMSAlarmNumber/${encodeURIComponent(imei)}`, {
      phoneNumber,
    });
    return res.data;
  } catch (error) {
    const message = error?.response?.data?.message || error.message || 'Fallo inesperado';
    errorToast('Error al configurar número de centro', message);
    throw error;
  }
};

/* ============================================================================
 * Forzado de ubicación EB con detección de endpoint + memo + cooldown
 * ========================================================================== */

// Memo global del tipo de endpoint detectado
let __ebForceType = null; // 'socket' | 'update' | 'socket-update' | null
let __ebForceDetectPromise = null;

// Claves de sessionStorage (persisten durante la sesión)
const EB_FORCE_KEY = 'aow.ebForceUrlType.v1';
const EB_FORCE_NONE_UNTIL = 'aow.ebForceUrlType.none.until';
const EB_FORCE_NONE_TTL_MS = 2 * 60 * 1000; // 2 minutos

// Dedupe por IMEI
const __inFlightByImei = new Map();

// Helpers de storage
const readEbForceType = () => {
  try {
    return sessionStorage.getItem(EB_FORCE_KEY);
  } catch {
    return null;
  }
};
const writeEbForceType = (t) => {
  try {
    if (t) sessionStorage.setItem(EB_FORCE_KEY, t);
    else sessionStorage.removeItem(EB_FORCE_KEY);
  } catch {}
};
const readNoneUntil = () => {
  try {
    return Number(sessionStorage.getItem(EB_FORCE_NONE_UNTIL)) || 0;
  } catch {
    return 0;
  }
};
const writeNoneUntil = (ts) => {
  try {
    sessionStorage.setItem(EB_FORCE_NONE_UNTIL, String(ts || 0));
  } catch {}
};

// Debug (activa con localStorage.DEBUG_AOW_EB='1')
const debug = (...args) => {
  try {
    if (localStorage.getItem('DEBUG_AOW_EB') === '1') console.log('[EB]', ...args);
  } catch {}
};

// Helpers de red
const buildForceUrl = (type, imei) => {
  const id = encodeURIComponent(imei);
  switch (type) {
    case 'socket':
      return `/emergencybutton/socket/location/${id}`;
    case 'update':
      return `/emergencybutton/update/location/${id}`;
    case 'socket-update':
      return `/emergencybutton/socket/update/location/${id}`;
    default:
      return null;
  }
};
const tryForcePost = async (url) => {
  const res = await http.post(url, null, { validateStatus: () => true });
  return res.status >= 200 && res.status < 300 ? res.data ?? {} : null;
};

// Detección del endpoint disponible (con cooldown para “none”)
const detectForceType = async (imei) => {
  if (__ebForceType == null) __ebForceType = readEbForceType();
  if (__ebForceType) return __ebForceType;

  const now = Date.now();
  if (readNoneUntil() > now) {
    debug('skip detect (cooldown none active)');
    return null;
  }
  if (__ebForceDetectPromise) return __ebForceDetectPromise;

  __ebForceDetectPromise = (async () => {
    const candidates = ['socket', 'update', 'socket-update'];
    for (const t of candidates) {
      const url = buildForceUrl(t, imei);
      debug('probe', t, url);
      const ok = await tryForcePost(url);
      if (ok) {
        __ebForceType = t;
        writeEbForceType(t);
        writeNoneUntil(0);
        debug('detected type', t);
        return t;
      }
    }
    // Ninguno funcionó → activamos cooldown
    writeNoneUntil(now + EB_FORCE_NONE_TTL_MS);
    __ebForceType = null;
    debug('no endpoint detected; set cooldown');
    return null;
  })();

  const res = await __ebForceDetectPromise;
  __ebForceDetectPromise = null;
  return res;
};

/**
 * Fuerza que el EB publique su ubicación.
 * - Descubre y memoiza el endpoint correcto.
 * - Si ninguno responde 2xx, activa cooldown para no spamear.
 * - Deduplica llamadas por IMEI.
 */
export const forceEmergencyButtonLocation = async (imei) => {
  const id = String(imei || '').replace(/\D/g, '');
  if (!id) throw new Error('IMEI vacío o inválido');

  if (__inFlightByImei.has(id)) {
    debug('dedupe force, in-flight for', id);
    return __inFlightByImei.get(id);
  }

  const doForce = (async () => {
    let type = __ebForceType || readEbForceType();
    if (!type) type = await detectForceType(id);

    // Preferido + fallback de descubrimiento
    const preferred = type ? buildForceUrl(type, id) : buildForceUrl('socket', id);
    debug('force using', type || 'socket?', preferred);
    let ok = await tryForcePost(preferred);

    if (!ok && !type) {
      for (const t of ['update', 'socket-update']) {
        const url = buildForceUrl(t, id);
        debug('fallback force', t, url);
        ok = await tryForcePost(url);
        if (ok) {
          __ebForceType = t;
          writeEbForceType(t);
          break;
        }
      }
      if (!ok) debug('force failed all endpoints (cooldown active)');
    }
    return ok || {};
  })();

  __inFlightByImei.set(id, doForce);
  try {
    return await doForce;
  } finally {
    __inFlightByImei.delete(id);
  }
};

/* ============================================================================
 * Última ubicación y metadatos
 * ========================================================================== */

export const getEmergencyButtonLastLocation = async (imei) => {
  try {
    const id = String(imei || '').replace(/\D/g, '');
    if (!id) throw new Error('IMEI vacío o inválido');

    const res = await http.get(
      `/emergencybutton/get/last/location/${encodeURIComponent(id)}`,
      { validateStatus: (s) => s < 500, params: { _ts: Date.now() } },
    );
    const data = res?.data || {};

    // Plano
    if (data?.lat && data?.lon) return data;

    // Tokenizado
    if (data?.token) {
      const dec = decodeToken(data.token);
      console.log("🚀 ~ getEmergencyButtonLastLocation ~ dec:", dec)
      if (dec?.lat && dec?.lon) return dec;
      if (dec?.lastLocation?.lat && dec?.lastLocation?.lon) return dec.lastLocation;
    }

    // lastLocation anidado
    if (data?.lastLocation?.lat && data?.lastLocation?.lon) return data.lastLocation;

    throw new Error('Sin datos de ubicación para EB');
  } catch (error) {
    const message = error?.response?.data?.message || error.message || 'Fallo inesperado';
    errorToast('Error al obtener última ubicación del botón', message);
    throw error;
  }
};

export const getEmergencyButtonLocationMeta = async (imei) => {
  const id = String(imei || '').replace(/\D/g, '');
  if (!id) throw new Error('IMEI vacío o inválido');

  const res = await http.get(
    `/emergencybutton/get/last/location/${encodeURIComponent(id)}`,
    { validateStatus: (s) => s < 500, params: { _ts: Date.now() } },
  );
  const raw = res?.data || {};
  const envelope = raw?.data ?? raw;

  const decoded = envelope?.token ? decodeToken(envelope.token) : envelope;
  console.log("🚀 ~ getEmergencyButtonLocationMeta ~ decoded:", decoded)

  const lastLocation =
    decoded?.lastLocation ||
    (decoded?.lat && decoded?.lon ? { lat: decoded.lat, lon: decoded.lon } : null);

  const lastLocationAt =
    decoded?.lastLocationAt || decoded?.createdAt || null;

  const steps = decoded?.steps ?? null;
  const powerPercentage = decoded?.powerPercentage ?? null;
  const isOnline = (decoded?.isOnline ?? decoded?.connectionStatus) === true;
  const lastSeenAt = decoded?.lastSeenAt ?? null;
  const onlineThresholdMs = decoded?.onlineThresholdMs ?? null;

  if (!lastLocation) {
    return { lastLocation: null, lastLocationAt, steps, powerPercentage, isOnline, lastSeenAt, onlineThresholdMs };
  }
  return { lastLocation, lastLocationAt, steps, powerPercentage, isOnline, lastSeenAt, onlineThresholdMs };
};
