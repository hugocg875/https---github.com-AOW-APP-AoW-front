/* eslint-disable react/no-unescaped-entities */
import {
  AbsoluteCenter,
  Heading,
  Spinner,
  Stack,
  Text,
  HStack,
  VStack,
  Box,
  Flex,
  Image,
  useToast,
  Button,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalBody,
  ModalCloseButton,
  useBreakpointValue,
} from '@chakra-ui/react';
import { LocationPatientProfile } from './LocationPatientProfile';
import { convertMinSeconds } from '../../../../../utils/ConvertMinSeconds';
import CreateMeetingComponent from './CreateMeetingComponent';
import { errorToast, okToast } from '../../../../../utils/toast';
import {
  updatePatient,
  sendReconfigureSos,
  getAllPatientVitalsData,
} from '../../../../../services/PatientServices';
import { useTranslation } from 'react-i18next';
import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { RefreshInterval } from './RefreshInterval';
import { GrExpand } from 'react-icons/gr';
import { FiRepeat } from 'react-icons/fi';
import { MdWatch } from 'react-icons/md';
import { LuRefreshCcw } from 'react-icons/lu';
import { GiVibratingBall } from 'react-icons/gi';
import { MiniChart } from '../../../../MiniChart';
import { LineChart as BPChart, Line, ResponsiveContainer } from 'recharts';
import { formatMeters } from '../../../../../utils/formatNumber';
import useDeviceOrigin from '../../../../../hooks/useDeviceOrigin';

/* ------------------------------------------------------------------- */
/* Utilidades comunes                                                  */
/* ------------------------------------------------------------------- */
const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function getOxygenStatsFromVitals(vitalsArray = []) {
  const weekAgoTs = Date.now() - ONE_WEEK_MS;
  const ordered = vitalsArray
    .filter(
      (v) =>
        v.oxygen !== undefined &&
        v.oxygen !== null &&
        v.oxygen !== '' &&
        new Date(v.createdAt).getTime() >= weekAgoTs,
    )
    .map((v) => ({ value: Number(v.oxygen), date: new Date(v.createdAt) }))
    .sort((a, b) => a.date - b.date);

  if (!ordered.length) return { min: null, max: null, latest: null };

  const min = Math.min(...ordered.map((o) => o.value));
  const max = Math.max(...ordered.map((o) => o.value));
  const latest = ordered.at(-1).value;
  return { min, max, latest };
}

function getHeartRateStatsFromVitals(vitalsArray = []) {
  const weekAgoTs = Date.now() - ONE_WEEK_MS;
  const ordered = vitalsArray
    .filter(
      (v) =>
        v.heartRate !== undefined &&
        v.heartRate !== null &&
        v.heartRate !== '' &&
        new Date(v.createdAt).getTime() >= weekAgoTs,
    )
    .map((v) => ({ value: Number(v.heartRate), date: new Date(v.createdAt) }))
    .sort((a, b) => a.date - b.date);

  if (!ordered.length) return { min: null, max: null, latest: null };

  return {
    min: Math.min(...ordered.map((o) => o.value)),
    max: Math.max(...ordered.map((o) => o.value)),
    latest: ordered.at(-1).value,
  };
}

function getBloodPressureStats(vitalsArray = []) {
  const weekAgoTs = Date.now() - ONE_WEEK_MS;
  const cleaned = vitalsArray
    .map((v) => {
      let bp = v.bloodPressure;
      if (typeof bp === 'string') {
        try {
          bp = JSON.parse(bp);
        } catch {
          bp = {};
        }
      }
      return {
        createdAt: v.createdAt,
        sistolica: Number(bp?.bloodPressure1 ?? bp?.systolic ?? bp?.SYSTOLIC ?? NaN),
        diastolica: Number(bp?.bloodPressure2 ?? bp?.diastolic ?? bp?.DIASTOLIC ?? NaN),
      };
    })
    .filter(
      (v) =>
        !Number.isNaN(v.sistolica) &&
        !Number.isNaN(v.diastolica) &&
        new Date(v.createdAt).getTime() >= weekAgoTs,
    )
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

  if (!cleaned.length)
    return {
      minSys: null,
      maxSys: null,
      minDia: null,
      maxDia: null,
      latestSys: null,
      latestDia: null,
      trend: [],
    };

  return {
    minSys: Math.min(...cleaned.map((v) => v.sistolica)),
    maxSys: Math.max(...cleaned.map((v) => v.sistolica)),
    minDia: Math.min(...cleaned.map((v) => v.diastolica)),
    maxDia: Math.max(...cleaned.map((v) => v.diastolica)),
    latestSys: cleaned.at(-1).sistolica,
    latestDia: cleaned.at(-1).diastolica,
    trend: cleaned,
  };
}

// Temperatura
function getTemperatureStats(tempsArray = []) {
  const weekAgoTs = Date.now() - ONE_WEEK_MS;
  const ordered = tempsArray
    .filter(
      (t) =>
        t.temperature !== undefined &&
        t.temperature !== null &&
        t.temperature !== '' &&
        Number(t.temperature) >= 30 &&
        new Date(t.createdAt).getTime() >= weekAgoTs,
    )
    .map((t) => ({ value: Number(t.temperature), date: new Date(t.createdAt) }))
    .sort((a, b) => a.date - b.date);

  if (!ordered.length) return { min: null, max: null, avg: null, latest: null };

  const min = Math.min(...ordered.map((o) => o.value));
  const max = Math.max(...ordered.map((o) => o.value));
  const avg = ordered.reduce((sum, o) => sum + o.value, 0) / ordered.length;
  const latest = ordered.at(-1).value;
  return { min, max, avg, latest };
}

