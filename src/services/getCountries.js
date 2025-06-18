import axios from 'axios';
import countries from '../utils/countries/countries.json';
import { errorToast } from '../utils/toast';

/**
 * @name getCountries
 * @description Request all countries from static JSON.
 * @returns {Array} countries
 */
export const getCountries = async () => {
	try {
		return countries.countries;
	} catch (error) {
		errorToast('Error al cargar países', 'No se pudieron cargar los países');
		throw new Error('Failed to load countries');
	}
};

/**
 * @name getCountryById
 * @description Request a country by its ID from static JSON.
 * @param {String} countryId
 * @returns {Object} country
 */
export const getCountryById = async countryId => {
	try {
		const result = countries.countries.filter(country => country.id === Number(countryId));
		return result;
	} catch (error) {
		errorToast('Error al cargar país', 'No se pudo cargar el país');
		throw new Error('Failed to load country');
	}
};
