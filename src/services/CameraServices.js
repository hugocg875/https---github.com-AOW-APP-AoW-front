import axios from 'axios';
import { decodeToken, encodeToken } from '../utils/TokenUtils';
import { errorToast } from '../utils/toast';

export const getAllCameras = async () => {
	try {
		const response = await axios.get('/camera/all');
		const { token } = response.data.data;
		return decodeToken(token);
	} catch (error) {
		errorToast('Error al obtener cámaras', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const getCameraById = async cameraId => {
	try {
		const response = await axios.get(`/camera/id/${cameraId}`);
		const { token } = response.data.data;
		return decodeToken(token);
	} catch (error) {
		errorToast('Error al obtener cámara por ID', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const getAllCamerasToCenter = async centerId => {
	try {
		const response = await axios.get(`/camera/all/${centerId}`);
		const { token } = response.data.data;
		return decodeToken(token);
	} catch (error) {
		errorToast('Error al obtener cámaras por centro', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const getCameraToSerial = async serial => {
	try {
		const response = await axios.get(`/camera/serial/${serial}`);
		const { token } = response.data.data;
		return decodeToken(token);
	} catch (error) {
		errorToast('Error al obtener cámara por serial', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const createCameras = async data => {
	try {
		const token = encodeToken(data);
		const response = await axios.post('/camera/create', { token });
		return response.data.data;
	} catch (error) {
		errorToast('Error al crear cámara', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const assingCamera = async data => {
	try {
		const { cameraId, centerId, patientId } = data;
		const response = await axios.patch(`/camera/assing/patientCenter/${cameraId}`, {
			centerId,
			patientId,
		});
		return response.data;
	} catch (error) {
		errorToast('Error al asignar cámara', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const updateCamera = async (cameraId, data) => {
	try {
		const token = encodeToken(data);
		const response = await axios.patch(`/camera/update/${cameraId}`, { token });
		return response.data;
	} catch (error) {
		errorToast('Error al actualizar cámara', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const deleteCamera = async cameraId => {
	try {
		const response = await axios.delete(`/camera/delete/${cameraId}`);
		return response.data;
	} catch (error) {
		errorToast('Error al eliminar cámara', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const getAllModels = async () => {
	try {
		const response = await axios.get('/camera/models');
		return response.data.data;
	} catch (error) {
		errorToast('Error al obtener modelos de cámara', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};