/* ---------------------------- PASOS -------------------------------- */
function getStepsStats(vitalsArray = []) {
  const now = new Date();
  const todayYMD = now.toISOString().slice(0, 10);
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const yestYMD = yesterday.toISOString().slice(0, 10);
  const weekAgoTs = now.getTime() - ONE_WEEK_MS;

  const ordered = vitalsArray
    .filter(
      (v) =>
        v.steps !== undefined &&
        v.steps !== null &&
        v.steps !== '' &&
        new Date(v.createdAt).getTime() >= weekAgoTs,
    )
    .map((v) => ({ steps: Number(v.steps), createdAt: new Date(v.createdAt) }))
    .sort((a, b) => a.createdAt - b.createdAt);

  if (!ordered.length) return { today: 0, yesterday: 0, total7d: 0, trend: [] };

  const lastByDay = {};
  ordered.forEach((r) => {
    const ymd = r.createdAt.toISOString().slice(0, 10);
    lastByDay[ymd] = r.steps;
  });

  const stepsToday = lastByDay[todayYMD] ?? 0;
  const stepsYesterday = lastByDay[yestYMD] ?? 0;

  let total7d = 0;
  const dayKeys = Object.keys(lastByDay).sort();
  for (let i = 1; i < dayKeys.length; i++) {
    total7d += Math.max(0, (lastByDay[dayKeys[i]] ?? 0) - (lastByDay[dayKeys[i - 1]] ?? 0));
  }

  return {
    today: stepsToday,
    yesterday: stepsYesterday,
    total7d,
    trend: ordered,
  };
}

