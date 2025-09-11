import axios from 'axios';
import { errorToast } from '../utils/toast';

/** Obtiene el rol del usuario desde localStorage */
const getUserRole = () => {
  try {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    return user?.role || null;
  } catch {
    return null;
  }
};

/**
 * Obtiene el conteo de eventos de un paciente.
 * Garantiza retorno numérico.
 */
export const getCountEvent = async (patientId) => {
  try {
    const response = await axios.get(`/events/count/patient/${patientId}`);
    const value = response.data.message;
    return typeof value === 'number' ? value : 0;
  } catch (error) {
    errorToast(
      'Error al obtener el conteo de eventos',
      error.response?.data?.message || 'Fallo inesperado'
    );
    return 0; // Retorna 0 si hay error, nunca un objeto
  }
};

/**
 * Lista de eventos NO leídos (usada por Home y Events).
 * - Primer intento: GET /events/all
 * - Fallback: si el backend exige selectedCenter en sesión y no está,
 *   intenta GET /events/center/:centerId usando el valor en localStorage.
 * - Excepción: si el usuario es admin y no hay centro, vuelve a intentar /events/all.
 * - Resiliente: nunca lanza; devuelve [] en errores (y respeta AbortController).
 */
export const getAllEventsNotRead = async (opts = true) => {
  // compat: si pasan booleano, es el flag de reintento
  const retry = typeof opts === 'boolean' ? opts : (opts?.retry ?? true);
  const signal = typeof opts === 'object' ? opts.signal : undefined;
  const silent = typeof opts === 'object' ? (opts.silent ?? true) : true;

  try {
    const res = await axios.get('/events/all', {
      signal,
      headers: { 'Cache-Control': 'no-cache' },
      params: { _ts: Date.now() }, // bust de caché defensivo
    });

    // En el backend, Response.ok pone el payload en res.data.data
    const payload = res.data?.data ?? [];
    return Array.isArray(payload) ? payload : [];
  } catch (error) {
    const aborted =
      error?.name === 'CanceledError' || error?.code === 'ERR_CANCELED';
    if (aborted) return [];

    const msg =
      error?.response?.data?.message ||
      error?.response?.data?.error ||
      error?.message ||
      '';

    // Fallback por sesión/falta de selectedCenter en server → usamos el guardado en front
    const localSel = (() => {
      try {
        return JSON.parse(localStorage.getItem('selectedCenter') || 'null');
      } catch {
        return null;
      }
    })();

    if (localSel?.centerId) {
      try {
        const r2 = await axios.get(`/events/center/${localSel.centerId}`, {
          signal,
          headers: { 'Cache-Control': 'no-cache' },
          params: { _ts: Date.now() },
        });
        const p2 = r2.data?.data ?? [];
        return Array.isArray(p2) ? p2 : [];
      } catch (e2) {
        if (!silent) {
          errorToast(
            'Error al obtener eventos (centro)',
            e2?.response?.data?.message || e2.message || 'Fallo inesperado'
          );
        }
        // seguimos con el flujo para decidir si reintentamos o devolvemos []
      }
    }

    // Excepción para ADMIN: si no hay centro pero es admin, volver a intentar /events/all
    const role = getUserRole();
    if (role === 'admin') {
      try {
        const fallback = await axios.get('/events/all', {
          signal,
          headers: { 'Cache-Control': 'no-cache' },
          params: { _ts: Date.now() },
        });
        return fallback.data?.data ?? [];
      } catch (e3) {
        if (!silent) {
          errorToast(
            'Error al obtener eventos como admin',
            e3?.response?.data?.message || e3.message || 'Fallo inesperado'
          );
        }
      }
    }

    // Reintento único en caso de "Missing session params." por condiciones de carrera
    if (String(msg).includes('Missing session params.') && retry) {
      await new Promise((resolve) => setTimeout(resolve, 500));
      return getAllEventsNotRead({ signal, silent, retry: false });
    }

    if (!silent) {
      errorToast(
        'Error al obtener eventos no leídos',
        msg || 'Fallo inesperado'
      );
    }
    // Nunca lanzamos: devolvemos un array vacío para que el poller no casque
    return [];
  }
};

export const markAsReadEvent = async (eventId) => {
  try {
    const response = await axios.patch(`/events/read/${eventId}`);
    return response.data.message;
  } catch (error) {
    errorToast(
      'Error al marcar evento como leído',
      error.response?.data?.message || 'Fallo inesperado'
    );
    throw error;
  }
};

export const markAsReadAllEvent = async () => {
  try {
    const response = await axios.patch('/events/setRead/all/');
    return response.data.message;
  } catch (error) {
    errorToast(
      'Error al marcar todos los eventos como leídos',
      error.response?.data?.message || 'Fallo inesperado'
    );
    throw error;
  }
};

export const deletedEvent = async (eventId) => {
  try {
    const response = await axios.delete(`/events/delete/${eventId}`);
    return response.data.message;
  } catch (error) {
    errorToast(
      'Error al eliminar evento',
      error.response?.data?.message || 'Fallo inesperado'
    );
    throw error;
  }
};

export const deleteAllReadEvents = async () => {
  try {
    const response = await axios.delete('/events/patient/delete/allRead');
    return response.data.message;
  } catch (error) {
    errorToast(
      'Error al eliminar eventos leídos',
      error.response?.data?.message || 'Fallo inesperado'
    );
    throw error;
  }
};
