// AoW-front/src/utils/TokenUtils.js

import sign from 'jwt-encode';
import { jwtDecode } from 'jwt-decode';
import CryptoJS from 'crypto-js';

const JWT_SECRET     = process.env.REACT_APP_JWT_SECRET;
const PAYLOAD_SECRET = process.env.REACT_APP_PAYLOAD_SECRET;

// Consideramos producción si:
// - process.env.NODE_ENV === 'production', o
// - el dominio es *.angelsonwatch.com, o
// - Vercel indica producción
const isProd =
  process.env.NODE_ENV === 'production' ||
  (typeof window !== 'undefined' && /\.angelsonwatch\.com$/.test(window.location.hostname)) ||
  String(process.env.VERCEL_ENV || '').toLowerCase() === 'production';

// Heurística rápida para detectar JWT (3 segmentos y cabecera base64 "eyJ")
const isLikelyJWT = (t) =>
  typeof t === 'string' && t.split('.').length === 3 && t.startsWith('eyJ');

/**
 * Cifra un objeto en AES (JSON → base64)
 * @param {object} obj
 * @returns {string|null}
 */
export const encodePayload = (obj) => {
  try {
    const json = JSON.stringify(obj);
    return CryptoJS.AES.encrypt(json, PAYLOAD_SECRET).toString();
  } catch (e) {
    console.error('🚨 Error al cifrar payload:', e);
    return null;
  }
};

/**
 * Descifra un payload cifrado en AES (string base64 → JSON)
 * @param {string} data
 * @returns {object|null}
 */
export const decodePayload = (data) => {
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
 * Decodifica tokens en ambos formatos:
 *  - JWT: decodifica con jwt-decode; si el payload viene como string en `data`,
 *         se intenta descifrar como AES.
 *  - AES "puro": descifra directamente.
 * @param {string} token
 * @returns {object|null}
 */
export const decodeToken = (token) => {
  try {
    if (!token || typeof token !== 'string') return null;

    // Prioriza la detección de formato
    if (isLikelyJWT(token)) {
      const payload = jwtDecode(token);
      // Admite payload plano o envuelto en { data } / { user }
      const inner = payload?.data ?? payload?.user ?? payload;

      // Si viene como string (posible AES dentro del JWT), intentar descifrar
      if (typeof inner === 'string') {
        const decoded = decodePayload(inner);
        return decoded ?? null;
      }
      return inner ?? null;
    }

    // Ruta AES "clásica"
    return decodePayload(token);
  } catch (error) {
    console.error('🚨 Error al decodificar token:', error);
    return null;
  }
};

/**
 * Genera token:
 *  - En producción: JWT (con iat/exp) que contiene `data` cifrada en AES.
 *  - En desarrollo/preview: devuelve solo el AES (retrocompatible).
 * Nota: `jwt-encode` NO acepta "expiresIn"; se añaden claims dentro del payload.
 * @param {object} data
 * @returns {string|null}
 */
export const encodeToken = (data) => {
  const encryptedPayload = encodePayload(data);
  if (!encryptedPayload) return null;

  // Si tenemos secreto y estamos en prod ⇒ JWT (AES dentro). Si no, AES legacy.
  if (isProd && JWT_SECRET) {
    const now = Math.floor(Date.now() / 1000);
    return sign({ iat: now, exp: now + 3600, data: encryptedPayload }, JWT_SECRET);
  }

  return encryptedPayload;
};

export default {
  encodeToken,
  decodeToken,
  encodePayload,
  decodePayload,
};
