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
import { weekdays, weekDays, scrollbar } from '../../../../data/CONSTANTS';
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
	const {
		isOpen: isOpenAlert,
		onOpen: onOpenAlert,
		onClose: onCloseAlert,
	} = useDisclosure();
	const [title, setTitle] = useState('');
	const [time, setTime] = useState('');
	const [repeatAlarm, setRepeatAlarm] = useState(true);
	const order = ['Su','Mo','Tu','We','Th','Fr','Sa'];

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
	const translatedWeekDays = [
		{ name: t('Sunday'), initial: t('Su') },
		{ name: t('Monday'), initial: t('Mo') },
		{ name: t('Tuesday'), initial: t('Tu') },
		{ name: t('Wednesday'), initial: t('We') },
		{ name: t('Thursday'), initial: t('Th') },
		{ name: t('Friday'), initial: t('Fr') },
		{ name: t('Saturday'), initial: t('Sa') },
	];

const translatedWeekdayNames = translatedWeekDays.map(day => day.name);
	useEffect(() => {
		setReminders(inputUser.reminders || []);
	}, [inputUser.reminders]);

	const handleAddOrSaveReminder = async () => {
		try {
			if (!title || !time) {
				errorToast(toast, t('required fields'));
				return;
			}

			const newReminder = {
				title,
				time,
				repeatAlarm,
				days,
				active: true,
			};
			const formattedReminder = formatReminderData(
				newReminder,
				inputUser,
			);
			let updatedReminders = reminders;

			if (isEditing) {
				const reminderId = reminders[editIndex].reminderId;
				await updateReminder(reminderId, formattedReminder);

				const updatedList = updatedReminders.filter(
					_reminder => _reminder.reminderId !== reminderId,
				);
				updatedList.push({ reminderId, ...formattedReminder });
				updatedReminders = updatedList;
				okToast(
					toast,
					t('Reminder updated'),
				);
				setIsEditing(false);
				setEditIndex(null);
			} else {
				const response = await createReminder(formattedReminder);
				const reminderId = response.data.reminderId;
				updatedReminders.push({ reminderId, ...formattedReminder });
				okToast(toast, t('Reminder added'));

				setIsEditing(false);
				setEditIndex(updatedReminders.length - 1);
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
			const updatedReminders = reminders.filter(
				reminder => reminder.reminderId !== reminderToDelete,
			);
			setReminders(updatedReminders);
			setInputUser({ ...inputUser, reminders: updatedReminders });
			okToast(toast, t('Reminder deleted'));
			onCloseAlert();
		} catch (error) {
			errorToast(toast, t('Error deleting reminder'));
		}
	};

	const handleEditReminder = reminderId => {
	const reminder = reminders.find(
		reminder => reminder.reminderId === reminderId,
	);
	const parsedReminder = parseReminderSetting(reminder.reminderSetting || reminder);

	setTitle(reminder.reminderText);
	setTime(parsedReminder.time);
	setRepeatAlarm(!reminder.notRepeat);
	setDays(parsedReminder.days);
	setAllDaysChecked(parsedReminder.days.length === order.length);
	setIsEditing(true);
	setEditIndex(reminders.findIndex(rem => rem.reminderId === reminderId));

	// Aquí traducimos las iniciales dinámicamente al editar un reminder
	const translatedDays = parsedReminder.days.map(day => t(day));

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

	const allInitials = translatedWeekDays.map(day => day.initial);

	const handleCheckboxChange = (day) => {
		if (day === 'all') {
			const newAllDaysChecked = !allDaysChecked;
			setAllDaysChecked(newAllDaysChecked);
			setDays(newAllDaysChecked ? [...order] : []);
			setRepeatAlarm(newAllDaysChecked);
		} else {
			const updatedDays = days.includes(day)
				? days.filter(d => d !== day)
				: [...days, day];
			setDays(updatedDays);
			if (updatedDays.length === order.length) {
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
							{order.map((initial, index) => (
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
											{reminder.notRepeat ? 'No' : t('Yes')}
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
										{reminder.notRepeat ? 'No' : t('Yes')}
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
