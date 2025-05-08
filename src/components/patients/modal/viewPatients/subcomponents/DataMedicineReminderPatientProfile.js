import { Stack, Text, List, ListItem, Switch } from '@chakra-ui/react';
import { scrollbar } from '../../../../../data/CONSTANTS';
import { parseReminderSetting } from '../../../../../utils/ParseReminderSetting';
import { useTranslation } from 'react-i18next';

export const DataMedicineReminderPatientProfile = ({ reminders }) => {
	console.log(reminders,'hola')

	const { t } = useTranslation();
	return (
		<Stack
			spacing={4}
			maxWidth='auto'
			maxHeight='500px'
			overflowY='auto'
			sx={scrollbar}
		>
			{reminders.length === 0 ? (
				<Text fontWeight={'bold'}>
					{t('No pending reminders')}
				</Text>
			) : (
				<List spacing={3}>
					{reminders.map(reminder => (
						<ListItem
							key={reminder.reminderId}
							display='flex'
							alignItems='center'
							justifyContent='space-between'
							borderWidth='1px'
							borderColor='teal.300'
							borderRadius='md'
							p={2}
							flexDirection={{ base: 'column', md: 'row' }}
						>
							<Switch
								size='sm'
								isChecked={reminder.active}
								isReadOnly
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
									{
										parseReminderSetting(
											reminder.reminderSetting,
										).time
									}
								</strong>
							</Text>
							<Text flex='2' fontSize='sm' textAlign='center'>
								{t('Repeat alarm')}:{' '}
								<strong>
									{!reminder.notRepeat ? t('Yes') : 'No'}
								</strong>
							</Text>
							<Text flex='1' fontSize='sm' textAlign='center'>
								{parseReminderSetting(
									reminder.reminderSetting,
								).days.join(', ')}
							</Text>
						</ListItem>
					))}
				</List>
			)}
		</Stack>
	);
};
