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
  Badge, // para el pill Activo/Inactivo reutilizable
} from '@chakra-ui/react';
import { convertMinSeconds } from '../../../../../utils/ConvertMinSeconds';
import CreateMeetingComponent from './CreateMeetingComponent';
import { errorToast, okToast } from '../../../../../utils/toast';
import { sendReconfigureSos, getAllPatientVitalsData } from '../../../../../services/PatientServices';
import { useTranslation } from 'react-i18next';
import { useEffect, useMemo, useState, useRef } from 'react';
import axios from 'axios';
import { RefreshInterval } from './RefreshInterval';
import { FiRepeat } from 'react-icons/fi';
import { MdWatch } from 'react-icons/md';
import { LuRefreshCcw } from 'react-icons/lu';
import { GiVibratingBall } from 'react-icons/gi';
import { MiniChart } from '../../../../MiniChart';

/* =======================================================================================
 *                                  hooks/utilidades locales
 * ======================================================================================= */

// Devuelve OBJETO: { ref, width, height } — no un array
function useElementSize(throttleMs = 150) {
  const ref = useRef(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;

    let tId = null;
    const ro = new ResizeObserver((entries) => {
      const cr = entries[0]?.contentRect;
      if (!cr) return;

      // throttle
      if (tId) return;
      tId = setTimeout(() => {
        setSize({ width: cr.width, height: cr.height });
        tId = null;
      }, throttleMs);
    });

    ro.observe(el);
    return () => {
      if (tId) clearTimeout(tId);
      ro.disconnect();
    };
  }, [throttleMs]);

  return { ref, width: size.width, height: size.height };
}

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

/**
 * Parser robusto de presión arterial:
 * - Soporta JSON guardado como string.
 * - Soporta formato "SYS/DIA" o "SYS-DIA".
 * - Acepta claves legacy (SYSTOLIC/DIASTOLIC).
 */
function getBloodPressureStats(vitalsArray = []) {
  const weekAgoTs = Date.now() - ONE_WEEK_MS;
  const cleaned = vitalsArray
    .map((v) => {
      let bp = v.bloodPressure;
      console.log("🚀 ~ getBloodPressureStats ~ bp:", bp)
      if (typeof bp === 'string') {
        const s = bp.trim();
        // 1) Si parece JSON, intenta parsear
        if (s.startsWith('{') && s.endsWith('}')) {
          try { bp = JSON.parse(s); } catch { bp = {}; }
        } else {
          // 2) Formato "SYS/DIA" (o con guión)
          const m = s.match(/^(\d{2,3})\s*[-/]\s*(\d{2,3})$/);
          if (m) bp = { systolic: Number(m[1]), diastolic: Number(m[2]) };
        }
      }
      const sistolica  = Number(bp?.bloodPressure1 ?? bp?.systolic  ?? bp?.SYSTOLIC  ?? NaN);
      const diastolica = Number(bp?.bloodPressure2 ?? bp?.diastolic ?? bp?.DIASTOLIC ?? NaN);
      return { createdAt: v.createdAt, sistolica, diastolica };
    })
    .filter(
      (v) =>
        !Number.isNaN(v.sistolica) &&
        !Number.isNaN(v.diastolica) &&
        new Date(v.createdAt).getTime() >= weekAgoTs,
    )
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  if (!cleaned.length) {
    return {
      minSys: null, maxSys: null, minDia: null, maxDia: null,
      latestSys: null, latestDia: null, trend: [],
    };
  }

  // Asegura orden cronológico ascendente
  cleaned.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

  // Si solo hay 1 punto, duplica uno sintético 1 min antes para dibujar línea plana
  let trend = cleaned;
  if (trend.length === 1) {
    const only = trend[0];
    const t    = new Date(only.createdAt).getTime();
    trend = [
      { createdAt: new Date(t - 60_000).toISOString(), sistolica: only.sistolica, diastolica: only.diastolica },
      only,
    ];
  }

  return {
    minSys: Math.min(...cleaned.map((v) => v.sistolica)),
    maxSys: Math.max(...cleaned.map((v) => v.sistolica)),
    minDia: Math.min(...cleaned.map((v) => v.diastolica)),
    maxDia: Math.max(...cleaned.map((v) => v.diastolica)),
    latestSys: cleaned.at(-1).sistolica,
    latestDia: cleaned.at(-1).diastolica,
    trend,
  };
}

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
// Suma de pasos de los últimos 7 días (hoy incluido) usando día LOCAL.
// Para cada día se toma el MÁXIMO del día (el reloj suele acumular desde medianoche).
function getStepsStats(vitalsArray = []) {
  const now = new Date();

  // YYYY-MM-DD en zona horaria local
  const toLocalYMD = (d) => {
    const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 10);
  };

  // Claves de los últimos 7 días (hoy, hoy-1, ..., hoy-6)
  const weekKeys = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    weekKeys.push(toLocalYMD(d));
  }
  const weekSet = new Set(weekKeys);

  const todayKey = weekKeys[0];
  const yesterdayKey = weekKeys[1];

  // dayTotals[k] = máximo de pasos observado ese día local
  const dayTotals = Object.create(null);

  for (const v of vitalsArray) {
    if (v.steps === undefined || v.steps === null || v.steps === '') continue;
    const n = Number(v.steps);
    if (!Number.isFinite(n)) continue;

    const k = toLocalYMD(new Date(v.createdAt));
    if (!weekSet.has(k)) continue; // solo últimos 7 días (locales)

    dayTotals[k] = Math.max(dayTotals[k] ?? 0, n);
  }

  const stepsToday = dayTotals[todayKey] ?? 0;
  const stepsYesterday = dayTotals[yesterdayKey] ?? 0;

  // Suma ordenada de los 7 días (hoy incluido)
  const total7d = weekKeys.reduce((sum, k) => sum + (dayTotals[k] ?? 0), 0);

  // Serie diaria (de más antiguo a más reciente) para el mini gráfico
  const trend = weekKeys
    .slice()               // copia
    .reverse()             // viejo → nuevo
    .map((k) => ({ date: k, steps: dayTotals[k] ?? 0 }));

  return { today: stepsToday, yesterday: stepsYesterday, total7d, trend };
}

