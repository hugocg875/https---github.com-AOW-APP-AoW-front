/**
 * **********************************
 *  ReminderServices.js
 *  Servicios HTTP para Recordatorios
 *  - Normaliza respuestas y propaga errores
 *  - getAllRemindersByPatient SIEMPRE retorna Array
 * **********************************
 */

import axios from 'axios';

/**
 * @name createReminder
 * @description Crea un recordatorio
 * @route POST /reminders/create
 * @returns {object} data
 * @throws {Error} con mensaje del backend o genérico
 */
export const createReminder = async (data) => {
  try {
    const response = await axios.post('/reminders/create', data);
    const d = response?.data;
    if (d?.error) throw new Error(d?.message || 'Create reminder failed');
    return d?.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Create reminder failed';
  }
};

/**
 * @name deleteReminder
 * @description Elimina un recordatorio por ID
 * @route DELETE /reminders/delete/:reminderId
 * @returns {object} data
 * @throws {Error}
 */
export const deleteReminder = async (reminderId) => {
  try {
    const res = await axios.delete(`/reminders/delete/${reminderId}`);
    const d = res?.data;
    if (d?.error) throw new Error(d?.message || 'Delete reminder failed');
    return d?.data;
  } catch (error) {
    throw error.response?.data?.message || 'Delete reminder failed';
  }
};

/**
 * @name updateReminder
 * @description Actualiza un recordatorio
 * @route PATCH /reminders/update/:reminderId
 * @returns {object} data
 * @throws {Error}
 */
export const updateReminder = async (reminderId, data) => {
  try {
    const res = await axios.patch(`/reminders/update/${reminderId}`, data);
    const d = res?.data;
    if (d?.error) throw new Error(d?.message || 'Update reminder failed');
    return d?.data;
  } catch (error) {
    throw error.response?.data?.message || 'Update reminder failed';
  }
};

/**
 * @name toggleReminder
 * @description Activa/Desactiva un recordatorio
 * @route PATCH /reminders/toggle/:reminderId
 * @returns {object} data
 * @throws {Error}
 */
export const toggleReminder = async (reminderId) => {
  try {
    const res = await axios.patch(`/reminders/toggle/${reminderId}`);
    const d = res?.data;
    if (d?.error) throw new Error(d?.message || 'Toggle reminder failed');
    return d?.data;
  } catch (error) {
    throw error.response?.data?.message || 'Toggle reminder failed';
  }
};

/**
 * @name getAllRemindersByPatient
 * @description Devuelve SIEMPRE un Array de recordatorios. Lanza Error si back reporta {error:true}.
 * @route GET /reminders/getAll/:patientId
 * @returns {Array}
 * @throws {Error}
 */
export const getAllRemindersByPatient = async (patientId) => {
  try {
    const res = await axios.get(`/reminders/getAll/${patientId}`);
    const d = res?.data;

    // Con Response.helper: { error, message, data }
    if (d?.error) throw new Error(d?.message || 'Load reminders failed');

    // Back actualizado: devuelve array plano
    if (Array.isArray(d)) return d;

    // Compatibilidad hacia atrás
    if (Array.isArray(d?.data)) return d.data;
    if (Array.isArray(d?.data?.reminders)) return d.data.reminders;
    if (Array.isArray(d?.reminders)) return d.reminders;
    if (Array.isArray(d?.data?.rows)) return d.data.rows;

    return [];
  } catch (error) {
    // Importante: no devolver [] en errores de auth → que el componente no pise su estado
    throw error.response?.data?.message || error.message || 'Load reminders failed';
  }
};

/**
 * @name getReminderById
 * @description Obtiene un recordatorio por ID
 * @route GET /reminders/get/:reminderId
 * @returns {object}
 * @throws {Error}
 */
export const getReminderById = async (reminderId) => {
  try {
    const response = await axios.get(`/reminders/get/${reminderId}`);
    const d = response?.data;
    if (d?.error) throw new Error(d?.message || 'Get reminder failed');
    return d?.data || d;
  } catch (error) {
    throw error.response?.data?.message || error.message;
  }
};
