// AoW-front/src/services/EmergencyButtonsServices.js
import axios from 'axios';
import { decodeToken, encodeToken } from '../utils/TokenUtils';
import { errorToast } from '../utils/toast';

/* ============================================================================
 * CRUD + utilidades EB (código que ya tenías)
 * ========================================================================== */
export const getAllEmergencyButtons = async () => {
  try {
    const response = await axios.get('/emergencybutton/all');
    const { token } = response.data.data;
    return decodeToken(token);
  } catch (error) {
    const message = error.response?.data?.message || error.message || 'Fallo inesperado';
    errorToast('Error al obtener botones SOS', message);
    throw error;
  }
};

export const getEmergencyButtonById = async (emergencyButtonId) => {
  try {
    const response = await axios.get(`/emergencybutton/id/${emergencyButtonId}`);
    const { token } = response.data.data;
    return decodeToken(token);
  } catch (error) {
    const message = error.response?.data?.message || error.message || 'Fallo inesperado';
    errorToast('Error al obtener botón SOS por ID', message);
    throw error;
  }
};

export const getEmergencyButtonByImei = async (imei) => {
  try {
    const response = await axios.get(`/emergencybutton/${imei}`);
    const { token } = response.data.data;
    return decodeToken(token);
  } catch (error) {
    const message = error.response?.data?.message || error.message || 'Fallo inesperado';
    errorToast('Error al obtener botón SOS por IMEI', message);
    throw error;
  }
};

export const getAllEmergencyButtonsToCenter = async (centerId) => {
  try {
    const response = await axios.get(`/emergencybutton/all/${centerId}`);
    const { token } = response.data.data;
    return decodeToken(token);
  } catch (error) {
    const message = error.response?.data?.message || error.message || 'Fallo inesperado';
    errorToast('Error al obtener botones SOS por centro', message);
    throw error;
  }
};

export const createEmergencyButton = async (data) => {
  try {
    const token = encodeToken(data);
    const response = await axios.post('/emergencybutton/create', { token });
    return response.data;
  } catch (error) {
    const message = error.response?.data?.message || error.message || 'Fallo inesperado';
    errorToast('Error al crear botón SOS', message);
    throw error;
  }
};

export const updateEmergencyButton = async (data) => {
  try {
    const { emergencyButtonId } = data;
    const token = encodeToken(data);
    const response = await axios.patch(`/emergencybutton/update/${emergencyButtonId}`, { token });
    return response.data;
  } catch (error) {
    const message = error.response?.data?.message || error.message || 'Fallo inesperado';
    errorToast('Error al actualizar botón SOS', message);
    throw error;
  }
};

export const deleteEmergencyButton = async (emergencyButtonId) => {
  try {
    const response = await axios.delete(`/emergencybutton/delete/${emergencyButtonId}`);
    return response.data;
  } catch (error) {
    const message = error.response?.data?.message || error.message || 'Fallo inesperado';
    errorToast('Error al eliminar botón SOS', message);
    throw error;
  }
};

export const assignEmergencyButton = async (data) => {
  try {
    const { emergencyButtonId, centerId, patientId } = data;
    const response = await axios.patch(
      `/emergencybutton/assing/patientCenter/${emergencyButtonId}`,
      { centerId, patientId },
    );
    return response.data;
  } catch (error) {
    const message = error.response?.data?.message || error.message || 'Fallo inesperado';
    errorToast('Error al asignar botón SOS', message);
    throw error;
  }
};

export const requestVideoCallEmergencyButton = async (emergencyButtonImei) => {
  try {
    const response = await axios.post(
      `/emergencybutton/socket/videocall/send-request/${emergencyButtonImei}`,
    );
    return response.data;
  } catch (error) {
    const message = error.response?.data?.message || error.message || 'Fallo inesperado';
    errorToast('Error al solicitar videollamada SOS', message);
    throw error;
  }
};

// --- SOS (botón): graba los 3 teléfonos en el dispositivo ---
export const setSOSNumbersEmergencyButton = async (imei, phoneNumbers) => {
  try {
    return (
      await axios.post(`/emergencybutton/socket/SOSNumberSetting/${imei}`, {
        phoneNumbers,
      })
    ).data;
  } catch (error) {
    const message = error.response?.data?.message || error.message || 'Fallo inesperado';
    errorToast('Error al configurar teléfonos SOS en el botón', message);
    throw error;
  }
};

// --- CENTER (botón): número de recepción de SMS/centro ---
export const setCenterSmsNumberEmergencyButton = async (imei, phoneNumber) => {
  try {
    return (
      await axios.post(`/emergencybutton/socket/SMSAlarmNumber/${imei}`, {
        phoneNumber,
      })
    ).data;
  } catch (error) {
    const message = error.response?.data?.message || error.message || 'Fallo inesperado';
    errorToast('Error al configurar número de centro en el botón', message);
    throw error;
  }
};

/* ============================================================================
 * Forzado de ubicación EB con detección de endpoint + memo + cooldown
 * ========================================================================== */

// Estado/memo global
let __ebForceType = null; // 'socket' | 'update' | 'socket-update' | null
let __ebForceDetectPromise = null;

