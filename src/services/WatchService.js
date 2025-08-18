import axios from 'axios';
import { decodeToken, encodeToken } from '../utils/TokenUtils';
import { errorToast } from '../utils/toast';

/* ---------------------------------------------
 * Control: permitir "forzar localización" SOLO en prod
 * - Activo solo si hostname termina en angelsonwatch.com
 *   y además REACT_APP_FORCE_WATCH === 'true'
 * --------------------------------------------- */
const FORCE_ENABLED = String(process.env.REACT_APP_FORCE_WATCH || '').toLowerCase() === 'true';
const isProdHost = /(^|\.)angelsonwatch\.com$/.test(window.location.hostname);

/* ============================
 * CRUD / utilidades existentes
 * ============================ */

export const getAllWatches = async () => {
  try {
    const response = await axios.get('/watch/all');
    const { token } = response.data.data;
    return decodeToken(token);
  } catch (error) {
    errorToast(
      'Error al obtener todos los relojes',
      error.response?.data?.message || 'Fallo inesperado'
    );
    throw error;
  }
};

export const getWatchById = async (watchId) => {
  try {
    const response = await axios.get(`/watch/id/${watchId}`);
    const { token } = response.data.data;
    return decodeToken(token);
  } catch (error) {
    errorToast(
      'Error al obtener reloj por ID',
      error.response?.data?.message || 'Fallo inesperado'
    );
    throw error;
  }
};

export const getWatchByImei = async (imei) => {
  try {
    const response = await axios.get(`/watch/${imei}`);
    const { token } = response.data.data;
    return decodeToken(token);
  } catch (error) {
    errorToast(
      'Error al obtener reloj por IMEI',
      error.response?.data?.message || 'Fallo inesperado'
    );
    throw error;
  }
};

export const getAllWatchesToCenter = async (centerId) => {
  try {
    const response = await axios.get(`/watch/all/${centerId}`);
    const { token } = response.data.data;
    return decodeToken(token);
  } catch (error) {
    errorToast(
      'Error al obtener relojes por centro',
      error.response?.data?.message || 'Fallo inesperado'
    );
    throw error;
  }
};

export const createWatch = async (data) => {
  try {
    const token = encodeToken(data);
    const response = await axios.post('/watch/create', { token });
    return response.data;
  } catch (error) {
    errorToast(
      'Error al crear reloj',
      error.response?.data?.message || 'Fallo inesperado'
    );
    throw error;
  }
};

export const updateWatch = async (data) => {
  try {
    const { watchId } = data;
    const token = encodeToken(data);
    const response = await axios.patch(`/watch/update/${watchId}`, { token });
    return response.data;
  } catch (error) {
    errorToast(
      'Error al actualizar reloj',
      error.response?.data?.message || 'Fallo inesperado'
    );
    throw error;
  }
};

export const deleteWatch = async (watchId) => {
  try {
    const response = await axios.delete(`/watch/delete/${watchId}`);
    return response.data;
  } catch (error) {
    errorToast(
      'Error al eliminar reloj',
      error.response?.data?.message || 'Fallo inesperado'
    );
    throw error;
  }
};

export const assingSmartWatch = async (data) => {
  try {
    const { watchId, centerId, patientId } = data;
    const response = await axios.patch(`/watch/assing/patientCenter/${watchId}`, {
      centerId,
      patientId,
    });
    return response.data;
  } catch (error) {
    errorToast(
      'Error al asignar reloj a paciente o centro',
      error.response?.data?.message || 'Fallo inesperado'
    );
    throw error;
  }
};

export const requestVideoCall = async (watchImei) => {
  try {
    const response = await axios.post(`/watch/socket/videocall/send-request/${watchImei}`);
    return response.data;
  } catch (error) {
    errorToast(
      'Error al solicitar videollamada',
      error.response?.data?.message || 'Fallo inesperado'
    );
    throw error;
  }
};

/* ==========================================
 * Descubrimiento del namespace de relojes
 * ========================================== */

