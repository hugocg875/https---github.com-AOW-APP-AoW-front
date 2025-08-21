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
} from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';
import { useEffect, useMemo, useState, useCallback } from 'react';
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
import { convertDateAndTimeNow } from '../../../../../utils/ConvertDateNow';

export const DataSchedulePatientProfile = ({ patient = {}, onSchedulesChange }) => {
  const { t } = useTranslation();
  const [schedules, setSchedules] = useState([]);
  const [editingSchedule, setEditingSchedule] = useState(null);
  const { isOpen, onOpen, onClose } = useDisclosure();

  // helper de key único para cada horario
  const keyOfSchedule = (s, idx) =>
    [s?.scheduleId, s?.scheduleTimestamp, s?.scheduleType, idx].filter(Boolean).join('::');

  // Cargar horarios si cambian
  useEffect(() => {
    let active = true;
    const ctrl = new AbortController();

    (async () => {
      try {
        if (patient?.patientId) {
          const { data } = await axios.get(`/schedules/getAll/${patient.patientId}`, {
            signal: ctrl.signal,
          });
          if (active) setSchedules(data?.data || []);
        } else {
          if (active) setSchedules([]);
        }
      } catch (e) {
        if (active && e.name !== 'CanceledError' && e.name !== 'AbortError') {
          console.error('Schedules load error', e);
        }
      }
    })();

    return () => {
      active = false;
      ctrl.abort();
    };
  }, [patient?.patientId]);

  const handleAdd = useCallback(() => {
    setEditingSchedule(null);
    onOpen();
  }, [onOpen]);

  const handleEdit = useCallback((schedule) => {
    setEditingSchedule(schedule);
    onOpen();
  }, [onOpen]);

  const handleSaved = useCallback(async () => {
    if (patient?.patientId) {
      try {
        const { data } = await axios.get(`/schedules/getAll/${patient.patientId}`);
        setSchedules(data?.data || []);
        onSchedulesChange?.(data?.data || []);
      } catch (e) {
        console.error('Schedules reload error', e);
      }
    }
    onClose();
  }, [onClose, onSchedulesChange, patient?.patientId]);

  const handleDelete = useCallback(async (scheduleId) => {
    if (window.confirm('¿Seguro que quieres eliminar este horario?')) {
      await deleteSchedule(scheduleId);
      // Recarga la lista tras borrar
      if (patient?.patientId) {
        const { data } = await axios.get(`/schedules/getAll/${patient.patientId}`);
        setSchedules(data?.data || []);
        onSchedulesChange?.(data?.data || []);
      }
    }
  }, [onSchedulesChange, patient?.patientId]);

  const sortedSchedules = useMemo(
    () =>
      [...schedules].sort(
        (a, b) => new Date(b?.scheduleTimestamp || 0) - new Date(a?.scheduleTimestamp || 0)
      ),
    [schedules]
  );

  return (
    <Stack spacing={2}>
      <Box>
        <HStack justifyContent="space-between" alignItems="center" mb={1}>
          <Heading fontWeight="normal" color="white" size="md">{t('Schedule Records')}</Heading>
          <Button leftIcon={<FaPlus />} colorScheme="teal" size="sm" onClick={handleAdd}>
            {t('Add')}
          </Button>
        </HStack>
        <Divider />
      </Box>

      {(!sortedSchedules || sortedSchedules.length === 0) && (
        <Box p={6} textAlign="center">
          <Text fontSize="lg" color="white">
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
            key={keyOfSchedule(schedule, index)}
            bg="white"
            border="2px solid"
            borderColor="#81e6d9"
            borderRadius="xl"
            p={5}
            boxShadow="base"
            position="relative"
            mb={index === sortedSchedules.length - 1 ? 8 : 0}
          >
            <HStack w="100%" justify="space-between" align="start" mb={3} spacing={3}>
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
                <Text display={{ base: "none", sm: "inline" }}>
                  {typeLabel}
                </Text>
              </Tag>

              <HStack spacing={2}>
                <Tag
                  as="button"
                  size="lg"
                  colorScheme="red"
                  px={3}
                  py={1}
                  fontWeight="normal"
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
                  <Icon as={FaTrash} boxSize={4} mr={2} />
                  {t('Delete')}
                </Tag>

                <Tag
                  as="button"
                  size="lg"
                  colorScheme="blue"
                  px={3}
                  py={1}
                  fontWeight="normal"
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

            <HStack spacing={4} mb={2} flexWrap="wrap">
              {scheduleTimestamp && (
                <Tag colorScheme="blue" borderRadius="full" px={3} py={1}>
                  <HStack>
                    <Icon as={FaCalendarAlt} />
                    <Text>
                      {scheduleTimestamp
                        ? convertDateAndTimeNow(scheduleTimestamp)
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
