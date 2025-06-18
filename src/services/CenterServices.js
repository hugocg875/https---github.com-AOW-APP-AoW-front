import axios from 'axios';
import { decodeToken, encodeToken } from '../utils/TokenUtils';
import { errorToast } from '../utils/toast';

/**
 * @name createCenter
 * @description Creates a new center
 * @param {object} data The data object
 * @returns {token}
 */
export const createCenter = async data => {
	try {
		const token = encodeToken(data);
		const tokenRole = encodeToken({
			userId: data.userId,
			isAdmin: data.isAdmin,
		});
		const formData = new FormData();
		formData.append('file', data.logoUrl);
		formData.append('token', token);
		formData.append('tokenRole', tokenRole);

		const response = await axios.post('/center/create', formData, {
			headers: { 'Content-Type': 'multipart/form-data' },
		});

		return response.data;
	} catch (error) {
		errorToast('Error al crear centro', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

/**
 * @name getAllCenter
 * @description Get all centers data.
 * @returns {Array} Decoded centers
 */
export const getAllCenter = async () => {
	try {
		const response = await axios.get('/center/all');
		const { token } = response.data.data;
		const centers = decodeToken(token);
		return centers;
	} catch (error) {
		errorToast('Error al cargar centros', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

/**
 * @name deletedCenter
 * @description Deletes one center
 * @param {string} centerId The ID of the center
 * @returns {object} response
 */
export const deletedCenter = async centerId => {
	try {
		const response = await axios.delete(`/center/delete/${centerId}`);
		return response.data;
	} catch (error) {
		errorToast('Error al eliminar centro', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

/**
 * @name updateCenter
 * @description Updates a center
 * @param {object} data The data object
 * @returns {object} response
 */
export const updateCenter = async data => {
	try {
		const { centerId } = data;
		const token = encodeToken(data);
		const formData = new FormData();
		formData.append('file', data.logoUrl);
		formData.append('token', token);

		const response = await axios.patch(`/center/update/${centerId}`, formData, {
			headers: { 'Content-Type': 'multipart/form-data' },
		});

		return response.data;
	} catch (error) {
		errorToast('Error al actualizar centro', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

/**
 * @name getFullCenter
 * @description Get full center data by ID
 * @param {string} centerId The center ID
 * @returns {object} Decoded center
 */
export const getFullCenter = async centerId => {
	try {
		const response = await axios.get(`/center/full/${centerId}`);
		const { token } = response.data.data;
		const center = decodeToken(token);
		return center;
	} catch (error) {
		errorToast('Error al cargar detalle del centro', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};
