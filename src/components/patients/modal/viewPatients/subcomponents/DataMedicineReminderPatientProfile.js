import { Stack, Text, List, ListItem, Switch } from '@chakra-ui/react';
import { parseReminderSetting } from '../../../../../utils/ParseReminderSetting';
import { useTranslation } from 'react-i18next';

export const DataMedicineReminderPatientProfile = ({ reminders }) => {
	const { t } = useTranslation();
	return (
		<Stack
			spacing={4}
			maxWidth='auto'
			>
				{reminders.length === 0 ? (
					<Text fontWeight={'bold'}>
						{t('No pending reminders')}
					</Text>
				) : (
				<List spacing={3}>
					{reminders.map((reminder, idx) => (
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
							bg="white"
							p={4}
							mb={idx === reminders.length - 1 ? 8 : 0}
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
									{!reminder.notRepeat ? t('Yes') : t('No')}
								</strong>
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