/* ----------------------------------------------------------
 *  Navegación a pestaña “Gráficas” (lógica ya existente)
 * ---------------------------------------------------------- */
function openChartsTabAndFocus(metric) {
  try {
    // memoriza la métrica para que el histórico la consuma al montar
    window.__historicalFocusMetric = metric;

    // notifica al contenedor (ProfilePatient) si está escuchando
    window.dispatchEvent(new CustomEvent('open-charts-tab', { detail: { metric } }));

    // fallback por si no hay listener: intenta activar la pestaña por texto
    setTimeout(() => {
      const candidates = Array.from(document.querySelectorAll('button,[role="tab"],[data-tab]'));
      const wanted = new Set(['Gráficas', 'Charts', 'Histórico', 'Historico']);
      const el = candidates.find((n) => wanted.has((n.textContent || '').trim()));
      if (el) el.click();

      // si Gráficas ya estaba montada, fuerza el foco directo
      window.dispatchEvent(new CustomEvent('historical-focus', { detail: { metric } }));
    }, 0);
  } catch {}
}

// Props para las tarjetas clicables → abren pestaña de Gráficas + scroll al gráfico
function clickableCardProps(metric) {
  const onActivate = () => openChartsTabAndFocus(metric);
  const onKey = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onActivate();
    }
  };
  return {
    role: 'button',
    tabIndex: 0,
    onClick: onActivate,
    onKeyDown: onKey,
    style: { cursor: 'pointer' },
    'data-goto-metric': metric,
    title: 'Abrir en Gráficas',
  };
}

/* ----------------------------------------------------------
 *  🔹 Badge reutilizable “Activo / Inactivo”
 *     (lo usamos desde Geolocalización también)
 * ---------------------------------------------------------- */
export const WatchStatusPill = ({ isActive }) => {
  const label  = isActive ? 'Activo' : 'Inactivo';
  const scheme = isActive ? 'green' : 'red';
  return (
    <Badge colorScheme={scheme} borderRadius="md" px={3} py={1} fontSize="sm">
      {label}
    </Badge>
  );
};

/* =======================================================================================
 *                                     COMPONENTE
 * ======================================================================================= */
