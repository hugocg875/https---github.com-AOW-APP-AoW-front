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
    Button,
    useDisclosure,
    Modal,
    ModalOverlay,
    ModalContent,
    ModalHeader,
    ModalCloseButton,
    ModalBody,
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
    FaPlus,
    FaEdit,
} from 'react-icons/fa';
import axios from 'axios';
import FormScheduleData from '../../../formCreatePatient/subcomponents/FormScheduleData';

export const DataSchedulePatientProfile = ({ patient = {}, onSchedulesChange }) => {
    const { t } = useTranslation();
    const [schedules, setSchedules] = useState([]);
    const [editingSchedule, setEditingSchedule] = useState(null);
    const { isOpen, onOpen, onClose } = useDisclosure();

    // Cargar horarios si cambian (¡importante!)
    useEffect(() => {
    const fetchSchedules = async () => {
        if (patient?.patientId) {
            const { data } = await axios.get(`/schedules/getAll/${patient.patientId}`);
            setSchedules(data?.data || []);
        } else {
            setSchedules([]);
        }
    };

    fetchSchedules();
}, [patient]);

    // Abrir modal en modo crear
    const handleAdd = () => {
        setEditingSchedule(null);
        onOpen();
    };

    // Abrir modal en modo editar
    const handleEdit = (schedule) => {
        setEditingSchedule(schedule);
        onOpen();
    };

    // Refrescar lista después de crear/editar
    const handleSaved = async () => {
        // Si tienes endpoint: GET /schedules/getall/:patientId
        if (patient?.patientId) {
            const { data } = await axios.get(`/schedules/getall/${patient.patientId}`);
            setSchedules(data?.data || []);
            if (onSchedulesChange) onSchedulesChange(data?.data || []);
        }
        onClose();
    };

    const sortedSchedules = [...schedules].sort(
        (a, b) => new Date(b.scheduleTimestamp || 0) - new Date(a.scheduleTimestamp || 0)
    );

    return (
        <Stack spacing={6}>
            <Box>
                <HStack justifyContent="space-between" alignItems="center" mb={1}>
                    <Heading size="md">{t('Schedule Records')}</Heading>
                    <Button leftIcon={<FaPlus />} colorScheme="green" size="sm" onClick={handleAdd}>
                        {t('Add schedule')}
                    </Button>
                </HStack>
                <Divider />
            </Box>
            {(!sortedSchedules || sortedSchedules.length === 0) && (
                <Box p={6} textAlign="center">
                    <Text fontSize="lg" color="gray.600">
                        {t('No schedule data available')}
                    </Text>
                </Box>
            )}
            {sortedSchedules.map((schedule, index) => {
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
                const addressParts = [];
                if (scheduleAddressLine) addressParts.push(scheduleAddressLine);
                const locationParts = [];
                if (scheduleCity) locationParts.push(scheduleCity);
                if (scheduleProvince) locationParts.push(scheduleProvince);
                if (scheduleCountry) locationParts.push(scheduleCountry);
                if (locationParts.length > 0) addressParts.push(locationParts.join(', '));
                if (schedulePostalCode) addressParts.push(`CP: ${schedulePostalCode}`);
                const fullAddress = addressParts.join(' - ');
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
                        position="relative"
                    >
                        <HStack justifyContent="space-between" mb={3}>
                            <Text fontWeight="bold">{t('Schedule')} #{index + 1}</Text>
                            <HStack>
                                <Button
                                    size="xs"
                                    colorScheme="blue"
                                    leftIcon={<FaEdit />}
                                    onClick={() => handleEdit(schedule)}
                                >
                                    {t('Edit')}
                                </Button>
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
                        </HStack>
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
                        {fullAddress && (
                            <HStack align="start" mt={2}>
                                <Icon as={FaMapMarkerAlt} color="teal.500" boxSize={5} />
                                <Text><strong>{t('Patient address')}:</strong> {fullAddress}</Text>
                            </HStack>
                        )}
                        {scheduleNotes && (
                            <HStack align="start" mt={2}>
                                <Icon as={FaStickyNote} color="yellow.500" boxSize={5} />
                                <Text><strong>{t('Observations')}:</strong> {scheduleNotes}</Text>
                            </HStack>
                        )}
                    </Box>
                );
            })}
            {/* Modal para crear/editar */}
            <Modal isOpen={isOpen} onClose={onClose} size="lg" isCentered>
                <ModalOverlay />
                <ModalContent>
                    <ModalHeader>
                        {editingSchedule ? t('Edit schedule') : t('Add schedule')}
                    </ModalHeader>
                    <ModalCloseButton />
                    <ModalBody pb={6}>
                        <FormScheduleData
                            schedule={editingSchedule}
                            patientId={patient.patientId}
                            onSaved={handleSaved}
                            onCancel={onClose}
                        />
                    </ModalBody>
                </ModalContent>
            </Modal>
        </Stack>
    );
};
