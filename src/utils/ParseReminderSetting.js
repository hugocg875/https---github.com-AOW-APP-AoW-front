// src/utils/ParseReminderSetting.js

// Orden fijo (domingo → sábado) para mapear bitstrings y abreviaturas
const ORDER = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

/**
 * Convierte un array de abreviaturas de días (p.ej. ['Mo','We'])
 * a un bitstring de 7 caracteres "0110000" siguiendo ORDER.
 * @param {string[]} selectedDays
 * @returns {string} bitstring
 */
export function getDaysBitString(selectedDays = []) {
  const set = new Set(selectedDays || []);
  return ORDER.map((day) => (set.has(day) ? '1' : '0')).join('');
}

/**
 * Parsea un reminderSetting (string u objeto) y devuelve:
 *   { time: 'HH:mm', days: ['Mo', ...] }
 *
 * Formatos soportados:
 * 1) STRING legacy: "HH:mm-1-2" (diario) o "HH:mm-1-3-1010101" (semanal por bits)
 *    - parts[0] = time
 *    - parts[2] = '2' → diario (todos los días)
 *    - parts[2] = '3' y parts[3] = bitstring de 7 → días por bits
 *
 * 2) OBJETO nuevo del backend:
 *    {
 *      time?: 'HH:mm', hour?: number, minute?: number,
 *      days?: string|'[01]{7}'|string[], frecuency?: 'daily'|'weekly'|...
 *      // Soporta también 'frequency' (corrección tipográfica)
 *    }
 *
 * @param {string|object} reminderSetting
 * @returns {{ time: string, days: string[] }}
 */
export const parseReminderSetting = (reminderSetting) => {
  if (!reminderSetting) return { time: '', days: [] };

  // ───────────── Caso 1: STRING legacy ─────────────
  if (typeof reminderSetting === 'string') {
    const parts = reminderSetting.split('-');
    const time = (parts[0] || '').trim();
    const freqType = (parts[2] || '').trim();
    const bits = (parts[3] || '').trim();

    if (freqType === '2') {
      // Diario → todos los días
      return { time, days: [...ORDER] };
    }

    if (freqType === '3' && /^[01]{7}$/.test(bits)) {
      // Semanal por bitstring
      return {
        time,
        days: ORDER.filter((_, i) => bits[i] === '1'),
      };
    }

    // Desconocido → sólo hora
    return { time, days: [] };
  }

  // ───────────── Caso 2: OBJETO nuevo ─────────────
  const {
    time: timeStr = '',
    hour,
    minute,
    days = '',
    frecuency = '',
    frequency = '', // por si viene con ortografía inglesa
  } = reminderSetting || {};

  // Normaliza hora "HH:mm"
  const time =
    String(timeStr || '').trim() ||
    (hour !== undefined && minute !== undefined
      ? `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
      : '');

  // Determina días a partir de frecuencia o del campo days
  const freq = String(frecuency || frequency || '').toLowerCase();

  // 1) Si es diario, prioriza todos los días
  if (freq === 'daily' || freq === 'everyday') {
    return { time, days: [...ORDER] };
  }

  // 2) Si days es array de abreviaturas válidas
  if (Array.isArray(days)) {
    const set = new Set(days.filter((d) => ORDER.includes(d)));
    return { time, days: ORDER.filter((d) => set.has(d)) };
  }

  // 3) Si days es un bitstring de 7
  const daysStr = String(days || '');
  if (/^[01]{7}$/.test(daysStr)) {
    return {
      time,
      days: ORDER.filter((_, i) => daysStr[i] === '1'),
    };
  }

  // Por defecto, sin días
  return { time, days: [] };
};
