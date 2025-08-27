import cities from '../utils/countries/cities.json';
import { errorToast } from '../utils/toast';

/**
 * @name getCities
 * @description Devuelve todas las ciudades por ID de provincia desde JSON estático.
 * @param {string|number} provinceId
 * @param {ReturnType<import('@chakra-ui/react').useToast>=} toast  (opcional) para mostrar error
 * @returns {Promise<Array>} cities
 */
export const getCities = async (provinceId, toast) => {
  try {
    const pid = Number(provinceId);
    if (!Number.isFinite(pid)) return [];
    const list = Array.isArray(cities?.cities) ? cities.cities : [];
    return list.filter((city) => Number(city.id_state) === pid);
  } catch (error) {
    // Silencioso por defecto; si se pasa toast, mostramos notificación
    if (toast) errorToast(toast, 'Error al cargar ciudades', 'No se pudieron cargar las ciudades');
    return [];
  }
};

/**
 * @name getCityById
 * @description Devuelve la ciudad por su ID desde JSON estático.
 * @param {string|number} cityId
 * @param {ReturnType<import('@chakra-ui/react').useToast>=} toast  (opcional) para mostrar error
 * @returns {Promise<Object|null>} city
 */
export const getCityById = async (cityId, toast) => {
  try {
    const cid = Number(cityId);
    if (!Number.isFinite(cid)) return null;
    const list = Array.isArray(cities?.cities) ? cities.cities : [];
    return list.find((city) => Number(city.id) === cid) ?? null;
  } catch (error) {
    if (toast) errorToast(toast, 'Error al cargar ciudad', 'No se pudo cargar la ciudad');
    return null;
  }
};
