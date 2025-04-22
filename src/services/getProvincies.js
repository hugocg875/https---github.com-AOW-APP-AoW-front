import axios from 'axios';

/**
 *
 * @name getProvincies
 * @description Request all provincies.
 * @returns {Array} provincies.
 *
 */
export const getProvincies = async country => {
	try {
		const response = await axios.get(`/provincies/${country}`);
		console.log(response.data.data)
		return response.data.data;
	} catch (error) {
		throw error.response.data.message;
	}
};
