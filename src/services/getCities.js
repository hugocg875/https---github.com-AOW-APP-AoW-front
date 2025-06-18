import axios from 'axios';
import cities from '../utils/countries/cities.json';
import { errorToast } from '../utils/toast';

/**
 * @name getCities
 * @description Request all cities by province ID from static JSON.
 * @param {String} provinceId
 * @returns {Array} cities
 */
export const getCities = async provinceId => {
	try {
		const result = cities.cities.filter(city => city.id_state === Number(provinceId));
		return result;
	} catch (error) {
		errorToast('Error al cargar ciudades', 'No se pudieron cargar las ciudades');
		throw new Error('Failed to load cities');
	}
};

/**
 * @name getCityById
 * @description Request city by its ID from static JSON.
 * @param {String} cityId
 * @returns {Object} city
 */
export const getCityById = async cityId => {
	try {
		const result = cities.cities.filter(city => city.id === Number(cityId));
		return result;
	} catch (error) {
		errorToast('Error al cargar ciudad', 'No se pudo cargar la ciudad');
		throw new Error('Failed to load city');
	}
};
