// FRONTEND - src/pages/Home.js

import {
  Box,
  Flex,
  Avatar,
  Heading,
  IconButton,
  Stack,
  Text,
  Link,
  Tag,
  TagLabel,
  TagLeftIcon,
  HStack,
  Select,
  Input,
  InputGroup,
  InputRightElement,
  usePrefersReducedMotion,
  Icon,
  useToast,
  Tooltip
} from '@chakra-ui/react';
import {
  TbBatteryVerticalOff,
  TbBatteryVertical,
  TbBatteryVertical1,
  TbBatteryVertical2,
  TbBatteryVertical3,
  TbBatteryVertical4,
  TbBatteryVerticalFilled,
} from "react-icons/tb";
import { keyframes } from '@emotion/react';
import { SearchIcon, CloseIcon } from '@chakra-ui/icons';
import { FaCog, FaEye, FaExclamationTriangle, FaMapMarkerAlt } from 'react-icons/fa';
import { IoWatch, IoPulseSharp } from 'react-icons/io5';
import { LiaHeartbeatSolid } from "react-icons/lia";
import { BsFillTelephoneForwardFill } from 'react-icons/bs';
import { IoMdWatch } from 'react-icons/io';
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { getAllPacients } from '../services/PatientServices';
import { getAllEventsNotRead, markAsReadEvent } from '../services/EventServices';
import { ViewPatientModal } from '../components/patients/modal/ViewPatientModal';
import { FormModalPatient } from '../components/patients/modal/FormModalPatient';
import { useTranslation } from 'react-i18next';
import { convertDateAndTimeNow } from '../utils/ConvertDateNow';
import { calculateTimePassed } from '../utils/CalculateTimePassed';
import { useSelector } from 'react-redux';
// import useBattery from '../hooks/useBattery';
// import BatteryBadge from '../components/BatteryBadge';

/* ============================================================================
 *  CONSTANTES (fuera del componente)
 * ========================================================================== */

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

const COLOR_NORMAL = '#85f895ff';
const COLOR_WARN = '#ffb84dff';
const COLOR_DANGER = '#c51b21ea';

/* ----- colores/estados para vitales ----- */
function colorHeartRate(hr) {
  if (hr == null) return COLOR_NORMAL;
  if (hr < 50 || hr >= 120) return COLOR_DANGER;
  if ((hr >= 50 && hr < 60) || (hr >= 100 && hr < 120)) return COLOR_WARN;
  return COLOR_NORMAL;
}

function colorOxygen(spo2) {
  if (spo2 == null) return COLOR_NORMAL;
  if (spo2 < 90) return COLOR_DANGER;
  if (spo2 >= 90 && spo2 < 95) return COLOR_WARN;
  return COLOR_NORMAL;
}

function colorBloodPressure(sys, dia) {
  if (sys == null) return COLOR_NORMAL;
  if (sys < 80 || sys >= 140) return COLOR_DANGER;
  if ((sys >= 80 && sys < 90) || (sys >= 120 && sys < 140)) return COLOR_WARN;
  return COLOR_NORMAL;
}

/* ----- animación “latido” ----- */
const PULSE_PERIOD_MS = 3000;
const PULSE_SCALE = 1.2;

const pulseKF = keyframes`
  0%   { transform: scale(1); }
  50%  { transform: scale(${PULSE_SCALE}); }
  100% { transform: scale(1); }
`;

/* ----- util batería (lectura + color + icono) ----- */
// Lectura directa del backend (tu back usa SmartWatch.powerPercentage)
const readBattery = (p) =>
  p?.SmartWatch?.powerPercentage ?? null;

// Semáforo de color específico para batería
const colorBattery = (percent) => {
  if (percent == null) return COLOR_NORMAL;
  if (percent <= 15) return COLOR_DANGER; // <=15%
  if (percent <= 40) return COLOR_WARN;   // 16–40%
  return COLOR_NORMAL;                    // >40%
};

// Selector del icono según porcentaje y conexión
const pickBatteryIcon = (percent, isOnline) => {
  if (!isOnline) return TbBatteryVerticalOff;     // reloj desconectado
  if (percent == null) return TbBatteryVerticalOff;
  if (percent <= 15) return TbBatteryVertical;    // 0–15%
  if (percent <= 40) return TbBatteryVertical1;   // 16–40%
  if (percent <= 60) return TbBatteryVertical2;   // 41–60%
  if (percent <= 80) return TbBatteryVertical3;   // 61–80%
  if (percent <= 95) return TbBatteryVertical4;   // 81–95%
  return TbBatteryVerticalFilled;                 // 96–100%
};

