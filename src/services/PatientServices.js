import axios from 'axios';
import { decodeToken, encodeToken } from '../utils/TokenUtils';

/**
 *
 * @name getAllPacients
 * @description Get all patients data.
 * @param {object} data The data object
 * @returns {token}
 *
 */
export const getAllPacients = async () => {
	try {
		const response = await axios.get('/patient/all');
		const { token } = response.data.data;
		const data = decodeToken(token);

		return data;
	} catch (error) {
		throw error.response.data.message;
	}
};

/**
 *
 * @name getAllPacientsToCenter
 * @description Get all patients to center data.
 * @param {array} data The data array
 * @returns {token}
 *
 */
export const getAllPacientsToCenter = async (centerId, deviceType = 'smartwatch') => {
	try {
		let response;
		switch (deviceType) {
			case 'camera':
				response = await axios.get(
					`/patient/all/camera/notAssigned/${centerId}`
				);
				break;
			case 'emergencyButton':
				response = await axios.get(
					`/patient/all/emergencybutton/notAssigned/${centerId}`
				);
				break;
			default:
				// smartwatch por defecto
				response = await axios.get(
					`/patient/all/smartwatch/notAssigned/${centerId}`
				);
		}

		const { token } = response.data.data;
		return decodeToken(token);
	} catch (error) {
		throw error.response.data.message;
	}
};

/**
 *
 * @name getPacientsToCenter
 * @description Get all patients data to one center.
 * @param {object} data The data object
 * @returns {token}
 *
 */
export const getPacientsToCenter = async (centerId, userId) => {
	try {
		const response = await axios.get(
			`/user/patiensNotAssigned/${userId}/${centerId}`,
		);

		const { token } = response.data.data;
		const patients = decodeToken(token);

		return patients;
	} catch (error) {
		throw error.response.data.message;
	}
};

/**
 * @name getPatient
 * @description Get a patient.
 * @param {string} patientId
 * @return {object} data - The patient data.
 */
export const getPatient = async patientId => {
	console.log('[DEBUG] getPatient() llamado con ID:', patientId);

	try {
		const response = await axios.get(`/patient/${patientId}`);
		console.log('[DEBUG] Respuesta del backend:', response);

		const { token } = response.data.data;
		const data = decodeToken(token);
		console.log('[DEBUG] Paciente decodificado del token:', data);


		return data;
	} catch (error) {
		throw error.response.data.message;
	}
};

/**
 * @name createPatient
 * @description Create a new patient.
 * @param {object} data
 * @returns
 */
export const createPatient = async data => {
	try {
		const token = encodeToken(data);
		const formData = new FormData();
		formData.append('file', data.photoPatient);
		formData.append('token', token);
		const response = await axios.post('/patient/create', formData, {
			headers: { 'Content-Type': 'multipart/form-data' },
		});

		return response.data;
	} catch (error) {
		throw error.response.data;
	}
};

export const sendReconfigureSos = async patientId => {
	try {
		const response = await axios.post(`/patient/reconfigure/${patientId}`);

		return response.data;
	} catch (error) {
		throw error.response.data.message;
	}
};

/**
 * @name updatePatient
 * @description Update a patient.
 * @param {object} data
 * @returns
 */
export const updatePatient = async data => {
	try {
		// const { patientId } = data;
		const token = encodeToken(data);
		const formData = new FormData();
		formData.append('file', data.photoPatient);
		formData.append('token', token);

		const response = await axios.patch(
			`/patient/update/${data.patientId}`, formData,
			{ headers: { 'Content-Type': 'multipart/form-data' }, }
		);

		return response.data;
	} catch (error) {
		throw error.response.data.message;
	}
};

/**
 * @name deletedPatient
 * @description Delete a patient.
 * @param {string} patientId
 * @returns
 */
export const deletedPatient = async patientId => {
	try {
		const response = await axios.delete(`/patient/delete/${patientId}`);

		return response.data;
	} catch (error) {
		throw error.response.data.message;
	}
};

/**
 * @name getDataSmartWatchPatient
 * @description Get data from smartwatch patient.
 * @param {string} patientId
 * @returns
 */
export const getDataSmartWatchPatient = async imei => {
	try {
		const response = await axios.get(`/watch/get/all/data/${imei}`);
		const { token } = response.data.data;
		const data = decodeToken(token);

		return data;
	} catch (error) {
		throw error.response.data.message;
	}
};

/**
 * @name getDataEmergencyButtonPatient
 * @description Get data from smartwatch patient.
 * @param {string} patientId
 * @returns
 */
export const getDataEmergencyButtonPatient = async imei => {
	try {
		const response = await axios.get(`/emergencybutton/get/all/data/${imei}`);
		const { token } = response.data.data;
		console.log(response.data.data, 'datos recibidos');
		const data = decodeToken(token);

		return data;
	} catch (error) {
		throw error.response.data.message;
	}
};

