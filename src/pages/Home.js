import {
  Box,
  Flex,
  Avatar,
  Heading,
  IconButton,
  Stack,
  Text,
  useBreakpointValue,
} from '@chakra-ui/react';
import { FaCog, FaEye, FaExclamationTriangle } from 'react-icons/fa';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { getAllPacients } from '../services/PatientServices';
import {
  getAllEventsNotRead,
  markAsReadEvent,
} from '../services/EventServices';
import { ViewPatientModal } from '../components/patients/modal/ViewPatientModal';
import { FormModalPatient } from '../components/patients/modal/FormModalPatient';

export const Home = () => {
  const eventTypeColors = useMemo(
    () => ({
      FALLDOWN: 'red.200',
      MEDICINE_REMINDER: 'orange.200',
      LOW_BATTERY: 'yellow.200',
      SHOCK: 'red.300',
      OXYGEN: 'cyan.200',
      BLOOD_PRESSURE: 'teal.200',
      TEMPERATURE: 'purple.200',
    }),
    [],
  );

  const colorPriority = useMemo(
    () => ({
      'red.300': 1,
      'red.200': 1,
      'orange.200': 2,
      'yellow.200': 3,
      'cyan.200': 4,
      'teal.200': 4,
      'purple.200': 4,
    }),
    [],
  );

  const priority = useCallback((c) => colorPriority[c] ?? 99, [colorPriority]);

  const [patients, setPatients] = useState([]);
  const [dismissedEventIds, setDismissedEventIds] = useState([]);
  const [expandedIds, setExpandedIds] = useState([]);

  const columnCount = useBreakpointValue({ base: 1, sm: 2, md: 3, lg: 4, xl: 5 }) ?? 1;

  const mostCriticalEventName = useCallback(
    (events) => {
      if (!events.length) return null;
      return events.reduce((prev, curr) =>
        priority(eventTypeColors[curr.name]) < priority(eventTypeColors[prev.name]) ? curr : prev,
      ).name;
    },
    [priority, eventTypeColors],
  );

  const toggleCardEvents = (patientId) =>
    setExpandedIds((prev) =>
      prev.includes(patientId) ? prev.filter((id) => id !== patientId) : [...prev, patientId],
    );

  const handleDismissEvent = async (eventId) => {
    try {
      await markAsReadEvent(eventId);
      setDismissedEventIds((prev) => [...prev, eventId]);
    } catch (err) {
      console.error('Error marcando evento como leído', err);
    }
  };

  const handleDismissAllPatientEvents = async (patient) => {
    try {
      if (!patient.events.length) return;
      await Promise.all(patient.events.map((ev) => markAsReadEvent(ev.id)));
      setDismissedEventIds((prev) => [...prev, ...patient.events.map((ev) => ev.id)]);
    } catch (err) {
      console.error('Error marcando todos los eventos del paciente como leídos', err);
    }
  };

  useEffect(() => {
    (async () => {
      const [patientList, events] = await Promise.all([
        getAllPacients(),
        getAllEventsNotRead(),
      ]);

      const eventsByPatient = {};
      events.forEach((e) => {
        const pid = e?.Patient?.patientId;
        if (!pid) return;
        (eventsByPatient[pid] ||= []).push(e);
      });

      const mapped = patientList.map((p) => {
        const rawEvents = eventsByPatient[p.patientId] ?? [];
        const unreadEvents = rawEvents.filter((e) => !dismissedEventIds.includes(e.eventId));

        const vitals = { heartRate: null, oxygen: null, bloodPressure: null };
        unreadEvents.forEach((e) => {
          switch (e.name) {
            case 'SHOCK':
              vitals.heartRate = e.value?.heartRate ?? null;
              break;
            case 'OXYGEN':
              vitals.oxygen = e.value?.oxygen ?? null;
              break;
            case 'BLOOD_PRESSURE':
              if (e.value?.bloodPressure) {
                const bp = e.value.bloodPressure;
                vitals.bloodPressure = `${bp.SYSTOLIC}/${bp.DIASTOLIC}`;
              }
              break;
            default:
          }
        });

        const criticalName = mostCriticalEventName(unreadEvents);
        const cardBg = criticalName ? eventTypeColors[criticalName] : 'white';

        return {
          id: p.patientId,
          name: `${p.name} ${p.lastname ?? ''}`.trim(),
          avatar:
            p.photoPatient?.url ||
            p?.photoPatient?.[0]?.url ||
            (Array.isArray(p?.photoPatient) ? p.photoPatient.find((f) => f.url)?.url : null) ||
            `https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/${p.dni}.png`,
          events: unreadEvents.map((e) => ({ id: e.eventId, type: e.name, title: e.title || e.name })),
          vitals,
          contact: { name: p.contactName, phone: p.phoneContact, email: p.emailContact },
          cardBg,
          priority: priority(cardBg),
          fullPatient: p,
        };
      });

      mapped.sort((a, b) =>
        a.priority !== b.priority ? a.priority - b.priority : b.events.length - a.events.length,
      );

      setPatients(mapped);
    })();
  }, [dismissedEventIds, eventTypeColors, priority, mostCriticalEventName]);

  const columns = useMemo(() => {
    const cols = Array.from({ length: columnCount }, () => []);
    patients.forEach((p, idx) => cols[idx % columnCount].push(p));
    return cols;
  }, [patients, columnCount]);

  const [selectedPatient, setSelectedPatient] = useState(null);
  const [isOpenView, setIsOpenView] = useState(false);
  const [isOpenEdit, setIsOpenEdit] = useState(false);

  const openViewModal = (patient) => {
    setSelectedPatient(patient);
    setIsOpenView(true);
  };
  const openEditModal = (patient) => {
    setSelectedPatient(patient);
    setIsOpenEdit(true);
  };
  const closeModal = () => {
    setSelectedPatient(null);
    setIsOpenView(false);
    setIsOpenEdit(false);
  };

  return (
    <Box p={{ base: 2, md: 4 }}>
      <Flex gap={4} align="flex-start">
        {columns.map((col, ci) => (
          <Stack key={ci} flex="1" spacing={4} minW={0}>
            {col.map((p) => (
              <Box
                key={p.id}
                bg={p.cardBg}
                p={3}
                borderRadius="xl"
                boxShadow="lg"
                width="100%"
              >
                <Flex align="center" justify="space-between" mb={2}>
                  <Flex direction="column" align="center" flex="1" maxW="70%">
                    <Avatar
                      boxSize="64px"
                      src={p.avatar}
                      onError={(e) => {
                        e.target.src =
                          'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';
                      }}
                      cursor="pointer"
                      onClick={() => openViewModal(p.fullPatient)}
                      mb={2}
                    />
                    <Heading size="sm" isTruncated textAlign="center">
                      {p.name}
                    </Heading>
                  </Flex>

                  <Stack spacing={2} ml={2} align="flex-end">
                    {p.events.length > 0 && (
                      <IconButton
                        size="sm"
                        aria-label="mostrar eventos"
                        icon={<FaExclamationTriangle />}
                        onClick={() => toggleCardEvents(p.id)}
                      />
                    )}
                    <IconButton
                      size="sm"
                      aria-label="editar paciente"
                      icon={<FaCog />}
                      onClick={() => openEditModal(p.fullPatient)}
                    />
                    {p.events.length > 0 && (
                      <IconButton
                        size="sm"
                        aria-label="marcar todos como leídos"
                        icon={<FaEye />}
                        onClick={() => handleDismissAllPatientEvents(p)}
                      />
                    )}
                  </Stack>
                </Flex>

                {expandedIds.includes(p.id) && (
                  <Stack spacing={2} mb={2}>
                    {p.events
                      .sort((a, b) =>
                        priority(eventTypeColors[a.type]) - priority(eventTypeColors[b.type]),
                      )
                      .map((ev) => (
                        <Flex
                          key={ev.id}
                          bg={eventTypeColors[ev.type]}
                          p={2}
                          borderRadius="md"
                          justify="space-between"
                          align="center"
                        >
                          <Text fontSize="sm" fontWeight="bold" noOfLines={1} maxW="140px">
                            {ev.title}
                          </Text>
                          <IconButton
                            icon={<FaEye />}
                            size="sm"
                            variant="ghost"
                            aria-label="marcar leído"
                            onClick={() => handleDismissEvent(ev.id)}
                          />
                        </Flex>
                      ))}
                  </Stack>
                )}

                <Box bg="teal.300" color="white" p={2} borderRadius="md" boxShadow="sm" mb={2}>
                  <Text fontSize="sm" fontWeight="bold" mb={1}>
                    Vital signs
                  </Text>
                  <Text fontSize="sm">HR: {p.vitals.heartRate ?? '--'} bpm</Text>
                  <Text fontSize="sm">O₂: {p.vitals.oxygen ?? '--'}%</Text>
                  <Text fontSize="sm">BP: {p.vitals.bloodPressure ?? '--'}</Text>
                </Box>

                <Box bg="gray.700" color="white" p={2} borderRadius="md" boxShadow="sm">
                  <Text fontSize="sm" fontWeight="bold" mb={1}>
                    Contact
                  </Text>
                  <Text fontSize="sm" isTruncated>{p.contact.name || '--'}</Text>
                  <Text fontSize="sm" isTruncated>{p.contact.phone || '--'}</Text>
                  <Text fontSize="sm" isTruncated>{p.contact.email || '--'}</Text>
                </Box>
              </Box>
            ))}
          </Stack>
        ))}
      </Flex>

      {selectedPatient && (
        <>
          <ViewPatientModal
            isOpen={isOpenView}
            onClose={closeModal}
            patient={selectedPatient}
            isReload={false}
            setIsReload={() => {}}
          />
          <FormModalPatient
            isOpen={isOpenEdit}
            onClose={closeModal}
            setInputUser={() => {}}
            inputUser={selectedPatient}
            isUpdate
            setIsUpdate={() => {}}
            setIsReload={() => {}}
            isReload={false}
            updatePatients={() => {}}
          />
        </>
      )}
    </Box>
  );
};