/* ============================================================================
 *  COMPONENTE
 * ========================================================================== */

export const Home = () => {
  const { user } = useSelector((state) => state.auth);
  const { selectCenter } = useSelector((state) => state.selectedCenter);
  const prefersReducedMotion = usePrefersReducedMotion();
  const toast = useToast();

  const isAdmin = !!user?.isAdmin;
  const userRole = user?.role ?? null;
  const centerId = selectCenter?.centerId ?? null;

  // const canDeviceMakeCalls = useMemo(() => {
  //   if (typeof navigator === 'undefined') return false;
  //   const ua = navigator.userAgent || navigator.vendor || '';
  //   return /Android|iPhone|iPod|Windows Phone|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  // }, []);

  const eventTypePriorityOrder = useMemo(() => EVENT_TYPE_PRIORITY_ORDER, []);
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
  const { t } = useTranslation();

  const mostCriticalEventName = useCallback(
    (events) => {
      if (!events.length) return null;
      return events.reduce((prev, curr) => (priority(curr.name) < priority(prev.name) ? curr : prev)).name;
    },
    [priority]
  );

  const getBloodPressurePair = (bpRaw) => {
    if (!bpRaw) return [null, null];
    if (typeof bpRaw === 'string') {
      const parts = bpRaw.split('/');
      if (parts.length === 2) return [Number(parts[0]), Number(parts[1])];
      try {
        bpRaw = JSON.parse(bpRaw);
        console.log("🚀 ~ getBloodPressurePair ~ bpRaw:", bpRaw)
      } catch {
        return [null, null];
      }
    }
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
  
  const VITALS_POLL_MS = 30_000; // 30s (súbelo/bájalo a tu gusto)

  // ----------- función reutilizable: trae pacientes (y por tanto vitals) -----------
  const fetchPatientsAndVitals = useCallback(async (abortSignal) => {
    // Carga de pacientes desde el backend
    const patientList = await getAllPacients({ signal: abortSignal, silent: true });

    // mismos filtros que ya usabas:
    let activos = (patientList || []).filter(
      (p) => !p?.deletedAt || p.deletedAt === '' || p.deletedAt === null
    );

    if (!isAdmin && userRole !== 'corporacion' && centerId) {
      activos = activos.filter((p) => p.centerId === centerId);
    }

    setPatients(activos);
  }, [isAdmin, userRole, centerId]);

  // --- Bocadillo que se muestra en hover y también al hacer click durante 1.2s
  const BatteryBubble = ({ label, icon, color = 'gray.700', boxSize = { base: 6, md: 7 } }) => {
    const [open, setOpen] = React.useState(false);

    const handleClick = () => {
      setOpen(true);
      window.clearTimeout((BatteryBubble._t ||= 0));
      BatteryBubble._t = window.setTimeout(() => setOpen(false), 1200);
    };

    // Si open=true, forzamos la apertura; si no, dejamos que funcione solo en hover
    const isOpenProp = open ? true : undefined;

    return (
      <Tooltip
        label={label}
        placement="top"
        hasArrow
        // 👇 Hace que el Tooltip envuelva al hijo con un <span> con ref válida
        shouldWrapChildren
        isOpen={isOpenProp}
      >
        {/* Un contenedor "button" con ref estable para el anclaje */}
        <Box
          as="button"
          type="button"
          onClick={handleClick}
          display="inline-flex"
          alignItems="center"
          justifyContent="center"
          p={0}
          bg="transparent"
          _hover={{}}
        >
          <Icon
            as={icon}
            boxSize={boxSize}
            color={color}
            aria-label="Nivel de batería"
            cursor="pointer"
          />
        </Box>
      </Tooltip>
    );
  };

  // ----------- polling de vitals (pulsaciones/oxígeno/presión) -----------
  useEffect(() => {
    let intervalId;

    // ⚡ función que ya usas para traer pacientes + últimos vitals
    const refreshVitals = async () => {
      try {
        await fetchPatientsAndVitals(); // reutilizamos la función común
      } catch (e) {
        console.error('Refresh vitals failed', e);
      }
    };

    // Arranque inicial
    refreshVitals();

    // Pausar cuando la pestaña está oculta (ahorra CPU/red)
    const handleVisibility = () => {
      if (document.hidden) {
        if (intervalId) { clearInterval(intervalId); intervalId = null; }
      } else {
        // refresco inmediato al volver
        refreshVitals();
        // reanudar intervalo
        if (!intervalId) intervalId = setInterval(refreshVitals, VITALS_POLL_MS);
      }
    };

    // Refrescar al recuperar foco (por si no cambió visibility)
    const handleFocus = () => refreshVitals();

    // Crear intervalo si la pestaña está visible
    if (!document.hidden) {
      intervalId = setInterval(refreshVitals, VITALS_POLL_MS);
    }

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocus);

    return () => {
      if (intervalId) clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleFocus);
    };
  }, [fetchPatientsAndVitals /* deps mínimas: nada que cambie cada render; si usas tokens/filters, inclúyelos */]);
  
  // ----------- polling de eventos (5s) -----------
  useEffect(() => {
    let disposed = false;
    const ctrl = new AbortController();

    const loadEvents = async () => {
      const events = await getAllEventsNotRead({ signal: ctrl.signal, silent: true });
      if (disposed) return;

      let filteredEvents = Array.isArray(events) ? events : [];

      if (!isAdmin && centerId) {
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
      ctrl.abort();
    };
  }, [patients, isAdmin, centerId, reloadEvents]);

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
      case 'SHOCK': return t('Pulsaciones anormales');
      case 'LOW_BATTERY': return t('Low battery');
      case 'FALLDOWN': return t('Fall');
      case 'GEO_FENCE': return t('Geofence notice');
      case 'MEDICINE_REMINDER': return t('Medication reminder');
      case 'OXYGEN': return t('Low oxygen saturation');
      case 'BLOOD_PRESSURE': return t('Blood pressure alert');
      case 'TEMPERATURE': return t('Temperature Alert');
      case 'POWER_OFF': return t('Off');
      case 'WATCH_REMOVED': return t('Detached');
      case 'WATCH_CONNECTED': return t('Connected');
      case 'WATCH_DISCONNECTED': return t('Offline');
      default: return t(name);
    }
  };

  const [inputUser, setInputUser] = useState(null);

  const handleOpenGeoFence = (patient) => {
    openViewModal(patient, 'geolocation');
  };

  const openHistoricalGraph = (patient, metric) => {
    window.__historicalFocusMetric = metric;
    openViewModal(patient, 'historical');
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('historical-focus', { detail: { metric } }));
    }, 300);
  };

  // ----------- carga inicial de pacientes (reutiliza la misma función) -----------
  useEffect(() => {
    let disposed = false;
    const ctrl = new AbortController();

    fetchPatientsAndVitals(ctrl.signal);

    return () => { disposed = true; ctrl.abort(); };
  }, [fetchPatientsAndVitals]);

  /* ------------------- Búsqueda por nombre / apellidos ------------------- */
  const [filterField, setFilterField] = useState('name');
  const [filterText, setFilterText] = useState('');
  const [debouncedText, setDebouncedText] = useState('');

  const norm = (s) =>
    (s ?? '')
      .toString()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();

  useEffect(() => {
    const id = setTimeout(() => setDebouncedText(filterText), 160);
    return () => clearTimeout(id);
  }, [filterText]);

  const pickField = (p, field) => {
    if (field === 'name') return p.name ?? p.firstName ?? p.nombre ?? p.patientName ?? '';
    return p.lastname ?? p.lastName ?? p.apellidos ?? p.surname ?? p.last_name ?? '';
  };

  const filteredPatients = useMemo(() => {
    if (!Array.isArray(patients) || !debouncedText) return patients || [];
    const q = norm(debouncedText);
    return patients.filter((p) => norm(pickField(p, filterField)).includes(q));
  }, [patients, debouncedText, filterField]);

  const showSearchBar = Array.isArray(patients) && patients.length > 1;

  /* ------------------- Mapeo a columnas (con fallback de foto) ------------------- */
  const columns = useMemo(() => {
    const source = Array.isArray(filteredPatients) ? filteredPatients : [];

    const mapped = source.map((p) => {
      const rawEvents = eventsByPatient[p.patientId] ?? [];
      let unreadEvents = rawEvents.filter((e) => !e.read && !dismissedEventIds.includes(e.eventId));

      // Agrupar TEMPERATURE: max 1/hora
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

      // Foto con fallback seguro
      const s3BaseRoot = process.env.REACT_APP_S3_BASE || 'https://aow-bucket.s3.eu-west-3.amazonaws.com';
      const s3Base = `${s3BaseRoot.replace(/\/+$/, '')}/patients/`;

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

      const photo = Array.isArray(p?.photoPatient)
        ? p.photoPatient.find((f) => f?.url)?.url
        : p?.photoPatient;

      const avatarUrl = photo
        ? (photo.startsWith('http') ? photo : `${s3Base}${photo}`)
        : `${s3Base}default.png`;

      // ⚡ Solo agregar versión si el backend manda fecha de actualización
      const versionedUrl =
        p.photoUpdatedAt && !avatarUrl.includes('?')
          ? `${avatarUrl}?v=${new Date(p.photoUpdatedAt).getTime()}`
          : avatarUrl;

      const hasDevice =
        !!(p?.SmartWatch?.imei || p?.EmergencyButton?.imei);

      // 🔋 Lectura de batería & estado conexión
      const batteryPercent = readBattery(p);
      const watchOnline = !!(p?.SmartWatch?.connectionStatus === true);

      return {
        id: p.patientId,
        name: `${p.name} ${p.lastname ?? ''}`.trim(),
        avatar: versionedUrl,
        events: unreadEvents.map((e) => ({ ...e, id: e.eventId, type: e.name, title: e.title || e.name })),
        vitals,
        contact: { name: p.contactName, phone: p.phoneContact, email: p.emailContact },
        cardBg,
        priority: priority(criticalName),
        fullPatient: p,
        hasHistorical,
        hasDevice,
        batteryPercent,  // ← añadido
        watchOnline,     // ← añadido
      };
    });

    mapped.sort((a, b) => {
      const aHasEvents = a.events.length > 0;
      const bHasEvents = b.events.length > 0;

      // 1) Con alarmas primero (por prioridad, luego por nº de eventos)
      if (aHasEvents || bHasEvents) {
        if (aHasEvents && !bHasEvents) return -1;
        if (!aHasEvents && bHasEvents) return 1;
        if (a.priority !== b.priority) return a.priority - b.priority;
        return b.events.length - a.events.length;
      }

      // 2) Sin alarmas: con dispositivo delante
      if (a.hasDevice !== b.hasDevice) return a.hasDevice ? -1 : 1;

      // 3) Empate: orden alfabético por nombre
      return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
    });
    return mapped; // ← devuelve la lista ya ordenada
  }, [
    filteredPatients,
    eventsByPatient,
    dismissedEventIds,
    mostCriticalEventName,
    eventTypeColors,
    priority,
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
      case 'SHOCK': return ev.value?.heartRate ? `${ev.value.heartRate} BPM` : '';
      case 'OXYGEN': return ev.value?.oxygen ? `${ev.value.oxygen} %` : '';
      case 'BLOOD_PRESSURE':
        return ev.value?.bloodPressure
          ? `${ev.value.bloodPressure.SYSTOLIC}/${ev.value.bloodPressure.DIASTOLIC} mmHg`
          : '';
      case 'GEO_FENCE':
        if (ev.value?.distance) {
          const userLocale = (ev.Patient && ev.Patient.User && ev.Patient.User.language) || 'es-ES';
          const n = Number(ev.value.distance);
          const txt = !isNaN(n)
            ? n.toLocaleString(userLocale, { minimumFractionDigits: 0, maximumFractionDigits: 0, useGrouping: true })
            : ev.value.distance;
          return `${txt} ${t('Meters outside')}`;
        }
        return '';
      case 'MEDICINE_REMINDER': return ev.value?.reminderText || '';
      case 'TEMPERATURE': return ev.value?.temperature ? `${ev.value.temperature} ºC` : '';
      case 'LOW_BATTERY': return ev.value?.powerPercentage ? `${ev.value.powerPercentage} %` : '';
      default: return '';
    }
  };

  return (
    <Box position="relative" w="100%" minH="100vh" bgSize="cover" bgPosition="center" bgRepeat="no-repeat" overflowX="hidden">
      <Box position="absolute" inset="0" bg="rgba(255, 255, 255, 0.2)" backdropFilter="blur(12px)" zIndex={0} />
      <Box p={{ base: 2, md: 4 }} position="relative" zIndex={1}>
        {showSearchBar && (
          <Box mb={4}>
            <HStack spacing={3} align="center">
              <Select
                value={filterField}
                onChange={(e) => setFilterField(e.target.value)}
                maxW="170px"
                bg="white"
                borderColor="gray.300"
                _hover={{ borderColor: 'gray.400' }}
                _focus={{ borderColor: 'teal.400', boxShadow: '0 0 0 1px var(--chakra-colors-teal-400)' }}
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
                  pr="2.5rem"
                  onKeyDown={(e) => { if (e.key === 'Escape' && filterText) setFilterText(''); }}
                  bg="white"
                  borderColor="gray.300"
                  _hover={{ borderColor: 'gray.400' }}
                  _focus={{ borderColor: 'teal.400', boxShadow: '0 0 0 1px var(--chakra-colors-teal-400)' }}
                 />
                <InputRightElement>
                  {filterText ? (
                    <IconButton
                      type="button"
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

        <Box
          display="grid"
          gridTemplateColumns="repeat(auto-fit, minmax(300px, 1fr))"
          gap={6}
          alignItems="flex-start"
          width="100%"
        >
          {columns.map((p) => (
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
                  type="button"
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
                    type="button"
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
                    onError={(e) => { e.target.src = 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png'; }}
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

                  {/* Badges de dispositivos */}
                  <Box mt={2} mb={0} minH={{ base: '64px', md: '36px' }} display="flex" alignItems="center" justifyContent="center">
                    <Flex gap={2} wrap="wrap" justify="center" align="center">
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

                      {p.fullPatient?.EmergencyButton?.imei && (
                        (() => {
                          // Presencia robusta: usa isOnline si viene del backend; si no, cae a connectionStatus
                          const online =
                            (p.fullPatient?.EmergencyButton?.isOnline ??
                              p.fullPatient?.EmergencyButton?.connectionStatus) === true;

                          return (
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
                              bgColor={online ? 'green' : 'red'}
                              color="white"
                              fontWeight="normal"
                              fontSize="sm"
                              minW="110px"
                              justifyContent="center"
                            >
                              <TagLeftIcon as={IoMdWatch} boxSize="18px" />
                              <TagLabel>{online ? t('Active') : t('Inactive')}</TagLabel>
                            </Tag>
                          );
                        })()
                      )}
                    </Flex>
                  </Box>
                </Box>

                {/* 🔋 Batería – esquina inferior derecha */}
                {p.fullPatient?.SmartWatch?.imei && (
                  <Box position="absolute" right="12px" bottom="12px">
                    {(() => {
                      const batteryLabel =
                        p.watchOnline
                          ? (p.batteryPercent != null ? `${p.batteryPercent}%` : t('Sin datos de batería'))
                          : t('Reloj desconectado');
                      return (
                        <BatteryBubble
                          label={batteryLabel}
                          icon={pickBatteryIcon(p.batteryPercent, p.watchOnline)}
                          color="gray.700"
                          boxSize={{ base: 6, md: 7 }}
                        />
                      );
                    })()}
                  </Box>
                )}
              </Box>

              {/* Lista de eventos */}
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
                                type="button"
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
                              type="button"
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

              {/* VITALES con “latido” en peligro */}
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
                  {/* Pulsaciones */}
                  <Box flex="1" minW="0" maxW="150px" textAlign="center" px={2}>
                    <Box
                      boxSize={{ base: 8, md: 10 }}
                      mb={1}
                      mx="auto"
                      cursor={p.hasHistorical ? 'pointer' : 'default'}
                      transition="transform .15s ease"
                      _hover={p.hasHistorical ? { transform: `scale(${PULSE_SCALE})` } : undefined}
                      onClick={p.hasHistorical ? () => openHistoricalGraph(p.fullPatient, 'heartRate') : undefined}
                      animation={
                        colorHeartRate(p.vitals.heartRate) === COLOR_DANGER && !prefersReducedMotion
                          ? `${pulseKF} ${PULSE_PERIOD_MS}ms ease-in-out infinite`
                          : undefined
                      }
                    >
                      <Icon as={IoPulseSharp}
                        boxSize={{ base: 8, md: 10 }}
                        color={colorHeartRate(p.vitals.heartRate)}
                        verticalAlign="middle"
                      />
                    </Box>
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
                      {p.vitals.heartRate ?? '-/-'}
                    </Text>
                    <Text fontSize={{ base: 'xs', md: 'sm' }} isTruncated>
                      {t('Pulsations')}
                    </Text>
                  </Box>

                  {/* Oxígeno */}
                  <Box flex="1" minW="0" maxW="150px" textAlign="center" px={2}>
                    <Box
                      boxSize={{ base: 8, md: 10 }}
                      mb={1}
                      mx="auto"
                      cursor={p.hasHistorical ? 'pointer' : 'default'}
                      transition="transform .15s ease"
                      _hover={p.hasHistorical ? { transform: `scale(${PULSE_SCALE})` } : undefined}
                      onClick={p.hasHistorical ? () => openHistoricalGraph(p.fullPatient, 'oxygen') : undefined}
                      animation={
                        colorOxygen(p.vitals.oxygen) === COLOR_DANGER && !prefersReducedMotion
                          ? `${pulseKF} ${PULSE_PERIOD_MS}ms ease-in-out infinite`
                          : undefined
                      }
                      bg={colorOxygen(p.vitals.oxygen)}
                      display="inline-block"
                      verticalAlign="middle"
                      sx={{
                        WebkitMask: "url('/sato2.png') center / contain no-repeat",
                        mask: "url('/sato2.png') center / contain no-repeat",
                      }}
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
                      {p.vitals.oxygen ?? '-/-'}
                    </Text>
                    <Text fontSize={{ base: 'xs', md: 'sm' }} isTruncated>
                      {t('Oxygen')}
                    </Text>
                  </Box>

                  {/* Presión */}
                  <Box flex="1" minW="0" maxW="150px" textAlign="center" px={2}>
                    <Box
                      boxSize={{ base: 8, md: 10 }}
                      mb={1}
                      mx="auto"
                      cursor={p.hasHistorical ? 'pointer' : 'default'}
                      transition="transform .15s ease"
                      _hover={p.hasHistorical ? { transform: `scale(${PULSE_SCALE})` } : undefined}
                      onClick={p.hasHistorical ? () => openHistoricalGraph(p.fullPatient, 'bloodPressure') : undefined}
                      animation={
                        colorBloodPressure(p.vitals.bloodPressure1, p.vitals.bloodPressure2) === COLOR_DANGER && !prefersReducedMotion
                          ? `${pulseKF} ${PULSE_PERIOD_MS}ms ease-in-out infinite`
                          : undefined
                      }
                    >
                      <Icon as={LiaHeartbeatSolid}
                        boxSize="100%"
                        color={colorBloodPressure(p.vitals.bloodPressure1, p.vitals.bloodPressure2)}
                        verticalAlign="middle"
                      />
                    </Box>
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
                      {p.vitals.bloodPressure1 ?? '-'}{'/'}{p.vitals.bloodPressure2 ?? '-'}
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
                    <Text as="span" fontWeight="normal" textAlign="center" maxW="90%" overflow="hidden" textOverflow="ellipsis" whiteSpace="nowrap" width="100%" display="block">--</Text>
                  )}

                  {/* {p.contact.phone ? (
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
                      <Text as="span" fontWeight="normal" textAlign="center" maxW="90%" overflow="hidden" textOverflow="ellipsis" whiteSpace="nowrap" width="100%" display="block">
                        {p.contact.phone}
                      </Text>
                    )
                  ) : ( */}
                  {p.contact.phone ? (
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
                    <Text as="span" fontWeight="normal" textAlign="center" maxW="90%" overflow="hidden" textOverflow="ellipsis" whiteSpace="nowrap" width="100%" display="block">--</Text>
                  )}
                </Stack>
              </Flex>
            </Box>
          ))}
        </Box>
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


const PatientAvatar = React.memo(({ patient, onClick }) => {
  const s3Base = 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/';

  const avatarUrl = useMemo(() => {
    if (!patient) return `${s3Base}default.png`;

    const photo = Array.isArray(patient.photoPatient)
      ? patient.photoPatient.find(f => f?.url)?.url
      : patient.photoPatient;

    if (photo && /\.(png|jpe?g|gif|webp)$/i.test(photo)) {
      return photo.startsWith('http') ? photo : `${s3Base}${photo}`;
    }

    return `${s3Base}default.png`;
  }, [patient]);

  const versionedUrl = React.useMemo(() => {
    const v = patient?.photoUpdatedAt ? new Date(patient.photoUpdatedAt).getTime() : Date.now();
    return avatarUrl.includes('?') ? avatarUrl : `${avatarUrl}?v=${v}`;
  }, [avatarUrl, patient?.photoUpdatedAt]);

  return (
    <Avatar
      boxSize="100px"
      src={versionedUrl}
      onError={(e) => {
        e.target.src = `${s3Base}default.png`;
      }}
      cursor="pointer"
      onClick={onClick}
      mb={4}
      zIndex={2}
      border="3px solid #fff"
      bg="gray.200"
      boxShadow="md"
      objectFit="cover"
      _hover={{ transform: 'scale(1.08)', transition: 'filter 0.3s, transform 0.3s' }}
    />
  );
});

PatientAvatar.displayName = "PatientAvatar";
