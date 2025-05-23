import {
	Stack,
	Text,
	Box,
	Heading,
	Divider,
	Tag,
	TagLabel,
} from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';

export const DataSchedulePatientProfile = ({ patient = {} }) => {
	const { t } = useTranslation();

	const scheduleList = patient.scheduleList || [];

	if (!scheduleList.length) {
		return (
			<Box p={4}>
				<Text color="red.500">{t('No schedule data available.')}</Text>
			</Box>
		);
	}

	return (
		<Stack spacing={6}>
			<Box>
				<Heading size="md">{t('Schedule Record')}</Heading>
				<Divider mt={2} />
			</Box>

			{scheduleList.map((schedule, index) => {
				const {
					scheduleTimestamp = '',
					scheduleType = '',
					scheduleCaregiver = '',
					scheduleNotes = '',
					scheduleAddressLine = '',
					scheduleCity = '',
					scheduleProvince = '',
					scheduleCountry = '',
					schedulePostalCode = '',
				} = schedule;

				const fullAddress = [
					scheduleAddressLine,
					scheduleCity,
					scheduleProvince,
					scheduleCountry,
					schedulePostalCode,
				]
					.filter(Boolean)
					.join(', ');

				const typeLabel =
					scheduleType === 'entry'
						? t('Entry')
						: scheduleType === 'exit'
						? t('Exit')
						: t('Unknown');

				return (
					<Box key={index} borderWidth={1} borderRadius="md" p={4}>
						<Text fontWeight="bold" mb={2}>
							{t('Schedule')} #{index + 1}
						</Text>

						{scheduleTimestamp && (
							<Box mb={1}>
								<Text fontWeight="bold">{t('Timestamp')}:</Text>
								<Text>{new Date(scheduleTimestamp).toLocaleString()}</Text>
							</Box>
						)}

						{scheduleCaregiver && (
							<Box mb={1}>
								<Text fontWeight="bold">{t('Caregiver')}:</Text>
								<Text>{scheduleCaregiver}</Text>
							</Box>
						)}

						{scheduleType && (
							<Box mb={1}>
								<Text fontWeight="bold">{t('Entry / Exit')}:</Text>
								<Tag colorScheme={scheduleType === 'entry' ? 'green' : 'red'}>
									<TagLabel>{typeLabel}</TagLabel>
								</Tag>
							</Box>
						)}

						{fullAddress && (
							<Box mb={1}>
								<Text fontWeight="bold">{t('Patient address')}:</Text>
								<Text>{fullAddress}</Text>
							</Box>
						)}

						{scheduleNotes && (
							<Box>
								<Text fontWeight="bold">{t('Observations')}:</Text>
								<Text>{scheduleNotes}</Text>
							</Box>
						)}
					</Box>
				);
			})}
		</Stack>
	);
};
