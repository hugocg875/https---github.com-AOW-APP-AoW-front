import axios from 'axios';
import cities from '../utils/countries/cities.json';

/**
 *
 * @name getCities
 * @description Request all cities to provincie.
 * @param {String} province
 * @returns {Array} provincies.
 *
 */

/* export const getCities = async province => {
	try {
		const response = await axios.get(`/cities/${province}`);

		return response.data.data;
	} catch (error) {
		throw error.response.data.message;
	}
}; */

export const getCities = async provinceId => {
	try {
		const result = cities.cities.filter(city => city.id_state === Number(provinceId));
		return result;
	} catch (error) {
		
		throw new Error('Failed to load cities');
	}
};

export const getCityById = async cityId => {
	try {
		const result = cities.cities.filter(city => city.id_state === Number(cityId));
		return result;
	} catch (error) {
		
		throw new Error('Failed to load cities');
	}
};
