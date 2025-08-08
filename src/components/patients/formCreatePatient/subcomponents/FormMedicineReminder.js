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
import { weekDays, scrollbar } from '../../../../data/CONSTANTS';
import {
	createReminder,
	deleteReminder,
	updateReminder,
	toggleReminder,
	getAllRemindersByPatient,
} from '../../../../services/ReminderServices';
import { AlertDeleteReminder } from './AlertDeleteReminder';
import { parseReminderSetting, getDaysBitString } from '../../../../utils/ParseReminderSetting';
import { useTranslation } from 'react-i18next';

// --- HELPER para extraer array seguro desde la respuesta ---
const extractRemindersArray = (result) => {
	if (Array.isArray(result)) return result;
	if (result && Array.isArray(result.reminders)) return result.reminders;
	if (result && Array.isArray(result.data)) return result.data;
	return [];
};

export const FormMedicineReminder = ({ inputUser, setInputUser }) => {
	const { t } = useTranslation();
	const {
		isOpen: isOpenAlert,
		onOpen: onOpenAlert,
		onClose: onCloseAlert,
	} = useDisclosure();
	const [title, setTitle] = useState('');
	const [time, setTime] = useState('');
	const [repeatAlarm, setRepeatAlarm] = useState(true);
	const [days, setDays] = useState([]);
	const [allDaysChecked, setAllDaysChecked] = useState(false);
	const [isEditing, setIsEditing] = useState(false);
	const [editReminderId, setEditReminderId] = useState(null);  // <-- por ID, no por índice
	const [reminderToDelete, setReminderToDelete] = useState(null);

	// Siempre un array de recordatorios
	const [reminders, setReminders] = useState(
		Array.isArray(inputUser.reminders) ? inputUser.reminders : []
	);
	const toast = useToast();
	const containerRef = useRef(null);
	const isMobile = useBreakpointValue({ base: true, md: false });

	useEffect(() => {
		setReminders(Array.isArray(inputUser.reminders) ? inputUser.reminders : []);
	}, [inputUser.reminders]);

	const handleAddOrSaveReminder = async () => {
		try {
			if (!title || !time) {
				errorToast(toast, t('Rellene los campos obligatorios.'));
				return;
			}

			const daysString = getDaysBitString(days);

			let frecuencyType;
			if (allDaysChecked) {
				frecuencyType = '2'; // diario
			} else if (repeatAlarm) {
				frecuencyType = '3'; // personalizado
			} else {
				frecuencyType = '1'; // una sola vez
			}

			const newReminder = {
				patientId: inputUser.patientId,
				reminderText: title,
				time,
				frecuencyType,
				days: daysString,
				notRepeat: !repeatAlarm,
			};

			if (isEditing && editReminderId) {
				await updateReminder(editReminderId, newReminder);

				const updatedReminders = await getAllRemindersByPatient(inputUser.patientId);
				const safeReminders = extractRemindersArray(updatedReminders);
				setReminders(safeReminders);
				setInputUser({ ...inputUser, reminders: safeReminders });
				okToast(toast, t('El recordatorio se ha actualizado correctamente.'));
				setIsEditing(false);
				setEditReminderId(null);
			} else {
				await createReminder(newReminder);

				const updatedReminders = await getAllRemindersByPatient(inputUser.patientId);
				const safeReminders = extractRemindersArray(updatedReminders);
				setReminders(safeReminders);
				setInputUser({ ...inputUser, reminders: safeReminders });
				okToast(toast, t('El recordatorio se ha añadido correctamente.'));
				setIsEditing(false);
				setEditReminderId(null);
			}

			resetForm();
		} catch (error) {
			if (error === 'Not imei found for patient') {
				errorToast(
					toast,
					t('Reloj desconectado, no se puede añadir recordatorio'),
				);
			} else if (error === 'Invalid days') {
				errorToast(toast, t('Selecciona al menos un día válido'));
			} else if (error?.toString().toLowerCase().includes('not found')) {
				errorToast(toast, t('Este recordatorio ya no existe.'));
				// Forzamos refresco
				const updatedReminders = await getAllRemindersByPatient(inputUser.patientId);
				const safeReminders = extractRemindersArray(updatedReminders);
				setReminders(safeReminders);
				setInputUser({ ...inputUser, reminders: safeReminders });
				setIsEditing(false);
				setEditReminderId(null);
			} else {
				errorToast(toast, t('Error al actualizar el recordatorio'));
			}
		}
	};

	const handleDeleteReminder = async (reminderId) => {
		try {
			await deleteReminder(reminderId, inputUser.patientId);

			const updatedReminders = await getAllRemindersByPatient(inputUser.patientId);
			const safeReminders = extractRemindersArray(updatedReminders);
			setReminders(safeReminders);
			setInputUser({ ...inputUser, reminders: safeReminders });

			okToast(toast, t('Recordatorio eliminado correctamente'));
			onCloseAlert();
			if (isEditing && reminderId === editReminderId) {
				setIsEditing(false);
				setEditReminderId(null);
				resetForm();
			}
		} catch (error) {
			errorToast(toast, t('Error al eliminar el recordatorio'));
		}
	};

	const handleEditReminder = reminderId => {
		const reminder = Array.isArray(reminders)
			? reminders.find(r => r.reminderId === reminderId)
			: null;

		if (!reminder) {
			errorToast(toast, t('Este recordatorio ya no existe.'));
			// Forzar refresco
			getAllRemindersByPatient(inputUser.patientId).then(updatedReminders => {
				const safeReminders = extractRemindersArray(updatedReminders);
				setReminders(safeReminders);
				setInputUser({ ...inputUser, reminders: safeReminders });
			});
			return;
		}

		const parsedReminder = reminder
			? parseReminderSetting(reminder.reminderSetting)
			: { time: '', days: [] };

		setTitle(reminder?.reminderText || '');
		setTime(parsedReminder.time || '');
		setRepeatAlarm(!reminder?.notRepeat);
		setDays(Array.isArray(parsedReminder.days) ? [...parsedReminder.days] : []);

		const isAllDays =
			Array.isArray(parsedReminder.days) &&
			parsedReminder.days.length === weekDays.length;
		setAllDaysChecked(isAllDays);

		setIsEditing(true);
		setEditReminderId(reminder.reminderId);

		if (isMobile && containerRef.current) {
			containerRef.current.scrollIntoView({ behavior: 'smooth' });
		}
	};

	const handleToggleActive = async reminderId => {
		try {
			await toggleReminder(reminderId, inputUser.patientId);

			const updatedReminders = await getAllRemindersByPatient(inputUser.patientId);
			const safeReminders = extractRemindersArray(updatedReminders);
			setReminders(safeReminders);
			setInputUser({ ...inputUser, reminders: safeReminders });

			okToast(toast, t('El recordatorio se ha modificado correctamente.'));
		} catch (error) {
			errorToast(toast, t('Error al cambiar el estado del recordatorio'));
		}
	};

	const resetForm = () => {
		setTitle('');
		setTime('');
		setRepeatAlarm(true);
		setDays([]);
		setAllDaysChecked(false);
	};

	const handleCheckboxChange = day => {
		if (day === 'Todos los días') {
			const newAllDaysChecked = !allDaysChecked;
			setAllDaysChecked(newAllDaysChecked);
			setDays(newAllDaysChecked ? weekDays.map(d => d.initial) : []);
			setRepeatAlarm(newAllDaysChecked);
		} else {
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
		}
	};

	return (
		<Box p={4} ref={containerRef}>
			<VStack spacing={4} align='stretch'>
				<FormControl isRequired>
					<FormLabel htmlFor='title'>
						{t('Título del Recordatorio')}
					</FormLabel>
					<Stack
						spacing={4}
						direction={{ base: 'column', md: 'row' }}
					>
						<Input
							id='title'
							placeholder={t('Anota aquí el recordatorio')}
							maxLength='35'
							value={title}
							onChange={e => setTitle(e.target.value)}
						/>
						<Input
							id='time'
							type='time'
							value={time}
							onChange={e => setTime(e.target.value)}
							width={{ base: '100%', md: '30%' }}
						/>
					</Stack>
				</FormControl>
				<FormControl>
					<VStack spacing={2} align='start'>
						<Checkbox
							isChecked={allDaysChecked}
							onChange={() =>
								handleCheckboxChange('Todos los días')
							}
						>
							<strong>{t('Todos los días')}</strong>
						</Checkbox>
					</VStack>
					<VStack spacing={2} align='start' mt='2'>
						<Stack direction={{ base: 'column', md: 'row' }}>
							{weekDays.map(({ name, initial }, index) => (
								<Checkbox
									key={index}
									isChecked={days.includes(initial)}
									onChange={() =>
										handleCheckboxChange(initial)
									}
									opacity={allDaysChecked ? 0.5 : 1}
									pointerEvents={
										allDaysChecked ? 'none' : 'auto'
									}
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
					{isEditing ? t('Guardar') : t('Añadir')} {t('Recordatorio en la lista')}
				</Button>
			</VStack>
			<Box mt={8}>
				<Text fontSize='xl' mb={4}>
					{t('Recordatorios')}
				</Text>
				<List
					spacing={3}
					maxHeight={{ base: 'none', md: '290px' }}
					overflowY={{ base: 'auto', md: 'auto' }}
					sx={scrollbar}
				>
					{(Array.isArray(reminders) ? reminders : []).map((reminder) => (
						<ListItem
							key={reminder.reminderId}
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
											{t('Repetir semanalmente')}: {reminder.notRepeat ? t('No') : t('Sí')}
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
											{parseReminderSetting(
												reminder.reminderSetting,
											).days.join(', ')}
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
											<Tooltip label={t('Editar')}>
												<IconButton
													icon={<FaRegEdit />}
													onClick={() =>
														handleEditReminder(
															reminder.reminderId,
														)
													}
													size='sm'
													aria-label={t('Editar')}
												/>
											</Tooltip>
											<Tooltip label={t('Eliminar')}>
												<IconButton
													icon={<RxCross1 />}
													onClick={() => {
														setReminderToDelete(
															reminder.reminderId,
														);
														onOpenAlert();
													}}
													size='sm'
													aria-label={t('Eliminar')}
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
										{t('Repetir semanalmente')}: {reminder.notRepeat ? t('No') : t('Sí')}
									</Text>
									<Text
										flex='2'
										fontSize={{ base: 'xs', md: 'sm' }}
										mb={{ base: 2, md: 0 }}
										textAlign='center'
									>
										{parseReminderSetting(
											reminder.reminderSetting,
										).days.join(', ')}
									</Text>
									<HStack
										spacing={2}
										flex='0.5'
										mb={{ base: 2, md: 0 }}
									>
										<Tooltip label={t('Editar')}>
											<IconButton
												icon={<FaRegEdit />}
												onClick={() =>
													handleEditReminder(
														reminder.reminderId,
													)
												}
												size='sm'
												aria-label={t('Editar')}
											/>
										</Tooltip>
										<Tooltip label={t('Eliminar')}>
											<IconButton
												icon={<RxCross1 />}
												onClick={() => {
													setReminderToDelete(
														reminder.reminderId,
													);
													onOpenAlert();
												}}
												size='sm'
												aria-label={t('Eliminar')}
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
				reminderId={reminderToDelete}
			/>
		</Box>
	);
};