/* ---------------------------------------------------------- */
/*            COMPONENTE PRINCIPAL ↴                          */
/* ---------------------------------------------------------- */
export const DataSmartwatchPatientProfile = ({
  dataPatient,
  refreschData,
  refreshDataPatient: refreshDataPatientProp,
  refreshCounter,
  patient,
  onGeofenceUpdated,
}) => {
  const { t } = useTranslation();
  const toast = useToast();
  const refreshDataPatient = Boolean(refreshDataPatientProp);
  const { origin } = useDeviceOrigin(true);

  // Radio de la geovalla
  const handleRadiusChange = (e) => {
    setRadiusThreshold(Number(e.target.value));
  };

  /* ------------------------------- estados métricas ------------------------------- */
  const [vitalsLastWeek, setVitalsLastWeek] = useState([]);

  useEffect(() => {
    const fetchVitals = async () => {
      if (!patient?.patientId) return;
      const end = new Date();
      const start = new Date();
      start.setDate(end.getDate() - 7);
      try {
        const { vitals = [] } = await getAllPatientVitalsData(
          patient.patientId,
          start.toISOString(),
          end.toISOString(),
        );
        setVitalsLastWeek(vitals);
      } catch (e) {
        console.error('Error fetching vitals', e);
      }
    };
    fetchVitals();
  }, [patient?.patientId, refreshDataPatient]);

  /* ---------------------------------- estados básicos ---------------------------------- */
  const [isGeofenceMapExpanded, setIsGeofenceMapExpanded] = useState(false);
  const [isLastLocationMapExpanded, setIsLastLocationMapExpanded] = useState(false);
  const [mapType, setMapType] = useState('hybrid');
  const [isEditing, setIsEditing] = useState(false);

  const [editedCenter, setEditedCenter] = useState({
    lat: Number(patient?.refLocation?.lat) || 0,
    lng: Number(patient?.refLocation?.lon) || 0,
  });

  /* ------------------NO BORRAR. LÉE DEL CAMPO CORRECTO DE LA BBDD----------------- */
  const [radiusThreshold, setRadiusThreshold] = useState(
    patient?.defaultValueAlarmConfig?.location?.radiusThreshold || 100,
  );

  // NUEVO: estado local que gobierna mini-mapa y etiqueta de radio
  const [localGeofence, setLocalGeofence] = useState({
    center: {
      lat: Number(patient?.refLocation?.lat) || 0,
      lng: Number(patient?.refLocation?.lon) || 0,
    },
    accuracy:
      Number(patient?.refLocation?.accuracy) ??
      Number(patient?.defaultValueAlarmConfig?.location?.radiusThreshold) ??
      100,
  });

  // Mantener sincronizado cuando cambie patient (p.ej., tras refrescar)
  useEffect(() => {
    setLocalGeofence({
      center: {
        lat: Number(patient?.refLocation?.lat) || 0,
        lng: Number(patient?.refLocation?.lon) || 0,
      },
      accuracy:
        Number(patient?.refLocation?.accuracy) ??
        Number(patient?.defaultValueAlarmConfig?.location?.radiusThreshold) ??
        100,
    });
  }, [
    patient?.refLocation?.lat,
    patient?.refLocation?.lon,
    patient?.refLocation?.accuracy,
    patient?.defaultValueAlarmConfig?.location?.radiusThreshold,
  ]);

  useEffect(() => {
    setEditedCenter({
      lat: Number(patient?.refLocation?.lat) || 0,
      lng: Number(patient?.refLocation?.lon) || 0,
    });
    setRadiusThreshold(patient?.defaultValueAlarmConfig?.location?.radiusThreshold || 100);
  }, [
    patient?.refLocation?.lat,
    patient?.refLocation?.lon,
    patient?.defaultValueAlarmConfig?.location?.radiusThreshold,
  ]);

  /* ---------------------------------- estados métricas ---------------------------------- */
  const [oxygenStats, setOxygenStats] = useState({ min: null, max: null, latest: null });
  const [oxygenTrendData, setOxygenTrendData] = useState([]);
  const [heartRateStats, setHeartRateStats] = useState({ min: null, max: null, latest: null });
  const [heartRateTrendData, setHeartRateTrendData] = useState([]);
  const [bpStats, setBpStats] = useState({
    minSys: null,
    maxSys: null,
    minDia: null,
    maxDia: null,
    latestSys: null,
    latestDia: null,
    trend: [],
  });
  const [tempStats, setTempStats] = useState({ min: null, max: null, avg: null, latest: null });
  const [tempTrendData, setTempTrendData] = useState([]);
  const stepStats = useMemo(() => getStepsStats(vitalsLastWeek), [vitalsLastWeek]);

  /* ---------------------------------- efecto: cargar vitals ---------------------------------- */
  useEffect(() => {
    const fetchVitals = async () => {
      if (!patient?.patientId) return;
      const end = new Date();
      const start = new Date();
      start.setDate(end.getDate() - 7);

      try {
        const { vitals = [], temperatures = [] } = await getAllPatientVitalsData(
          patient.patientId,
          start.toISOString(),
          end.toISOString(),
        );

        setOxygenStats(getOxygenStatsFromVitals(vitals));
        setOxygenTrendData(
          vitals
            .filter((v) => v.oxygen !== undefined && v.oxygen !== null && v.oxygen !== '')
            .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
            .map((v) => ({ oxygen: Number(v.oxygen), createdAt: v.createdAt })),
        );

        setHeartRateStats(getHeartRateStatsFromVitals(vitals));
        setHeartRateTrendData(
          vitals
            .filter((v) => v.heartRate !== undefined && v.heartRate !== null && v.heartRate !== '')
            .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
            .map((v) => ({ hr: Number(v.heartRate), createdAt: v.createdAt })),
        );

        setBpStats(getBloodPressureStats(vitals));

        setTempStats(getTemperatureStats(temperatures));
        setTempTrendData(
          temperatures
            .filter(
              (t) => t.temperature !== undefined && t.temperature !== null && t.temperature !== '',
            )
            .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
            .map((t) => ({ temp: Number(t.temperature), createdAt: t.createdAt })),
        );
      } catch (err) {
        console.error('Error fetching vitals', err);
      }
    };

    fetchVitals();
  }, [patient?.patientId, refreshDataPatient]);

  /* ------------------------------------------------------------------ */
  /* Tiempo del contador                                                */
  /* ------------------------------------------------------------------ */
  const time = convertMinSeconds(refreshCounter);
  const isMobile = useBreakpointValue({ base: true, md: false });

  /* ------------------------------------------------------------------ */
  /* Pasos: priorizar stepsHistory del backend; si no, generarlo        */
  /* ------------------------------------------------------------------ */
  let stepsHistory = Array.isArray(dataPatient?.stepsHistory)
    ? dataPatient.stepsHistory.map((s) => ({
        steps: Number(s.steps ?? s.value ?? 0),
        createdAt: s.createdAt ?? s.timestamp ?? s.date,
      }))
    : [];

  if (!stepsHistory.length) {
    const vitalsArray = Array.isArray(dataPatient?.vitals) ? dataPatient.vitals : [];
    stepsHistory = vitalsArray
      .filter(
        (v) =>
          v.steps !== undefined &&
          v.steps !== null &&
          v.steps !== '' &&
          !Number.isNaN(Number(v.steps)),
      )
      .map((v) => ({
        steps: Number(v.steps),
        createdAt: v.createdAt ?? v.timestamp ?? v.date,
      }));
  }

  /* ------------------------------------------------------------------ */
  /* Funciones auxiliares                                               */
  /* ------------------------------------------------------------------ */
  const { min: minOxygen, max: maxOxygen } = oxygenStats;
  const { min: minHR, max: maxHR, latest: latestHR } = heartRateStats;
  const { min: minTemp, max: maxTemp, avg: avgTemp, latest: latestTemp } = tempStats;

  /* ------------------------------------------------------------------ */
  /* Valores de presión arterial y FC (valor puntual de "dataPatient")  */
  /* ------------------------------------------------------------------ */
  let bpCurrent = dataPatient?.vitals?.bloodPressure;
  if (typeof bpCurrent === 'string') {
    try {
      bpCurrent = JSON.parse(bpCurrent);
    } catch {
      bpCurrent = null;
    }
  }

  const heartRateCurrent = latestHR ?? null;

  /* ------------------------------------------------------------------ */
  /* Funciones SOS / Encuentra reloj / Geovalla                         */
  /* ------------------------------------------------------------------ */
  const isConnected = dataPatient.connectionStatus === true;

  const resendSOS = async () => {
    if (!isConnected) return errorToast(toast, 'ERROR', t('Device no connected'));
    try {
      await sendReconfigureSos(patient.patientId);
      okToast(toast, t('Correct request'), t('SOS reconfiguration'));
    } catch (error) {
      errorToast(toast, t('ERROR SENDING'), error);
    }
  };

  const handleFindWatch = async (imei) => {
    try {
      await axios.post(`/watch/socket/find/${imei}`);
      okToast(toast, t('Correct request'), t('Se ha enviado la señal al reloj para emitir sonido'));
    } catch (error) {
      errorToast(toast, t('ERROR'), error);
    }
  };

  // ───── handleEditGeofence ───── //
  const handleEditGeofence = () => {
    setEditedCenter({
      lat: Number(localGeofence?.center?.lat) || Number(patient?.refLocation?.lat) || 0,
      lng: Number(localGeofence?.center?.lng) || Number(patient?.refLocation?.lon) || 0,
    });

    setRadiusThreshold(
      Number(
        localGeofence?.accuracy ??
        patient?.defaultValueAlarmConfig?.location?.radiusThreshold ??
        100
      )
    );

    setIsEditing(true);
    setIsGeofenceMapExpanded(true);
  };

  const handleSaveGeofence = async () => {
    const newRefLocation = {
      lat: Number(editedCenter.lat),
      lon: Number(editedCenter.lng),
      accuracy: Number(radiusThreshold),
    };

    const newDefaultAlarmConfig = {
      ...(patient.defaultValueAlarmConfig || {}),
      location: {
        ...(patient.defaultValueAlarmConfig?.location || {}),
        radiusThreshold: Number(radiusThreshold),
      },
    };

    // ✅ Actualización optimista
    setLocalGeofence({
      center: { lat: Number(editedCenter.lat), lng: Number(editedCenter.lng) },
      accuracy: Number(radiusThreshold),
    });

    try {
      const payload = {
        ...patient,
        refLocation: newRefLocation,
        defaultValueAlarmConfig: newDefaultAlarmConfig,
      };

      const result = await updatePatient(payload, patient.patientId || patient.id);
      if (!result || typeof result !== 'object') {
        errorToast(toast, '❌ Error', 'El backend no devolvió datos válidos');
        return;
      }

      okToast(toast, '✅ Guardado', 'Geovalla actualizada');
      setIsEditing(false);
      setIsGeofenceMapExpanded(false);

      await refreschData({ silent: true, startTimer: false });
      onGeofenceUpdated?.();
    } catch (error) {
      errorToast(toast, '❌ Error', error.message || error);
    }
  };

  const getCropPhotoUrl = (photoPatient) => {
    if (!photoPatient)
      return 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';
    const nameWithoutExt = photoPatient.replace(/\.(jpg|jpeg|png)$/i, '');
    return `https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/${nameWithoutExt}_crop.png`;
  };

  const patientPhotoUrl = getCropPhotoUrl(patient?.photoPatient);

  // Valor seguro para mostrar el radio de la geovalla
  const geofenceAccuracyToShow = Number.isFinite(Number(localGeofence?.accuracy))
    ? Number(localGeofence.accuracy)
    : Number(radiusThreshold ?? 0);

  /* ------------------------------------------------------------------ */
  /* Si no hay datos del paciente                                       */
  /* ------------------------------------------------------------------ */
  if (Object.keys(dataPatient).length === 0) {
    return (
      <Stack w="100%" pt={4}>
        <AbsoluteCenter>
          <Text>{t('No smartwatch assigned')}</Text>
        </AbsoluteCenter>
      </Stack>
    );
    /* eslint-enable react/no-unescaped-entities */
  }

  /* ------------------------------------------------------------------ */
  /* Render                                                             */
  /* ------------------------------------------------------------------ */
  return (
    <div style={{ position: 'relative', minHeight: '60vh' }}>
      {/* Overlay de “Recogiendo datos” */}
      <Stack w="100%" position="relative" pt={{ base: 2, md: 3, lg: 5 }}>
        {refreshDataPatient && (
          <Box
            position="absolute"
            top="32px"
            right="32px"
            bg="rgba(255,255,255,0.80)"
            zIndex={999}
            px={6}
            py={4}
            borderRadius="xl"
            boxShadow="lg"
            backdropFilter="blur(3px)"
            display="flex"
            flexDirection="column"
            alignItems="center"
            minWidth="200px"
            maxWidth="250px"
          >
            <Heading size="lg" color="#222">
              {time}
            </Heading>
            <Text>{t('Collecting patient data')}</Text>
            <Spinner />
          </Box>
        )}
      </Stack>

      {/* Botones SOS + Refresh */}
      <Stack spacing={1} w="100%" mt={4}>
        <Stack direction="row" justify="center" spacing={4}>
          <Button
            bg="#289285"
            color="white"
            fontSize="sm"
            h="32px"
            px={3}
            borderRadius="md"
            fontWeight="normal"
            onClick={resendSOS}
            _hover={{ bg: '#289285', transform: 'translateY(-2px)', boxShadow: 'lg' }}
            _active={{ bg: '#289285' }}
          >
            <Text as="span" color="#fff">
              {t('SOS')}
            </Text>
            <FiRepeat size={20} style={{ marginLeft: 8, marginRight: 4, verticalAlign: 'middle' }} />
            <MdWatch size={22} style={{ marginLeft: 2, verticalAlign: 'middle' }} />
          </Button>

          <RefreshInterval
            onRefresh={() => refreschData({ silent: true })}
            imei={patient?.SmartWatch?.imei}
            buttonProps={{
              bg: '#289285',
              color: 'white',
              fontSize: 'sm',
              h: '32px',
              minW: '120px',
              borderRadius: 'md',
              fontWeight: 'normal',
              _hover: { bg: '#289285', transform: 'translateY(-2px)', boxShadow: 'lg' },
              _active: { bg: '#289285' },
            }}
          >
            <HStack spacing={2}>
              <LuRefreshCcw size={20} />
              <Text as="span" color="#fff">
                {t('Refresh')}
              </Text>
            </HStack>
          </RefreshInterval>
        </Stack>
      </Stack>

      {/* Videollamada + Find Watch */}
      <Stack direction="row" spacing={4} justify="center" mt={4} mb={4}>
        <CreateMeetingComponent smartWatch={patient?.SmartWatch} />
        <Button
          bg="#2D3748"
          color="white"
          borderRadius="md"
          fontWeight="normal"
          px={4}
          h="42px"
          onClick={() => handleFindWatch(patient?.SmartWatch?.imei)}
          _hover={{ transform: 'translateY(-2px)', boxShadow: 'lg' }}
        >
          <HStack spacing={2}>
            <GiVibratingBall size={20} />
            <Text as="span" color="#fff">
              {t('Find')}
            </Text>
          </HStack>
        </Button>
      </Stack>

      {/* Tarjetas métricas */}
      <Stack direction="column" gap={2} mb={3}>
        <Stack direction={{ base: 'column', lg: 'row' }}>
          {/* Oxígeno */}
          <Stack flex="1" bg="rgba(44,62,80,0.8)" borderRadius={10} p={{ base: 4, lg: 6 }} color="white">
            <Flex align="flex-start">
              <Image src="/o2.png" alt="Blood Oxygen" boxSize="40px" mt={1} objectFit="contain" />
              <Box ml={3}>
                <Flex align="flex-end">
                  <Text fontSize="2xl" fontWeight="bold" lineHeight={1}>
                    {oxygenStats.latest !== null ? Number(oxygenStats.latest).toFixed(0) : t('No data')}
                  </Text>
                  <Text fontSize="md" ml={1} mb={1}>%</Text>
                </Flex>
                <Text fontSize="md" mt={-1}>{t('Blood Oxygen')}</Text>
              </Box>
            </Flex>

            <Flex mt={4} justify="space-between" w="100%">
              <VStack spacing={0} align="flex-start">
                <Flex align="flex-end">
                  <Text fontSize="2xl" fontWeight="bold" lineHeight={1}>
                    {minOxygen != null ? minOxygen.toFixed(0) : '--'}
                  </Text>
                  <Text fontSize="md" ml={1} mb={1}>%</Text>
                </Flex>
                <Text fontSize="sm" color="whiteAlpha.800">{t('Minimum')}</Text>
              </VStack>

              <VStack spacing={0} align="flex-start">
                <Flex align="flex-end">
                  <Text fontSize="2xl" fontWeight="bold" lineHeight={1}>
                    {maxOxygen != null ? maxOxygen.toFixed(0) : '--'}
                  </Text>
                  <Text fontSize="md" ml={1} mb={1}>%</Text>
                </Flex>
                <Text fontSize="sm" color="whiteAlpha.800">{t('Maximum')}</Text>
              </VStack>
            </Flex>

            <MiniChart data={oxygenTrendData} dataKey="oxygen" stroke="#DA3085" />
          </Stack>

          {/* Frecuencia cardíaca */}
          <Stack flex="1" bg="rgba(44,62,80,0.8)" borderRadius={10} p={{ base: 4, lg: 6 }} color="white">
            <Flex align="flex-start">
              <Image src="/heart_rate.png" alt="Heart Rate" boxSize="40px" mt={1} objectFit="contain" />
              <Box ml={3}>
                <Flex align="flex-end">
                  <Text fontSize="2xl" fontWeight="bold" lineHeight={1}>
                    {heartRateCurrent !== null ? Number(heartRateCurrent).toFixed(0) : t('No data')}
                  </Text>
                  <Text fontSize="md" ml={1} mb={1}>bpm</Text>
                </Flex>
                <Text fontSize="md" mt={-1}>{t('Heart Rate')}</Text>
              </Box>
            </Flex>

            <Flex mt={4} justify="space-between" w="100%">
              <VStack spacing={0} align="flex-start">
                <Flex align="flex-end">
                  <Text fontSize="2xl" fontWeight="bold" lineHeight={1}>
                    {minHR != null ? minHR.toFixed(0) : '--'}
                  </Text>
                  <Text fontSize="md" ml={1} mb={1}>bpm</Text>
                </Flex>
                <Text fontSize="sm" color="whiteAlpha.800">{t('Minimum')}</Text>
              </VStack>

              <VStack spacing={0} align="flex-start">
                <Flex align="flex-end">
                  <Text fontSize="2xl" fontWeight="bold" lineHeight={1}>
                    {maxHR != null ? maxHR.toFixed(0) : '--'}
                  </Text>
                  <Text fontSize="md" ml={1} mb={1}>bpm</Text>
                </Flex>
                <Text fontSize="sm" color="whiteAlpha.800">{t('Maximum')}</Text>
              </VStack>
            </Flex>

            <MiniChart data={heartRateTrendData} dataKey="hr" stroke="#F6B93B" />
          </Stack>

          {/* Presión arterial */}
          <Stack flex="1" bg="rgba(44,62,80,0.8)" borderRadius={10} p={{ base: 4, lg: 6 }} color="white">
            <Flex align="flex-start">
              <Image src="/hrv.png" alt="Blood Pressure" boxSize="40px" mt={1} objectFit="contain" />
              <Box ml={3}>
                <Flex align="flex-end">
                  <Text fontSize="2xl" fontWeight="bold" lineHeight={1}>
                    {bpStats.latestSys ?? '--'} / {bpStats.latestDia ?? '--'}
                  </Text>
                  <Text fontSize="md" ml={1} mb={1}>mmHg</Text>
                </Flex>
                <Text fontSize="md" mt={-1}>{t('Blood pressure')}</Text>
              </Box>
            </Flex>

            <Flex mt={4} justify="space-between" w="100%">
              <VStack spacing={0} align="flex-start">
                <Flex align="flex-end">
                  <Text fontSize="2xl" fontWeight="bold" lineHeight={1}>
                    {bpStats.minSys ?? '--'}
                  </Text>
                  <Text fontSize="md" ml={1} mb={1}>mmHg</Text>
                </Flex>
                <Text fontSize="sm" color="whiteAlpha.800">{t('Minimum')}</Text>
              </VStack>

              <VStack spacing={0} align="flex-start">
                <Flex align="flex-end">
                  <Text fontSize="2xl" fontWeight="bold" lineHeight={1}>
                    {bpStats.maxSys ?? '--'}
                  </Text>
                  <Text fontSize="md" ml={1} mb={1}>mmHg</Text>
                </Flex>
                <Text fontSize="sm" color="whiteAlpha.800">{t('Maximum')}</Text>
              </VStack>
            </Flex>

            <Box w="100%" h="46px" mt={3}>
              <ResponsiveContainer width="100%" height="100%">
                <BPChart data={bpStats.trend} margin={{ top: 4, right: 0, left: 0, bottom: 4 }}>
                  <Line type="monotone" dataKey="sistolica" stroke="#34E5A3" strokeWidth={2} dot={false} isAnimationActive={false} />
                  <Line type="monotone" dataKey="diastolica" stroke="#B2F7DE" strokeWidth={2} dot={false} isAnimationActive={false} />
                </BPChart>
              </ResponsiveContainer>
            </Box>
          </Stack>
        </Stack>

        {/* Temperatura + Pasos */}
        <Stack direction={{ base: 'column', lg: 'row' }}>
          {/* Temperatura */}
          <Stack flex="1" bg="rgba(44,62,80,0.8)" borderRadius={10} p={{ base: 4, lg: 6 }} color="white">
            <Flex align="flex-start">
              <Image src="/temperature.png" alt="Body Temperature" boxSize="40px" mt={1} objectFit="contain" />
              <Box ml={3}>
                <Flex align="flex-end">
                  <Text fontSize="2xl" fontWeight="bold" lineHeight={1}>
                    {latestTemp !== null ? latestTemp.toFixed(1) : t('No data')}
                  </Text>
                  <Text fontSize="md" ml={1} mb={1}>°C</Text>
                </Flex>
                <Text fontSize="md" mt={-1}>{t('Temperature')}</Text>
              </Box>
            </Flex>

            <Flex mt={4} justify="space-between" w="100%">
              <VStack spacing={0} align="flex-start">
                <Flex align="flex-end">
                  <Text fontSize="2xl" fontWeight="bold" lineHeight={1}>
                    {minTemp !== null ? minTemp.toFixed(1) : '--'}
                  </Text>
                  <Text fontSize="md" ml={1} mb={1}>°C</Text>
                </Flex>
                <Text fontSize="sm" color="whiteAlpha.800">{t('Minimum')}</Text>
              </VStack>

              <VStack spacing={0} align="flex-start">
                <Flex align="flex-end">
                  <Text fontSize="2xl" fontWeight="bold" lineHeight={1}>
                    {avgTemp !== null ? avgTemp.toFixed(1) : '--'}
                  </Text>
                  <Text fontSize="md" ml={1} mb={1}>°C</Text>
                </Flex>
                <Text fontSize="sm" color="whiteAlpha.800">{t('Average')}</Text>
              </VStack>

              <VStack spacing={0} align="flex-start">
                <Flex align="flex-end">
                  <Text fontSize="2xl" fontWeight="bold" lineHeight={1}>
                    {maxTemp !== null ? maxTemp.toFixed(1) : '--'}
                  </Text>
                  <Text fontSize="md" ml={1} mb={1}>°C</Text>
                </Flex>
                <Text fontSize="sm" color="whiteAlpha.800">{t('Maximum')}</Text>
              </VStack>
            </Flex>

            <MiniChart data={tempTrendData} dataKey="temp" stroke="#3782F6" />
          </Stack>

          {/* Pasos */}
          <Stack flex="1" bg="rgba(44,62,80,0.8)" borderRadius={10} p={{ base: 4, lg: 6 }} color="white">
            <Flex align="flex-start">
              <Image src="/steps.png" alt="Steps" boxSize="40px" mt={1} objectFit="contain" />
              <Box ml={3}>
                <Flex align="flex-end">
                  <Text fontSize="2xl" fontWeight="bold" lineHeight={1}>
                    {stepStats.total7d.toLocaleString(undefined, {
                      minimumFractionDigits: 0,
                      maximumFractionDigits: 0,
                      useGrouping: true,
                    })}
                  </Text>
                  <Text fontSize="md" ml={1} mb={1}>{t('steps')}</Text>
                </Flex>
                <Text fontSize="md" color="whiteAlpha.800">{t('Last 7 days')}</Text>
              </Box>
            </Flex>

            <Flex mt={4} justify="space-between" w="100%">
              <VStack spacing={0} align="flex-start">
                <Flex align="flex-end">
                  <Text fontSize="2xl" fontWeight="bold" lineHeight={1}>
                    {stepStats.yesterday.toLocaleString(undefined, {
                      minimumFractionDigits: 0,
                      maximumFractionDigits: 0,
                      useGrouping: true,
                    })}
                  </Text>
                  <Text fontSize="md" ml={1} mb={1}>{t('steps')}</Text>
                </Flex>
                <Text fontSize="sm" color="whiteAlpha.800">{t('Yesterday')}</Text>
              </VStack>

              <VStack spacing={0} align="flex-start">
                <Flex align="flex-end">
                  <Text fontSize="2xl" fontWeight="bold" lineHeight={1}>
                    {stepStats.today.toLocaleString(undefined, {
                      minimumFractionDigits: 0,
                      maximumFractionDigits: 0,
                      useGrouping: true,
                    })}
                  </Text>
                  <Text fontSize="md" ml={1} mb={1}>{t('steps')}</Text>
                </Flex>
                <Text fontSize="sm" mt={-1}>{t('Today')}</Text>
              </VStack>
            </Flex>

            <MiniChart data={stepStats.trend} dataKey="steps" stroke="#E56E1C" />
          </Stack>
        </Stack>
      </Stack>

      {/* Selector tipo de mapa */}
      <Stack direction="row" align="center" mb={0} mt={2}>
        <select
          value={mapType}
          onChange={(e) => setMapType(e.target.value)}
          style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid #ccc' }}
        >
          <option value="roadmap">{t('Map')}</option>
          <option value="satellite">{t('Satellite')}</option>
          <option value="terrain">{t('Land')}</option>
          <option value="hybrid">{t('Hybrid')}</option>
        </select>
      </Stack>

      {/* Mapas */}
      <Box h={350} mt={3} mb={6}>
        <Stack direction={{ base: 'column', lg: 'row' }} h="100%" spacing={2}>
          {/* Geofence */}
          <Stack flex="1" h="100%" bg="white" borderRadius={10} position="relative">
            <Box
              position="absolute"
              top="12px"
              right="12px"
              zIndex={20}
              bg="whiteAlpha.800"
              boxShadow="md"
              w="32px"
              h="32px"
              display="flex"
              alignItems="center"
              justifyContent="center"
              cursor="pointer"
              _hover={{ bg: 'gray.100' }}
              onClick={() => {
                setEditedCenter({
                  lat: Number(localGeofence?.center?.lat) || 0,
                  lng: Number(localGeofence?.center?.lng) || 0,
                });
                setRadiusThreshold(Number(localGeofence?.accuracy ?? 100));
                setIsGeofenceMapExpanded(true);
              }}
            >
              <GrExpand size={20} color="#2A4365" />
            </Box>
            <LocationPatientProfile
              key={`geo-${localGeofence.center.lat.toFixed(6)}-${localGeofence.center.lng.toFixed(6)}-${localGeofence.accuracy}`}
              latitude={localGeofence.center.lat}
              longitude={localGeofence.center.lng}
              accuracy={localGeofence.accuracy}
              center={localGeofence.center}
              mapType={mapType}
              photoPatientUrl={patientPhotoUrl}
              isGeofence
              showDebug={false}
              isZoomed
              showRouteFromDevice={false}
            />
            <Flex
              position="absolute"
              bottom="12px"
              left="12px"
              right="12px"
              zIndex={10}
              alignItems="center"
              justifyContent="space-between"
            >
              <Box
                bg="rgba(0,0,0,0.7)"
                color="white"
                px={{ base: 2, md: 3 }}
                py={{ base: 1.5, md: 2 }}
                borderRadius={8}
              >
                <Text fontSize={{ base: 'xs', sm: 'sm', md: 'md' }} fontWeight="normal">
                  {t('Geofence radius')} {formatMeters(geofenceAccuracyToShow)} {t('Meters')}
                </Text>
              </Box>

              <button
                onClick={handleEditGeofence}
                style={{
                  padding: '8px 12px',
                  background: '#3182ce',
                  color: 'white',
                  borderRadius: '6px',
                  border: 'none',
                  cursor: 'pointer',
                  fontWeight: 'normal',
                }}
              >
                {t('Edit')}
              </button>
            </Flex>
          </Stack>

          {/* Última ubicación */}
          <Stack flex="1" h="100%" bg="white" borderRadius={10} position="relative">
            <Box
              position="absolute"
              top="12px"
              right="12px"
              zIndex={20}
              bg="whiteAlpha.800"
              boxShadow="md"
              w="32px"
              h="32px"
              display="flex"
              alignItems="center"
              justifyContent="center"
              cursor="pointer"
              _hover={{ bg: 'gray.100' }}
              onClick={() => setIsLastLocationMapExpanded(true)}
            >
              <GrExpand size={20} color="#2A4365" />
            </Box>

            <LocationPatientProfile
              latitude={dataPatient?.lastLocation?.lat}
              longitude={dataPatient?.lastLocation?.lon}
              accuracy={dataPatient?.lastLocation?.accuracy}
              center={
                dataPatient?.lastLocation?.lat && dataPatient?.lastLocation?.lon
                  ? {
                      lat: Number(dataPatient.lastLocation.lat),
                      lng: Number(dataPatient.lastLocation.lon),
                    }
                  : patient?.refLocation?.lat && patient?.refLocation?.lon
                  ? { lat: Number(patient.refLocation.lat), lng: Number(patient.refLocation.lon) }
                  : null
              }
              mapType={mapType}
              photoPatientUrl={patientPhotoUrl}
              zoom={17}
              disablePhotoClick
              origin={origin}
              showDebug={false}
              isZoomed={false}
              showRouteFromDevice
            />
          </Stack>
        </Stack>
      </Box>

      {/* Modales */}
      <Modal
        isOpen={isGeofenceMapExpanded}
        onClose={() => setIsGeofenceMapExpanded(false)}
        size={isMobile ? 'full' : '6xl'}
        isCentered
      >
        <ModalOverlay />
        <ModalContent
          p={0}
          borderRadius={isMobile ? 0 : 'lg'}
          overflow="hidden"
          minH={isMobile ? '100vh' : '90vh'}
          bg="transparent"
          maxW="100vw"
          m={0}
        >
          <Box position="relative" w="100vw" h={isMobile ? '100vh' : '90vh'}>
            <ModalCloseButton
              position="absolute"
              top="16px"
              right="16px"
              zIndex={10}
              bg="whiteAlpha.800"
              borderRadius="full"
              boxShadow="md"
              _hover={{ bg: 'white' }}
            />
            <ModalBody p={0} w="100vw" h="100%" display="flex" flexDir="column" alignItems="stretch" justifyContent="stretch">
              <Box flex="1" position="relative">
                <LocationPatientProfile
                  mapType={mapType}
                  editable={false}
                  latitude={editedCenter.lat}
                  longitude={editedCenter.lng}
                  accuracy={radiusThreshold}
                  onCenterChange={setEditedCenter}
                  onRadiusChange={setRadiusThreshold}
                  center={editedCenter}
                  photoPatientUrl={patientPhotoUrl}
                  showDebug={false}
                  isGeofence
                  isZoomed
                  showRouteFromDevice={false}
                />
              </Box>

              <Flex
                bg="white"
                p={{ base: 3, md: 4 }}
                justify="space-between"
                align="center"
                borderTop="1px solid #eee"
              >
                <HStack spacing={{ base: 2, md: 3 }} align="center">
                  <Text fontSize={{ base: 'xs', md: 'sm' }} fontWeight="normal">
                    {t('Radio (metros):')}
                  </Text>

                  <input
                    type="number"
                    value={radiusThreshold ?? ''}
                    onChange={handleRadiusChange}
                    style={{
                      padding: isMobile ? '4px 8px' : '6px 10px',
                      borderRadius: '6px',
                      border: '1px solid #ccc',
                      width: isMobile ? '72px' : '90px',
                      fontSize: isMobile ? '12px' : '14px',
                    }}
                    min={10}
                    max={1000}
                  />
                </HStack>

                <HStack spacing={{ base: 2, md: 3 }}>
                  <Button
                    variant="ghost"
                    colorScheme="gray"
                    size={{ base: 'sm', md: 'md' }}
                    fontWeight="normal"
                    onClick={() => {
                      setEditedCenter({
                        lat: Number(patient?.refLocation?.lat) || 0,
                        lng: Number(patient?.refLocation?.lon) || 0,
                      });
                      setRadiusThreshold(
                        patient?.defaultValueAlarmConfig?.location?.radiusThreshold || 100
                      );
                      setIsEditing(false);
                      setIsGeofenceMapExpanded(false);
                    }}
                  >
                    {t('Cancel')}
                  </Button>

                  <Button
                    colorScheme="green"
                    size={{ base: 'sm', md: 'md' }}
                    fontWeight="normal"
                    onClick={handleSaveGeofence}
                  >
                    {t('Save')}
                  </Button>
                </HStack>
              </Flex>
            </ModalBody>
          </Box>
        </ModalContent>
      </Modal>

      <Modal
        isOpen={isLastLocationMapExpanded}
        onClose={() => setIsLastLocationMapExpanded(false)}
        size={isMobile ? 'full' : '6xl'}
        isCentered
      >
        <ModalOverlay />
        <ModalContent
          p={0}
          borderRadius={isMobile ? 0 : 'lg'}
          overflow="hidden"
          minH={isMobile ? '100vh' : '90vh'}
          bg="transparent"
          maxW="100vw"
          m={0}
        >
          <Box position="relative" w="100vw" h={isMobile ? '100vh' : '90vh'}>
            <ModalCloseButton
              position="absolute"
              top="16px"
              right="16px"
              zIndex={10}
              bg="whiteAlpha.800"
              borderRadius="full"
              boxShadow="md"
              _hover={{ bg: 'white' }}
            />
            <ModalBody p={0} w="100vw" h="100%" display="flex" alignItems="stretch" justifyContent="stretch">
              <LocationPatientProfile
                latitude={dataPatient?.lastLocation?.lat}
                longitude={dataPatient?.lastLocation?.lon}
                accuracy={dataPatient?.lastLocation?.accuracy}
                center={{
                  lat: parseFloat(dataPatient?.lastLocation?.lat || patient?.refLocation?.lat || 0),
                  lng: parseFloat(dataPatient?.lastLocation?.lon || patient?.refLocation?.lon || 0),
                }}
                mapType={mapType}
                photoPatientUrl={patientPhotoUrl}
                zoom={17}
                origin={origin}
                isGeofence={false}
                isZoomed
                showRouteFromDevice
                allowAlternatives
              />
            </ModalBody>
          </Box>
        </ModalContent>
      </Modal>
    </div>
  );
};
