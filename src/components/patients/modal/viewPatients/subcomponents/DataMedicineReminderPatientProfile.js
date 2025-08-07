import { useState, useEffect } from 'react';
import {
  Stack,
  Text,
  List,
  ListItem,
  Switch,
  Button,
  Flex,
  useToast,
  Spinner,
} from '@chakra-ui/react';
import { MdEdit } from 'react-icons/md';
import { parseReminderSetting } from '../../../../../utils/ParseReminderSetting';
import { formatReminderData } from '../../../../../utils/FormatReminderData';
import { updateReminder } from '../../../../../services/ReminderServices';
import { useTranslation } from 'react-i18next';

/* ------------------------------------------------------------------ */
/* Componente Recordatorios de Medicación                              */
/* ------------------------------------------------------------------ */

export const DataMedicineReminderPatientProfile = ({
  inputUser,
  setInputUser,
}) => {
  const { t } = useTranslation();
  const toast = useToast();

  // Solo un estado de edición
  const [isEditing, setIsEditing] = useState(false);
  const [loadingSwitch, setLoadingSwitch] = useState(null);

  // Estado local sincronizado con los recordatorios del usuario
  const [localReminders, setLocalReminders] = useState(
    inputUser.reminders || []
  );

  // Estado de carga individual para el switch activo
  const [loadingSwitch, setLoadingSwitch] = useState(null);

  // Sincroniza recordatorios cuando cambie la prop
  useEffect(() => {
    setLocalReminders(inputUser.reminders || []);
  }, [inputUser.reminders]);

  // Toggle del interruptor de cada recordatorio
  const handleToggleSwitch = async (reminderId, idx) => {
    setLoadingSwitch(reminderId);
    try {
      const reminder = localReminders[idx];
      const updatedActive = !reminder.active;

      // Construimos el payload COMPLETO reutilizando los helpers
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
      payload.active = updatedActive;
      payload.active = updatedActive;

      await updateReminder(reminderId, payload);

      // Actualizamos el estado local y global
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
    } finally {
      setLoadingSwitch(null);
    }
  };

  // Alternar modo edición
  const toggleEditing = () => setIsEditing((e) => !e);

  return (
    <Stack spacing={4} maxWidth="auto">
      {/* Botón editar con texto dentro */}
      <Flex justify="flex-end" align="center" mb={2}>
        <Button
          leftIcon={<MdEdit />}
          colorScheme="teal"
          size="sm"
          fontWeight="normal"
          borderRadius="md"
          bg={isEditing ? "#b2f5ea" : undefined}
          color={isEditing ? "#191F2B" : "white"}
          px={3}
          py={1}
          minW="90px"
          _hover={{ bg: isEditing ? "#81e6d9" : undefined }}
          _active={{ bg: isEditing ? "#81e6d9" : undefined }}
          onClick={toggleEditing}
          transition="background 0.2s"
        >
          {isEditing ? t("Finish Editing") : t("Edit")}
        </Button>
      </Flex>

      {localReminders.length === 0 ? (
        <Text
          fontWeight="normal"
          fontSize="lg"
          textAlign="center"
          color="white"
        >
          {t('No pending reminders')}
        </Text>
      ) : (
        <List spacing={2}>
          {localReminders.map((reminder, idx) => (
            <ListItem
              key={reminder.reminderId}
              display="flex"
              alignItems="center"
              justifyContent="space-between"
              flexDirection={{ base: 'column', md: 'row' }}
              border="2px solid"
              borderColor="#81e6d9"
              borderRadius="xl"
              boxShadow="base"
              bg={isEditing ? '#e6fffa' : 'white'}
              p={4}
              mb={idx === localReminders.length - 1 ? 8 : 0}
              transition="background 0.2s"
              gap={2}
            >
              {/* Switch con spinner de carga */}
              <Flex align="center">
                {loadingSwitch === reminder.reminderId ? (
                  <Spinner size="sm" color="teal.500" mr={2} />
                ) : (
                  <Switch
                    size="sm"
                    isChecked={reminder.active}
                    isReadOnly={!isEditing}
                    isDisabled={loadingSwitch !== null}
                    onChange={() =>
                      isEditing && handleToggleSwitch(reminder.reminderId, idx)
                    }
                    colorScheme="green"
                  />
                )}
              </Flex>

              <Text
                flex="3"
                ml={4}
                textAlign="left"
                textTransform="uppercase"
                fontWeight="normal"
              >
                {reminder.reminderText}
              </Text>

              <Text flex="1" fontSize="sm" textAlign="center" fontWeight="normal">
                <strong>{parseReminderSetting(reminder.reminderSetting).time}</strong>
              </Text>

              <Text flex="2" fontSize="sm" textAlign="center" fontWeight="normal">
                {t('Repeat alarm')}:&nbsp;
                <strong>{!reminder.notRepeat ? t('Yes') : t('No')}</strong>
              </Text>

              <Text flex="1" fontSize="sm" textAlign="center" fontWeight="normal">
                {parseReminderSetting(reminder.reminderSetting)
                  .days.map((day) => t(day))
                  .join(', ')}
              </Text>
            </ListItem>
          ))}
        </List>
      )}
    </Stack>
  );
};
