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

	// Extrae directamente del objeto patient, asegurando fallback a string vacía si es null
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
	} = patient;

	// Si no hay datos relevantes, muestra mensaje
	/* if (!scheduleTimestamp && !scheduleType && !scheduleCaregiver) {
		return (
			<Box p={4}>
				<Text color="red.500">{t('No schedule data available.')}</Text>
			</Box>
		);
	}
	*/
	// Construye dirección completa solo con partes no vacías
	const fullAddress = [
		scheduleAddressLine,
		scheduleCity,
		scheduleProvince,
		scheduleCountry,
		schedulePostalCode
	]
		.filter(Boolean)
		.join(', ');

	// Traducción del tipo
	const typeLabel =
		scheduleType === 'entry' ? t('Entry') :
		scheduleType === 'exit' ? t('Exit') :
		t('Unknown');

	console.log("Patient en DataSchedulePatientProfile:", patient);

	return (
		<Stack spacing={4}>
			<Box>
				<Heading size="md">{t('Schedule Record')}</Heading>
				<Divider mt={2} />
			</Box>

			{scheduleTimestamp && (
				<Box>
					<Text fontWeight="bold">{t('Timestamp')}:</Text>
					<Text>{new Date(scheduleTimestamp).toLocaleString()}</Text>
				</Box>
			)}

			{scheduleCaregiver && (
				<Box>
					<Text fontWeight="bold">{t('Caregiver')}:</Text>
					<Text>{scheduleCaregiver}</Text>
				</Box>
			)}

			{scheduleType && (
				<Box>
					<Text fontWeight="bold">{t('Entry / Exit')}:</Text>
					<Tag colorScheme={scheduleType === 'entry' ? 'green' : 'red'}>
						<TagLabel>{typeLabel}</TagLabel>
					</Tag>
				</Box>
			)}

			{fullAddress && (
				<Box>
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
		</Stack>
	);
};
