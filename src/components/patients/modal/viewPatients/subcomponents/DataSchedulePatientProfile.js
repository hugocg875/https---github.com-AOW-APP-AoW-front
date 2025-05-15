import {
	Stack,
	Text,
	Box,
	Heading,
	Divider,
	Tag,
	TagLabel
} from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';

export const DataSchedulePatientProfile = ({ patient }) => {
	const { t } = useTranslation();

	// ⚠️ Este es un ejemplo estático. Deberás remplazarlo por datos reales una vez tengas integración
	const dummySchedule = {
		timestamp: '2025-05-05 10:32:00',
		caregiver: 'Cuidador Ejemplo',
		type: 'entry',
		address: patient?.address1 || 'No disponible',
		notes: 'Paciente en buen estado'
	};

	const typeLabel = dummySchedule.type === 'entry' ? t('Entry') : t('Exit');

	return (
		<Stack spacing={4}>
			<Box>
				<Heading size="md">{t('Schedule Record')}</Heading>
				<Divider mt={2} />
			</Box>

			<Box>
				<Text fontWeight="bold">{t('Timestamp')}:</Text>
				<Text>{dummySchedule.timestamp}</Text>
			</Box>

			<Box>
				<Text fontWeight="bold">{t('Caregiver')}:</Text>
				<Text>{dummySchedule.caregiver}</Text>
			</Box>

			<Box>
				<Text fontWeight="bold">{t('Entry / Exit')}:</Text>
				<Tag colorScheme={dummySchedule.type === 'entry' ? 'green' : 'red'}>
					<TagLabel>{typeLabel}</TagLabel>
				</Tag>
			</Box>

			<Box>
				<Text fontWeight="bold">{t('Patient address')}:</Text>
				<Text>{dummySchedule.address}</Text>
			</Box>

			<Box>
				<Text fontWeight="bold">{t('Observations')}:</Text>
				<Text>{dummySchedule.notes || t('No observations')}</Text>
			</Box>
		</Stack>
	);
};
