import countries from '../utils/countries/countries.json';
import { errorToast } from '../utils/toast';

/**
 * @name getCountries
 * @description Devuelve todos los países desde JSON estático.
 * @param {ReturnType<import('@chakra-ui/react').useToast>=} toast  (opcional) para mostrar error
 * @returns {Promise<Array>} countries
 */
export const getCountries = async (toast) => {
  try {
    const list = Array.isArray(countries?.countries) ? countries.countries : [];
    return list;
  } catch (error) {
    if (toast) errorToast(toast, 'Error al cargar países', 'No se pudieron cargar los países');
    return [];
  }
};

/**
 * @name getCountryById
 * @description Devuelve un país por su ID desde JSON estático.
 * @param {string|number} countryId
 * @param {ReturnType<import('@chakra-ui/react').useToast>=} toast  (opcional) para mostrar error
 * @returns {Promise<Object|null>} country
 */
export const getCountryById = async (countryId, toast) => {
  try {
    const cid = Number(countryId);
    if (!Number.isFinite(cid)) return null;
    const list = Array.isArray(countries?.countries) ? countries.countries : [];
    return list.find((country) => Number(country.id) === cid) ?? null;
  } catch (error) {
    if (toast) errorToast(toast, 'Error al cargar país', 'No se pudo cargar el país');
    return null;
  }
};
