 import axios from 'axios';
import { decodeToken, encodeToken } from '../utils/TokenUtils';

export const getAllEmergencyButtons = async () => {
	try {
		const response = await axios.get('/emergencybutton/all');
		const { token } = response.data.data;
		const data = decodeToken(token);

		return data;
	} catch (error) {
		throw error.response.data.message;
	}
};

/**
 * @name getEmergencyButtonById
 * @description This function returns a emergencybutton by its id
 * @param {string} emergencyButtonId
 * @return {object} emergencybutton - A emergencybutton object
 */
export const getEmergencyButtonById = async emergencyButtonId => {
	try {
		const response = await axios.get(`/emergencybutton/id/${emergencyButtonId}`);
		const { token } = response.data.data;
		const data = decodeToken(token);

		return data;
	} catch (error) {
		throw error.response.data.message;
	}
};

/**
 * @name getEmergencyButtonByImei
 * @description This function returns a emergencybutton by its imei
 * @param {string} imei
 * @return {object} emergencybutton - A emergencybutton object
 */
export const getEmergencyButtonByImei = async imei => {
	try {
		const response = await axios.get(`/emergencybutton/${imei}`);
		const { token } = response.data.data;
		const data = decodeToken(token);

		return data;
	} catch (error) {
		throw error.response.data.message;
	}
};

/**
 * @name getAllEmergencyButtonsToCenter
 * @description This function returns all emergencyButtons to center
 * @param {string} centerId
 * @return {array} emergencyButtons - An array of emergencyButtons
 */
export const getAllEmergencyButtonsToCenter = async centerId => {
	try {
		const response = await axios.get(`/emergencybutton/all/${centerId}`);
		const { token } = response.data.data;
		const data = decodeToken(token);

		return data;
	} catch (error) {
		throw error.response.data.message;
	}
};

/**
 * @name createEmergencyButton
 * @description This function creates a new EmergencyButton
 * @param {object} data
 * @return
 */
export const createEmergencyButton = async data => {
	try {
		const token = encodeToken(data);
		const response = await axios.post('/emergencybutton/create', { token });

		return response.data;
	} catch (error) {
		throw error.response.data.message;
	}
};

/**
 * @name updateEmergencyButton
 * @description This function updates a emergencyButton
 * @param {string} emergencyButtonId
 * @param {object} data
 * @return
 */
export const updateEmergencyButton = async data => {
	try {
		const { emergencyButtonId } = data;
		const token = encodeToken(data);
		const response = await axios.patch(`/emergencybutton/update/${emergencyButtonId}`, {
			token,
		});

		return response.data;
	} catch (error) {
		throw error.response.data.message;
	}
};

/**
 * @name deleteEmergencyButton
 * @description This function deletes a emergencyButton
 * @param {string} emergencyButtonId
 * @return
 */
export const deleteEmergencyButton = async emergencyButtonId => {
	try {
		const response = await axios.delete(`/emergencybutton/delete/${emergencyButtonId}`);

		return response.data;
	} catch (error) {
		throw error.response.data.message;
	}
};

/**
 * @name assingEmergencyButton
 * @description This function assigns a EmergencyButton
 * @param {object} data
 * @returns
 */
export const assingEmergencyButton = async data => {
	try {
		
		const { emergencyButtonId, centerId, patientId } = data;

		const response = await axios.patch(
			`/emergencybutton/assing/patientCenter/${emergencyButtonId}`,
			{
				centerId,
				patientId,
			},
		);

		return response.data;
	} catch (error) {
		throw error.response.data.message;
	}
};

/**
 * @name requestVideoCall
 * @description This function request a video call
 * @param {string} EmergenciButtonImei
 * @return
 */
export const requestVideoCallEmergencyButton = async emergencyButtonImei => {
	try {
		const response = await axios.post(
			`/emergencybutton/socket/videocall/send-request/${emergencyButtonImei}`,
		);

		return response.data;
	} catch (error) {
		throw error.response.data.message;
	}
};

