import { useState, useEffect } from 'react';
import {
  Stack, Text, List, ListItem, Switch, IconButton, Tooltip, Flex, useToast
} from '@chakra-ui/react';
import { FiEdit } from 'react-icons/fi';
import { parseReminderSetting } from '../../../../../utils/ParseReminderSetting';
import { formatReminderData } from '../../../../../utils/FormatReminderData';
import { updateReminder } from '../../../../../services/ReminderServices';
import { useTranslation } from 'react-i18next';

export const DataMedicineReminderPatientProfile = ({ inputUser, setInputUser }) => {
  const { t } = useTranslation();
  const toast = useToast();

  // Estado para activar/desactivar el modo edición
  const [isEditMode, setIsEditMode] = useState(false);

  // Estado local sincronizado con los recordatorios del usuario
  const [localReminders, setLocalReminders] = useState(inputUser.reminders || []);

  useEffect(() => {
    setLocalReminders(inputUser.reminders || []);
  }, [inputUser.reminders]);

  // Manejar el cambio de estado de un switch (ahora construyendo el payload completo)
  const handleToggleSwitch = async (reminderId, idx) => {
    try {
      const reminder = localReminders[idx];
      const updatedActive = !reminder.active;

      // Construimos el payload usando formatReminderData (igual que en el formulario)
      const reminderSetting = parseReminderSetting(reminder.reminderSetting);
      const payload = formatReminderData(
        {
          title: reminder.reminderText,
          time: reminderSetting.time,
          repeatAlarm: !reminder.notRepeat,
          days: reminderSetting.days,
        },
        inputUser
      );
      payload.active = updatedActive; // Cambia solo el campo active

      await updateReminder(reminderId, payload);

      // Actualiza estado local y global
      const updatedReminders = localReminders.map((r, i) =>
        i === idx ? { ...r, active: updatedActive } : r
      );
      setLocalReminders(updatedReminders);
      setInputUser({ ...inputUser, reminders: updatedReminders });

      toast({
        title: t('Reminder updated'),
        status: 'success',
        duration: 1500,
        isClosable: true,
      });
    } catch (error) {
      toast({
        title: t('Error updating reminder'),
        status: 'error',
        duration: 2000,
        isClosable: true,
      });
    }
  };

  return (
    <Stack spacing={4} maxWidth='auto'>
      {/* Botón editar arriba a la derecha */}
      <Flex justify="flex-end" align="center" mb={2}>
        <Tooltip label={isEditMode ? t('Finish Editing') : t('Edit')}>
          <IconButton
            icon={<FiEdit />}
            aria-label={t('Edit')}
            onClick={() => setIsEditMode(!isEditMode)}
            colorScheme={isEditMode ? "teal" : "gray"}
            size="md"
            variant={isEditMode ? "solid" : "outline"}
          />
        </Tooltip>
      </Flex>
      {localReminders.length === 0 ? (
        <Text fontWeight={'bold'}>
          {t('No pending reminders')}
        </Text>
      ) : (
        <List spacing={2}>
          {localReminders.map((reminder, idx) => (
            <ListItem
              key={reminder.reminderId}
              display='flex'
              alignItems='center'
              justifyContent='space-between'
              flexDirection={{ base: 'column', md: 'row' }}
              border="2px solid"
              borderColor="#81e6d9"
              borderRadius="xl"
              boxShadow="base"
              bg={isEditMode ? "#e6fffa" : "white"}
              p={4}
              mb={idx === localReminders.length - 1 ? 8 : 0}
              transition="background 0.2s"
            >
              <Switch
                size='sm'
                isChecked={reminder.active}
                isReadOnly={!isEditMode}
                onChange={() => isEditMode && handleToggleSwitch(reminder.reminderId, idx)}
                colorScheme='green'
              />
              <Text
                flex='3'
                ml={4}
                textAlign='left'
                textTransform='uppercase'
              >
                {reminder.reminderText}
              </Text>
              <Text flex='1' fontSize='sm' textAlign='center'>
                <strong>
                  {parseReminderSetting(reminder.reminderSetting).time}
                </strong>
              </Text>
              <Text flex='2' fontSize='sm' textAlign='center'>
                {t('Repeat alarm')}: <strong>{!reminder.notRepeat ? t('Yes') : t('No')}</strong>
              </Text>
              <Text flex='1' fontSize='sm' textAlign='center'>
                {parseReminderSetting(reminder.reminderSetting).days
                  .map(day => t(day))
                  .join(', ')}
              </Text>
            </ListItem>
          ))}
        </List>
      )}
    </Stack>
  );
};
