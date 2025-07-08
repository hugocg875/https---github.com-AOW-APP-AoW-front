import { weekDays } from '../data/CONSTANTS';

const order = ['Su','Mo','Tu','We','Th','Fr','Sa'];

export const formatReminderData = (newReminder, inputUser) => {
  const { title, time, repeatAlarm, days } = newReminder;
  let frecuencyType, daysString;

  if (!repeatAlarm) {              // once
    frecuencyType = '1';
    daysString    = '0000000';
  } else if (days.length === 7) {  // daily
    frecuencyType = '2';
    daysString    = '1111111';
  } else {                         // custom
    frecuencyType = '3';
    daysString = order.map(d => (days.includes(d) ? '1' : '0')).join('');
  }

  return {
    patientId:    inputUser.patientId,
    reminderText: title,
    time,
    frecuencyType,
    days: daysString,
    notRepeat: !repeatAlarm,
  };
};
