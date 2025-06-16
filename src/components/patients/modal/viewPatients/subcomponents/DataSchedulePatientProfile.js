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
import { useEffect } from 'react';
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
    
    // Depuración más detallada
    useEffect(() => {
        console.log('🧠 Datos del paciente ID:', patient?.patientId);
        console.log('📅 Horarios del paciente (scheduleList):', patient?.scheduleList);
        console.log('🔍 Tipo de scheduleList:', typeof patient?.scheduleList);
        
        // Si hay horarios pero no se muestran, revisar el primer elemento
        if (patient?.scheduleList?.length > 0) {
            console.log('📝 Primer horario:', patient.scheduleList[0]);
        }
    }, [patient]);
    
    // Asegurarse de que scheduleList sea siempre un array, con triple verificación
    const scheduleList = Array.isArray(patient?.scheduleList) 
        ? patient.scheduleList 
        : [];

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
                console.log(`📝 Horario #${index}:`, schedule);
                
                // Extraer valores del horario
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

                // Mostrar valores para depuración
                console.log('🏠 Dirección:', {
                    addressLine: scheduleAddressLine,
                    city: scheduleCity,
                    province: scheduleProvince,
                    country: scheduleCountry,
                    postalCode: schedulePostalCode
                });

                // Construir la dirección solo con los componentes disponibles
                const addressParts = [];
                
                // Siempre priorizar la línea de dirección
                if (scheduleAddressLine) addressParts.push(scheduleAddressLine);
                
                // Agrupar ciudad, provincia, país en una sección
                const locationParts = [];
                if (scheduleCity) locationParts.push(scheduleCity);
                if (scheduleProvince) locationParts.push(scheduleProvince);
                if (scheduleCountry) locationParts.push(scheduleCountry);
                
                // Solo agregar si hay al menos un componente
                if (locationParts.length > 0) {
                    addressParts.push(locationParts.join(', '));
                }
                
                // Agregar código postal al final
                if (schedulePostalCode) {
                    addressParts.push(`CP: ${schedulePostalCode}`);
                }
                
                // Construir la dirección completa
                const fullAddress = addressParts.join(' - ');
                console.log('📍 Dirección completa:', fullAddress);

                // Determinar el tipo de entrada/salida
                const isEntry = scheduleType === 'entry';
                const typeIcon = isEntry ? FaSignInAlt : FaSignOutAlt;
                const typeColor = isEntry ? 'green' : 'yellow';
                const typeLabel = isEntry ? t('Entry') : t('Exit');

                return (
                    <Box
                        key={scheduleId || index}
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
