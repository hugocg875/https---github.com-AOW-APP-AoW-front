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
import { useState, useEffect, useMemo } from 'react';
import { getAllPacients } from '../services/PatientServices';
import { getAllEventsNotRead } from '../services/EventServices';

export const Home = () => {
  // --------------------------------------------------
  // 1.  Color mapping and priority helpers
  // --------------------------------------------------
  const eventTypeColors = {
    FALLDOWN: 'red.200',
    MEDICINE_REMINDER: 'orange.200',
    LOW_BATTERY: 'yellow.200',
    SHOCK: 'red.300',
    OXYGEN: 'cyan.200',
    BLOOD_PRESSURE: 'teal.200',
    TEMPERATURE: 'purple.200',
  };

  const colorPriority = {
    'red.300': 1,
    'red.200': 1,
    'orange.200': 2,
    'yellow.200': 3,
    'cyan.200': 4,
    'teal.200': 4,
    'purple.200': 4,
  };

  const priority = (color) => colorPriority[color] ?? 99;

  // --------------------------------------------------
  // 2.  Local state
  // --------------------------------------------------
  const [patients, setPatients] = useState([]);
  const [dismissed, setDismissed] = useState([]); // eventIds that have been acknowledged
  const [expanded, setExpanded] = useState([]);   // patientIds whose event list is expanded

  const columnCount = useBreakpointValue({ base: 1, md: 2, xl: 3 }) ?? 1;

  // --------------------------------------------------
  // 3.  Utility functions
  // --------------------------------------------------
  const mostCriticalColorName = (events) => {
    if (!events.length) return null;

    const mostCriticalEvent = events.reduce((prev, curr) => {
      const prevColor = eventTypeColors[prev.name];
      const currColor = eventTypeColors[curr.name];
      return priority(currColor) < priority(prevColor) ? curr : prev;
    });

    return mostCriticalEvent.name;
  };

  const toggleEvents = (patientId) => {
    setExpanded((prev) =>
      prev.includes(patientId) ? prev.filter((id) => id !== patientId) : [...prev, patientId]
    );
  };

  const dismissEvent = (eventId) => {
    setDismissed((prev) => [...prev, eventId]);
  };

  // --------------------------------------------------
  // 4.  Fetch data – re‑run when dismissed changes so UI updates
  // --------------------------------------------------
  useEffect(() => {
    const fetchData = async () => {
      const [patientList, allEvents] = await Promise.all([
        getAllPacients(),
        getAllEventsNotRead(),
      ]);

      // Group events by patientId
      const eventsByPatient = {};
      allEvents.forEach((ev) => {
        const pid = ev?.Patient?.patientId;
        if (!pid) return;
        if (!eventsByPatient[pid]) eventsByPatient[pid] = [];
        eventsByPatient[pid].push(ev);
      });

      const mapped = patientList.map((p) => {
        const rawEvents = eventsByPatient[p.patientId] ?? [];
        const activeEvents = rawEvents.filter((e) => !dismissed.includes(e.eventId));

        // Derive vitals from active events
        const vitals = { heartRate: null, oxygen: null, bloodPressure: null };
        activeEvents.forEach((e) => {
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
              break;
          }
        });

        // Determine card colour and priority
        const criticalName = mostCriticalColorName(activeEvents);
        const cardBg = criticalName ? eventTypeColors[criticalName] : 'white';
        const cardPr = priority(cardBg);

        return {
          id: p.patientId,
          name: `${p.name} ${p.lastname ?? ''}`.trim(),
          avatar: p.photoPatient?.url || '/logoBlack.png',
          events: activeEvents.map((e) => ({
            id: e.eventId,
            type: e.name,
            title: e.title || e.name,
          })),
          vitals,
          contact: {
            name: p.contactName,
            phone: p.phoneContact,
            email: p.emailContact,
          },
          cardBg,
          cardPr,
        };
      });

      // Sort by priority, then by number of active events (desc)
      mapped.sort((a, b) => (a.cardPr !== b.cardPr ? a.cardPr - b.cardPr : b.events.length - a.events.length));

      setPatients(mapped);
    };

    fetchData();
  }, [dismissed]);

  // --------------------------------------------------
  // 5.  Build Masonry‑like columns
  // --------------------------------------------------
  const columns = useMemo(() => {
    const cols = Array.from({ length: columnCount }, () => []);
    patients.forEach((patient, index) => {
      cols[index % columnCount].push(patient);
    });
    return cols;
  }, [patients, columnCount]);

  // --------------------------------------------------
  // 6.  Render
  // --------------------------------------------------
  return (
    <Box p={{ base: 4, md: 8 }}>
      <Flex gap={6} align="flex-start">
        {columns.map((col, colIndex) => (
          <Stack key={colIndex} flex="1" spacing={6}>
            {col.map((p) => (
              <Box key={p.id} bg={p.cardBg} p={4} borderRadius="xl" boxShadow="md">
                {/* Header */}
                <Flex justify="space-between" mb={4}>
                  <Flex align="center" gap={2}>
                    <Avatar boxSize="32px" src={p.avatar} />
                    <Heading size="sm" noOfLines={1}>
                      {p.name}
                    </Heading>
                  </Flex>
                  <Stack direction="row" spacing={2}>
                    {p.events.length > 0 && (
                      <IconButton
                        size="sm"
                        aria-label="alerts"
                        icon={<FaExclamationTriangle />}
                        onClick={() => toggleEvents(p.id)}
                      />
                    )}
                    <IconButton size="sm" aria-label="settings" icon={<FaCog />} />
                    <IconButton size="sm" aria-label="view details" icon={<FaEye />} />
                  </Stack>
                </Flex>

                {/* Event list */}
                {expanded.includes(p.id) && (
                  <Stack spacing={3} mb={4}>
                    {p.events
                      .sort(
                        (a, b) =>
                          priority(eventTypeColors[a.type]) - priority(eventTypeColors[b.type])
                      )
                      .map((ev) => (
                        <Flex
                          key={ev.id}
                          bg={eventTypeColors[ev.type]}
                          p={2}
                          borderRadius="lg"
                          justify="space-between"
                          align="center"
                        >
                          <Text fontWeight="bold" noOfLines={1}>
                            {ev.title}
                          </Text>
                          <IconButton
                            icon={<FaEye />}
                            size="sm"
                            aria-label="dismiss event"
                            onClick={() => dismissEvent(ev.id)}
                          />
                        </Flex>
                      ))}
                  </Stack>
                )}

                {/* Vital signs */}
                <Box bg="teal.300" color="white" p={3} borderRadius="lg" boxShadow="sm" mb={4}>
                  <Text fontWeight="bold" mb={1}>
                    Vital signs
                  </Text>
                  <Text>HR: {p.vitals.heartRate ?? '--'} bpm</Text>
                  <Text>O₂: {p.vitals.oxygen ?? '--'}%</Text>
                  <Text>BP: {p.vitals.bloodPressure ?? '--'}</Text>
                </Box>

                {/* Contact */}
                <Box bg="gray.700" color="white" p={3} borderRadius="lg" boxShadow="sm">
                  <Text fontWeight="bold" mb={1}>
                    Contact
                  </Text>
                  <Text>{p.contact.name || '--'}</Text>
                  <Text>{p.contact.phone || '--'}</Text>
                  <Text>{p.contact.email || '--'}</Text>
                </Box>
              </Box>
            ))}
          </Stack>
        ))}
      </Flex>
    </Box>
  );
};
