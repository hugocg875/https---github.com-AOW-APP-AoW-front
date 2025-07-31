import {
    Stack,
    Text,
    Box,
    Heading,
    Divider,
    Tag,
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
    Flex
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
    FaTrash
} from 'react-icons/fa';
import axios from 'axios';
import { deleteSchedule } from '../../../../../services/ScheduleServices';
import FormScheduleData from '../../../formCreatePatient/subcomponents/FormScheduleData';

export const DataSchedulePatientProfile = ({ patient = {}, onSchedulesChange }) => {
    const { t } = useTranslation();
    const [schedules, setSchedules] = useState([]);
    const [editingSchedule, setEditingSchedule] = useState(null);
    const { isOpen, onOpen, onClose } = useDisclosure();

    // Cargar horarios si cambian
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
        if (patient?.patientId) {
            const { data } = await axios.get(`/schedules/getAll/${patient.patientId}`);
            setSchedules(data?.data || []);
            if (onSchedulesChange) onSchedulesChange(data?.data || []);
        }
        onClose();
    };

    const handleDelete = async (scheduleId) => {
        if (window.confirm('¿Seguro que quieres eliminar este horario?')) {
            await deleteSchedule(scheduleId);
            // Recarga la lista tras borrar
            if (patient?.patientId) {
                const { data } = await axios.get(`/schedules/getAll/${patient.patientId}`);
                setSchedules(data?.data || []);
                if (onSchedulesChange) onSchedulesChange(data?.data || []);
            }
        }
    };

    const sortedSchedules = [...schedules].sort(
        (a, b) => new Date(b.scheduleTimestamp || 0) - new Date(a.scheduleTimestamp || 0)
    );

    return (
        <Stack spacing={2}>
            <Box>
                <HStack justifyContent="space-between" alignItems="center" mb={1}>
                    <Heading size="md">{t('Schedule Records')}</Heading>
                    <Button leftIcon={<FaPlus />} colorScheme="teal" size="sm" onClick={handleAdd}>
                        {t('Add')}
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
                        border="2px solid"
                        borderColor="#81e6d9"
                        borderRadius="xl"
                        p={5}
                        boxShadow="base"
                        position="relative"
                        mb={index === sortedSchedules.length - 1 ? 8 : 0}
                    >
                        {/* Etiqueta tipo arriba a la izquierda, siempre visible y con icono */}
                        <HStack w="100%" justify="space-between" align="start" mb={3} spacing={3}>
                            {/* Tag Exit/Entry */}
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
                                boxShadow="sm"
                            >
                                <Icon as={typeIcon} />
                                <Text
                                    display={{ base: "none", sm: "inline" }}   // 👈 OCULTA EN MOBILE, MUESTRA EN DESKTOP
                                >
                                    {typeLabel}
                                </Text>
                            </Tag>
                            {/* Botones Delete/Edit */}
                            <HStack spacing={2}>
                                <Tag
                                    as="button"
                                    size="lg"
                                    colorScheme="red"
                                    px={3}
                                    py={1}
                                    fontWeight="bold"
                                    borderRadius="md"
                                    boxShadow="sm"
                                    onClick={() => handleDelete(scheduleId)}
                                    display="flex"
                                    alignItems="center"
                                    gap={0}
                                    _hover={{ opacity: 0.85 }}
                                    border="2px solid"
                                    borderColor="gray.300"
                                >
                                    <Icon as={FaTrash} boxSize={5} mr={2} />
                                    {t('Delete')}
                                </Tag>
                                <Tag
                                    as="button"
                                    size="lg"
                                    colorScheme="blue"
                                    px={3}
                                    py={1}
                                    fontWeight="bold"
                                    borderRadius="md"
                                    boxShadow="sm"
                                    onClick={() => handleEdit(schedule)}
                                    display="flex"
                                    alignItems="center"
                                    gap={0}
                                    _hover={{ opacity: 0.85 }}
                                >
                                    <Icon as={FaEdit} boxSize={5} mr={2} />
                                    {t('Edit')}
                                </Tag>
                            </HStack>
                        </HStack>

                        <HStack spacing={4} mb={2} wrap="wrap">
                            {scheduleTimestamp && (
                                <Tag colorScheme="blue" borderRadius="full" px={3} py={1}>
                                    <HStack>
                                        <Icon as={FaCalendarAlt} />
                                        <Text>
                                            {scheduleTimestamp
                                                ? new Date(scheduleTimestamp).toLocaleString('es-ES', {
                                                    year:   'numeric',
                                                    month:  '2-digit',
                                                    day:    '2-digit',
                                                    hour:   '2-digit',
                                                    minute: '2-digit',  //  ✔ sin segundos
                                                    hour12: false
                                                })
                                                : 'N/A'}
                                        </Text>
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
                <ModalContent mx={{ base: 2, md: 0 }}>
                    <ModalHeader>
                        {editingSchedule ? t('Edit') : t('Add')}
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
