import provincies from '../utils/countries/states.json';
import { errorToast } from '../utils/toast';

/**
 * @name getProvincies
 * @description Devuelve todas las provincias por ID de país desde JSON estático.
 * @param {string|number} countryId
 * @param {ReturnType<import('@chakra-ui/react').useToast>=} toast (opcional) para mostrar error
 * @returns {Promise<Array>} provinces
 */
export const getProvincies = async (countryId, toast) => {
  try {
    const cid = Number(countryId);
    if (!Number.isFinite(cid)) return [];
    const list = Array.isArray(provincies?.states) ? provincies.states : [];
    return list.filter((state) => Number(state.id_country) === cid);
  } catch (error) {
    if (toast) errorToast(toast, 'Error al cargar provincias', 'No se pudieron cargar las provincias');
    return [];
  }
};

/**
 * @name getProvinceById
 * @description Devuelve una provincia por su ID desde JSON estático.
 * @param {string|number} provinceId
 * @param {ReturnType<import('@chakra-ui/react').useToast>=} toast (opcional) para mostrar error
 * @returns {Promise<Object|null>} province
 */
export const getProvinceById = async (provinceId, toast) => {
  try {
    const pid = Number(provinceId);
    if (!Number.isFinite(pid)) return null;
    const list = Array.isArray(provincies?.states) ? provincies.states : [];
    return list.find((state) => Number(state.id) === pid) ?? null;
  } catch (error) {
    if (toast) errorToast(toast, 'Error al cargar provincia', 'No se pudo cargar la provincia');
    return null;
  }
};
