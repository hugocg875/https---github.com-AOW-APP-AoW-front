const getDaysBitString = (daysArray) => {
  const order = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  return order.map(day => daysArray.includes(day) ? '1' : '0').join('');
};

export const formatReminderData = (newReminder, inputUser) => {
  const { title, time, repeatAlarm, days } = newReminder;
  let frecuencyType, daysString;

  if (!repeatAlarm) {              // una sola vez
    frecuencyType = '1';
    daysString    = '0000000';
  } else if (days.length === 7) {  // diario
    frecuencyType = '2';
    daysString    = '1111111';
  } else {                         // personalizado
    frecuencyType = '3';
    daysString    = getDaysBitString(days);  // <-- Mejor usar la función aquí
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
