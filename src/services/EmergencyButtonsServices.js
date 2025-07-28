import axios from 'axios';
import { decodeToken, encodeToken } from '../utils/TokenUtils';
import { errorToast } from '../utils/toast';

export const getAllEmergencyButtons = async () => {
	try {
		const response = await axios.get('/emergencybutton/all');
		const { token } = response.data.data;
		return decodeToken(token);
	} catch (error) {
		errorToast('Error al obtener botones SOS', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const getEmergencyButtonById = async emergencyButtonId => {
	try {
		const response = await axios.get(`/emergencybutton/id/${emergencyButtonId}`);
		const { token } = response.data.data;
		return decodeToken(token);
	} catch (error) {
		errorToast('Error al obtener botón SOS por ID', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const getEmergencyButtonByImei = async imei => {
	try {
		console.log("IMEI a buscar:", imei);
		const response = await axios.get(`/emergencybutton/${imei}`);
		const { token } = response.data.data;
		return decodeToken(token);
	} catch (error) {
		errorToast('Error al obtener botón SOS por IMEI', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const getAllEmergencyButtonsToCenter = async centerId => {
	try {
		const response = await axios.get(`/emergencybutton/all/${centerId}`);
		const { token } = response.data.data;
		return decodeToken(token);
	} catch (error) {
		errorToast('Error al obtener botones SOS por centro', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const createEmergencyButton = async data => {
	try {
		const token = encodeToken(data);
		const response = await axios.post('/emergencybutton/create', { token });
		return response.data;
	} catch (error) {
		errorToast('Error al crear botón SOS', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const updateEmergencyButton = async data => {
	try {
		const { emergencyButtonId } = data;
		const token = encodeToken(data);
		const response = await axios.patch(`/emergencybutton/update/${emergencyButtonId}`, { token });
		return response.data;
	} catch (error) {
		errorToast('Error al actualizar botón SOS', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const deleteEmergencyButton = async emergencyButtonId => {
	try {
		const response = await axios.delete(`/emergencybutton/delete/${emergencyButtonId}`);
		return response.data;
	} catch (error) {
		errorToast('Error al eliminar botón SOS', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const assingEmergencyButton = async data => {
	try {
		const { emergencyButtonId, centerId, patientId } = data;
		const response = await axios.patch(
			`/emergencybutton/assing/patientCenter/${emergencyButtonId}`,
			{ centerId, patientId },
		);
		return response.data;
	} catch (error) {
		errorToast('Error al asignar botón SOS', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const requestVideoCallEmergencyButton = async emergencyButtonImei => {
	try {
		const response = await axios.post(
			`/emergencybutton/socket/videocall/send-request/${emergencyButtonImei}`,
		);
		return response.data;
	} catch (error) {
		errorToast('Error al solicitar videollamada SOS', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};
