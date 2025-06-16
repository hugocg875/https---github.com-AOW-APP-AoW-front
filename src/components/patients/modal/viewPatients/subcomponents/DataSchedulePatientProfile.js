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
    // Asegurarse de que scheduleList sea siempre un array
    const scheduleList = patient?.scheduleList || [];

    if (!scheduleList.length) {
        return (
            <Box p={6} textAlign="center">
                <Text fontSize="lg" color="gray.600">
                    {t('No schedule data available.')}
                </Text>
            </Box>
        );
    }

    // Ordenar los horarios por fecha (más reciente primero)
    const sortedSchedules = [...scheduleList].sort(
        (a, b) => new Date(b.scheduleTimestamp || 0) - new Date(a.scheduleTimestamp || 0)
    );

    return (
        <Stack spacing={6}>
            <Box>
                <Heading size="md" mb={1}>{t('Schedule Records')}</Heading>
                <Divider />
            </Box>

            {sortedSchedules.map((schedule, index) => {
                // Extraer valores sin establecer valores por defecto
                const {
                    scheduleId,
                    scheduleTimestamp,
                    scheduleType,
                    scheduleCaregiver,
                    scheduleNotes,
                    scheduleAddressLine,
                    schedulePostalCode,
                    scheduleCity,      
                    scheduleProvince,  
                    scheduleCountry    
                } = schedule || {};

                // Construir la dirección solo con los componentes disponibles que tengan valor
                const addressParts = [];
                if (scheduleAddressLine) addressParts.push(scheduleAddressLine);
                if (scheduleCity) addressParts.push(scheduleCity);
                if (scheduleProvince) addressParts.push(scheduleProvince);
                if (scheduleCountry) addressParts.push(scheduleCountry);
                if (schedulePostalCode) addressParts.push(schedulePostalCode);
                
                const fullAddress = addressParts.length > 0 ? addressParts.join(', ') : null;

                // Determinar el tipo de entrada/salida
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

                            {scheduleType && (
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
                            )}
                        </HStack>

                        {/* Solo mostrar los elementos que tengan valores */}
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

                        {/* Solo mostrar la dirección si existe alguna parte */}
                        {fullAddress && (
                            <HStack align="start" mt={2}>
                                <Icon as={FaMapMarkerAlt} color="teal.500" boxSize={5} />
                                <Text><strong>{t('Patient address')}:</strong> {fullAddress}</Text>
                            </HStack>
                        )}

                        {/* Solo mostrar las observaciones si existen */}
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