/**
 * @name getDataSmartWatchRefreshPatient
 * @description Get data from smartwatch patient.
 * @param {string} patientId
 * @returns
 */
export const getDataSmartWatchRefreshPatient = async imei => {
	try {
		const response = await axios.post(
			`/watch/socket/update/vitalsAndLocationData/${imei}`,
		);

		return response;
	} catch (error) {
		throw error.response.data.message;
	}
};

/**
 * @name getDataEmergencyButtonRefreshPatient
 * @description Get data from EmergencyButton patient.
 * @param {string} patientId
 * @returns
 */
export const getDataEmergencyButtonRefreshPatient = async imei => {
	try {
		const response = await axios.post(
			`/emergencybutton/socket/location/${imei}`,
		);

		return response;
	} catch (error) {
		throw error.response.data.message;
	}
};

/**
 * @name getAllPatientVitalsData
 * @description Get all vitals data of a patient from the specified initiation date.
 * @param {string} patientId - The ID of the patient.
 * @param {string} initiateDate - The initiation date from which to fetch the vitals data.
 * @creator Daniel Moreno Acedo, Web Developer at Unknown Gravity
 */
export const getAllPatientVitalsData = async (patientId, initiateDate, endDate) => {
	try {
		const response = await axios.post(
			`/patient/get/all/vitalsData/${patientId}`,
			{ initiateDate, endDate }
		);

		const { token } = response.data.data;
		const data = decodeToken(token);

		return data;
	} catch (error) {
		throw error.response.data.message;
	}
};

/**
 * @name uploadPatientReport
 * @description Uploads a patient report to the backend, which handles the S3 upload.
 * @param {string} dni - The DNI of the patient.
 * @param {File} file - The report file to upload.
 * @returns {string} - The URL of the uploaded file.
 */
export const uploadPatientReport = async (dni, file, { type, title, timestamp }) => {
	try {
		const formData = new FormData();
		formData.append('file', file);
		formData.append('dni', dni);
		formData.append('type', type);
		formData.append('title', title);
		formData.append('timestamp', timestamp);

		const response = await axios.post(`/reports/${dni}`, formData, {
			headers: { 'Content-Type': 'multipart/form-data' },
		});

		return response.data;
	} catch (error) {
		throw error.response?.data?.message || 'Error al subir informe';
	}
};

/**
 * @name getReports
 * @description Fetches the list of reports for a patient.
 * @param {string} dni - The DNI of the patient.
 * @returns {Array} - List of reports with fileName.
 */
export const getReports = async (dni) => {
	try {
		const response = await axios.get(`/reports/${dni}`);
		return response.data.data; // ✅ Devuelve directamente el array
	} catch (error) {
		throw error.response?.data?.message || 'Error al obtener reportes';
	}

	
};

/**
 * @name sendFindMyWatchCommand
 * @description Send command to make the smartwatch emit a sound
 * @param {string} imei - IMEI of the smartwatch
 */
export const sendFindMyWatchCommand = async (imei) => {
	try {
		const response = await axios.post('/watch/find', { imei });
		return response.data;
	} catch (error) {
		throw error.response?.data?.message || 'Error sending command';
	}
};

/**
 * @name resetPatientSteps
 * @description Reset the steps of a patient.
 * @param {string} patientId - The ID of the patient.
 * @returns {Promise} - The response from the server.
 */
export const resetPatientSteps = async (patientId) => {
    return fetch(`https://api-developers.angelsonwatch.com/patients/${patientId}/reset-steps`, {
        method: 'POST',
        credentials: 'include', // Importante si usas sesiones/cookies
        headers: {
            'Content-Type': 'application/json',
        },
    });
};

export const togglePauseSteps = async (patientId, paused) => {
	return await axios.patch(
		`patients/${patientId}/steps-pause`,
		{ paused },
		{ withCredentials: true }
	);
};

/**
 * @name restorePatient
 * @description Restore a previously deleted patient (set deletedAt to null)
 * @param {string} patientId
 * @returns {object} response
 */
export const restorePatient = async patientId => {
	try {
		const response = await axios.patch(`/patient/restore/${patientId}`);
		return response.data;
	} catch (error) {
		throw error.response?.data?.message || 'Error restoring patient';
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

        const response = await axios.post(`/reports/uploadFile/${dni}`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });

        return response.data;
    } catch (error) {
        console.error('Error al subir archivo personalizado:', error);
        throw error.response?.data?.message || 'Error al subir el archivo';
    }
};

export const resetStepsSmartwatch = async (imei) => {
	try {
		const response = await axios.put(`/patient/smartwatch/reset-steps/${imei}`);
		return response.data.data;
	} catch (error) {
		throw error.response?.data?.message || 'Error resetting steps';
	}
};

