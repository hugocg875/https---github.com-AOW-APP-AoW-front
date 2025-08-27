// src/utils/imei.js
// Normalización IMEI para UI/peticiones: acepta 15 (full_imei) o 10 (transporte).
// Regla de transporte (10): quitar 4 primeros y el último dígito de un 15.

const NON_DIGITS = /\D+/g;

export function normalizeImeiInput(raw) {
  if (raw == null) return '';
  const digits = String(raw).replace(NON_DIGITS, '');

  if (digits.length === 10) return digits;          // ya es transporte
  if (digits.length === 15) return digits.slice(4, 14); // 15 → 10

  // fallback: si viene >10, tomamos los últimos 10; si <10, devolvemos tal cual
  if (digits.length > 10) return digits.slice(-10);
  return digits;
}

// Alias cómodo en el front:
export const normalizeImei = normalizeImeiInput;

export function isImeiLikelyValid(raw) {
  const d = String(raw ?? '').replace(NON_DIGITS, '');
  return d.length === 10 || d.length === 15;
}