/**
 * Namespace elegido para los endpoints de reloj.
 * Se reescribe una vez y queda cacheado para toda la sesión.
 * Valores posibles: '/watch' | '/smartwatches'
 */
let __watchApiBase = null;

/**
 * Recordamos si el endpoint POST /socket/update/location está soportado.
 * true  -> soportado
 * false -> no soportado (no volver a intentar)
 * undefined -> desconocido (primer intento)
 */
let __forceSupported; // no inicializar a undefined (ESLint no-undef-init)

/**
 * Escoge el namespace correcto evitando falsos positivos.
 * Preferimos '/watch' (ya usado en el resto de servicios).
 * Consideramos válido sólo si responde con 2xx.
 */
const pickBase = async () => {
  if (__watchApiBase) return __watchApiBase;

  const isOk = (s) => s >= 200 && s < 300;

  // 1) Intentamos /watch
  try {
    const r = await axios.get('/watch/all', {
      meta: { silent: true },
      validateStatus: () => true, // no lanzar excepción en 4xx/5xx
    });
    if (isOk(r.status)) {
      __watchApiBase = '/watch';
      return __watchApiBase;
    }
  } catch {
    // ignoramos
  }

  // 2) Si no, probamos /smartwatches
  try {
    const r = await axios.get('/smartwatches/all', {
      meta: { silent: true },
      validateStatus: () => true,
    });
    if (isOk(r.status)) {
      __watchApiBase = '/smartwatches';
      return __watchApiBase;
    }
  } catch {
    // ignoramos
  }

  // 3) Fallback seguro
  __watchApiBase = '/watch';
  return __watchApiBase;
};

/* ======================================================
 * Forzar localización y obtener última localización
 * ====================================================== */

/**
 * Fuerza al reloj a publicar su ubicación.
 * Si devuelve 404/405 la primera vez, marcamos el endpoint como no soportado
 * y NO volvemos a intentar en los siguientes ticks.
 */
export const forceWatchLocation = async (imei, opts = {}) => {
  if (!imei) return false;
  const { signal, silent = true } = opts;

  // 🔒 No intentes forzar si NO estamos en prod o la flag no está activa
  if (!isProdHost || !FORCE_ENABLED) return false;

  // Si ya sabemos que no está soportado, no llames (evita 404 cada tick)
  if (__forceSupported === false) return false;

  const base = (await pickBase()) || '';
  if (!base) return false;

  const url = `${base}/socket/update/location/${encodeURIComponent(imei)}`;

  try {
    const res = await axios.post(url, null, {
      signal,
      meta: { silent },
      validateStatus: () => true, // evaluamos manualmente
    });

    if (res.status >= 200 && res.status < 300) {
      __forceSupported = true;
      return true;
    }

    if (res.status === 404 || res.status === 405) {
      __forceSupported = false; // no reintentar en siguientes ticks
      return false;
    }

    // Otros códigos (500, 401...) -> devolvemos false, sin cambiar el flag
    return false;
  } catch {
    // Errores de red: devolvemos false sin tocar el flag
    return false;
  }
};

/**
 * Última ubicación del reloj. Devuelve null si no disponible.
 */
export const getWatchLastLocation = async (imei, opts = {}) => {
  if (!imei) return null;
  const { signal, silent = true } = opts;

  const base = (await pickBase()) || '';
  if (!base) return null;

  try {
    const { data } = await axios.get(
      `${base}/location/last/${encodeURIComponent(imei)}`,
      { signal, meta: { silent } }
    );

    const raw = data?.data?.token
      ? decodeToken(data.data.token)
      : (data?.data || data);

    return {
      lat: Number(raw.lat ?? raw.latitude),
      lon: Number(raw.lon ?? raw.lng ?? raw.longitude),
      accuracy: Number(raw.accuracy ?? 0) || null,
      ts: raw.ts || raw.timestamp || raw.createdAt || null,
    };
  } catch {
    return null;
  }
};
