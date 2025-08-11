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
import { useTranslation } from 'react-i18next';

// ✅ Importa toggleReminder (no updateReminder para este caso)
import { toggleReminder, getAllRemindersByPatient } from '../../../../../services/ReminderServices';

/* ------------------------------------------------------------------ */
/* Componente Recordatorios de Medicación                              */
/* ------------------------------------------------------------------ */

export const DataMedicineReminderPatientProfile = ({
  inputUser,
  setInputUser,
}) => {
  const { t } = useTranslation();
  const toast = useToast();

  // Un solo modo edición para toda la lista
  const [isEditing, setIsEditing] = useState(false);
  const [loadingSwitch, setLoadingSwitch] = useState(null);

  // Estado local sincronizado con los recordatorios del usuario
  const [localReminders, setLocalReminders] = useState(
    Array.isArray(inputUser.reminders) ? inputUser.reminders : []
  );

  // Sincroniza recordatorios cuando cambie la prop
  useEffect(() => {
    setLocalReminders(Array.isArray(inputUser.reminders) ? inputUser.reminders : []);
  }, [inputUser.reminders]);

  const isActive = v => v === true || v === 1 || v === '1';

const handleToggleSwitch = async (reminderId) => {
  if (!isEditing) return;
  setLoadingSwitch(reminderId);
  try {
    await toggleReminder(reminderId);

    // 🔄 Re-hidrata desde BD para asegurar consistencia
    const fresh = await getAllRemindersByPatient(inputUser.patientId);
    setLocalReminders(Array.isArray(fresh) ? fresh : []);
    setInputUser(prev => ({ ...prev, reminders: Array.isArray(fresh) ? fresh : [] }));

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
          {localReminders.map((reminder, idx) => {
            const parsed = parseReminderSetting(reminder.reminderSetting || '');
            const checked = isActive(reminder.active); // ✅ normalizado

            return (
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
                      isChecked={checked}
                      isReadOnly={!isEditing}
                      isDisabled={loadingSwitch !== null}
                      onChange={() => handleToggleSwitch(reminder.reminderId, idx)}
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
                  <strong>{parsed.time}</strong>
                </Text>

                <Text flex="2" fontSize="sm" textAlign="center" fontWeight="normal">
                  {t('Repeat alarm')}:&nbsp;
                  <strong>{!reminder.notRepeat ? t('Yes') : t('No')}</strong>
                </Text>

                <Text flex="1" fontSize="sm" textAlign="center" fontWeight="normal">
                  {(parsed.days || []).map((day) => t(day)).join(', ')}
                </Text>
              </ListItem>
            );
          })}
        </List>
      )}
    </Stack>
  );
};
