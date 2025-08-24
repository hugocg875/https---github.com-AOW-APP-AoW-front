import axios from 'axios';
import { decodeToken, encodeToken } from '../utils/TokenUtils';
import { createHash } from '../utils/Passwords';
import { errorToast } from '../utils/toast';

export const createUser = async (data, selectCenter = null) => {
	try {
		let { password } = data;
		if (selectCenter)
			data = { ...data, centerId: selectCenter.centerId };
		password = await createHash(password);
		data = { ...data, password };
		const token = encodeToken(data);
		let response;
		if (!selectCenter) {
			response = await axios.post('/user/create', { token });
			return response.data.data.userId;
		} else {
			response = await axios.post('/user/create/centers-patients', { token });
		}
		return response.data.data;
	} catch (error) {
		errorToast('Error al crear usuario', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const getAllUsers = async () => {
	try {
		const response = await axios.get('/user/all');
		const { token } = response.data.data;
		return decodeToken(token);
	} catch (error) {
		errorToast('Error al obtener usuarios', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const deletedUser = async userId => {
	try {
		const response = await axios.delete(`/user/delete/${userId}`);
		return response.data;
	} catch (error) {
		errorToast('Error al eliminar usuario', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const assingCenterAndPatients = async data => {
	try {
		const token = encodeToken(data);
		const response = await axios.post(`/user/assingToUser/${data.userId}`, { token });
		return response.data;
	} catch (error) {
		errorToast('Error al asignar centro/pacientes', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const updateUser = async data => {
	try {
		const role = data?.role;
		const centerId = data?.centerId;
		let { password } = data;
		if (password) {
			password = await createHash(password);
			data = { ...data, password };
		}
		delete data?.centerId;
		const token = encodeToken(data);
		const response = await axios.patch(`/user/update/${data.userId}`, { token });
		if (role && centerId) {
			const token = encodeToken({ role, centerId });
			await axios.post(`/user/assingToUser/${data.userId}`, { token });
		}
		return response.data;
	} catch (error) {
		errorToast('Error al actualizar usuario', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const getAllCenterByUser = async userId => {
	try {
		const response = await axios.get(`/user/centers/${userId}`);
		const { token } = response.data.data;
		return decodeToken(token);
	} catch (error) {
		errorToast('Error al obtener centros del usuario', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const getAllPatientsByUser = async userId => {
	try {
		const response = await axios.get(`/user/patients/${userId}`);
		const { token } = response.data.data;
		return decodeToken(token);
	} catch (error) {
		errorToast('Error al obtener pacientes del usuario', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const getAllCenterNotAssignByUserId = async userId => {
	try {
		const response = await axios.get(`/user/centers/notAssigned/${userId}`);
		const { token } = response.data.data;
		return decodeToken(token);
	} catch (error) {
		errorToast('Error al obtener centros no asignados', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const unassignPatient = async (userId, patientId) => {
  try {
    const response = await axios.delete(`/user/delete/patients/${userId}`, { data: { patientId } });
    return response.data;
  } catch (error) {
		errorToast('Error al desasignar paciente', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const unassignCenter = async (userId, centerId) => {
	try {
		const response = await axios.delete(`/user/delete/centers/${userId}`, { data: { centerId } });
		return response.data;
	} catch (error) {
		errorToast('Error al desasignar centro', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const checkExistingUser = async data => {
	try {
		const token = encodeToken(data);
		const response = await axios.get(`/user/${data.email}`, { token });
		return response.data.length > 0;
	} catch (error) {
		errorToast('Error al comprobar existencia del usuario', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const forgotPassword = async email => {
	try {
		const response = await axios.post(`/user/forgotpassword`, { email });
		return response.data;
	} catch (error) {
		errorToast('Error al enviar solicitud de contraseña', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const verifyCode = async code => {
	try {
		const response = await axios.post(`/user/send/newpassword`, { code });
		return response.data;
	} catch (error) {
		errorToast('Error al verificar código de recuperación', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};

export const getUsersByName = async name => {
	try {
		const response = await axios.get(`/user/name/${name}`);
		const { token } = response.data.data;
		return decodeToken(token);
	} catch (error) {
		errorToast('Error al obtener usuario por nombre', error.response?.data?.message || 'Fallo inesperado');
		throw error;
	}
};
