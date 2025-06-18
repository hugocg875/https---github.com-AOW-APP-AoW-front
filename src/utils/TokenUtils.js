import sign from 'jwt-encode';
import { jwtDecode } from 'jwt-decode';
import CryptoJS from 'crypto-js';

const JWT_SECRET = process.env.REACT_APP_JWT_SECRET;
const PAYLOAD_SECRET = process.env.REACT_APP_PAYLOAD_SECRET;
const NODE_ENV = process.env.REACT_APP_NODE_ENV || 'development'; // fallback de seguridad

/**
 * @name encodePayload
 * @description Encrypts the data passed by parameters using AES.
 * @param {object} data
 * @returns {string} Encrypted AES string
 */
const encodePayload = data => {
	try {
		const payloadString = JSON.stringify(data);
		return CryptoJS.AES.encrypt(payloadString, PAYLOAD_SECRET).toString();
	} catch (error) {
		console.error('🚨 Error al cifrar payload:', error);
	}
};

/**
 * @name decodePayload
 * @description Decrypts an AES encrypted payload.
 * @param {string} data
 * @returns {object} Original JSON object
 */
const decodePayload = data => {
	try {
		const bytes = CryptoJS.AES.decrypt(data, PAYLOAD_SECRET);
		const decrypted = bytes.toString(CryptoJS.enc.Utf8);
		return JSON.parse(decrypted);
	} catch (error) {
		console.error('🚨 Error al descifrar payload:', error);
		return null;
	}
};

/**
 * @name encodeToken
 * @description Adapts to environment: returns AES-only in dev or JWT with AES payload in prod.
 * @param {object} data
 * @returns {string} Token
 */
export const encodeToken = data => {
	const encryptedPayload = encodePayload(data);

	if (NODE_ENV === 'production') {
		return sign({ data: encryptedPayload }, JWT_SECRET, {
			expiresIn: '1h',
		});
	}

	return encryptedPayload;
};

/**
 * @name decodeToken
 * @description Handles decryption for both AES-only (dev) and JWT (prod).
 * @param {string} token
 * @returns {object} Decoded payload
 */
export const decodeToken = token => {
	try {
		if (NODE_ENV === 'production') {
			const { data } = jwtDecode(token);
			return decodePayload(data);
		}

		return decodePayload(token);
	} catch (error) {
		console.error('🚨 Error al decodificar token:', error);
		return null;
	}
};
