import axios from 'axios';
import { decodeToken, encodeToken } from '../utils/TokenUtils';
import { errorToast } from '../utils/toast';

export const getAllPacients = async () => {
	try {
		const response = await axios.get('/patient/all');
		const { token } = response.data.data;
		const data = decodeToken(token);
		return data;
	} catch (error) {
		errorToast('Error al obtener pacientes', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const getAllPacientsToCenter = async (centerId, deviceType = 'smartwatch') => {
	try {
		let response;
		switch (deviceType) {
			case 'camera':
				response = await axios.get(`/patient/all/camera/notAssigned/${centerId}`);
				break;
			case 'emergencyButton':
				response = await axios.get(`/patient/all/emergencybutton/notAssigned/${centerId}`);
				break;
			default:
				response = await axios.get(`/patient/all/smartwatch/notAssigned/${centerId}`);
		}
		const { token } = response.data.data;
		return decodeToken(token);
	} catch (error) {
		errorToast('Error al obtener pacientes asignables', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const getPacientsToCenter = async (centerId, userId) => {
	try {
		const response = await axios.get(`/user/patiensNotAssigned/${userId}/${centerId}`);
		const { token } = response.data.data;
		const patients = decodeToken(token);
		return patients;
	} catch (error) {
		errorToast('Error al obtener pacientes no asignados', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const getPatient = async patientId => {
	try {
		const response = await axios.get(`/patient/${patientId}`);
		const { token } = response.data.data;
		const data = decodeToken(token);
		return data;
	} catch (error) {
		errorToast('Error al obtener paciente', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const createPatient = async data => {
	try {
		const {
			photoPatient, // o la que sea
			patientId,
			...rest
		} = data;

		const token = encodeToken(rest);
		const formData = new FormData();
		if (data.photoPatient instanceof File) {
			formData.append('file', data.photoPatient);
		}
		formData.append('token', token);

		const response = await axios.post('/patient/create', formData);
		return response.data;
	} catch (error) {
		errorToast('Error al crear paciente', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const sendReconfigureSos = async patientId => {
	try {
		const response = await axios.post(`/patient/reconfigure/${patientId}`);
		return response.data;
	} catch (error) {
		errorToast('Error al reconfigurar SOS', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const updatePatient = async data => {
	try {
		// Separar el archivo y el ID del resto de datos
		const { patientId, photoPatient, ...rest } = data;

		// Codificar solo los datos limpios (sin el File)
		const token = encodeToken(rest);

		// Preparar FormData correctamente
		const formData = new FormData();
		if (photoPatient instanceof File) {
			formData.append('file', photoPatient);
		}
		formData.append('token', token);

		// Enviar como multipart sin headers manuales (Axios lo hace solo)
		const response = await axios.patch(`/patient/update/${patientId}`, formData);

		return response.data;
	} catch (error) {
		errorToast('Error al actualizar paciente', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};


export const deletedPatient = async patientId => {
	try {
		const response = await axios.delete(`/patient/delete/${patientId}`);
		return response.data;
	} catch (error) {
		errorToast('Error al eliminar paciente', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const getDataSmartWatchPatient = async imei => {
	try {
		const response = await axios.get(`/watch/get/all/data/${imei}`);
		const { token } = response.data.data;
		const data = decodeToken(token);
		return data;
	} catch (error) {
		errorToast('Error al obtener datos del smartwatch', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const getDataEmergencyButtonPatient = async imei => {
	try {
		const response = await axios.get(`/emergencybutton/get/all/data/${imei}`);
		const { token } = response.data.data;
		const data = decodeToken(token);
		return data;
	} catch (error) {
		errorToast('Error al obtener datos del botón SOS', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const getDataSmartWatchRefreshPatient = async imei => {
	try {
		const response = await axios.post(`/watch/socket/update/vitalsAndLocationData/${imei}`);
		return response;
	} catch (error) {
		errorToast('Error al refrescar datos del smartwatch', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const getDataEmergencyButtonRefreshPatient = async imei => {
	try {
		const response = await axios.post(`/emergencybutton/socket/location/${imei}`);
		return response;
	} catch (error) {
		errorToast('Error al refrescar datos del botón SOS', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const getAllPatientVitalsData = async (patientId, initiateDate, endDate) => {
	try {
		const response = await axios.post(`/patient/get/all/vitalsData/${patientId}`, { initiateDate, endDate });
		const { token } = response.data.data;
		const data = decodeToken(token);
		return data;
	} catch (error) {
		errorToast('Error al obtener constantes vitales', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const uploadPatientReport = async (dni, file, { type, title, timestamp }) => {
	try {
		const formData = new FormData();
		formData.append('file', file);
		formData.append('dni', dni);
		formData.append('type', type);
		formData.append('title', title);
		formData.append('timestamp', timestamp);
		const response = await axios.post(`/reports/${dni}`, formData);
		return response.data;
	} catch (error) {
		errorToast('Error al subir informe', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const getReports = async (dni) => {
	try {
		const response = await axios.get(`/reports/${dni}`);
		return response.data.data;
	} catch (error) {
		errorToast('Error al obtener reportes', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const sendFindMyWatchCommand = async (imei) => {
	try {
		const response = await axios.post('/watch/find', { imei });
		return response.data;
	} catch (error) {
		errorToast('Error al enviar comando al reloj', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const resetPatientSteps = async (patientId) => {
	try {
		return await fetch(`https://api-developers.angelsonwatch.com/patients/${patientId}/reset-steps`, {
			method: 'POST',
			credentials: 'include',
			headers: {
				'Content-Type': 'application/json',
			},
		});
	} catch (error) {
		errorToast('Error al reiniciar pasos', 'No se pudo contactar con el servidor');
		throw error;
	}
};

export const togglePauseSteps = async (patientId, paused) => {
	try {
		return await axios.patch(`patients/${patientId}/steps-pause`, { paused }, { withCredentials: true });
	} catch (error) {
		errorToast('Error al pausar/reanudar pasos', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const restorePatient = async patientId => {
	try {
		const response = await axios.patch(`/patient/restore/${patientId}`);
		return response.data;
	} catch (error) {
		errorToast('Error al restaurar paciente', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const uploadCustomPatientFile = async (dni, file, { type, title, timestamp }) => {
	try {
		const formData = new FormData();
		formData.append('file', file);
		formData.append('dni', dni);
		formData.append('type', type);
		formData.append('title', title || file.name);
		formData.append('timestamp', timestamp);
		const response = await axios.post(`/reports/${dni}`, formData);
		return response.data;
	} catch (error) {
		errorToast('Error al subir archivo personalizado', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const resetStepsSmartwatch = async (imei) => {
	try {
		const response = await axios.put(`/patient/smartwatch/reset-steps/${imei}`);
		return response.data.data;
	} catch (error) {
		errorToast('Error al reiniciar pasos del smartwatch', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};
