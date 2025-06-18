import axios from 'axios';
import { decodeToken, encodeToken } from '../utils/TokenUtils';
import { errorToast } from '../utils/toast';

export const getAllWatches = async () => {
	try {
		const response = await axios.get('/watch/all');
		const { token } = response.data.data;
		return decodeToken(token);
	} catch (error) {
		errorToast('Error al obtener todos los relojes', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const getWatchById = async watchId => {
	try {
		const response = await axios.get(`/watch/id/${watchId}`);
		const { token } = response.data.data;
		return decodeToken(token);
	} catch (error) {
		errorToast('Error al obtener reloj por ID', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const getWatchByImei = async imei => {
	try {
		const response = await axios.get(`/watch/${imei}`);
		const { token } = response.data.data;
		return decodeToken(token);
	} catch (error) {
		errorToast('Error al obtener reloj por IMEI', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const getAllWatchesToCenter = async centerId => {
	try {
		const response = await axios.get(`/watch/all/${centerId}`);
		const { token } = response.data.data;
		return decodeToken(token);
	} catch (error) {
		errorToast('Error al obtener relojes por centro', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const createWatch = async data => {
	try {
		const token = encodeToken(data);
		const response = await axios.post('/watch/create', { token });
		return response.data;
	} catch (error) {
		errorToast('Error al crear reloj', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const updateWatch = async data => {
	try {
		const { watchId } = data;
		const token = encodeToken(data);
		const response = await axios.patch(`/watch/update/${watchId}`, { token });
		return response.data;
	} catch (error) {
		errorToast('Error al actualizar reloj', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const deleteWatch = async watchId => {
	try {
		const response = await axios.delete(`/watch/delete/${watchId}`);
		return response.data;
	} catch (error) {
		errorToast('Error al eliminar reloj', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const assingSmartWatch = async data => {
	try {
		const { watchId, centerId, patientId } = data;
		const response = await axios.patch(`/watch/assing/patientCenter/${watchId}`, {
			centerId,
			patientId,
		});
		return response.data;
	} catch (error) {
		errorToast('Error al asignar reloj a paciente o centro', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const requestVideoCall = async watchImei => {
	try {
		const response = await axios.post(`/watch/socket/videocall/send-request/${watchImei}`);
		return response.data;
	} catch (error) {
		errorToast('Error al solicitar videollamada', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};
