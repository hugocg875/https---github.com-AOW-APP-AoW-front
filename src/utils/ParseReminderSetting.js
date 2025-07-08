import { weekDays } from '../data/CONSTANTS';

const order = ['Su','Mo','Tu','We','Th','Fr','Sa'];

export const parseReminderSetting = (reminderSetting) => {
  if (!reminderSetting) return { time: '', days: [] };

  // Si es string, parsear formato antiguo: "HH:mm-1-2" o "HH:mm-1-3-1010101"
  if (typeof reminderSetting === 'string') {
    const parts = reminderSetting.split('-');
    const time = parts[0] || '';
    const frecuencyType = parts[2];
    let days = [];
    if (frecuencyType === '2') {
      days = [...order];
    } else if (frecuencyType === '3' && parts[3] && /^[01]{7}$/.test(parts[3])) {
      days = order.filter((d, i) => parts[3][i] === '1');
    }
    return { time, days };
  }

  // Si es objeto, destructurar con seguridad
  const { time = '', days = '', frecuency = '' } = reminderSetting;
  let dayArray = [];
  if (frecuency === 'daily') {
    dayArray = [...order];
  } else if (/^[01]{7}$/.test(days)) {
    dayArray = order.filter((d, i) => days[i] === '1');
  }
  return { time, days: dayArray };
};
