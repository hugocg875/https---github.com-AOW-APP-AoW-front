import axios from 'axios';
import { errorToast } from '../utils/toast';

export const createReminder = async data => {
	try {
		const response = await axios.post('/reminders/create', data);
		return response.data;
	} catch (error) {
		errorToast('Error al crear recordatorio', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const deleteReminder = async reminderId => {
	try {
		const response = await axios.delete(`/reminders/delete/${reminderId}`);
		return response.data;
	} catch (error) {
		errorToast('Error al eliminar recordatorio', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const updateReminder = async (reminderId, data) => {
	try {
		const response = await axios.patch(`/reminders/update/${reminderId}`, data);
		return response.data;
	} catch (error) {
		errorToast('Error al actualizar recordatorio', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const toggleReminder = async reminderId => {
	try {
		const response = await axios.patch(`/reminders/toggle/${reminderId}`);
		return response.data;
	} catch (error) {
		errorToast('Error al activar/desactivar recordatorio', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const getAllRemindersByPatient = async patientId => {
	try {
		const response = await axios.get(`/reminders/getAll/${patientId}`);
		return response.data;
	} catch (error) {
		errorToast('Error al obtener recordatorios', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const getReminderById = async reminderId => {
	try {
		const response = await axios.get(`/reminders/get/${reminderId}`);
		return response.data;
	} catch (error) {
		errorToast('Error al obtener recordatorio', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};
