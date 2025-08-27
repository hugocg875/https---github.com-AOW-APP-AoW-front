import { API_ROUTE } from '../data/CONSTANTS';

// Detección de entorno local basada en la API real configurada
const IS_LOCAL_API = (() => {
  try {
    const h = new URL(API_ROUTE).hostname;
    return h === 'localhost' || h === '127.0.0.1';
  } catch {
    return false;
  }
})();

export const checkEmail = (email = '') => {
  const re = /\S+@\S+\.\S+/;
  return re.test(String(email).trim());
};

export const checkPostalCode = (postalCode = '') => {
  return String(postalCode).trim().length === 5;
};

export const checkCifDni = (value = '') => {
  const cifDni = String(value).trim().toUpperCase();

  // Comportamiento original: en local no bloquear
  if (IS_LOCAL_API) return true;

  if (cifDni.length !== 9) return false;

  // DNI: 8 dígitos + letra
  const dniMatch = /^(\d{8})([A-Z])$/.exec(cifDni);
  if (dniMatch) {
    const num = parseInt(dniMatch[1], 10);
    const letter = dniMatch[2];
    const table = 'TRWAGMYFPDXBNJZSQVHLCKE';
    return table[num % 23] === letter;
  }

  // CIF (simplificado): letra + 7 dígitos + letra/dígito
  if (/^[A-Z]\d{7}[A-Z0-9]$/.test(cifDni)) return true;

  return false;
};

export const checkImei = (imei = '') => {
  // Mantiene la lógica existente (longitud 10)
  return String(imei).trim().length === 10;
};
