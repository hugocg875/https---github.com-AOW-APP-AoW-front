import { useState, useEffect, useRef } from 'react';
import {
  Box,
  Button,
  Input,
  VStack,
  Text,
  List,
  ListItem,
  Checkbox,
  HStack,
  Switch,
  FormControl,
  FormLabel,
  useToast,
  IconButton,
  Tooltip,
  useDisclosure,
  Stack,
  useBreakpointValue,
  Flex,
} from '@chakra-ui/react';
import { AddIcon } from '@chakra-ui/icons';
import { errorToast, okToast } from '../../../../utils/toast';
import { RxCross1 } from 'react-icons/rx';
import { FaRegEdit } from 'react-icons/fa';
import { scrollbar } from '../../../../data/CONSTANTS';
import {
  createReminder,
  deleteReminder,
  updateReminder,
  toggleReminder,
} from '../../../../services/ReminderServices';
import { AlertDeleteReminder } from './AlertDeleteReminder';
import { parseReminderSetting } from '../../../../utils/ParseReminderSetting';
import { formatReminderData } from '../../../../utils/FormatReminderData';
import { useTranslation } from 'react-i18next';

export const FormMedicineReminder = ({ inputUser, setInputUser }) => {
  // ----------------- hooks y estado -----------------
  const { isOpen: isOpenAlert, onOpen: onOpenAlert, onClose: onCloseAlert } = useDisclosure();
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('');
  const [repeatAlarm, setRepeatAlarm] = useState(true);
  const [days, setDays] = useState([]);
  const [allDaysChecked, setAllDaysChecked] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editIndex, setEditIndex] = useState(null);
  const [reminderToDelete, setReminderToDelete] = useState(null);
  const [reminders, setReminders] = useState(inputUser.reminders || []);
  const toast = useToast();
  const containerRef = useRef(null);
  const isMobile = useBreakpointValue({ base: true, md: false });
  const { t } = useTranslation();

  // Abreviaturas y días largos traducidos
  const dayOrder = [
    { abbr: 'Su', long: t('Sunday') },
    { abbr: 'Mo', long: t('Monday') },
    { abbr: 'Tu', long: t('Tuesday') },
    { abbr: 'We', long: t('Wednesday') },
    { abbr: 'Th', long: t('Thursday') },
    { abbr: 'Fr', long: t('Friday') },
    { abbr: 'Sa', long: t('Saturday') },
  ];
  const abbrs = dayOrder.map(d => d.abbr);

  // ---------- cargar recordatorios del usuario ----------
  useEffect(() => {
    setReminders(inputUser.reminders || []);
  }, [inputUser.reminders]);

  // ------------------- CRUD Handlers --------------------
  const handleAddOrSaveReminder = async () => {
    try {
      if (!title || !time) {
        errorToast(toast, t('required fields'));
        return;
      }
      const newReminder = { title, time, repeatAlarm, days };
      const formattedReminder = formatReminderData(newReminder, inputUser);
      let updatedReminders = [...reminders];
      if (isEditing) {
        const reminderId = reminders[editIndex].reminderId;
        const oldActive = reminders[editIndex].active;
        await updateReminder(reminderId, formattedReminder);
        updatedReminders = updatedReminders.filter(r => r.reminderId !== reminderId);
        updatedReminders.push({ reminderId, ...formattedReminder, active: oldActive });
        okToast(toast, t('Reminder updated'));
        setIsEditing(false);
        setEditIndex(null);
      } else {
        const { data } = await createReminder(formattedReminder);
        updatedReminders.push({ reminderId: data.reminderId, ...formattedReminder, active: true });
        okToast(toast, t('Reminder added'));
      }
      setReminders(updatedReminders);
      setInputUser({ ...inputUser, reminders: updatedReminders });
      resetForm();
    } catch (error) {
      if (
        error?.response?.data?.message === 'Not imei found for patient' ||
        error === 'Not imei found for patient'
      ) {
        errorToast(toast, t('error.noSmartwatch'));
      } else {
        errorToast(toast, t('Error updating reminder'));
      }
    }
  };

  const handleDeleteReminder = async () => {
    try {
      await deleteReminder(reminderToDelete);
      const updatedReminders = reminders.filter(r => r.reminderId !== reminderToDelete);
      setReminders(updatedReminders);
      setInputUser({ ...inputUser, reminders: updatedReminders });
      okToast(toast, t('Reminder deleted'));
      onCloseAlert();
    } catch (error) {
      errorToast(toast, t('Error deleting reminder'));
    }
  };

  const handleEditReminder = reminderId => {
    const reminder = reminders.find(r => r.reminderId === reminderId);
    const parsed   = parseReminderSetting(reminder.reminderSetting || reminder);
    setTitle(reminder.reminderText);
    setTime(parsed.time);
    setRepeatAlarm(!reminder.notRepeat);
    setDays([...parsed.days]);
    setAllDaysChecked(parsed.days.length === abbrs.length);
    setIsEditing(true);
    setEditIndex(reminders.findIndex(r => r.reminderId === reminderId));
    if (isMobile && containerRef.current) {
      containerRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleToggleActive = async reminderId => {
    try {
      const updated = reminders.map(r =>
        r.reminderId === reminderId ? { ...r, active: !r.active } : r
      );
      setReminders(updated);
      setInputUser({ ...inputUser, reminders: updated });
      await toggleReminder(reminderId);
      okToast(toast, t('Reminder updated'));
    } catch (error) {
      if (
        error?.response?.data?.message === 'Not imei found for patient' ||
        error === 'Not imei found for patient'
      ) {
        errorToast(toast, t('error.noSmartwatch'));
      } else {
        errorToast(toast, t('Error reminder status'));
      }
    }
  };

  // ------------------ helpers UI ------------------
  const resetForm = () => {
    setTitle('');
    setTime('');
    setRepeatAlarm(true);
    setDays([]);
    setAllDaysChecked(false);
  };

  // Toggling de checkboxes
  const handleCheckboxChange = abbr => {
    if (abbr === 'all') {
      const selectAll = !allDaysChecked;
      setAllDaysChecked(selectAll);
      setDays(selectAll ? [...abbrs] : []);
      setRepeatAlarm(selectAll);
      return;
    }
    // Si estaba “Todos los días” marcado, partimos de los 7 para poder quitar uno
    let updated = [...days];
    if (allDaysChecked) updated = [...abbrs];
    updated = updated.includes(abbr)
      ? updated.filter(d => d !== abbr)
      : [...updated, abbr];
    setDays(updated);
    setAllDaysChecked(updated.length === abbrs.length);
  };

  // Abreviatura traducida (Do, Lu, Ma, etc.)
  const abbrToShort = abbr => t(abbr);

  // Para mostrar días abreviados en recordatorios
  const getShortDays = daysArr => {
    if (daysArr.length === abbrs.length) return t('Every day');
    return daysArr.map(abbrToShort).join(', ');
  };

  // ---------------------- UI ----------------------
  return (
    <Box p={4} ref={containerRef}>
      {/* ---------- formulario alta/edición ---------- */}
      <VStack spacing={4} align="stretch">
        <FormControl isRequired>
          <FormLabel htmlFor="title">{t('Reminder Title')}</FormLabel>
          <Stack direction={{ base: 'column', md: 'row' }} spacing={4}>
            <Input
              id="title"
              placeholder={t('Write the reminder')}
              maxLength={35}
              value={title}
              onChange={e => setTitle(e.target.value)}
            />
            <Input
              id="time"
              type="time"
              value={time}
              onChange={e => setTime(e.target.value)}
              width={{ base: '100%', md: '30%' }}
            />
          </Stack>
        </FormControl>
        {/* --------- checkboxes días --------- */}
        <FormControl>
          <VStack align="start" spacing={2}>
            <Checkbox
              isChecked={allDaysChecked}
              onChange={() => handleCheckboxChange('all')}
            >
              <strong>{t('Every day')}</strong>
            </Checkbox>
            <Stack direction={{ base: 'column', md: 'row' }}>
              {dayOrder.map(({ abbr, long }) => (
                <Checkbox
                  key={abbr}
                  isChecked={days.includes(abbr)}
                  onChange={() => handleCheckboxChange(abbr)}
                  opacity={allDaysChecked ? 0.6 : 1}
                >
                  {long}
                </Checkbox>
              ))}
            </Stack>
          </VStack>
        </FormControl>
        <FormControl>
          <FormLabel>{t('Repeat Weekly')}</FormLabel>
          <Switch
            id="repeat-alarm"
            isChecked={repeatAlarm}
            onChange={e => !allDaysChecked && setRepeatAlarm(e.target.checked)}
            isDisabled={allDaysChecked}
          />
        </FormControl>
        <Button
          colorScheme="teal"
          onClick={handleAddOrSaveReminder}
          leftIcon={<AddIcon />}
        >
          {isEditing ? t('Save') : t('Add')} {t('Reminder list')}
        </Button>
      </VStack>
      {/* --------------- lista ---------------- */}
      <Box mt={8}>
        <Text fontSize="xl" mb={4}>
          {t('Reminders')}
        </Text>
        <List
          spacing={3}
          maxHeight={{ base: 'none', md: '290px' }}
          overflowY={{ base: 'auto', md: 'auto' }}
          sx={scrollbar}
        >
          {reminders.map((reminder, index) => {
            const parsed = parseReminderSetting(reminder.reminderSetting || reminder);
            const dayText = getShortDays(parsed.days);
            return (
              <ListItem
                key={index}
                p={2}
                borderWidth="1px"
                borderRadius="md"
                display="flex"
                flexDir={{ base: 'column', md: 'row' }}
                alignItems={{ base: 'stretch', md: 'center' }}
                justifyContent="space-between"
              >
                <Flex
                  w="100%"
                  justify="space-between"
                  align="center"
                  flexWrap="wrap"
                >
                  <Switch
                    isChecked={reminder.active}
                    onChange={() => handleToggleActive(reminder.reminderId)}
                    colorScheme="green"
                    mb={{ base: 2, md: 0 }}
                  />
                  <Text
                    flex="3"
                    fontWeight="bold"
                    textTransform="uppercase"
                    ml={4}
                    mb={{ base: 2, md: 0 }}
                    fontSize={{ base: 'sm', md: 'sx' }}
                  >
                    {reminder.reminderText}
                  </Text>
                  <Text
                    flex="1"
                    fontWeight="bold"
                    textAlign="right"
                    fontSize={{ base: 'lg', md: 'lg' }}
                    mb={{ base: 2, md: 0 }}
                  >
                    {parsed.time}
                  </Text>
                  <Text
                    flex="2"
                    fontSize={{ base: 'xs', md: 'sm' }}
                    textAlign="right"
                    mb={{ base: 2, md: 0 }}
                  >
                    {t('Repeat Weekly')}: {reminder.notRepeat ? 'No' : t('Yes')}
                  </Text>
                  <Text
                    flex="2"
                    fontSize={{ base: 'xs', md: 'sm' }}
                    textAlign="center"
                    mb={{ base: 2, md: 0 }}
                  >
                    {dayText}
                  </Text>
                  <HStack spacing={2} flex="0.5" mb={{ base: 2, md: 0 }}>
                    <Tooltip label={t('Edit')}>
                      <IconButton
                        icon={<FaRegEdit />}
                        onClick={() => handleEditReminder(reminder.reminderId)}
                        aria-label={t('Edit')}
                        size="sm"
                      />
                    </Tooltip>
                    <Tooltip label={t('Delete')}>
                      <IconButton
                        icon={<RxCross1 />}
                        onClick={() => {
                          setReminderToDelete(reminder.reminderId);
                          onOpenAlert();
                        }}
                        aria-label={t('Delete')}
                        size="sm"
                      />
                    </Tooltip>
                  </HStack>
                </Flex>
              </ListItem>
            );
          })}
        </List>
      </Box>
      {/* Modal confirmación */}
      <AlertDeleteReminder
        isOpen={isOpenAlert}
        onClose={onCloseAlert}
        onDelete={handleDeleteReminder}
      />
    </Box>
  );
};
