import axios from 'axios';
import countries from '../utils/countries/countries.json';

/**
 *
 * @name getCountries
 * @description Request all countries.
 * @returns {Array} countries.
 *
 */
/* export const getCountries = async () => {
    try {
        const response = await axios.get(`/countries`);

        return response.data.data;
    } catch (error) {
        throw error.response.data.message;
    }
}; */

export const getCountries = async () => {
	try {
		return countries.countries;
	} catch (error) {
		
        throw new Error('Failed to load countries');
	}
};

export const getCountryById = async  countryId => {
	try {
            
        const result = countries.countries.filter(country => country.id === Number(countryId));
        return result;

    } catch (error) {
            
        throw new Error('Failed to load country');
    }
};