import axios from 'axios';
import provincies from '../utils/countries/states.json';
import { errorToast } from '../utils/toast';

/**
 * @name getProvincies
 * @description Request all provinces by country ID.
 * @returns {Array} provincies
 */
export const getProvincies = async countryId => {
	try {
		const result = provincies.states.filter(state => state.id_country === Number(countryId));
		return result;
	} catch (error) {
		errorToast('Error al cargar provincias', 'No se pudieron cargar las provincias');
		throw new Error('Failed to load provinces');
	}
};

/**
 * @name getProvinceById
 * @description Request a province by its ID.
 * @param {String} ProvinceId
 * @returns {Object} province
 */
export const getProvinceById = async ProvinceId => {
	try {
		const result = provincies.states.filter(state => state.id === Number(ProvinceId));
		return result;
	} catch (error) {
		errorToast('Error al cargar provincia', 'No se pudo cargar la provincia');
		throw new Error('Failed to load province');
	}
};
