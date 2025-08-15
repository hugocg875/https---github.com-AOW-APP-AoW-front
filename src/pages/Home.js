import {
  Box,
  Flex,
  Avatar,
  Heading,
  IconButton,
  Stack,
  Text,
  useBreakpointValue,
  Image,
  Link,
  Tag,
  TagLabel,
  TagLeftIcon,
  HStack,
  Select,
  Input,
  InputGroup,
  InputRightElement,
} from '@chakra-ui/react';
import { ChevronDownIcon, SearchIcon, CloseIcon } from '@chakra-ui/icons';
import { FaCog, FaEye, FaExclamationTriangle, FaMapMarkerAlt } from 'react-icons/fa';
import { IoWatch } from 'react-icons/io5';
import { BsFillRecordBtnFill, BsFillTelephoneForwardFill } from 'react-icons/bs';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { getAllPacients } from '../services/PatientServices';
import { getAllEventsNotRead, markAsReadEvent } from '../services/EventServices';
import { ViewPatientModal } from '../components/patients/modal/ViewPatientModal';
import { FormModalPatient } from '../components/patients/modal/FormModalPatient';
import { useTranslation } from 'react-i18next';
import { convertDateAndTimeNow } from '../utils/ConvertDateNow';
import { calculateTimePassed } from '../utils/CalculateTimePassed';
import { useSelector } from 'react-redux';

/* ===================== CONSTS FUERA DEL COMPONENTE ===================== */

const EVENT_TYPE_PRIORITY_ORDER = [
  'FALLDOWN',
  'SHOCK',
  'GEO_FENCE',
  'OXYGEN',
  'TEMPERATURE',
  'BLOOD_PRESSURE',
  'MEDICINE_REMINDER',
  'POWER_OFF',
  'WATCH_REMOVED',
  'WATCH_DISCONNECTED',
  'LOW_BATTERY',
  'WATCH_CONNECTED',
];

const EVENT_TYPE_COLORS = {
  FALLDOWN: '#E8474C',
  SHOCK: '#E8474C',
  GEO_FENCE: '#E8474C',
  OXYGEN: '#E8474C',
  TEMPERATURE: '#E8474C',
  BLOOD_PRESSURE: '#ffb84dff',
  POWER_OFF: '#ffb84dff',
  WATCH_REMOVED: '#ffb84dff',
  WATCH_DISCONNECTED: '#ffb84dff',
  LOW_BATTERY: '#ffb84dff',
  MEDICINE_REMINDER: '#4FD1C5',
  WATCH_CONNECTED: '#4FD1C5',
};

/* =============================== HELPERS DE COLOR (bandas) =============================== */

const COLOR_NORMAL = '#85f895ff';       // dentro de rango
const COLOR_WARN   = '#ffb84dff';     // naranja: alto/bajo
const COLOR_DANGER = '#ff0008ea';     // rojo: peligro

// Pulsaciones (HR): verde 60–100; naranja 50–60 y 100–120; rojo <50 o ≥120
function colorHeartRate(hr) {
  if (hr == null) return COLOR_NORMAL;
  if (hr < 50 || hr >= 120) return COLOR_DANGER;
  if ((hr >= 50 && hr < 60) || (hr >= 100 && hr < 120)) return COLOR_WARN;
  return COLOR_NORMAL;
}

// Oxígeno: verde 95–100; naranja 90–95; rojo <90
function colorOxygen(spo2) {
  if (spo2 == null) return COLOR_NORMAL;
  if (spo2 < 90) return COLOR_DANGER;
  if (spo2 >= 90 && spo2 < 95) return COLOR_WARN;
  return COLOR_NORMAL;
}

// Presión arterial (usamos Sístolica como referencia):
// verde 90–120; naranja 120–140 y 80–90; rojo <80 o ≥140
function colorBloodPressure(sys, dia) {
  if (sys == null) return COLOR_NORMAL; // si no hay sistólica, no coloreamos
  if (sys < 80 || sys >= 140) return COLOR_DANGER;
  if ((sys >= 80 && sys < 90) || (sys >= 120 && sys < 140)) return COLOR_WARN;
  return COLOR_NORMAL;
}

/* =============================== HOME =============================== */

