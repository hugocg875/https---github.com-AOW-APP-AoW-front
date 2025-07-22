import axios from 'axios';
import { errorToast } from '../utils/toast';

// Crear horario
export const createSchedule = async data => {
    try {
        const response = await axios.post(`/schedules/create/${data.patientId}`, data);
        return response.data;
    } catch (error) {
        errorToast('Error al crear horario', error.response?.data?.message || 'Fallo inesperado');
        throw error;
    }
};

// Editar horario
export const updateSchedule = async (scheduleId, data) => {
	try {
		const response = await axios.patch(`/schedules/update/${scheduleId}`, data);
		return response.data;
	} catch (error) {
		errorToast('Error al actualizar horario', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

// Obtener todos los horarios de un paciente
export const getAllSchedulesByPatient = async patientId => {
	try {
		const response = await axios.get(`/schedules/getAll/${patientId}`);
		return response.data;
	} catch (error) {
		errorToast('Error al obtener horarios', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

// Obtener un horario por ID
export const getScheduleById = async scheduleId => {
	try {
		const response = await axios.get(`/schedules/get/${scheduleId}`);
		return response.data;
	} catch (error) {
		errorToast('Error al obtener horario', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

// Borrar horario
export const deleteSchedule = async scheduleId => {
	try {
		const response = await axios.delete(`/schedules/delete/${scheduleId}`);
		return response.data;
	} catch (error) {
		errorToast('Error al eliminar horario', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};
