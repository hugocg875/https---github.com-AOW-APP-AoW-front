import axios from 'axios';
import { decodeToken, encodeToken } from '../utils/TokenUtils';
import { errorToast } from '../utils/toast';
import i18next from 'i18next';
import { normalizeImei } from '../utils/imei';

/**
 * Obtiene todos los pacientes.
 * - Acepta { signal, silent, retry } (retrocompatible si se pasa booleano → retry).
 * - No lanza en fallo: devuelve [] (evita overlays por polling/abort).
 */
export const getAllPacients = async (opts = true) => {
  const retry  = typeof opts === 'boolean' ? opts : (opts?.retry ?? true);
  const signal = typeof opts === 'object' ? opts.signal : undefined;
  const silent = typeof opts === 'object' ? (opts.silent ?? true) : true;

  try {
    // __silent es ignorado si no tienes interceptor, pero útil si lo añades.
    const response = await axios.get('/patient/all', { signal, __silent: silent });

    // Backend actual: { data: { token } }
    const token = response?.data?.data?.token;
    if (token) {
      const decoded = decodeToken(token);
      // Normaliza a array si procede
      return Array.isArray(decoded) ? decoded : (decoded?.patients ?? decoded ?? []);
    }

    // Fallback si algún día no llega token
    const payload = response?.data?.data ?? response?.data?.message ?? [];
    return Array.isArray(payload) ? payload : [];
  } catch (error) {
    // No romper la UI si el request se aborta al desmontar/navegar
    const aborted = error?.name === 'CanceledError' || error?.code === 'ERR_CANCELED' || error?.message === 'canceled';
    if (aborted) return [];

    const msg = error.response?.data?.error || error.response?.data?.message || '';

    // Reintento único cuando falten params de sesión, manteniendo signal/silent
    if (String(msg).includes('Missing session params.') && retry) {
      await new Promise((resolve) => setTimeout(resolve, 500));
      return getAllPacients({ signal, silent, retry: false });
    }

    if (!silent) {
      errorToast(i18next.t('Error retrieving patients'), msg || i18next.t('Unexpected failure'));
    }
    return [];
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
		errorToast(
		i18next.t('Error retrieving assignable patients'),
		error.response?.data?.message || i18next.t('Unexpected failure')
		);
		throw error;
	}
};

export const getAllPatientsByCenterId = async (centerId) => {
	try {
		const response = await axios.get(`/patient/center/${centerId}`);
		const { token } = response.data.data;
		return decodeToken(token);
	} catch (error) {
		errorToast(
			i18next.t('Error retrieving patients'),
			error.response?.data?.message || i18next.t('Unexpected failure')
		);
		throw error;
	}
};

export const getPacientsToCenter = async (centerId, userId) => {
	try {
		const response = await axios.get(`/user/patientsNotAssigned/${userId}/${centerId}`);
		const { token } = response.data.data;
		const patients = decodeToken(token);
		return patients;
	} catch (error) {
		errorToast(
		i18next.t('Error retrieving unassigned patients'),
		error.response?.data?.message || i18next.t('Unexpected failure')
		);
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
		errorToast(i18next.t('Error retrieving patient'), error.response?.data?.message || i18next.t('Unexpected failure'));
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
		errorToast(i18next.t('Error creating patient'), error.response?.data?.message || i18next.t('Unexpected failure'));
		throw error;
	}
};

export const sendReconfigureSos = async patientId => {
	try {
		const response = await axios.post(`/patient/reconfigure/${patientId}`);
		return response.data;
	} catch (error) {
		errorToast(i18next.t('Error reconfiguring SOS'), error.response?.data?.message || i18next.t('Unexpected failure'));
		throw error;
	}
};

export const updatePatient = async (data, patientId) => {
	try {
		const { photoPatient, ...rest } = data;
		const id = patientId || data.patientId;
		if (!id) throw new Error('No patientId provided');
		const token = encodeToken(rest);
		const formData = new FormData();
		if (photoPatient instanceof File) {
			formData.append('file', photoPatient);
		}
		formData.append('token', token);

		const response = await axios.patch(`/patient/update/${id}`, formData);

		if (!response.data || typeof response.data !== 'object') {
			throw new Error(i18next.t('El backend no devuelve datos válidos'));
		}
		return response.data;
	} catch (error) {
		errorToast(
			i18next.t('Error actualizando paciente'),
			error.response?.data?.message || error.message || i18next.t('Fallo inesperado')
		);
		throw error;
	}
};

export const deletedPatient = async patientId => {
	try {
		const response = await axios.delete(`/patient/delete/${patientId}`);
		return response.data;
	} catch (error) {
		errorToast(i18next.t('Error deleting patient'), error.response?.data?.message || i18next.t('Unexpected failure'));
		throw error;
	}
};

export const getDataSmartWatchPatient = async (imeiOrWatch) => {
	try {
    // Acepta string IMEI o un objeto watch con { imei / full_imei }
    const imei = normalizeImei(
      typeof imeiOrWatch === 'object'
        ? (imeiOrWatch?.full_imei || imeiOrWatch?.imei)
        : imeiOrWatch
    );
    const response = await axios.get(`/watch/get/all/data/${imei}`);;
		const { token } = response.data.data;
		const data = decodeToken(token);
		return data;
	} catch (error) {
		errorToast(i18next.t('Error retrieving smartwatch data'), error.response?.data?.message || i18next.t('Unexpected failure'));
		throw error;
	}
};

