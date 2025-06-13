import {
	Stack,
	Text,
	Box,
	Heading,
	Divider,
	Tag,
	TagLabel,
	HStack,
	Icon,
} from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';
import {
	FaCalendarAlt,
	FaUserNurse,
	FaMapMarkerAlt,
	FaStickyNote,
	FaSignInAlt,
	FaSignOutAlt,
} from 'react-icons/fa';

export const DataSchedulePatientProfile = ({ patient = {} }) => {
		const { t } = useTranslation();
		const scheduleList = patient.scheduleList || [];

		if (!scheduleList.length) {
			return (
				<Box p={6} textAlign="center">
					<Text fontSize="lg" color="gray.600">
						{t('No schedule data available.')}
					</Text>
				</Box>
			);
		}

		const sortedSchedules = [...scheduleList].sort(
			(a, b) => new Date(b.scheduleTimestamp) - new Date(a.scheduleTimestamp)
		);

		return (
			<Stack spacing={6}>
				<Box>
					<Heading size="md" mb={1}>{t('Schedule Records')}</Heading>
					<Divider />
				</Box>

				{sortedSchedules.map((schedule, index) => {
					const {
						scheduleTimestamp,
						scheduleType,
						scheduleCaregiver,
						scheduleNotes,
						scheduleAddressLine,
						schedulePostalCode,
						scheduleCity,        // Ya contiene el nombre, no el ID
						scheduleProvince,    // Ya contiene el nombre, no el ID
						scheduleCountry      // Ya contiene el nombre, no el ID
					} = schedule;

					const fullAddress = [
						scheduleAddressLine,
						scheduleCity,
						scheduleProvince,
						scheduleCountry,
						schedulePostalCode,
					].filter(Boolean).join(', ');

					const isEntry = scheduleType === 'entry';
					const typeIcon = isEntry ? FaSignInAlt : FaSignOutAlt;
					const typeColor = isEntry ? 'green' : 'yellow';
					const typeLabel = isEntry ? t('Entry') : t('Exit');

					return (
						<Box
							key={index}
							bg="white"
							border="1px solid"
							borderColor="gray.200"
							borderRadius="xl"
							p={5}
							boxShadow="base"
						>
							<HStack justifyContent="space-between" mb={3}>
								<Text fontWeight="bold">{t('Schedule')} #{index + 1}</Text>

								<Tag
									size="lg"
									bg={`${typeColor}.100`}
									color={`${typeColor}.700`}
									borderRadius="md"
									px={3}
									py={1}
									fontWeight="bold"
									display="flex"
									alignItems="center"
									gap={2}
								>
									<Icon as={typeIcon} />
									{typeLabel}
								</Tag>
							</HStack>

							{/* Fecha + Cuidador */}
							<HStack spacing={4} mb={2} wrap="wrap">
								{scheduleTimestamp && (
									<Tag colorScheme="blue" borderRadius="full" px={3} py={1}>
										<HStack>
											<Icon as={FaCalendarAlt} />
											<Text>{new Date(scheduleTimestamp).toLocaleString()}</Text>
										</HStack>
									</Tag>
								)}

								{scheduleCaregiver && (
									<Tag colorScheme="purple" borderRadius="full" px={3} py={1}>
										<HStack>
											<Icon as={FaUserNurse} />
											<Text>{scheduleCaregiver}</Text>
										</HStack>
									</Tag>
								)}
							</HStack>

							{/* Dirección */}
							{fullAddress && (
								<HStack align="start" mt={2}>
									<Icon as={FaMapMarkerAlt} color="teal.500" boxSize={5} />
									<Text><strong>{t('Patient address')}:</strong> {fullAddress}</Text>
								</HStack>
							)}

							{/* Observaciones */}
							{scheduleNotes && (
								<HStack align="start" mt={2}>
									<Icon as={FaStickyNote} color="yellow.500" boxSize={5} />
									<Text><strong>{t('Observations')}:</strong> {scheduleNotes}</Text>
								</HStack>
							)}
						</Box>
					);
				})}
			</Stack>
		);
	};