export const DataSmartwatchPatientProfile = ({
  dataPatient,
  refreschData,
  refreshDataPatient: refreshDataPatientProp,
  refreshCounter,
  patient,
  onGeofenceUpdated, // (se mantiene por compatibilidad)
}) => {
  const { t } = useTranslation();
  const toast = useToast();
  const refreshDataPatient = Boolean(refreshDataPatientProp);

  const [showFallback, setShowFallback] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setShowFallback(true), 300);
    return () => clearTimeout(id);
  }, []);

  // -------- estados / memo
  const [vitalsLastWeek, setVitalsLastWeek] = useState([]);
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

  // Tamaño del contenedor del gráfico de presión (150ms throttle interno)
  const { width: bpWidth, height: bpHeight } = useElementSize(150);

  // 🩹 Recharts en móvil: re-monta el gráfico cuando hay tamaño y datos
  const bpTrendLen = bpStats?.trend?.length ?? 0;
  useEffect(() => {
    if (bpWidth > 0 && bpHeight > 0 && bpTrendLen > 0) {
      // “nudge” para que ResponsiveContainer recalcule en móvil
      setTimeout(() => window.dispatchEvent(new Event('resize')), 0);
    }
  }, [bpWidth, bpHeight, bpTrendLen]);

  // Contador formateado
  const time = convertMinSeconds(refreshCounter);

  // Cache de la última respuesta para reducir peticiones y renders
  const lastVitalsFetchRef = useRef({ time: 0, data: null });

  useEffect(() => {
    if (!patient?.patientId) return;

    let cancelled = false; // evita setState si desmonta/cambia paciente

    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - 7);
    const now = Date.now();
    const forceRefresh = refreshDataPatient === true;

    const cacheValid =
      !forceRefresh &&
      lastVitalsFetchRef.current.patientId === patient.patientId &&
      (now - lastVitalsFetchRef.current.time < 15000);

    const byDateAsc = (a, b) =>
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();

    const applyData = ({ vitals = [], temperatures = [] }) => {
      if (cancelled) return;

      const vitalsSorted = vitals.slice().sort(byDateAsc);
      const tempsSorted  = temperatures.slice().sort(byDateAsc);

      setVitalsLastWeek(vitalsSorted);

      setOxygenStats(getOxygenStatsFromVitals(vitalsSorted));
      setOxygenTrendData(
        vitalsSorted
          .filter(v => v.oxygen !== undefined && v.oxygen !== null && v.oxygen !== '')
          .map(v => ({ oxygen: Number(v.oxygen), createdAt: v.createdAt })),
      );

      setHeartRateStats(getHeartRateStatsFromVitals(vitalsSorted));
      setHeartRateTrendData(
        vitalsSorted
          .filter(v => v.heartRate !== undefined && v.heartRate !== null && v.heartRate !== '')
          .map(v => ({ hr: Number(v.heartRate), createdAt: v.createdAt })),
      );

      setBpStats(getBloodPressureStats(vitalsSorted));

      setTempStats(getTemperatureStats(tempsSorted));
      setTempTrendData(
        tempsSorted
          .filter(t => t.temperature !== undefined && t.temperature !== null && t.temperature !== '')
          .map(t => ({ temp: Number(t.temperature), createdAt: t.createdAt })),
      );
    };

    if (cacheValid && lastVitalsFetchRef.current.data) {
      applyData(lastVitalsFetchRef.current.data);
    } else {
      getAllPatientVitalsData(
        patient.patientId,
        start.toISOString(),
        end.toISOString(),
      )
        .then((data) => {
          lastVitalsFetchRef.current = {
            time: Date.now(),
            data,
            patientId: patient.patientId,
          };
          applyData(data);
        })
        .catch(err => console.error('Error fetching vitals', err));
    }

    return () => { cancelled = true; };
  }, [patient?.patientId, refreshDataPatient]);

  // auxiliares
  const { min: minOxygen, max: maxOxygen } = oxygenStats;
  const { min: minHR, max: maxHR, latest: latestHR } = heartRateStats;
  const { min: minTemp, max: maxTemp, avg: avgTemp, latest: latestTemp } = tempStats;
  const heartRateCurrent = latestHR ?? null;

  /* ------------------------------------------------------------------ */
  /* Acciones: SOS / Encontrar reloj                                    */
  /* ------------------------------------------------------------------ */
  // Prioriza isOnline devuelto por back; si no viene, usa lastSeenAt+threshold; último fallback: connectionStatus
  const isConnected = useMemo(() => {
    const meta = patient?.SmartWatch || dataPatient || {};
    if (typeof meta.isOnline === 'boolean') return meta.isOnline;

    const thr = Number(meta?.onlineThresholdMs);
    const ls  = meta?.lastSeenAt ? new Date(meta.lastSeenAt).getTime() : 0;
    if (thr > 0 && ls > 0) return (Date.now() - ls) < thr;

    if (typeof meta.connectionStatus === 'boolean') return meta.connectionStatus;
    return false;
  }, [patient?.SmartWatch, dataPatient]);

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

  /* ------------------------------------------------------------------ */
  /* Si no hay datos del paciente                                       */
  /* ------------------------------------------------------------------ */
  const noSmartwatchAssigned = Object.keys(dataPatient || {}).length === 0;
  
  return (
    <div style={{ position: 'relative', minHeight: '60vh' }}>
      {noSmartwatchAssigned && (
        <Stack
          w="100%"
          pt={4}
          display={showFallback ? 'flex' : 'none'}
        >
          <AbsoluteCenter>
            <Text>{t('No smartwatch assigned')}</Text>
          </AbsoluteCenter>
        </Stack>
      )}
 
      {!noSmartwatchAssigned && (
        <>
          {/* ------------------------------------------------------------------ */}
          {/* Render                                                             */}
          {/* ------------------------------------------------------------------ */}

          {/* Overlay de “Recogiendo datos” */}
          <Stack w="100%" position="relative" p={0} m={0}>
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
          <Stack spacing={1} w="100%" mt={{ base: 2, md: 2 }}>
            <Stack direction="row" justify="center" spacing={4}>
              <Button
                bg="#289285"
                color="white"
                fontSize="sm"
                h="32px"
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
            <CreateMeetingComponent smartWatch={patient?.SmartWatch}/>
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
              <Stack
                flex="1"
                bg="rgba(44,62,80,0.8)"
                borderRadius={10}
                p={{ base: 4, lg: 6 }}
                color="white"
                {...clickableCardProps('oxygen')}
              >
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
              <Stack
                flex="1"
                bg="rgba(44,62,80,0.8)"
                borderRadius={10}
                p={{ base: 4, lg: 6 }}
                color="white"
                {...clickableCardProps('heartRate')}
              >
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
              <Stack
                flex="1"
                bg="rgba(44,62,80,0.8)"
                borderRadius={10}
                p={{ base: 4, lg: 6 }}
                color="white"
                {...clickableCardProps('bloodPressure')}
              >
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

                {/* Mini-gráfica (dos series) con el MISMO dominio Y para evitar solapar */}
                {(() => {
                  const trend = bpStats.trend || [];
                  const sys = trend.map(d => Number(d.sistolica)).filter(Number.isFinite);
                  const dia = trend.map(d => Number(d.diastolica)).filter(Number.isFinite);
                  const min = Math.min(...sys, ...dia);
                  const max = Math.max(...sys, ...dia);
                  const yDomain = Number.isFinite(min) && Number.isFinite(max)
                    ? [Math.floor(min - 2), Math.ceil(max + 2)]
                    : undefined;

                  return (
                    // El margen superior lo gestiona el PRIMER MiniChart (evitamos doble mt)
                    <Box w="100%" h="46px" position="relative">
                      <MiniChart
                        data={trend}
                        dataKey="sistolica"
                        stroke="#35E7A5"
                        yDomain={yDomain}
                        containerProps={{ mt: 3, h: '100%' }}  // 👈 margen aquí
                      />
                      <Box position="absolute" inset="0" pointerEvents="none">
                        <MiniChart
                          data={trend}
                          dataKey="diastolica"
                          stroke="#D54AF8"
                          yDomain={yDomain}
                          containerProps={{ mt: 0, h: '100%' }} // 👈 sin margen, mismo alto
                        />
                      </Box>
                    </Box>
                  );
                })()}
              </Stack>
            </Stack>

            {/* Temperatura + Pasos */}
            <Stack direction={{ base: 'column', lg: 'row' }}>
              {/* Temperatura */}
              <Stack
                flex="1"
                bg="rgba(44,62,80,0.8)"
                borderRadius={10}
                p={{ base: 4, lg: 6 }}
                color="white"
                {...clickableCardProps('temperature')}
              >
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
              <Stack
                flex="1"
                bg="rgba(44,62,80,0.8)"
                borderRadius={10}
                p={{ base: 4, lg: 6 }}
                color="white"
                {...clickableCardProps('steps')}
              >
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
        </>
      )}
    </div>
  );
};
