import axios from 'axios';
import { decodeToken } from '../utils/TokenUtils';
import { createHash } from '../utils/Passwords';
import { errorToast } from '../utils/toast';

// Crear usuario
export const createUser = async (data, selectCenter = null) => {
  try {
    let { password } = data;
    if (selectCenter)
      data = { ...data, centerId: selectCenter.centerId };
    password = await createHash(password);
    data = { ...data, password };

    let response;
    if (!selectCenter) {
      response = await axios.post('/user/create', data);
      return response.data.data.userId;
    } else {
      response = await axios.post('/user/create/centers-patients', data);
    }
    return response.data.data;
  } catch (error) {
    errorToast('Error al crear usuario', error.response?.data?.message || 'Fallo inesperado');
    throw error;
  }
};

// Obtener todos los usuarios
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

// Eliminar usuario
export const deleteUser = async userId => {
  try {
    const response = await axios.delete(`/user/delete/${userId}`);
    return response.data;
  } catch (error) {
    errorToast('Error al eliminar usuario', error.response?.data?.message || 'Fallo inesperado');
    throw error;
  }
};

// Obtener pacientes del usuario
export const getUserPatients = async userId => {
  try {
    const response = await axios.get(`/user/patients/${userId}`);
    const { token } = response.data.data;
    return decodeToken(token);
  } catch (error) {
    errorToast('Error al obtener pacientes asignados', error.response?.data?.message || 'Fallo inesperado');
    throw error;
  }
};

// Obtener centros del usuario
export const getUserCenters = async userId => {
  try {
    const response = await axios.get(`/user/centers/${userId}`);
    const { token } = response.data.data;
    return decodeToken(token);
  } catch (error) {
    errorToast('Error al obtener centros asignados', error.response?.data?.message || 'Fallo inesperado');
    throw error;
  }
};

// Eliminar pacientes asignados del usuario
export const deleteUserPatients = async userId => {
  try {
    const response = await axios.delete(`/user/delete/patients/${userId}`);
    return response.data;
  } catch (error) {
    errorToast('Error al eliminar pacientes asignados', error.response?.data?.message || 'Fallo inesperado');
    throw error;
  }
};

// Eliminar centros asignados del usuario
export const deleteUserCenters = async userId => {
  try {
    const response = await axios.delete(`/user/delete/centers/${userId}`);
    return response.data;
  } catch (error) {
    errorToast('Error al eliminar centros asignados', error.response?.data?.message || 'Fallo inesperado');
    throw error;
  }
};

// Asignar centros y pacientes
export const assingCenterAndPatients = async data => {
  try {
    const response = await axios.post(`/user/assignToUser/${data.userId}`, data);
    return response.data;
  } catch (error) {
    errorToast('Error al asignar centro/pacientes', error.response?.data?.message || 'Fallo inesperado');
    throw error;
  }
};
export const assignCenterAndPatients = assingCenterAndPatients;

// Actualizar usuario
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

    const response = await axios.patch(`/user/update/${data.userId}`, data);

    if (role && centerId) {
      await axios.post(`/user/assignToUser/${data.userId}`, { role, centerId });
    }
    return response.data;
  } catch (error) {
    errorToast('Error al actualizar usuario', error.response?.data?.message || 'Fallo inesperado');
    throw error;
  }
};

// Obtener centros asignados por usuario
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

// Obtener pacientes asignados por usuario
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

// Obtener centros no asignados al usuario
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

// Desasignar paciente específico
export const unassignPatient = async (userId, patientId) => {
  try {
    const response = await axios.delete(`/user/delete/patients/${userId}`, { data: { patientId } });
    return response.data;
  } catch (error) {
    errorToast('Error al desasignar paciente', error.response?.data?.message || 'Fallo inesperado');
    throw error;
  }
};

// Desasignar centro específico
export const unassignCenter = async (userId, centerId) => {
  try {
    const response = await axios.delete(`/user/delete/centers/${userId}`, { data: { centerId } });
    return response.data;
  } catch (error) {
    errorToast('Error al desasignar centro', error.response?.data?.message || 'Fallo inesperado');
    throw error;
  }
};

// Verificar si el usuario ya existe
export const checkExistingUser = async data => {
  try {
    const response = await axios.get(`/user/email/${data.email}`);
    return response.data.length > 0;
  } catch (error) {
    errorToast('Error al comprobar existencia del usuario', error.response?.data?.message || 'Fallo inesperado');
    throw error;
  }
};

// Recuperar contraseña
export const forgotPassword = async email => {
  try {
    const response = await axios.post(`/user/forgotpassword`, { email });
    return response.data;
  } catch (error) {
    errorToast('Error al enviar solicitud de contraseña', error.response?.data?.message || 'Fallo inesperado');
    throw error;
  }
};

// Verificar código de recuperación
export const verifyCode = async code => {
  try {
    const response = await axios.post(`/user/send/newpassword`, { code });
    return response.data;
  } catch (error) {
    errorToast('Error al verificar código de recuperación', error.response?.data?.message || 'Fallo inesperado');
    throw error;
  }
};

// Obtener usuarios por nombre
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

export const deleteUserCompletely = async (userId) => {
  if (!userId) throw new Error('Missing userId');
  const response = await axios.delete(`/user/full-delete/${userId}`);
  return response.data;
};
