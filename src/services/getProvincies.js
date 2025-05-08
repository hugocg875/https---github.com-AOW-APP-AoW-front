import axios from 'axios';
import provincies from '../utils/countries/states.json';

/**
 *
 * @name getProvincies
 * @description Request all provincies.
 * @returns {Array} provincies.
 *
 */
/* export const getProvincies = async country => {
	try {
		const response = await axios.get(`/provincies/${country}`);
		console.log(response.data.data)
		return response.data.data;
	} catch (error) {
		throw error.response.data.message;
	}
}; */

export const getProvincies = async countryId => {
	try {
		
		const result = provincies.states.filter(state => state.id_country === Number(countryId));
		return result;
	} catch (error) {
		
		throw new Error('Failed to load provinces');
	}
};

export const getProvinceById = async ProvinceId => {
	try {
		
		const result = provincies.states.filter(state => state.id === Number(ProvinceId));
		return result;
	} catch (error) {
		
		throw new Error('Failed to load province');
	}
};


