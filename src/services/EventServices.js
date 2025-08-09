import axios from 'axios';
import { errorToast } from '../utils/toast';

export const getCountEvent = async (patientId) => {
	try {
		const response = await axios.get(`/events/count/patient/${patientId}`);
		const value = response.data.message;
		return typeof value === "number" ? value : 0;
	} catch (error) {
		errorToast('Error al obtener el conteo de eventos', error.response?.data?.message || 'Fallo inesperado');
		return 0; // Retorna 0 si hay error, nunca un objeto
	}
};


export const getAllEventsNotRead = async (retry = true) => {
	try {
		const response = await axios.get(`/events/all`);
		return response.data.message;
	} catch (error) {
		const msg = error.response?.data?.error || error.response?.data?.message || '';
		if (String(msg).includes('Missing session params.') && retry) {
			// Espera medio segundo y reintenta una vez (opcional)
			await new Promise(resolve => setTimeout(resolve, 500));
			return getAllEventsNotRead(false);
		}
		if (String(msg).includes('Missing session params.')) {
			errorToast('Error al obtener eventos no leídos', msg || 'Fallo inesperado');
		}
		throw error;
	}
};


export const markAsReadEvent = async eventId => {
	try {
		const response = await axios.patch(`/events/read/${eventId}`);
		return response.data.message;
	} catch (error) {
		errorToast('Error al marcar evento como leído', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const markAsReadAllEvent = async () => {
	try {
		const response = await axios.patch('/events/setRead/all/');
		return response.data.message;
	} catch (error) {
		errorToast('Error al marcar todos los eventos como leídos', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const deletedEvent = async eventId => {
	try {
		const response = await axios.delete(`/events/delete/${eventId}`);
		return response.data.message;
	} catch (error) {
		errorToast('Error al eliminar evento', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const deleteAllReadEvents = async () => {
	try {
		const response = await axios.delete('events/patient/delete/allRead');
		return response.data.message;
	} catch (error) {
		errorToast('Error al eliminar eventos leídos', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};
