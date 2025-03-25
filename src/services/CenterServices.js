import axios from 'axios';
import { decodeToken, encodeToken } from '../utils/TokenUtils';

/**
 *
 * @name createCenter
 * @description Creates a new center
 * @param {object} data The data object
 * @returns {token}
 *
 */
export const createCenter = async data => {
	try {
		const token = encodeToken(data);
		const formData = new FormData();
		formData.append('file', data.logoUrl);
		formData.append('token', token);

		const response = await axios.post('/center/create', formData, {
			headers: { 'Content-Type': 'multipart/form-data' },
		});

		return response.data;
	} catch (error) {
		throw error.response.data;
	}
};

/**
 *
 * @name getAllCenter
 * @description Get all centers data.
 * @param {object} data The data object
 * @returns {token}
 *
 */
export const getAllCenter = async () => {
	try {
		const response = await axios.get('/center/all');
		const { token } = response.data.data;
		const centers = decodeToken(token);

		return centers;
	} catch (error) {
		throw error.response.data.message;
	}
};

/**
 *
 * @name deletedCenter
 * @description Deleted a one center
 * @param {string} cifDni The cifDni center
 * @returns {token}
 *
 */
export const deletedCenter = async centerId => {
	try {
		const response = await axios.delete(`/center/delete/${centerId}`);

		return response.data;
	} catch (error) {
		throw error.response.data.message;
	}
};

/**
 *
 * @name updateCenter
 * @description Updates a center
 * @param {object} data The data object
 * @returns {token}
 *
 */
export const updateCenter = async data => {
	try {
		const { centerId } = data;
		const token = encodeToken(data);
		const formData = new FormData();
		formData.append('file', data.logoUrl);
		formData.append('token', token);

		const response = await axios.patch(
			`/center/update/${centerId}`,
			formData,
			{
				headers: { 'Content-Type': 'multipart/form-data' },
			},
		);

		return response.data;
	} catch (error) {
		throw error.response.data.message;
	}
};
/* No tiene sentido buscar un centro por la ID interna de la BBDD
/**
 * @name getCenterById
 * @description Get one center data by ID
 * @param {string} centerId The center ID
 * @returns {token}
 */
/*
export const getCenterById = async centerId => {
    try {
        const response = await axios.get(`/center/${centerId}`);
        const { token } = response.data.data;
        const center = decodeToken(token);
        return center;
    } catch (error) {
        throw error.response.data.message;
    }
}; */

/**
 * @name getCenterByEmail
 * @description Get one center data by email
 * @param {string} email The center email
 * @returns {token}
 */
export const getCenterByEmail = async email => {
    try {
        const response = await axios.get(`/center/email/${email}`);
        const { token } = response.data.data;
        const center = decodeToken(token);
        return center;
    } catch (error) {
        throw error.response.data.message;
    }
};

/**
 * @name getCenterByCifDni
 * @description Get one center data by CIF/DNI
 * @param {string} cifDni The center CIF/DNI
 * @returns {token}
 */
export const getCenterByCifDni = async cifDni => {
    try {
        const response = await axios.get(`/center/cifdni/${cifDni}`);
        const { token } = response.data.data;
        const center = decodeToken(token);
        return center;
    } catch (error) {
        throw error.response.data.message;
    }
};

/**
 * @name getCenterByCityName
 * @description Get centers data by city name
 * @param {string} cityName The city name
 * @returns {token}
 */
export const getCenterByCityName = async cityName => {
    try {
        const response = await axios.get(`/center/cityname/${cityName}`);
        const { token } = response.data.data;
        const centers = decodeToken(token);
        return centers;
    } catch (error) {
        throw error.response.data.message;
    }
};

/**
 * @name getCenterByCenterName
 * @description Get centers data by center name
 * @param {string} centerName The center name
 * @returns {token}
 */
export const getCenterByCenterName = async centerName => {
    try {
        const response = await axios.get(`/center/name/${centerName}`);
		const { token } = response.data.data;
        const center = decodeToken(token);
        return center;
    } catch (error) {
        throw error.response.data.message;
    }
};

/**
 * @name getFullCenter
 * @description Get full center data by ID
 * @param {string} centerId The center ID
 * @returns {token}
 */
export const getFullCenter = async centerId => {
    try {
        const response = await axios.get(`/center/full/${centerId}`);
        const { token } = response.data.data;
        const center = decodeToken(token);
        return center;
    } catch (error) {
        throw error.response.data.message;
    }
};