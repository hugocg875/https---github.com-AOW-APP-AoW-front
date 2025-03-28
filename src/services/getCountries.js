import axios from 'axios';

/**
 *
 * @name getCountries
 * @description Request all countries.
 * @returns {Array} countries.
 *
 */
export const getCountries = async () => {
    try {
        const response = await axios.get(`/countries`);

        return response.data.data;
    } catch (error) {
        throw error.response.data.message;
    }
};