export const Home = () => {
  const { user } = useSelector((state) => state.auth);
  const { selectCenter } = useSelector((state) => state.selectedCenter);

  // ¿El dispositivo parece poder llamar? (heurística simple por UA)
  const canDeviceMakeCalls = useMemo(() => {
    if (typeof navigator === 'undefined') return false;
    const ua = navigator.userAgent || navigator.vendor || '';
    return /Android|iPhone|iPod|Windows Phone|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  }, []);

  // Mantén estable el array de prioridad (si algún día viene de props/state, cámbialo)
  const eventTypePriorityOrder = useMemo(() => EVENT_TYPE_PRIORITY_ORDER, []);
  // Colores estables para que no rompan deps de useMemo
  const eventTypeColors = useMemo(() => EVENT_TYPE_COLORS, []);

  const priority = useCallback(
    (eventType) => {
      const idx = eventTypePriorityOrder.indexOf(eventType);
      return idx === -1 ? 99 : idx;
    },
    [eventTypePriorityOrder]
  );

  const [patients, setPatients] = useState([]);
  const [dismissedEventIds, setDismissedEventIds] = useState([]);
  const [expandedIds, setExpandedIds] = useState([]);
  const [modalInitialTab, setModalInitialTab] = useState(null);

  const columnCount = useBreakpointValue({ base: 1, sm: 2, md: 3, lg: 4, xl: 5 }) ?? 1;

  const mostCriticalEventName = useCallback(
    (events) => {
      if (!events.length) return null;
      return events.reduce((prev, curr) => (priority(curr.name) < priority(prev.name) ? curr : prev)).name;
    },
    [priority]
  );

  const { t } = useTranslation();

  // Normaliza presión arterial -> [sistólica, diastólica]
  const getBloodPressurePair = (bpRaw) => {
    if (!bpRaw) return [null, null];

    // Si viene como "120/80" o como JSON en string
    if (typeof bpRaw === 'string') {
      const parts = bpRaw.split('/');
      if (parts.length === 2) return [Number(parts[0]), Number(parts[1])];
      try {
        bpRaw = JSON.parse(bpRaw);
      } catch {
        return [null, null];
      }
    }

    // Si tras lo anterior no es un objeto válido, devolvemos nulos
    if (!bpRaw || typeof bpRaw !== 'object') return [null, null];

    return [
      bpRaw.systolic ?? bpRaw.SYSTOLIC ?? bpRaw.bloodPressure1 ?? null,
      bpRaw.diastolic ?? bpRaw.DIASTOLIC ?? bpRaw.bloodPressure2 ?? null,
    ];
  };

  const toggleCardEvents = (patientId) =>
    setExpandedIds((prev) => (prev.includes(patientId) ? prev.filter((id) => id !== patientId) : [...prev, patientId]));

  const [eventsByPatient, setEventsByPatient] = useState({});
  const [reloadEvents, setReloadEvents] = useState(0);

  useEffect(() => {
    let disposed = false;
    const ctrl = new AbortController();

    const loadEvents = async () => {
      // No rompe la UI en caso de error/abort; devuelve [] si falla
      const events = await getAllEventsNotRead({ signal: ctrl.signal, silent: true });
      if (disposed) return;

      let filteredEvents = Array.isArray(events) ? events : [];

      if (!user?.isAdmin && selectCenter?.centerId) {
        const allowedPatientIds = (patients || []).map((p) => p.patientId);
        filteredEvents = filteredEvents.filter(
          (e) => e?.Patient && allowedPatientIds.includes(e.Patient.patientId)
        );
      }

      const map = {};
      filteredEvents.forEach((e) => {
        const pid = e?.Patient?.patientId;
        if (!pid) return;
        (map[pid] ||= []).push(e);
      });
      setEventsByPatient(map);
    };

    loadEvents();
    const interval = setInterval(loadEvents, 5000);

    return () => {
      disposed = true;
      clearInterval(interval);
      ctrl.abort(); // Evita "Network Error" al desmontar/navegar
    };
    // Dependencias: usa props/flags estables para evitar rerenders inútiles
  }, [patients, user?.isAdmin, selectCenter?.centerId, reloadEvents]);

  const handleDismissEvent = async (eventId) => {
    try {
      await markAsReadEvent(eventId);
      setDismissedEventIds((prev) => [...prev, eventId]);
      setReloadEvents((v) => v + 1);
    } catch (err) {
      console.error('Error marcando evento como leído', err);
    }
  };

  const translateEventName = (name, t) => {
    switch (name) {
      case 'SHOCK':
        return t('Pulsaciones anormales');
      case 'LOW_BATTERY':
        return t('Low battery');
      case 'FALLDOWN':
        return t('Fall');
      case 'GEO_FENCE':
        return t('Geofence notice');
      case 'MEDICINE_REMINDER':
        return t('Medication reminder');
      case 'OXYGEN':
        return t('Low oxygen saturation');
      case 'BLOOD_PRESSURE':
        return t('Blood pressure alert');
      case 'TEMPERATURE':
        return t('Temperature Alert');
      case 'POWER_OFF':
        return t('Off');
      case 'WATCH_REMOVED':
        return t('Detached');
      case 'WATCH_CONNECTED':
        return t('Connected');
      case 'WATCH_DISCONNECTED':
        return t('Offline');
      default:
        return t(name);
    }
  };

  const [inputUser, setInputUser] = useState(null);
  const [cacheBuster] = useState(Date.now());

  const handleOpenGeoFence = (patient) => {
    openViewModal(patient, 'smartwatch');
  };

  // Cargar pacientes (blindado: abort + silencioso)
  useEffect(() => {
    let disposed = false;
    const ctrl = new AbortController();

    const loadPacients = async () => {
      const patientList = await getAllPacients({ signal: ctrl.signal, silent: true }); // no rompe UI si falla
      if (disposed) return;

      let activos = (patientList || []).filter(
        (p) => !p?.deletedAt || p.deletedAt === '' || p.deletedAt === null
      );

      if (user && selectCenter && !user.isAdmin && user.role !== 'corporacion' && selectCenter.centerId) {
        activos = activos.filter((p) => p.centerId === selectCenter.centerId);
      }

      setPatients(activos);
    };

    loadPacients();
    return () => {
      disposed = true;
      ctrl.abort(); // evita "Network Error" al desmontar/navegar
    };
  }, [user?.isAdmin, user?.role, selectCenter?.centerId]);

  /* =============================== FILTRO NOMBRE/APELLIDO =============================== */

  // --- Filtro en vivo por nombre/apellido ---
  const [filterField, setFilterField] = useState('name');     // 'name' | 'lastname'
  const [filterText, setFilterText] = useState('');
  const [debouncedText, setDebouncedText] = useState('');

  // elimina acentos, trim y pasa a minúsculas
  const norm = (s) =>
    (s ?? '')
      .toString()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();

  // debounce suave para no recalcular en cada keypress
  useEffect(() => {
    const id = setTimeout(() => setDebouncedText(filterText), 160);
    return () => clearTimeout(id);
  }, [filterText]);

  // mapea los posibles nombres de campo en tu modelo
  const pickField = (p, field) => {
    if (field === 'name') {
      // prioriza tu esquema real
      return p.name ?? p.firstName ?? p.nombre ?? p.patientName ?? '';
    }
    // lastname
    return p.lastname ?? p.lastName ?? p.apellidos ?? p.surname ?? p.last_name ?? '';
  };

  // Lista filtrada (memoizada)
  const filteredPatients = useMemo(() => {
    if (!Array.isArray(patients) || !debouncedText) return patients || [];
    const q = norm(debouncedText);
    return patients.filter((p) => norm(pickField(p, filterField)).includes(q));
  }, [patients, debouncedText, filterField]);

  // Mostrar barra de búsqueda solo si hay > 1 paciente asignado al usuario
  const showSearchBar = Array.isArray(patients) && patients.length > 1;

  /* =============================== COLUMNS CON LISTA FILTRADA =============================== */

  const columns = useMemo(() => {
    const cols = Array.from({ length: columnCount }, () => []);
    const source = Array.isArray(filteredPatients) ? filteredPatients : [];

    const mapped = source.map((p) => {
      const rawEvents = eventsByPatient[p.patientId] ?? [];
      let unreadEvents = rawEvents.filter((e) => !e.read && !dismissedEventIds.includes(e.eventId));

      // Agrupar TEMPERATURE: máximo 1 por hora
      const tempEvents = unreadEvents.filter((e) => e.name === 'TEMPERATURE');
      if (tempEvents.length > 0) {
        const filteredTempEvents = [];
        tempEvents
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
          .forEach((ev) => {
            const evHour = new Date(ev.createdAt).setMinutes(0, 0, 0);
            if (!filteredTempEvents.some((fEv) => new Date(fEv.createdAt).setMinutes(0, 0, 0) === evHour)) {
              filteredTempEvents.push(ev);
            }
          });
        unreadEvents = [...unreadEvents.filter((e) => e.name !== 'TEMPERATURE'), ...filteredTempEvents];
      }

      const heartRateVal = p?.heartRate ?? p?.SmartWatch?.lastHeartRate ?? p?.vitals?.heartRate ?? null;
      const oxygenVal = p?.oxygen ?? p?.SmartWatch?.lastOxygen ?? p?.vitals?.oxygen ?? null;

      const [bloodPressure1, bloodPressure2] = getBloodPressurePair(
        p?.bloodPressure ?? p?.SmartWatch?.lastBloodPressure ?? p?.vitals?.bloodPressure
      );

      // ← NUEVO: flag global para saber si existe algún histórico
      const hasHistorical =
        heartRateVal != null ||
        oxygenVal != null ||
        bloodPressure1 != null ||
        bloodPressure2 != null;

      const highlight = {
        heartRate: !!unreadEvents.find((e) => e.name === 'SHOCK'),
        oxygen: !!unreadEvents.find((e) => e.name === 'OXYGEN'),
        bloodPressure: !!unreadEvents.find((e) => e.name === 'BLOOD_PRESSURE'),
      };
      const vitals = { heartRate: heartRateVal, oxygen: oxygenVal, bloodPressure1, bloodPressure2, highlight };

      const criticalName = mostCriticalEventName(unreadEvents);
      const cardBg = criticalName ? eventTypeColors[criticalName] : 'white';

      let avatarUrl =
        p.photoPatient?.url ||
        p?.photoPatient?.[0]?.url ||
        (Array.isArray(p?.photoPatient) ? p.photoPatient.find((f) => f.url)?.url : null);

      if (!avatarUrl) {
        const url = `https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/${p.photoPatient}`;
        const param = p.photoUpdatedAt ? new Date(p.photoUpdatedAt).getTime() : cacheBuster;
        avatarUrl = `${url}?v=${param}`;
      }

      return {
        id: p.patientId,
        name: `${p.name} ${p.lastname ?? ''}`.trim(),
        avatar: avatarUrl,
        events: unreadEvents.map((e) => ({ ...e, id: e.eventId, type: e.name, title: e.title || e.name })),
        vitals,
        contact: { name: p.contactName, phone: p.phoneContact, email: p.emailContact },
        cardBg,
        priority: priority(criticalName),
        fullPatient: p,
        hasHistorical, // ← NUEVO
      };
    });

    mapped.sort((a, b) => (a.priority !== b.priority ? a.priority - b.priority : b.events.length - a.events.length));
    mapped.forEach((p, idx) => cols[idx % columnCount].push(p));
    return cols;
  }, [
    filteredPatients,          // <- usar la lista filtrada
    eventsByPatient,
    dismissedEventIds,
    columnCount,
    mostCriticalEventName,
    eventTypeColors,
    priority,
    cacheBuster
  ]);

  const [selectedPatient, setSelectedPatient] = useState(null);
  const [isOpenView, setIsOpenView] = useState(false);
  const [isOpenEdit, setIsOpenEdit] = useState(false);

  const openViewModal = (patient, tab = null) => {
    setSelectedPatient(patient);
    setModalInitialTab(tab);
    setIsOpenView(true);
  };
  const openEditModal = (patient) => {
    setInputUser(patient);
    setSelectedPatient(patient);
    setIsOpenEdit(true);
  };
  const closeModal = () => {
    setSelectedPatient(null);
    setIsOpenView(false);
    setIsOpenEdit(false);
  };

  const getEventMainValue = (ev) => {
    switch (ev.type) {
      case 'SHOCK':
        return ev.value?.heartRate ? `${ev.value.heartRate} BPM` : '';
      case 'OXYGEN':
        return ev.value?.oxygen ? `${ev.value.oxygen} %` : '';
      case 'BLOOD_PRESSURE':
        return ev.value?.bloodPressure
          ? `${ev.value.bloodPressure.SYSTOLIC}/${ev.value.bloodPressure.DIASTOLIC} mmHg`
          : '';
      case 'GEO_FENCE':
        if (ev.value?.distance) {
          const userLocale = (ev.Patient && ev.Patient.User && ev.Patient.User.language) || 'es-ES';
          const distanciaNum = Number(ev.value.distance);
          const distanciaFormateada = !isNaN(distanciaNum)
            ? distanciaNum.toLocaleString(userLocale, {
                minimumFractionDigits: 0,
                maximumFractionDigits: 0,
                useGrouping: true,
              })
            : ev.value.distance;
          return `${distanciaFormateada} ${t('Meters outside')}`;
        }
        return '';
      case 'MEDICINE_REMINDER':
        return ev.value?.reminderText || '';
      case 'TEMPERATURE':
        return ev.value?.temperature ? `${ev.value.temperature} ºC` : '';
      case 'LOW_BATTERY':
        return ev.value?.powerPercentage ? `${ev.value.powerPercentage} %` : '';
      default:
        return '';
    }
  };

  return (
    <Box position="relative" w="100%" minH="100vh" bgSize="cover" bgPosition="center" bgRepeat="no-repeat" overflowX="hidden">
      {/* Overlay glass */}
      <Box position="absolute" inset="0" bg="rgba(255, 255, 255, 0.2)" backdropFilter="blur(12px)" zIndex={0} />

      {/* Contenido */}
      <Box p={{ base: 2, md: 4 }} position="relative" zIndex={1}>

      {/* Filtros Nombre/Apellido */}
      {showSearchBar && (
        <Box mb={4}>
          <HStack spacing={3} align="center">
            <Select
              value={filterField}
              onChange={(e) => setFilterField(e.target.value)}
              maxW="170px"
            >
              <option value="name">{t('Name')}</option>
              <option value="lastname">{t('Surname')}</option>
            </Select>

            <InputGroup maxW={{ base: '100%', md: '320px' }}>
              <Input
                placeholder={
                  filterField === 'name'
                    ? `${t('Search by name')}…`
                    : `${t('Search by surname')}…`
                }
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                autoComplete="off"
                pr="2.5rem" // espacio para el icono interno
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && filterText) setFilterText('');
                }}
              />

              <InputRightElement>
                {filterText ? (
                  <IconButton
                    aria-label={t('Clear search')}
                    size="sm"
                    variant="ghost"
                    icon={<CloseIcon boxSize={3} />}
                    onClick={() => setFilterText('')}
                  />
                ) : (
                  <span style={{ pointerEvents: 'none' }}>
                    <SearchIcon color="gray.400" />
                  </span>
                )}
              </InputRightElement>
            </InputGroup>
          </HStack>

          {Array.isArray(patients) && patients.length > 0 && filteredPatients.length === 0 && (
            <Text mt={2} fontSize="sm" color="gray.500">
              {t('Sin resultados')}: “{filterText}”
            </Text>
          )}
        </Box>
      )}

        <Flex gap={4} align="flex-start">
          {columns.map((col, ci) => (
            <Stack key={ci} flex="1" spacing={8} minW={0}>
              {col.map((p) => (
                <Box key={p.id} width="100%">
                  {/* Card principal */}
                  <Box
                    bg={p.cardBg}
                    borderRadius="xl"
                    position="relative"
                    boxShadow="0 10px 24px 0px rgba(10, 24, 50, 0.32)"
                    minH="180px"
                    p={3}
                    mb={2}
                  >
                    {/* Editar */}
                    <IconButton
                      size="sm"
                      icon={<FaCog />}
                      aria-label="editar paciente"
                      position="absolute"
                      top="12px"
                      left="12px"
                      bg="whiteAlpha.900"
                      _hover={{ bg: 'teal.200' }}
                      boxShadow="md"
                      zIndex={3}
                      onClick={() => openEditModal(p.fullPatient)}
                    />
                    {/* Eventos */}
                    {p.events.length > 0 && (
                      <IconButton
                        size="sm"
                        icon={<FaExclamationTriangle />}
                        aria-label="mostrar eventos"
                        position="absolute"
                        top="12px"
                        right="12px"
                        bg="whiteAlpha.900"
                        _hover={{ bg: 'orange.200' }}
                        boxShadow="md"
                        zIndex={3}
                        onClick={() => toggleCardEvents(p.id)}
                      />
                    )}

                    {/* Avatar + nombre + estado */}
                    <Box
                      width="100%"
                      display="flex"
                      flexDirection="column"
                      alignItems="center"
                      justifyContent="center"
                      flex="1"
                      minH="120px"
                      pt={4}
                    >
                      <Avatar
                        boxSize="100px"
                        src={p.avatar}
                        onError={(e) => {
                          e.target.src = 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';
                        }}
                        cursor="pointer"
                        onClick={() => openViewModal(p.fullPatient)}
                        mb={4}
                        zIndex={2}
                        border="3px solid #fff"
                        bg="gray.200"
                        boxShadow="md"
                        objectFit="cover"
                        _hover={{ transform: 'scale(1.08)', transition: 'filter 0.3s, transform 0.3s' }}
                      />
                      <Heading
                        as="button"
                        fontSize={{ base: 'xl', md: '2xl', lg: '2.5xl' }}
                        fontWeight="bold"
                        color="black"
                        bg="transparent"
                        border="none"
                        _hover={{ textDecoration: 'underline', cursor: 'pointer' }}
                        onClick={() => openViewModal(p.fullPatient)}
                        mt={2}
                        mb={2}
                        textAlign="center"
                        maxW="90%"
                        isTruncated
                      >
                        {p.name}
                      </Heading>

                      {/* Contenedor con altura fija para uniformar tarjetas */}
                      <Box
                        mt={2}
                        mb={0}
                        minH={{ base: '64px', md: '36px' }}   // 2 líneas en móvil, 1 en desktop
                        display="flex"
                        alignItems="center"
                        justifyContent="center"
                      >
                        <Flex gap={2} wrap="wrap" justify="center" align="center">
                          {/* Reloj */}
                          {p.fullPatient?.SmartWatch?.imei && (
                            <Tag
                              as="button"
                              onClick={() => openViewModal(p.fullPatient, 'smartwatch')}
                              title={t('Smartwatch')}
                              aria-label={t('Smartwatch')}
                              cursor="pointer"
                              _hover={{ transform: 'scale(1.03)', filter: 'brightness(1.05)' }}
                              transition="transform .15s ease, filter .15s ease"
                              size="md"
                              px={2}
                              py={2}
                              borderRadius="full"
                              variant="solid"
                              bgColor={p.fullPatient?.SmartWatch?.connectionStatus ? 'green' : 'red'}
                              color="white"
                              fontWeight="normal"
                              fontSize="sm"
                              minW="110px"
                              justifyContent="center"
                            >
                              <TagLeftIcon as={IoWatch} boxSize="18px" />
                              <TagLabel>
                                {p.fullPatient?.SmartWatch?.connectionStatus ? t('Active') : t('Inactive')}
                              </TagLabel>
                            </Tag>
                          )}

                          {/* Botón de emergencia */}
                          {p.fullPatient?.EmergencyButton?.imei && (
                            <Tag
                              as="button"
                              onClick={() => openViewModal(p.fullPatient, 'emergencybutton')}
                              title={t('Emergency button')}
                              aria-label={t('Emergency button')}
                              cursor="pointer"
                              _hover={{ transform: 'scale(1.03)', filter: 'brightness(1.05)' }}
                              transition="transform .15s ease, filter .15s ease"
                              size="md"
                              px={2}
                              py={2}
                              borderRadius="full"
                              variant="solid"
                              bgColor={p.fullPatient?.EmergencyButton?.connectionStatus ? 'green' : 'red'}
                              color="white"
                              fontWeight="normal"
                              fontSize="sm"
                              minW="110px"
                              justifyContent="center"
                            >
                              <TagLeftIcon as={BsFillRecordBtnFill} boxSize="18px" />
                              <TagLabel>
                                {p.fullPatient?.EmergencyButton?.connectionStatus ? t('Active') : t('Inactive')}
                              </TagLabel>
                            </Tag>
                          )}
                        </Flex>
                      </Box>
                    </Box>
                  </Box>

                  {/* Lista de eventos expandida */}
                  {expandedIds.includes(p.id) && (
                    <Stack mb={2}>
                      {p.events
                        .slice()
                        .sort((a, b) => {
                          const priA = priority(a.type);
                          const priB = priority(b.type);
                          if (priA !== priB) return priA - priB;
                          const dateA = new Date(a.createdAt || a.timestamp || 0);
                          const dateB = new Date(b.createdAt || b.timestamp || 0);
                          return dateB - dateA;
                        })
                        .map((ev) => (
                          <Box
                            key={ev.id}
                            bg={eventTypeColors[ev.type]}
                            p={4}
                            borderRadius="2xl"
                            minH="100px"
                            display="flex"
                            flexDirection="column"
                            justifyContent="space-between"
                          >
                            <Flex align="center" mb={1} w="100%" position="relative" justify="space-between">
                              <Box>
                                {ev.type === 'GEO_FENCE' && (
                                  <IconButton
                                    icon={<FaMapMarkerAlt />}
                                    size="sm"
                                    variant="ghost"
                                    colorScheme="whiteAlpha"
                                    aria-label="Ver geovalla"
                                    onClick={() => handleOpenGeoFence(p.fullPatient)}
                                    _hover={{ bg: 'whiteAlpha.300' }}
                                    border="1px solid #fff"
                                    borderRadius="full"
                                    bg="rgba(255,255,255,0.18)"
                                    boxShadow="md"
                                  />
                                )}
                              </Box>
                              <Box>
                                <IconButton
                                  icon={<FaEye />}
                                  size="sm"
                                  variant="ghost"
                                  colorScheme="whiteAlpha"
                                  aria-label="marcar leído"
                                  onClick={() => handleDismissEvent(ev.id)}
                                  _hover={{ bg: 'whiteAlpha.300' }}
                                  border="1px solid #fff"
                                  borderRadius="full"
                                  bg="rgba(255,255,255,0.18)"
                                  boxShadow="md"
                                />
                              </Box>
                            </Flex>

                            <Box w="100%" mb={2}>
                              <Text
                                fontSize="2xl"
                                fontWeight="bold"
                                color="#fff"
                                letterSpacing={1}
                                textAlign="center"
                                maxW="90%"
                                mx="auto"
                                overflow="hidden"
                                textOverflow="ellipsis"
                                whiteSpace="nowrap"
                              >
                                {translateEventName(ev.type, t)}
                              </Text>
                            </Box>

                            <Text
                              fontSize="xl"
                              fontWeight="bold"
                              color="#fff"
                              textAlign="center"
                              mb={2}
                              maxW="90%"
                              mx="auto"
                              overflow="hidden"
                              textOverflow="ellipsis"
                              whiteSpace="nowrap"
                            >
                              {getEventMainValue(ev)}
                            </Text>

                            <Flex justify="space-between" align="center" mt={2}>
                              <Text fontSize="sm" color="#fff">
                                {ev.createdAt ? convertDateAndTimeNow(ev.createdAt) : ''}
                              </Text>
                              <Text fontSize="sm" color="#fff" opacity={0.9}>
                                {ev.createdAt ? t('hace') + ' ' + calculateTimePassed(ev.createdAt) : ''}
                              </Text>
                            </Flex>
                          </Box>
                        ))}
                    </Stack>
                  )}

                  {/* VITALES */}
                  <Box
                    bg="teal.400"
                    color="white"
                    py={{ base: 3, md: 6 }}
                    px={{ base: 2, md: 8 }}
                    borderRadius="xl"
                    boxShadow="0 10px 24px 0px rgba(10, 24, 50, 0.32)"
                    mb={2}
                    minH={{ base: 'auto', md: '150px' }}
                    width="100%"
                    maxW="600px"
                    mx="auto"
                  >
                    <Flex direction="row" align="center" justify="space-between" width="100%" gap={2} overflowX="auto" minH="90px">
                      {/* Heart rate */}
                      <Box flex="1" minW="0" maxW="150px" textAlign="center" px={2}>
                        <Image
                          src="/heartRate.png"
                          boxSize={{ base: 10, md: 12 }}
                          mb={1}
                          mx="auto"
                          cursor={p.hasHistorical ? 'pointer' : 'default'}
                          transition="transform .15s ease, filter .15s ease"
                          _hover={p.hasHistorical ? { transform: 'scale(1.06)', filter: 'brightness(1.05)' } : undefined}
                          onClick={
                            p.hasHistorical
                              ? () => {
                                  window.__historicalFocusMetric = 'heartRate';
                                  openViewModal(p.fullPatient, 'historical');
                                  setTimeout(() => {
                                    window.dispatchEvent(new CustomEvent('historical-focus', { detail: { metric: 'heartRate' } }));
                                  }, 300);
                                }
                              : undefined
                          }
                        />
                        <Text
                          color={colorHeartRate(p.vitals.heartRate)}
                          fontWeight={
                            p.vitals.highlight?.heartRate || colorHeartRate(p.vitals.heartRate) !== COLOR_NORMAL
                              ? 'normal'
                              : undefined
                          }
                          fontSize="md"
                          isTruncated
                        >
                          {p.vitals.heartRate ?? '- / -'}
                        </Text>
                        <Text fontSize={{ base: 'xs', md: 'sm' }} isTruncated>
                          {t('Pulsations')}
                        </Text>
                      </Box>

                      {/* Oxygen */}
                      <Box flex="1" minW="0" maxW="150px" textAlign="center" px={2}>
                        <Image
                          src="/sato2.png"
                          boxSize={{ base: 10, md: 12 }}
                          mb={1}
                          mx="auto"
                          cursor={p.hasHistorical ? 'pointer' : 'default'}
                          transition="transform .15s ease, filter .15s ease"
                          _hover={p.hasHistorical ? { transform: 'scale(1.06)', filter: 'brightness(1.05)' } : undefined}
                          onClick={
                            p.hasHistorical
                              ? () => {
                                  window.__historicalFocusMetric = 'oxygen';
                                  openViewModal(p.fullPatient, 'historical');
                                  setTimeout(() => {
                                    window.dispatchEvent(new CustomEvent('historical-focus', { detail: { metric: 'oxygen' } }));
                                  }, 300);
                                }
                              : undefined
                          }
                        />
                        <Text
                          color={colorOxygen(p.vitals.oxygen)}
                          fontWeight={
                            p.vitals.highlight?.oxygen || colorOxygen(p.vitals.oxygen) !== COLOR_NORMAL
                              ? 'normal'
                              : undefined
                          }
                          fontSize="md"
                          isTruncated
                        >
                          {p.vitals.oxygen ?? '- / -'}
                        </Text>
                        <Text fontSize={{ base: 'xs', md: 'sm' }} isTruncated>
                          {t('Oxygen')}
                        </Text>
                      </Box>

                      {/* Blood pressure */}
                      <Box flex="1" minW="0" maxW="150px" textAlign="center" px={2}>
                        <Image
                          src="/bloodPressure.png"
                          boxSize={{ base: 10, md: 12 }}
                          mb={1}
                          mx="auto"
                          cursor={p.hasHistorical ? 'pointer' : 'default'}
                          transition="transform .15s ease, filter .15s ease"
                          _hover={p.hasHistorical ? { transform: 'scale(1.06)', filter: 'brightness(1.05)' } : undefined}
                          onClick={
                            p.hasHistorical
                              ? () => {
                                  window.__historicalFocusMetric = 'bloodPressure';
                                  openViewModal(p.fullPatient, 'historical');
                                  setTimeout(() => {
                                    window.dispatchEvent(new CustomEvent('historical-focus', { detail: { metric: 'bloodPressure' } }));
                                  }, 300);
                                }
                              : undefined
                          }
                        />
                        <Text
                          color={colorBloodPressure(p.vitals.bloodPressure1, p.vitals.bloodPressure2)}
                          fontWeight={
                            p.vitals.highlight?.bloodPressure ||
                            colorBloodPressure(p.vitals.bloodPressure1, p.vitals.bloodPressure2) !== COLOR_NORMAL
                              ? 'normal'
                              : undefined
                          }
                          fontSize="md"
                          isTruncated
                        >
                          {p.vitals.bloodPressure1 ?? '-'} / {p.vitals.bloodPressure2 ?? '-'}
                        </Text>
                        <Text fontSize={{ base: 'xs', md: 'sm' }} isTruncated>
                          {t('Pressure')}
                        </Text>
                      </Box>
                    </Flex>
                  </Box>

                  {/* Contacto */}
                  <Flex
                    bg="gray.700"
                    color="white"
                    p={3}
                    borderRadius="xl"
                    boxShadow="0 10px 24px 0px rgba(10, 24, 50, 0.32)"
                    mt={2}
                    minH="160px"
                    align="center"
                    justify="center"
                    direction="column"
                    width="100%"
                  >
                    <Text fontSize="xl" fontWeight="bold" mb={2} textAlign="center">
                      {t('Contact')}
                    </Text>
                    <Stack spacing={1} align="center" width="100%">
                      <Text
                        as="span"
                        fontWeight="normal"
                        textAlign="center"
                        maxW="90%"
                        overflow="hidden"
                        textOverflow="ellipsis"
                        whiteSpace="nowrap"
                        width="100%"
                        display="block"
                      >
                        {p.contact.name || '--'}
                      </Text>

                      {p.contact.email ? (
                        <Link
                          as="a"
                          href={`mailto:${p.contact.email}`}
                          color="teal.200"
                          fontWeight="normal"
                          _hover={{ textDecoration: 'underline', color: 'teal.100' }}
                          maxW="90%"
                          overflow="hidden"
                          textOverflow="ellipsis"
                          whiteSpace="nowrap"
                          width="100%"
                          display="block"
                          textAlign="center"
                        >
                          {p.contact.email}
                        </Link>
                      ) : (
                        <Text
                          as="span"
                          fontWeight="normal"
                          textAlign="center"
                          maxW="90%"
                          overflow="hidden"
                          textOverflow="ellipsis"
                          whiteSpace="nowrap"
                          width="100%"
                          display="block"
                        >
                          --
                        </Text>
                      )}

                      {/* Teléfono del familiar: click-to-call en móviles */}
                      {p.contact.phone ? (
                        canDeviceMakeCalls ? (
                          <HStack spacing={2} justify="center">
                            <Link
                              as="a"
                              href={`tel:${String(p.contact.phone).replace(/[^\d+]/g, '')}`}
                              color="teal.200"
                              _hover={{ textDecoration: 'underline', color: 'teal.100' }}
                            >
                              {p.contact.phone}
                            </Link>
                            <Link
                              as="a"
                              href={`tel:${String(p.contact.phone).replace(/[^\d+]/g, '')}`}
                              color="teal.200"
                              aria-label={t('Call')}
                              _hover={{ color: 'teal.100' }}
                            >
                              <BsFillTelephoneForwardFill />
                            </Link>
                          </HStack>
                        ) : (
                          <Text
                            as="span"
                            fontWeight="normal"
                            textAlign="center"
                            maxW="90%"
                            overflow="hidden"
                            textOverflow="ellipsis"
                            whiteSpace="nowrap"
                            width="100%"
                            display="block"
                          >
                            {p.contact.phone}
                          </Text>
                        )
                      ) : (
                        <Text
                          as="span"
                          fontWeight="normal"
                          textAlign="center"
                          maxW="90%"
                          overflow="hidden"
                          textOverflow="ellipsis"
                          whiteSpace="nowrap"
                          width="100%"
                          display="block"
                        >
                          --
                        </Text>
                      )}
                    </Stack>
                  </Flex>
                </Box>
              ))}
            </Stack>
          ))}
        </Flex>
      </Box>

      {selectedPatient && (
        <>
          <ViewPatientModal
            isOpen={isOpenView}
            onClose={closeModal}
            patient={selectedPatient}
            isReload={false}
            setIsReload={() => {}}
            initialTab={modalInitialTab}
          />
          <FormModalPatient
            isOpen={isOpenEdit}
            onClose={closeModal}
            setInputUser={setInputUser}
            inputUser={inputUser}
            isUpdate={true}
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