// Claves de sessionStorage
const EB_FORCE_KEY = 'aow.ebForceUrlType.v1';

// TTL para “none” (evitar lluvia de POST si no hay endpoint aún)
const EB_FORCE_NONE_UNTIL = 'aow.ebForceUrlType.none.until';
const EB_FORCE_NONE_TTL_MS = 2 * 60 * 1000; // 2 minutos

// Dedupe de peticiones por IMEI
const __inFlightByImei = new Map();

// Helpers de almacenamiento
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
  } catch {
    /* noop */
  }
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
  } catch {
    /* noop */
  }
};

// Debug opcional (activa con localStorage.DEBUG_AOW_EB='1')
const debug = (...args) => {
  try {
    if (localStorage.getItem('DEBUG_AOW_EB') === '1') console.log('[EB]', ...args);
  } catch {
    /* noop */
  }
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
  const res = await axios.post(url, null, { validateStatus: () => true });
  return res.status >= 200 && res.status < 300 ? res.data ?? {} : null;
};

// Detección de endpoint (con cooldown para “none”)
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
    // Ninguno respondió 2xx: activa cooldown “none”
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
 * Fuerza que el EB publique su ubicación (un solo POST).
 * - Memoiza el endpoint correcto cuando lo descubre.
 * - Si no hay endpoint (todos 4xx), activa cooldown para no spamear.
 * - Deduplica por IMEI (si ya hay una llamada en curso).
 */
export const forceEmergencyButtonLocation = async (imei) => {
  const id = String(imei || '').replace(/\D/g, '');
  if (!id) throw new Error('IMEI vacío o inválido');

  // dedupe por IMEI
  if (__inFlightByImei.has(id)) {
    debug('dedupe force, in-flight for', id);
    return __inFlightByImei.get(id);
  }

  const doForce = (async () => {
    let type = __ebForceType || readEbForceType();
    if (!type) type = await detectForceType(id);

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
 * Obtener última ubicación del EB (alias GET unificado)
 *  - Sanea IMEI (solo dígitos).
 *  - Acepta payload plano, tokenizado o con lastLocation anidado.
 * ========================================================================== */
export const getEmergencyButtonLastLocation = async (imei) => {
  try {
    const id = String(imei || '').replace(/\D/g, '');
    if (!id) throw new Error('IMEI vacío o inválido');

    const res = await axios.get(
      `/emergencybutton/get/last/location/${encodeURIComponent(id)}`,
      { validateStatus: (s) => s < 500 },
    );
    const data = res?.data || {};

    // Formato plano
    if (data?.lat && data?.lon) return data;

    // Token → decodificar
    if (data?.token) {
      const dec = decodeToken(data.token);
      if (dec?.lat && dec?.lon) return dec;
      if (dec?.lastLocation?.lat && dec?.lastLocation?.lon) return dec.lastLocation;
    }

    // lastLocation anidado
    if (data?.lastLocation?.lat && data?.lastLocation?.lon) return data.lastLocation;

    throw new Error('Sin datos de ubicación para EB');
  } catch (error) {
    const message = error.response?.data?.message || error.message || 'Fallo inesperado';
    errorToast('Error al obtener última ubicación del botón', message);
    throw error;
  }
};

/**
 * Obtener última ubicación + metadatos (timestamp, batería, pasos, presencia)
 *   - No sustituye a getEmergencyButtonLastLocation; la UI que necesite "hace X min"
 *     puede usar esta función para acceder a lastLocationAt y pintar el texto.
 */
export const getEmergencyButtonLocationMeta = async (imei) => {
  const id = String(imei || '').replace(/\D/g, '');
  if (!id) throw new Error('IMEI vacío o inválido');

  const res = await axios.get(
    `/emergencybutton/get/last/location/${encodeURIComponent(id)}`,
    { validateStatus: (s) => s < 500 },
  );
  const raw = res?.data || {};
  // Algunas respuestas del backend llegan envueltas en { data: { token } }
  const envelope = raw?.data ?? raw;

  // Decodificar si viene tokenizado
  const decoded = envelope?.token ? decodeToken(envelope.token) : envelope;

  // Unificar formatos posibles
  const lastLocation =
    decoded?.lastLocation ||
    (decoded?.lat && decoded?.lon ? { lat: decoded.lat, lon: decoded.lon } : null);

  // Timestamp real de la ubicación (si el backend lo expone)
  const lastLocationAt =
    decoded?.lastLocationAt || decoded?.createdAt || null;

  const steps = decoded?.steps ?? null;
  const powerPercentage = decoded?.powerPercentage ?? null;

  // Presencia robusta: preferir isOnline; si no existe, caer a connectionStatus
  const isOnline = (decoded?.isOnline ?? decoded?.connectionStatus) === true;

  const lastSeenAt = decoded?.lastSeenAt ?? null;

  if (!lastLocation) {
    // No tumbar la UI: devolver payload coherente aunque falten coords
    return { lastLocation: null, lastLocationAt, steps, powerPercentage, isOnline, lastSeenAt };
  }
  return { lastLocation, lastLocationAt, steps, powerPercentage, isOnline, lastSeenAt };
};
