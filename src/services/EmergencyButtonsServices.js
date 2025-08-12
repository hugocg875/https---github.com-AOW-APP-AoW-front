import axios from 'axios';
import { decodeToken, encodeToken } from '../utils/TokenUtils';
import { errorToast } from '../utils/toast';

export const getAllEmergencyButtons = async () => {
    try {
        const response = await axios.get('/emergencybutton/all');
        const { token } = response.data.data;
        return decodeToken(token);
    } catch (error) {
        const message = error.response?.data?.message || error.message || 'Fallo inesperado';
        errorToast('Error al obtener botones SOS', message);
        throw error;
    }
};

export const getEmergencyButtonById = async emergencyButtonId => {
    try {
        const response = await axios.get(`/emergencybutton/id/${emergencyButtonId}`);
        const { token } = response.data.data;
        return decodeToken(token);
    } catch (error) {
        const message = error.response?.data?.message || error.message || 'Fallo inesperado';
        errorToast('Error al obtener botón SOS por ID', message);
        throw error;
    }
};

export const getEmergencyButtonByImei = async imei => {
    try {
        const response = await axios.get(`/emergencybutton/${imei}`);
        const { token } = response.data.data;
        return decodeToken(token);
    } catch (error) {
        const message = error.response?.data?.message || error.message || 'Fallo inesperado';
        errorToast('Error al obtener botón SOS por IMEI', message);
        throw error;
    }
};

export const getAllEmergencyButtonsToCenter = async centerId => {
    try {
        const response = await axios.get(`/emergencybutton/all/${centerId}`);
        const { token } = response.data.data;
        return decodeToken(token);
    } catch (error) {
        const message = error.response?.data?.message || error.message || 'Fallo inesperado';
        errorToast('Error al obtener botones SOS por centro', message);
        throw error;
    }
};

export const createEmergencyButton = async data => {
    try {
        const token = encodeToken(data);
        const response = await axios.post('/emergencybutton/create', { token });
        return response.data;
    } catch (error) {
        const message = error.response?.data?.message || error.message || 'Fallo inesperado';
        errorToast('Error al crear botón SOS', message);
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
        const message = error.response?.data?.message || error.message || 'Fallo inesperado';
        errorToast('Error al actualizar botón SOS', message);
        throw error;
    }
};

export const deleteEmergencyButton = async emergencyButtonId => {
    try {
        const response = await axios.delete(`/emergencybutton/delete/${emergencyButtonId}`);
        return response.data;
    } catch (error) {
        const message = error.response?.data?.message || error.message || 'Fallo inesperado';
        errorToast('Error al eliminar botón SOS', message);
        throw error;
    }
};

export const assignEmergencyButton = async data => {
    try {
        const { emergencyButtonId, centerId, patientId } = data;
        const response = await axios.patch(
            `/emergencybutton/assing/patientCenter/${emergencyButtonId}`,
            { centerId, patientId },
        );
        return response.data;
    } catch (error) {
        const message = error.response?.data?.message || error.message || 'Fallo inesperado';
        errorToast('Error al asignar botón SOS', message);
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
        const message = error.response?.data?.message || error.message || 'Fallo inesperado';
        errorToast('Error al solicitar videollamada SOS', message);
        throw error;
    }
};

// --- SOS (botón): graba los 3 teléfonos en el dispositivo ---
export const setSOSNumbersEmergencyButton = async (imei, phoneNumbers) => {
  try {
    return (await axios.post(`/emergencybutton/socket/SOSNumberSetting/${imei}`, { phoneNumbers })).data;
  } catch (error) {
    const message = error.response?.data?.message || error.message || 'Fallo inesperado';
    errorToast('Error al configurar teléfonos SOS en el botón', message);
    throw error;
  }
};

// --- CENTER (botón): número de recepción de SMS/centro ---
export const setCenterSmsNumberEmergencyButton = async (imei, phoneNumber) => {
  try {
    return (await axios.post(`/emergencybutton/socket/SMSAlarmNumber/${imei}`, { phoneNumber })).data;
  } catch (error) {
    const message = error.response?.data?.message || error.message || 'Fallo inesperado';
    errorToast('Error al configurar número de centro en el botón', message);
    throw error;
  }
};

export const sendFindEmergencyButton = async (imei) => {
  try {
    return await axios.post(`/emergencybutton/socket/find/${imei}`);
  } catch (error) {
    const message = error.response?.data?.message || error.message || 'Fallo inesperado';
    errorToast('Error al enviar FIND al botón', message);
    throw error;
  }
};
