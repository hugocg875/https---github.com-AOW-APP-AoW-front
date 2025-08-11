import { useState, useEffect, useRef } from 'react';
import {
  Box, Button, Input, VStack, Text, List, ListItem, Checkbox, HStack, Switch,
  FormControl, FormLabel, useToast, IconButton, Tooltip, useDisclosure, Stack,
  useBreakpointValue, Flex, Collapse,
} from '@chakra-ui/react';
import { AddIcon } from '@chakra-ui/icons';
import { errorToast, okToast } from '../../../../utils/toast';
import { RxCross1 } from 'react-icons/rx';
import { FaRegEdit } from 'react-icons/fa';
import { weekDays, scrollbar } from '../../../../data/CONSTANTS';
import {
  createReminder, deleteReminder, updateReminder, toggleReminder, getAllRemindersByPatient,
} from '../../../../services/ReminderServices';
import { AlertDeleteReminder } from './AlertDeleteReminder';
import { parseReminderSetting, getDaysBitString } from '../../../../utils/ParseReminderSetting';
import { useTranslation } from 'react-i18next';

export const FormMedicineReminder = ({ inputUser, setInputUser }) => {
  const { t } = useTranslation();
  const { isOpen: isOpenAlert, onOpen: onOpenAlert, onClose: onCloseAlert } = useDisclosure();

  const [title, setTitle] = useState('');
  const [time, setTime] = useState('');
  const [repeatAlarm, setRepeatAlarm] = useState(true);
  const [days, setDays] = useState([]);
  const [allDaysChecked, setAllDaysChecked] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editReminderId, setEditReminderId] = useState(null);
  const [reminderToDelete, setReminderToDelete] = useState(null);
  const [showForm, setShowForm] = useState(false); // formulario colapsable

  const [reminders, setReminders] = useState(
    Array.isArray(inputUser?.reminders) ? inputUser.reminders : []
  );

  const toast = useToast();
  const containerRef = useRef(null);
  const listAnchorRef = useRef(null); // ⬅️ ancla para medir top de la lista
  const isMobile = useBreakpointValue({ base: true, md: false });

  // === Alto dinámico de la lista para no empujar el footer (Actualizar) ===
  const [listMaxH, setListMaxH] = useState(300);

  const recalcListMaxH = () => {
    const vh =
      window.visualViewport?.height ||
      window.innerHeight ||
      document.documentElement.clientHeight;

    // Top de la LISTA (no del contenedor del componente)
    const top = listAnchorRef.current
      ? listAnchorRef.current.getBoundingClientRect().top
      : containerRef.current
      ? containerRef.current.getBoundingClientRect().top
      : 0;

    // Altura real del footer si existe (recomendado: id="patient-actions-footer")
    const footerEl = document.getElementById('patient-actions-footer');
    const footerH = footerEl
      ? footerEl.getBoundingClientRect().height + 24 // margen
      : 200; // fallback seguro si no hay id

    // Margen adicional de seguridad (tabs, paddings, etc.)
    const SAFE_MARGIN = 24;

    // Disponible = alto viewport - top lista - footer - margen
    const available = vh - top - footerH - SAFE_MARGIN;

    // Limitar: mínimo y máximo para que no se haga gigante
    const MIN_H = 180;          // nunca menos de esto
    const MAX_H_CAP = 420;      // no más de ~420px (ajustable)
    const clamped = Math.max(MIN_H, Math.min(available, MAX_H_CAP));

    setListMaxH(clamped);
  };

  useEffect(() => {
    recalcListMaxH();
    window.addEventListener('resize', recalcListMaxH);
    return () => window.removeEventListener('resize', recalcListMaxH);
  }, []);

  // Recalcular cuando se abre/cierra el form, cambia la lista o breakpoint
  useEffect(() => {
    const timer = setTimeout(() => recalcListMaxH(), 0);
    return () => clearTimeout(timer);
  }, [showForm, reminders.length, isMobile]);

  // Cargar lista al cambiar paciente
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (!inputUser?.patientId) return;
        const list = await getAllRemindersByPatient(inputUser.patientId);
        if (!cancelled) {
          setReminders(Array.isArray(list) ? list : []);
          setInputUser(prev => ({ ...prev, reminders: Array.isArray(list) ? list : [] }));
          recalcListMaxH();
        }
      } catch (e) {
        errorToast(toast, e?.toString?.() || t('No se pudieron cargar los recordatorios'));
      }
    })();
    return () => { cancelled = true; };
  }, [inputUser?.patientId, setInputUser, t, toast]);

  // Hidratar si el padre trae recordatorios tarde
  useEffect(() => {
    if (Array.isArray(inputUser?.reminders) && inputUser.reminders.length > 0) {
      setReminders(prev => (prev.length === 0 ? inputUser.reminders : prev));
      recalcListMaxH();
    }
  }, [inputUser?.reminders]);

  const refreshReminders = async () => {
    const list = await getAllRemindersByPatient(inputUser.patientId);
    setReminders(Array.isArray(list) ? list : []);
    setInputUser(prev => ({ ...prev, reminders: Array.isArray(list) ? list : [] }));
    recalcListMaxH();
  };

  const handleAddOrSaveReminder = async () => {
    try {
      if (!title || !time) {
        errorToast(toast, t('Rellene los campos obligatorios.'));
        return;
      }

      const daysString = getDaysBitString(days);
      let frecuencyType;
      if (allDaysChecked) frecuencyType = '2';
      else if (repeatAlarm) frecuencyType = '3';
      else frecuencyType = '1';

      const payload = {
        patientId: inputUser.patientId,
        reminderText: title,
        time,
        frecuencyType,
        days: daysString,
        notRepeat: !repeatAlarm,
      };

      if (isEditing && editReminderId) {
        await updateReminder(editReminderId, payload);
        okToast(toast, t('El recordatorio se ha actualizado correctamente.'));
        setIsEditing(false);
        setEditReminderId(null);
      } else {
        await createReminder(payload);
        okToast(toast, t('El recordatorio se ha añadido correctamente.'));
        setIsEditing(false);
        setEditReminderId(null);
      }

      await refreshReminders();
      resetForm();
      closeForm();
    } catch (error) {
      const msg = (typeof error === 'string' ? error : (error?.toString?.() || ''));
      if (msg.includes('Not imei found')) {
        errorToast(toast, t('Reloj desconectado, no se puede añadir/actualizar recordatorio'));
      } else if (msg.includes('Invalid days')) {
        errorToast(toast, t('Selecciona al menos un día válido'));
      } else if (msg.toLowerCase().includes('not found')) {
        errorToast(toast, t('Este recordatorio ya no existe.'));
        await refreshReminders();
        setIsEditing(false);
        setEditReminderId(null);
      } else {
        errorToast(toast, t('Error al actualizar el recordatorio'));
      }
    }
  };

  const handleDeleteReminder = async (reminderId) => {
    if (!reminderId) {
      errorToast(toast, t('No se ha podido identificar el recordatorio a eliminar.'));
      return;
    }
    try {
      await deleteReminder(reminderId);
      okToast(toast, t('Recordatorio eliminado correctamente'));
      await refreshReminders();
    } catch (err) {
      errorToast(toast, err?.toString?.() || t('Delete reminder failed'));
    } finally {
      onCloseAlert();
    }
  };

  const handleEditReminder = (reminderId) => {
    const reminder = reminders.find(r => r.reminderId === reminderId);
    if (!reminder) {
      errorToast(toast, t('Este recordatorio ya no existe.'));
      refreshReminders();
      return;
    }
    const parsed = parseReminderSetting(reminder.reminderSetting || '');
    setTitle(reminder?.reminderText || '');
    setTime(parsed.time || '');
    setRepeatAlarm(!reminder?.notRepeat);
    setDays(Array.isArray(parsed.days) ? [...parsed.days] : []);
    const isAllDays = Array.isArray(parsed.days) && parsed.days.length === weekDays.length;
    setAllDaysChecked(isAllDays);
    setIsEditing(true);
    setEditReminderId(reminder.reminderId);
    setShowForm(true); // abrir el formulario al editar
    setTimeout(() => recalcListMaxH(), 0);
  };

  const handleToggleActive = async (reminderId) => {
    try {
      await toggleReminder(reminderId);
      await refreshReminders();
      okToast(toast, t('El recordatorio se ha modificado correctamente.'));
    } catch (error) {
      errorToast(toast, t('Error al cambiar el estado del recordatorio'));
    }
  };

  const openAddForm = () => {
    resetForm();
    setIsEditing(false);
    setEditReminderId(null);
    setShowForm(true);
    setTimeout(() => {
      const el = document.getElementById('title');
      if (el) el.focus();
      recalcListMaxH();
    }, 0);
  };

  const closeForm = () => {
    setShowForm(false);
    setIsEditing(false);
    setEditReminderId(null);
    setTimeout(() => recalcListMaxH(), 0);
  };

  const resetForm = () => {
    setTitle('');
    setTime('');
    setRepeatAlarm(true);
    setDays([]);
    setAllDaysChecked(false);
  };

  const handleCheckboxChange = (day) => {
    if (day === 'Todos los días') {
      const newAllDaysChecked = !allDaysChecked;
      setAllDaysChecked(newAllDaysChecked);
      setDays(newAllDaysChecked ? weekDays.map(d => d.initial) : []);
      setRepeatAlarm(newAllDaysChecked);
      return;
    }
    const updatedDays = days.includes(day)
      ? days.filter(d => d !== day)
      : [...days, day];
    setDays(updatedDays);
    if (updatedDays.length === weekDays.length) {
      setAllDaysChecked(true);
      setRepeatAlarm(true);
    } else {
      setAllDaysChecked(false);
    }
  };

  return (
    <Box p={4} ref={containerRef}>
      {/* === Bloque superior: Cabecera + Botón "Añadir" dentro del recuadro === */}
      <Box
        borderWidth="1px"
        borderRadius="lg"
        p={4}
        bg="white"
        boxShadow="sm"
        mb={6}
      >
        <Flex align="center" justify="space-between" mb={showForm ? 3 : 0}>
          <Text fontSize="lg" fontWeight="semibold">
            {isEditing ? t('Editar recordatorio') : t('Añadir recordatorio')}
          </Text>
          <HStack spacing={2}>
            {showForm && (
              <Button size="sm" variant="ghost" onClick={closeForm}>
                {t('Cancelar')}
              </Button>
            )}
            <Button
              size="sm"
              colorScheme="teal"
              leftIcon={<AddIcon />}
              onClick={openAddForm}
            >
              {t('Añadir')}
            </Button>
          </HStack>
        </Flex>

        {/* Formulario colapsable */}
        <Collapse in={showForm} animateOpacity>
          <VStack spacing={4} align="stretch">
            <FormControl isRequired>
              <FormLabel htmlFor="title">{t('Título del Recordatorio')}</FormLabel>
              <Stack spacing={4} direction={{ base: 'column', md: 'row' }}>
                <Input
                  id="title"
                  placeholder={t('Anota aquí el recordatorio')}
                  maxLength="35"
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

            <FormControl>
              <VStack spacing={2} align="start">
                <Checkbox
                  isChecked={allDaysChecked}
                  onChange={() => handleCheckboxChange('Todos los días')}
                >
                  <strong>{t('Todos los días')}</strong>
                </Checkbox>
              </VStack>
              <VStack spacing={2} align="start" mt="2">
                <Stack direction={{ base: 'column', md: 'row' }}>
                  {weekDays.map(({ name, initial }, index) => (
                    <Checkbox
                      key={index}
                      isChecked={days.includes(initial)}
                      onChange={() => handleCheckboxChange(initial)}
                      opacity={allDaysChecked ? 0.5 : 1}
                      pointerEvents={allDaysChecked ? 'none' : 'auto'}
                    >
                      {name}
                    </Checkbox>
                  ))}
                </Stack>
              </VStack>
            </FormControl>

            <FormControl>
              <FormLabel>{t('Repetir Semanalmente')}</FormLabel>
              <Switch
                id="repeat-alarm"
                isChecked={repeatAlarm}
                onChange={e => { if (!allDaysChecked) setRepeatAlarm(e.target.checked); }}
                isDisabled={allDaysChecked}
              />
            </FormControl>

            <HStack spacing={3} justify="flex-end">
              <Button variant="ghost" onClick={closeForm}>
                {t('Cancelar')}
              </Button>
              <Button colorScheme="teal" onClick={handleAddOrSaveReminder} leftIcon={<AddIcon />}>
                {isEditing ? t('Guardar cambios') : t('Añadir a la lista')}
              </Button>
            </HStack>
          </VStack>
        </Collapse>
      </Box>

      {/* === Lista de recordatorios (alto dinámico + scroll interno) === */}
      <Box mt={8} minH="0" display="flex" flexDirection="column">
        <Text fontSize="xl" mb={4}>{t('Recordatorios')}</Text>
        <List
          ref={listAnchorRef}
          spacing={3}
          maxH={`${listMaxH}px`}
          overflowY="auto"
          sx={scrollbar}
        >
          {reminders?.length > 0 ? (
            reminders.map((reminder) => {
              const parsed = parseReminderSetting(reminder.reminderSetting || '');
              return (
                <ListItem
                  key={reminder.reminderId}
                  borderRadius="md"
                  borderWidth="1px"
                  p={2}
                  display="flex"
                  alignItems={{ base: 'stretch', md: 'center' }}
                  justifyContent="space-between"
                  flexDirection={{ base: 'column', md: 'row' }}
                >
                  {isMobile ? (
                    <Flex flexDirection="row" justifyContent="space-between" width="100%">
                      <Flex flexDirection="column" alignItems="center" flex="1" mr={2}>
                        <Text
                          fontSize="sm"
                          fontWeight="bold"
                          textTransform="uppercase"
                          whiteSpace="nowrap"
                          overflow="hidden"
                          textOverflow="ellipsis"
                          textAlign="center"
                          maxWidth="120px"
                        >
                          {reminder.reminderText}
                        </Text>
                        <Text fontSize="2xl" fontWeight="bold" textAlign="center">
                          {parsed.time || '--:--'}
                        </Text>
                        <Text fontSize="xs" textAlign="center">
                          {t('Repetir semanalmente')}: {reminder.notRepeat ? t('No') : t('Sí')}
                        </Text>
                      </Flex>

                      <Flex flexDirection="column" alignItems="center" justifyContent="space-between" flex="1" ml={2}>
                        <Text fontSize="xs" textAlign="center">
                          {(parsed.days || []).join(', ')}
                        </Text>
                        <Switch
                          isChecked={reminder.active}
                          onChange={() => handleToggleActive(reminder.reminderId)}
                          colorScheme="green"
                          mb={2}
                          size="lg"
                        />
                        <HStack spacing={1}>
                          <Tooltip label={t('Editar')}>
                            <IconButton
                              icon={<FaRegEdit />}
                              onClick={() => handleEditReminder(reminder.reminderId)}
                              size="sm"
                              aria-label={t('Editar')}
                            />
                          </Tooltip>
                          <Tooltip label={t('Eliminar')}>
                            <IconButton
                              icon={<RxCross1 />}
                              onClick={() => { setReminderToDelete(reminder.reminderId); onOpenAlert(); }}
                              size="sm"
                              aria-label={t('Eliminar')}
                            />
                          </Tooltip>
                        </HStack>
                      </Flex>
                    </Flex>
                  ) : (
                    <Box
                      display="flex"
                      width="100%"
                      justifyContent="space-between"
                      alignItems="center"
                      flexWrap="wrap"
                      flexDirection={{ base: 'column', md: 'row' }}
                    >
                      <Switch
                        isChecked={reminder.active}
                        onChange={() => handleToggleActive(reminder.reminderId)}
                        colorScheme="green"
                        mb={{ base: 2, md: 0 }}
                        size="md"
                      />
                      <Text
                        flex="3"
                        ml={4}
                        fontSize={{ base: 'sm', md: 'sx' }}
                        mb={{ base: 2, md: 0 }}
                        fontWeight="bold"
                        textTransform="uppercase"
                      >
                        {reminder.reminderText}
                      </Text>
                      <Text
                        flex="1"
                        fontSize={{ base: 'lg', md: 'lg' }}
                        fontWeight="bold"
                        mb={{ base: 2, md: 0 }}
                        textAlign="right"
                      >
                        {parsed.time || '--:--'}
                      </Text>
                      <Text
                        flex="2"
                        fontSize={{ base: 'xs', md: 'sm' }}
                        mb={{ base: 2, md: 0 }}
                        textAlign="right"
                      >
                        {t('Repetir semanalmente')}: {reminder.notRepeat ? t('No') : t('Sí')}
                      </Text>
                      <Text
                        flex="2"
                        fontSize={{ base: 'xs', md: 'sm' }}
                        mb={{ base: 2, md: 0 }}
                        textAlign="center"
                      >
                        {(parsed.days || []).join(', ')}
                      </Text>
                      <HStack spacing={2} flex="0.5" mb={{ base: 2, md: 0 }}>
                        <Tooltip label={t('Editar')}>
                          <IconButton
                            icon={<FaRegEdit />}
                            onClick={() => handleEditReminder(reminder.reminderId)}
                            size="sm"
                            aria-label={t('Editar')}
                          />
                        </Tooltip>
                        <Tooltip label={t('Eliminar')}>
                          <IconButton
                            icon={<RxCross1 />}
                            onClick={() => { setReminderToDelete(reminder.reminderId); onOpenAlert(); }}
                            size="sm"
                            aria-label={t('Eliminar')}
                          />
                        </Tooltip>
                      </HStack>
                    </Box>
                  )}
                </ListItem>
              );
            })
          ) : (
            <Text color="gray.500" mt={2}>{t('No hay recordatorios')}</Text>
          )}
        </List>
      </Box>

      <AlertDeleteReminder
        isOpen={isOpenAlert}
        onClose={onCloseAlert}
        onDelete={handleDeleteReminder}
        reminderId={reminderToDelete}
      />
    </Box>
  );
};
