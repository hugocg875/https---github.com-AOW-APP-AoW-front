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

	setTitle(reminder.reminderText);
	setTime(parsed.time);
	setRepeatAlarm(!reminder.notRepeat);
	setDays(parsed.days);
	setAllDaysChecked(parsed.days.length === abbrs.length)

	// Aquí traducimos las iniciales dinámicamente al editar un reminder
	const translatedDays = parsed.days.map(day => t(day));

	if (isMobile && containerRef.current) {
		containerRef.current.scrollIntoView({ behavior: 'smooth' });
	}
	};

	const handleToggleActive = async reminderId => {
		try {
			const updatedReminders = reminders.map(reminder => {
				if (reminder.reminderId === reminderId) {
					return {
						...reminder,
						active: !reminder.active,
					};
				}
				return reminder;
			});

			setReminders(updatedReminders);
			setInputUser({ ...inputUser, reminders: updatedReminders });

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

	const resetForm = () => {
		setTitle('');
		setTime('');
		setRepeatAlarm(true);
		setDays([]);
		setAllDaysChecked(false);
	};

	

	const handleCheckboxChange = (day) => {
		if (day === 'all') {
			const newAllDaysChecked = !allDaysChecked;
			setAllDaysChecked(newAllDaysChecked);
			setDays(newAllDaysChecked ? [...abbrs] : []);
			setRepeatAlarm(newAllDaysChecked);
		} else {
			const updatedDays = days.includes(day)
				? days.filter(d => d !== day)
				: [...days, day];
			setDays(updatedDays);
			if (updatedDays.length === abbrs.length) {
				setAllDaysChecked(true);
				setRepeatAlarm(true);
			} else {
				setAllDaysChecked(false);
			}
		}
	};

	return (
		<Box p={4} ref={containerRef}>
			<VStack spacing={4} align='stretch'>
				<FormControl isRequired>
					<FormLabel htmlFor='title'>
						{t('Reminder Title')}
					</FormLabel>
					<Stack
						spacing={4}
						direction={{ base: 'column', md: 'row' }}
					>
						<Input
							id='title'
							placeholder={t('Write the reminder')}
							maxLength='35'
							value={title ?? ""}
							onChange={e => setTitle(e.target.value)}
						/>
						<Input
							id='time'
							type='time'
							value={time ?? ""}
							onChange={e => setTime(e.target.value)}
							width={{ base: '100%', md: '30%' }}
						/>
					</Stack>
				</FormControl>
				<FormControl>
					<VStack spacing={2} align='start'>
						<Checkbox
							isChecked={allDaysChecked}
							onChange={() => handleCheckboxChange('all')}
						>
							<strong>{t('Every day')}</strong>
						</Checkbox>
					</VStack>
					<VStack spacing={2} align='start' mt='2'>
						<Stack direction={{ base: 'column', md: 'row' }}>
							{abbrs.map((initial, index) => (
								<Checkbox
									key={index}
									isChecked={days.includes(initial)}
									onChange={() => handleCheckboxChange(initial)}
									opacity={allDaysChecked ? 0.5 : 1}
									pointerEvents={allDaysChecked ? 'none' : 'auto'}
								>
									{t(['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][index])}
								</Checkbox>
							))}
						</Stack>
					</VStack>
				</FormControl>
				<FormControl>
					<FormLabel>{t('Repeat Weekly')}</FormLabel>
					<Switch
						id='repeat-alarm'
						isChecked={repeatAlarm}
						onChange={e => {
							if (!allDaysChecked) {
								setRepeatAlarm(e.target.checked);
							}
						}}
						isDisabled={allDaysChecked}
					/>
				</FormControl>
				<Button
					colorScheme='teal'
					onClick={handleAddOrSaveReminder}
					leftIcon={<AddIcon />}
				>
					{isEditing ? t('Save') : t('Add')} {t('Reminder list')}
				</Button>
			</VStack>
			<Box mt={8}>
				<Text fontSize='xl' mb={4}>
					{t('Reminders')}
				</Text>
				<List
					spacing={3}
					maxHeight={{ base: 'none', md: '290px' }}
					overflowY={{ base: 'auto', md: 'auto' }}
					sx={scrollbar}
				>
					{reminders.map((reminder, index) => (
						<ListItem
							key={index}
							borderRadius='md'
							borderWidth='1px'
							p={2}
							display='flex'
							alignItems={{ base: 'stretch', md: 'center' }}
							justifyContent={{
								base: 'space-between',
								md: 'space-between',
							}}
							flexDirection={{ base: 'column', md: 'row' }}
						>
							{isMobile ? (
								<Flex
									flexDirection='row'
									justifyContent='space-between'
									width='100%'
								>
									<Flex
										flexDirection='column'
										alignItems='center'
										flex='1'
										mr={2}
									>
										<Text
											fontSize='sm'
											fontWeight='bold'
											textTransform='uppercase'
											whiteSpace='nowrap'
											overflow='hidden'
											textOverflow='ellipsis'
											textAlign='center'
											maxWidth='120px'
										>
											{reminder.reminderText}
										</Text>
										<Text
											fontSize='2xl'
											fontWeight='bold'
											textAlign='center'
										>
											{
												parseReminderSetting(
													reminder.reminderSetting,
												).time
											}
										</Text>
										<Text fontSize='xs' textAlign='center'>
											{t('Repeat Weekly')}:{' '}
											{reminder.notRepeat ? t('No') : t('Yes')}
										</Text>
									</Flex>
									<Flex
										flexDirection='column'
										alignItems='center'
										justifyContent='space-between'
										flex='1'
										ml={2}
									>
										<Text fontSize='xs' textAlign='center'>
											{parseReminderSetting(reminder.reminderSetting).days.map(day => t(day)).join(', ')}
										</Text>
										<Switch
											isChecked={reminder.active}
											onChange={() =>
												handleToggleActive(
													reminder.reminderId,
												)
											}
											colorScheme='green'
											mb={2}
											size='lg'
										/>
										<HStack spacing={1}>
											<Tooltip label={t('Edit')}>
												<IconButton
													icon={<FaRegEdit />}
													onClick={() =>
														handleEditReminder(
															reminder.reminderId,
														)
													}
													size='sm'
													aria-label={t('Edit')}
												/>
											</Tooltip>
											<Tooltip label={t('Delete')}>
												<IconButton
													icon={<RxCross1 />}
													onClick={() => {
														setReminderToDelete(
															reminder.reminderId,
														);
														onOpenAlert();
													}}
													size='sm'
													aria-label={t('Delete')}
												/>
											</Tooltip>
										</HStack>
									</Flex>
								</Flex>
							) : (
								<Box
									display='flex'
									width='100%'
									justifyContent='space-between'
									alignItems='center'
									flexWrap='wrap'
									flexDirection={{
										base: 'column',
										md: 'row',
									}}
								>
									<Switch
										isChecked={reminder.active}
										onChange={() =>
											handleToggleActive(
												reminder.reminderId,
											)
										}
										colorScheme='green'
										mb={{ base: 2, md: 0 }}
										size='md'
									/>
									<Text
										flex='3'
										ml={4}
										fontSize={{ base: 'sm', md: 'sx' }}
										mb={{ base: 2, md: 0 }}
										fontWeight='bold'
										textTransform='uppercase'
									>
										{reminder.reminderText}
									</Text>
									<Text
										flex='1'
										fontSize={{ base: 'lg', md: 'lg' }}
										fontWeight='bold'
										mb={{ base: 2, md: 0 }}
										textAlign='right'
									>
										{
											parseReminderSetting(
												reminder.reminderSetting,
											).time
										}
									</Text>
									<Text
										flex='2'
										fontSize={{ base: 'xs', md: 'sm' }}
										mb={{ base: 2, md: 0 }}
										textAlign='right'
									>
										{t('Repeat Weekly')}:{' '}
										{reminder.notRepeat ? t('No') : t('Yes')}
									</Text>
									<Text
										flex='2'
										fontSize={{ base: 'xs', md: 'sm' }}
										mb={{ base: 2, md: 0 }}
										textAlign='center'
									>
										{parseReminderSetting(reminder.reminderSetting).days
											.map(day => t(day))
											.join(', ')}
									</Text>
									<HStack
										spacing={2}
										flex='0.5'
										mb={{ base: 2, md: 0 }}
									>
										<Tooltip label={t('Edit')}>
											<IconButton
												icon={<FaRegEdit />}
												onClick={() =>
													handleEditReminder(
														reminder.reminderId,
													)
												}
												size='sm'
												aria-label={t('Edit')}
											/>
										</Tooltip>
										<Tooltip label={t('Delete')}>
											<IconButton
												icon={<RxCross1 />}
												onClick={() => {
													setReminderToDelete(
														reminder.reminderId,
													);
													onOpenAlert();
												}}
												size='sm'
												aria-label={t('Delete')}
											/>
										</Tooltip>
									</HStack>
								</Box>
							)}
						</ListItem>
					))}
				</List>
			</Box>
			<AlertDeleteReminder
				isOpen={isOpenAlert}
				onClose={onCloseAlert}
				onDelete={handleDeleteReminder}
			/>
		</Box>
	);
};