export const getDataEmergencyButtonPatient = async (imei, { silent = false } = {}) => {
    try {
        const response = await axios.get(`/emergencybutton/get/last/location/${imei}`);
        if (!response.data || !response.data.data) {
            throw new Error("No hay datos del botón SOS para este paciente.");
        }
        const { token } = response.data.data;
        if (!token) throw new Error("No hay token de datos del botón SOS.");
        const data = decodeToken(token);
        return data;
    } catch (error) {
		if (!silent) {                 // <─ respeta el modo “silencioso”
		errorToast(
			i18next.t('Error refreshing smartwatch data'),
			error.response?.data?.message || error.message || i18next.t('Unexpected failure')
		);
		}
        throw error;
    }
};

export const getDataSmartWatchRefreshPatient = async (imei, payload = undefined, opts = {}) => {
  // tolera getDataSmartWatchRefreshPatient(imei, { silent: true })
  if (payload && typeof payload === 'object' && 'silent' in payload && Object.keys(payload).length === 1) {
    opts = payload; payload = undefined;
  }
  const { silent = false } = opts;
  try {
    const imeiNorm = normalizeImei(imei);
    const url = `/watch/socket/update/vitalsAndLocationData/${imeiNorm}`;
    // Enviamos siempre en body el IMEI normalizado (y un flag 'force' por compatibilidad)
    const body = { ...(payload || {}), imei: imeiNorm, force: true };
    const res = await axios.post(url, body, { withCredentials: true });
    return res.data;
  } catch (error) {
    if (!silent) {
      console.error('Refresh smartwatch error:', error.response?.data || error.message);
      errorToast(i18next.t('Error refreshing smartwatch data'),
                 error.response?.data?.message || error.message || i18next.t('Unexpected failure'));
      throw error;
    }
    return null;
  }
};

export const getDataEmergencyButtonRefreshPatient = async imei => {
	try {
		const response = await axios.post(`/emergencybutton/socket/location/${imei}`);
		return response.data;
	} catch (error) {
		errorToast(i18next.t('Error refreshing SOS button data'), error.response?.data?.message || i18next.t('Unexpected failure'));
		throw error;
	}
};

export const getAllPatientVitalsData = async (patientId, initiateDate, endDate, source) => {
  try {
    const payload = { initiateDate, endDate };
    if (source) payload.source = source;             // <- NUEVO
    const response = await axios.post(`/patient/get/all/vitalsData/${patientId}`, payload);
    const { token } = response.data.data;
    const data = decodeToken(token);
    return data;
  } catch (error) {
		errorToast(i18next.t('Error retrieving vital signs'), error.response?.data?.message || i18next.t('Unexpected failure'));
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
		errorToast(i18next.t('Error uploading report'), error.response?.data?.message || i18next.t('Unexpected failure'));
		throw error;
	}
};

export const getReports = async (dni) => {
	try {
		const response = await axios.get(`/reports/${dni}`);
		return response.data.data;
	} catch (error) {
		errorToast(i18next.t('Error retrieving reports'), error.response?.data?.message || i18next.t('Unexpected failure'));
		throw error;
	}
};

export const getReportsRange = async (dni, from, to, opts = {}) => {
  const { signal, silent = true } = opts;
  try {
    const res = await axios.get(`/reports/${dni}/range`, {
      params: { from, to },
      signal,
      __silent: silent,
    });
    // backend -> { data: [...] }
    return Array.isArray(res?.data?.data) ? res.data.data : [];
  } catch (error) {
    const aborted = error?.name === 'CanceledError' || error?.code === 'ERR_CANCELED';
    if (aborted) return [];
    if (!silent) {
      errorToast(i18next.t('Error retrieving reports'), error.response?.data?.message || i18next.t('Unexpected failure'));
    }
    return [];
  }
};

export const sendFindMyWatchCommand = async (imei) => {
	try {
		const response = await axios.post('/watch/find', { imei: normalizeImei(imei) });
		return response.data;
	} catch (error) {
		errorToast(i18next.t('Error sending command to watch'), error.response?.data?.message || i18next.t('Unexpected failure'));
		throw error;
	}
};

export const resetPatientSteps = async (patientId) => {
	try {
		const response = await axios.post(`/patient/reset-steps/${patientId}`);
		return response.data;
	} catch (error) {
		errorToast(i18next.t('Error al reiniciar pasos'), error.response?.data?.message || 'No se pudo contactar con el servidor');
		throw error;
	}
};

export const togglePauseSteps = async (patientId, paused) => {
	try {
		return await axios.patch(`/patient/steps-pause/${patientId}`, { paused }, { withCredentials: true });
	} catch (error) {
		errorToast(i18next.t('Error pausing/resuming steps'), error.response?.data?.message || i18next.t('Unexpected failure'));
		throw error;
	}
};

export const restorePatient = async patientId => {
	try {
		const response = await axios.patch(`/patient/restore/${patientId}`);
		return response.data;
	} catch (error) {
		errorToast(i18next.t('Error restoring patient'), error.response?.data?.message || i18next.t('Unexpected failure'));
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
		errorToast(i18next.t('Error uploading custom file'), error.response?.data?.message || i18next.t('Unexpected failure'));
		throw error;
	}
};

export const resetStepsSmartwatch = async (imei) => {
	try {
		const response = await axios.put(`/patient/smartwatch/reset-steps/${imei}`);
		return response.data.data;
	} catch (error) {
		errorToast(i18next.t('Error resetting smartwatch steps'), error.response?.data?.message || i18next.t('Unexpected failure'));
		throw error;
	}
};
