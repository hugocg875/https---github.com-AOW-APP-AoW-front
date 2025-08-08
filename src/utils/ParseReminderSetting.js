const order = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];


/**
 * Convierte un array de abreviaturas de días (ej: ['Mo','We']) a "0110000"
 */
export function getDaysBitString(selectedDays) {
  return order.map(day => selectedDays.includes(day) ? '1' : '0').join('');
};

/**
 * Recibe un reminderSetting (string o objeto)
 * Devuelve { time: 'HH:mm', days: ['Mo', ...] }
 */
export const parseReminderSetting = (reminderSetting) => {
  if (!reminderSetting) return { time: '', days: [] };

  // Caso 1: formato string legacy "HH:mm-1-2" o "HH:mm-1-3-1010101"
  if (typeof reminderSetting === 'string') {
    const parts = reminderSetting.split('-');
    const time = parts[0] || '';
    const frecuencyType = parts[2];
    if (frecuencyType === '2') return { time, days: [...order] };
    if (frecuencyType === '3' && /^[01]{7}$/.test(parts[3] || '')) {
      const bin = parts[3];
      return {
        time,
        days: order.filter((d, i) => bin[i] === '1'),
      };
    }
    return { time, days: [] };
  }

  // Caso 2: objeto nuevo del backend
  const {
    time: timeStr = '',
    hour,
    minute,
    days = '',
    frecuency = '',
  } = reminderSetting;

  const time =
    timeStr ||
    (hour !== undefined && minute !== undefined
      ? `${hour.toString().padStart(2, '0')}:${minute
          .toString()
          .padStart(2, '0')}`
      : '');

  let dayArray = [];
  if (frecuency === 'daily') dayArray = [...order];
  else if (/^[01]{7}$/.test(days))
    dayArray = order.filter((d, i) => days[i] === '1');

  return { time, days: dayArray };
};
