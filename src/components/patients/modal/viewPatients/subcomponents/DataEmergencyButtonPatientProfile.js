/* eslint-disable react/no-unescaped-entities */
import {
  AbsoluteCenter,
  Box,
  Button,
  Flex,
  HStack,
  Heading,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalOverlay,
  Spinner,
  Stack,
  Text,
  useBreakpointValue,
  useToast,
  VStack,
  Image,
  Switch,  
} from '@chakra-ui/react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import axios from 'axios';

// === Mapas / visualización
import { LocationPatientProfile } from './LocationPatientProfile';

// === Utilidades (mantengo helpers de la versión nueva)
import { okToast, errorToast } from '../../../../../utils/toast';
import { updatePatient, getAllPatientVitalsData } from '../../../../../services/PatientServices';
import { formatMeters } from '../../../../../utils/formatNumber';
import useDeviceOrigin from '../../../../../hooks/useDeviceOrigin';
import {
  forceEmergencyButtonLocation,
  setSOSNumbersEmergencyButton,
  setCenterSmsNumberEmergencyButton,
} from '../../../../../services/EmergencyButtonsServices';
import { convertMinSeconds } from '../../../../../utils/ConvertMinSeconds';
import { MiniChart } from '../../../../MiniChart';
import { decodeToken } from '../../../../../utils/TokenUtils';

// === Iconos de la versión anterior para coherencia visual
import { FiRepeat } from 'react-icons/fi';
import { MdWatch } from 'react-icons/md';
import { LuRefreshCcw } from 'react-icons/lu';
import { GiVibratingBall } from 'react-icons/gi';

// === CSRF helper (lee cookie estándar y compone headers esperados por backend)
function getCsrfHeaders() {
  const getCookie = (name) => {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return decodeURIComponent(parts.pop().split(';')[0]);
    return null;
  };
  const token =
    getCookie('XSRF-TOKEN') ||
    getCookie('CSRF-TOKEN') ||
    getCookie('csrfToken') ||
    getCookie('xsrf-token');
  if (!token) return {};
  return { 'x-csrf-token': token, 'X-CSRF-Token': token, 'X-XSRF-Token': token };
}

// -------------------------------------------------------------------
// Helper foto paciente (compatibilidad con rutas S3)
// -------------------------------------------------------------------
function getCropPhotoUrl(photoPatient) {
  if (!photoPatient)
    return 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';
  const nameWithoutExt = String(photoPatient).replace(/\.(jpg|jpeg|png)$/i, '');
  return `https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/${nameWithoutExt}_crop.png`;
}

// -------------------------------------------------------------------
// Componente principal unificado (conserva props de ambas versiones)
// -------------------------------------------------------------------
export default function DataEmergencyButtonPatientProfile({
  // Props de la versión “nueva”
  patient,
  dataPatient,
  refreschData,
  onGeofenceUpdated,

  // Props de la versión “antigua”
  dataPatientEmergencyButton,
  refreschDataEmergencyButton,
  refreshDataPatientEmergencyButton,
  refreshCounter,
}) {
  const { t } = useTranslation();
  const toast = useToast();
  const isMobile = useBreakpointValue({ base: true, md: false });
  const showDesktopClose = useBreakpointValue({ base: true, lg: true });
  const { origin } = useDeviceOrigin(true);

  const shortPollRef = useRef(null);
  const delayRef = useRef(null);
  const lastForceAtRef = useRef(0);
  // ✔️ NUEVO: evita doble arranque en dev por StrictMode
  const startedRef = useRef(false);
  // ✔️ NUEVO: logs opcionales (activa con localStorage.DEBUG_AOW='1')
  const debug = (...args) => {
    try { if (localStorage.getItem('DEBUG_AOW') === '1') console.log('[EB][UI]', ...args); } catch {}
  };

  // Fuente de datos unificada (prioriza EB explícito)
  const ebData = useMemo(
    () => dataPatientEmergencyButton || dataPatient || {},
    [dataPatientEmergencyButton, dataPatient]
  );

  const [backendMeta, setBackendMeta] = useState({
    isOnline: null,
    lastSeenAt: null,
    onlineThresholdMs: null,
    powerPercentage: null,
  });

  // Unificamos fuentes: primero las mismas que usa Home (patient.EmergencyButton),
  // luego lo que traiga ebData/dataPatientEmergencyButton y, por último, heurística por lastSeenAt.
  const estimatedOnline = useMemo(() => {
    // 1) Si el backend lo dice explícitamente, es la fuente de verdad
    if (typeof backendMeta?.isOnline === 'boolean') return backendMeta.isOnline;

    // 2) Si no viene isOnline pero sí lastSeenAt + threshold, calculamos con esos valores del back
    const thr = Number(backendMeta?.onlineThresholdMs);
    const ls  = backendMeta?.lastSeenAt ? new Date(backendMeta.lastSeenAt).getTime() : 0;
    if (thr > 0 && ls > 0) return (Date.now() - ls) < thr;

    // 3) Fallback legacy: lo que traiga el paciente/ebData
    if (typeof patient?.isOnlineEB === 'boolean') return patient.isOnlineEB;

    const sources = [patient?.EmergencyButton, patient?.emergencyButton, ebData].filter(Boolean);
    for (const s of sources) {
      if (typeof s?.isOnline === 'boolean') return s.isOnline;
    }
    for (const s of sources) {
      if (typeof s?.connectionStatus === 'boolean') return s.connectionStatus;
      if (s?.status && typeof s.status === 'string') {
        const v = s.status.toLowerCase();
        if (v === 'online' || v === 'connected') return true;
        if (v === 'offline' || v === 'disconnected') return false;
      }
    }
    return false;
  }, [
    backendMeta?.isOnline,
    backendMeta?.onlineThresholdMs,
    backendMeta?.lastSeenAt,
    patient?.isOnlineEB,
    patient?.EmergencyButton,
    patient?.emergencyButton,
    ebData,
  ]);

  // Estado conectado para botones heredados
  const isConnected = patient.connectionStatusEmergencyButton;

  // Formato “hh:mm” local
  const hhmm = (ts) => {
    if (!ts) return null;
    const d = new Date(ts);
    if (!Number.isFinite(d.getTime())) return null;
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Selector de tipo de mapa
  const [mapType, setMapType] = useState('hybrid');
  
  const [isGeofenceMapExpanded, setIsGeofenceMapExpanded] = useState(false);
  const [isLastLocationMapExpanded, setIsLastLocationMapExpanded] = useState(false);

  // Geovalla (optimista) y edición (versión nueva)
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

  // === LECTURA/PERSISTENCIA DEL TOGGLE — Emergency Button
  // Prioriza alertsEnabledEB; fallback SOLO para lectura a legacy:
  // alertsEnabled o !disableFenceAlerts. Persistimos EXCLUSIVAMENTE alertsEnabledEB.
  const readAlertsEnabledEB = (p) => {
    const loc = p?.defaultValueAlarmConfig?.location || {};
    if (typeof loc.alertsEnabledEB === 'boolean') return loc.alertsEnabledEB;
    if (typeof loc.alertsEnabled === 'boolean') return loc.alertsEnabled;
    if (typeof loc.disableFenceAlerts === 'boolean') return !loc.disableFenceAlerts;
    return true;
  };

  // Switch "Avisos geovalla" (EB)
  const [geofenceAlertsEnabled, setGeofenceAlertsEnabled] = useState(readAlertsEnabledEB(patient));

  const [editedCenter, setEditedCenter] = useState({
    lat: Number(patient?.refLocation?.lat) || 0,
    lng: Number(patient?.refLocation?.lon) || 0,
  });
  const [radiusThreshold, setRadiusThreshold] = useState(
    Number(patient?.defaultValueAlarmConfig?.location?.radiusThreshold) ||
      Number(patient?.refLocation?.accuracy) ||
      100
  );

  // --- Estados recuperados (tarjeta pasos + botón FIND)
  const [vitalsLastWeek, setVitalsLastWeek] = useState([]); // quedará poblado cuando integremos el flujo
  const [finding, setFinding] = useState(false);

  // --- Overlay de “sincronizando” (de la versión anterior)
  const time = useMemo(
    () => convertMinSeconds?.(refreshCounter) ?? '00:00',
    [refreshCounter]
  );

  // === Mini chart: cálculo estadísticos de pasos (idéntico a versión anterior)
  const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;
  const getStepsStats = useCallback((vitalsArray = []) => {
    const now = new Date();
    const fmtYMD = (d) => d.toISOString().slice(0, 10);

    const today = new Date(now);
    const todayYMD = fmtYMD(today);

    const y = new Date(now);
    y.setDate(now.getDate() - 1);
    const yestYMD = fmtYMD(y);

    const weekAgoTs = now.getTime() - ONE_WEEK_MS;

    // Registros de la última semana ordenados ascendente
    const ordered = (vitalsArray || [])
      .filter((v) => v && v.createdAt && v.steps !== undefined && v.steps !== null &&
                    new Date(v.createdAt).getTime() >= weekAgoTs)
      .map((v) => ({ steps: Number(v.steps) || 0, createdAt: new Date(v.createdAt) }))
      .sort((a, b) => a.createdAt - b.createdAt);

    // Último valor por día (si hay varios)
    const lastByDay = {};
    for (const r of ordered) {
      const ymd = fmtYMD(r.createdAt);
      lastByDay[ymd] = r.steps; // al ir ordenado, lo último del día se queda
    }

    // Serie determinista de 7 días (hoy y 6 anteriores) con zero-fill
    const last7Ymd = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      last7Ymd.push(fmtYMD(d));
    }

    // MiniChart espera objetos con {steps}; devolvemos exactamente 7
    const series7 = last7Ymd.map((ymd) => ({ steps: Number(lastByDay[ymd] ?? 0), ymd }));

    // Métricas
    const stepsToday = Number(lastByDay[todayYMD] ?? 0);
    const stepsYesterday = Number(lastByDay[yestYMD] ?? 0);
    const total7d = series7.reduce((acc, it) => acc + (Number(it.steps) || 0), 0);

    // trend SIEMPRE tiene 7 puntos (aunque sean 0)
    return { today: stepsToday, yesterday: stepsYesterday, total7d, trend: series7 };
  }, [ONE_WEEK_MS]);

  const stepStats = useMemo(() => getStepsStats(vitalsLastWeek), [vitalsLastWeek, getStepsStats]);

  // === Historia del modal (UX versión nueva)
  const modalPushedRef = useRef(false);
  const pushModalHistoryOnce = () => {
    if (!modalPushedRef.current) {
      try {
        window.history.pushState({ aowModal: true }, '');
      } catch {}
      modalPushedRef.current = true;
    }
  };
  const openLastLocationModal = () => {
    pushModalHistoryOnce();
    setIsLastLocationMapExpanded(true);
    setIsGeofenceMapExpanded(false);
  };
  const openGeofenceModal = () => {
    pushModalHistoryOnce();
    setIsGeofenceMapExpanded(true);
    setIsLastLocationMapExpanded(false);
  };
  const closeLastLocationModal = () => {
    setIsLastLocationMapExpanded(false);
    if (modalPushedRef.current) {
      modalPushedRef.current = false;
      try {
        window.history.back();
      } catch {}
    }
  };
  const closeGeofenceModal = () => {
    setIsGeofenceMapExpanded(false);
    if (modalPushedRef.current) {
      modalPushedRef.current = false;
      try {
        window.history.back();
      } catch {}
    }
  };

  // === Polling de última ubicación SOLO dentro del modal (versión nueva)
  const [liveWatchLoc, setLiveWatchLoc] = useState(null);
  const [lastLocationAt, setLastLocationAt] = useState(null);
  const [isRequesting, setIsRequesting] = useState(false);
  const pollRef = useRef(null);

  // IMEI: prioriza EB, luego reloj (compatibilidad)
  const imei = useMemo(
    () =>
      patient?.EmergencyButton?.imei ||
      ebData?.imei ||
      patient?.SmartWatch?.imei ||
      patient?.smartwatch?.imei ||
      patient?.watch?.imei ||
      dataPatient?.watch?.imei ||
      null,
    [
      patient?.EmergencyButton?.imei,
      ebData?.imei,
      patient?.SmartWatch?.imei,
      patient?.smartwatch?.imei,
      patient?.watch?.imei,
      dataPatient?.watch?.imei,
    ]
  );

  // === Utilidad: “hace X min”
  const timeAgo = (isoOrDate) => {
    if (!isoOrDate) return null;
    const ts = new Date(isoOrDate).getTime();
    const diffMs = Date.now() - ts;
    if (diffMs < 60 * 1000) return t('just now');
    const mins = Math.floor(diffMs / 60000);
    if (mins < 60) return t('{{n}} min ago', { n: mins });
    const hrs = Math.floor(mins / 60);
    return t('{{n}} h ago', { n: hrs });
  };

  // === Lectura determinista EB (sin sonda de reloj) — helper interno
  const loadEBLocationMeta = async (cleanImei) => {
    const res = await axios.get(
      `/emergencybutton/get/last/location/${encodeURIComponent(cleanImei)}`,
      { validateStatus: (s) => s < 500 }
    );
    const raw = res?.data || {};
    const envelope = raw?.data ?? raw;
    const decoded = envelope?.token ? decodeToken(envelope.token) : envelope;
    console.log("🚀 ~ loadEBLocationMeta ~ decoded:", decoded)

    const loc =
      decoded?.lastLocation ||
      (decoded?.lat && decoded?.lon
        ? { lat: decoded.lat, lon: decoded.lon, accuracy: decoded?.accuracy || 0 }
        : null);

    const ts =
      decoded?.lastLocationAt ||
      decoded?.createdAt ||
      (loc ? new Date().toISOString() : null);

    // ⬅️ NUEVO: metainformación del back
    const meta = {
      isOnline: typeof decoded?.isOnline === 'boolean' ? decoded.isOnline : null,
      lastSeenAt: decoded?.lastSeenAt || null,
      onlineThresholdMs:
        Number(decoded?.onlineThresholdMs) > 0 ? Number(decoded.onlineThresholdMs) : null,
      powerPercentage:
        Number.isFinite(Number(decoded?.powerPercentage)) ? Number(decoded.powerPercentage) : null,
    };

    return { loc, ts, meta };
  };

  useEffect(() => {
    const pid = patient?.patientId;
    if (!pid) return;

    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - 7);

    (async () => {
      try {
        const data = await getAllPatientVitalsData(
          pid,
          start.toISOString(),
          end.toISOString(),
          'EB' // <- CLAVE: origen Emergency Button
        );
        setVitalsLastWeek(Array.isArray(data?.vitals) ? data.vitals : []);
      } catch {
        // silencioso para no ensuciar UI
      }
    })();
  }, [patient?.patientId]);

  useEffect(() => {
    // ⬇️ Cierre/cleanup y marcar que podemos volver a arrancar
    if (!isLastLocationMapExpanded || !imei) {
      startedRef.current = false;                     // ← permite futuro arranque
      clearTimeout(delayRef.current);
      if (shortPollRef.current) { clearInterval(shortPollRef.current); shortPollRef.current = null; }
      if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
      setIsRequesting(false);
      setLiveWatchLoc(null);
      setLastLocationAt(null);
      debug('effect: closed or no imei -> cleanup done');
      return;
    }

    // ⬇️ Anti-StrictMode: evita segundo arranque del mismo efecto en dev
    if (startedRef.current) {
      debug('effect: skipped (StrictMode second mount)');
      return;
    }
    startedRef.current = true;

    const cleanImei = String(imei).replace(/\D/g, '');
    if (!cleanImei) {
      debug('effect: bad imei');
      return;
    }

    let disposed = false;

    const fetchOnce = async () => {
      try {
        debug('GET EB lastLocation start', cleanImei);
        const { loc, ts, meta } = await loadEBLocationMeta(cleanImei);
        debug('GET EB lastLocation ok', { loc, ts, meta });
        if (disposed) return;

        if (loc && Number.isFinite(Number(loc?.lat)) && Number.isFinite(Number(loc?.lon))) {
          setLiveWatchLoc({
            lat: Number(loc.lat),
            lon: Number(loc.lon),
            accuracy: Number(loc?.accuracy) || 0,
          });
        }
        if (ts) setLastLocationAt(ts);
        if (meta) setBackendMeta(meta);               // ⬅️ guarda metadatos del back
      } catch {
        // silencioso
      }
    };

    // 1) Forzar que el EB publique ubicación con cooldown y espera
    const FORCE_COOLDOWN_MS = 15000;
    const FORCE_DELAY_MS = 8000;
    const SHORT_WINDOW_MS = 25000;

    (async () => {
      try {
        const now = Date.now();
        if (now - (lastForceAtRef.current || 0) > FORCE_COOLDOWN_MS) {
          debug('POST force EB start', cleanImei);
          setIsRequesting(true);
          await forceEmergencyButtonLocation(cleanImei);
          lastForceAtRef.current = Date.now();
          debug('POST force EB done');
        } else {
          debug('POST force skipped (cooldown)');
        }
      } catch (e) {
        debug('POST force error', e?.message || e);
      }

      const initialTs = lastLocationAt ? new Date(lastLocationAt).getTime() : 0;

      // 2) Tras el delay, arrancar ventana de sondeo corto (cada 5s)
      delayRef.current = setTimeout(() => {
        debug('short-poll window start (every 5s for 25s)');
        fetchOnce(); // primer intento inmediato
        shortPollRef.current = setInterval(async () => {
          const before = lastLocationAt ? new Date(lastLocationAt).getTime() : 0;
          await fetchOnce();
          const after = lastLocationAt ? new Date(lastLocationAt).getTime() : before;
          if (after > Math.max(before, initialTs)) {
            // llegó posición nueva
            setIsRequesting(false);
          }
        }, 5000);

        // 3) A los 25s, pasamos a polling largo de 20s
        setTimeout(() => {
          if (shortPollRef.current) { clearInterval(shortPollRef.current); shortPollRef.current = null; }
          if (pollRef.current) clearInterval(pollRef.current);
          pollRef.current = setInterval(() => {
            debug('long-poll tick (20s)');
            fetchOnce();
          }, 20000);
          setIsRequesting(false);
          debug('long-poll started (every 20s)');
        }, SHORT_WINDOW_MS);
      }, FORCE_DELAY_MS);
    })();

    return () => {
      disposed = true;
      startedRef.current = false;
      clearTimeout(delayRef.current);
      if (shortPollRef.current) { clearInterval(shortPollRef.current); shortPollRef.current = null; }
      if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
      setIsRequesting(false);
      debug('effect: cleanup');
    };
  }, [isLastLocationMapExpanded, imei]); // eslint-disable-line react-hooks/exhaustive-deps

  // === Foto paciente (memo)
  const patientPhotoUrl = useMemo(
    () => getCropPhotoUrl(patient?.photoPatient),
    [patient?.photoPatient]
  );

  // === Última ubicación a usar en tarjetas (prioriza polling)
  const viewLastLocation = useMemo(() => {
    const fromPolling =
      liveWatchLoc &&
      Number.isFinite(liveWatchLoc.lat) &&
      Number.isFinite(liveWatchLoc.lon)
        ? {
            lat: liveWatchLoc.lat,
            lon: liveWatchLoc.lon,
            accuracy: liveWatchLoc.accuracy ?? 0,
          }
        : null;

    const fromData =
      Number.isFinite(Number(ebData?.lastLocation?.lat)) &&
      Number.isFinite(Number(ebData?.lastLocation?.lon))
        ? {
            lat: Number(ebData.lastLocation.lat),
            lon: Number(ebData.lastLocation.lon),
            accuracy: Number(ebData?.lastLocation?.accuracy) || 0,
          }
        : null;

    const fromRef =
      Number.isFinite(Number(patient?.refLocation?.lat)) &&
      Number.isFinite(Number(patient?.refLocation?.lon))
        ? {
            lat: Number(patient.refLocation.lat),
            lon: Number(patient.refLocation.lon),
            accuracy: Number(patient?.refLocation?.accuracy) || 0,
          }
        : { lat: 0, lon: 0, accuracy: 0 };

    const best = fromPolling || fromData || fromRef;
    const hasReal = Boolean(fromPolling || fromData);

    return { ...best, hasReal };
  }, [liveWatchLoc, ebData?.lastLocation, patient?.refLocation]);

  // === Sincroniza geovalla cuando cambie el paciente (versión nueva)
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
    setEditedCenter({
      lat: Number(patient?.refLocation?.lat) || 0,
      lng: Number(patient?.refLocation?.lon) || 0,
    });
    setRadiusThreshold(
      Number(patient?.defaultValueAlarmConfig?.location?.radiusThreshold) ||
        Number(patient?.refLocation?.accuracy) ||
        100
    );
    setGeofenceAlertsEnabled(readAlertsEnabledEB(patient));
  }, [
    patient,
    patient?.refLocation?.lat,
    patient?.refLocation?.lon,
    patient?.refLocation?.accuracy,
    patient?.defaultValueAlarmConfig?.location?.radiusThreshold,
    patient?.defaultValueAlarmConfig?.location?.alertsEnabledEB,
    patient?.defaultValueAlarmConfig?.location?.alertsEnabled,
    patient?.defaultValueAlarmConfig?.location?.disableFenceAlerts,
  ]);

  useEffect(() => {
    const onPop = () => {
      if (isGeofenceMapExpanded || isLastLocationMapExpanded) {
        setIsGeofenceMapExpanded(false);
        setIsLastLocationMapExpanded(false);
        modalPushedRef.current = false;
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [isGeofenceMapExpanded, isLastLocationMapExpanded]);

  // === Guardado de geovalla (optimista + persistencia)
  const handleRadiusChange = (e) => setRadiusThreshold(Number(e.target.value));

  const handleSaveGeofence = async () => {
    const safeRadius = Number.isFinite(Number(radiusThreshold))
      ? Number(radiusThreshold)
      : Number(localGeofence?.accuracy ?? 100);

    const newRefLocation = {
      lat: Number(editedCenter.lat),
      lon: Number(editedCenter.lng),
      accuracy: safeRadius
    };

    const newDefaultAlarmConfig = {
      ...(patient.defaultValueAlarmConfig || {}),
      location: {
        ...(patient.defaultValueAlarmConfig?.location || {}),
        radiusThreshold: safeRadius
      }
    };

    // Optimista
    setLocalGeofence({
      center: { lat: Number(editedCenter.lat), lng: Number(editedCenter.lng) },
      accuracy: safeRadius
    });

    try {
      // 👉 Enviamos sólo lo necesario, y defaultValueAlarmConfig como STRING JSON
      const payload = {
        refLocation: newRefLocation,
        defaultValueAlarmConfig: JSON.stringify(newDefaultAlarmConfig)
      };

      const result = await updatePatient(payload, patient.patientId || patient.id);
      if (!result || typeof result !== 'object') {
        errorToast(toast, '❌ Error', 'El backend no devolvió datos válidos');
        return;
      }
      okToast(toast, '✅ Guardado', 'Geovalla actualizada');
      setIsGeofenceMapExpanded(false);
      // Si el padre pasa refresco, no iniciamos timer
      await (refreschData || refreschDataEmergencyButton)?.({
        silent: true,
        startTimer: false
      });
      onGeofenceUpdated?.();
    } catch (error) {
      errorToast(toast, '❌ Error', error?.message || String(error));
    }
  };

  // Toggle de "Avisos geovalla" (persistente) — SOLO alertsEnabledEB
  const onToggleFenceAlerts = async () => {
    const next = !geofenceAlertsEnabled;
    setGeofenceAlertsEnabled(next); // optimista
    try {
      const newDefaultAlarmConfig = {
        ...(patient.defaultValueAlarmConfig || {}),
        location: {
          ...(patient.defaultValueAlarmConfig?.location || {}),
          alertsEnabledEB: next, // 👈 persistimos SOLO el flag de EB
        },
      };

      // 👉 Enviar SOLO el campo necesario y como string JSON
      const payload = {
        defaultValueAlarmConfig: JSON.stringify(newDefaultAlarmConfig)
      };

      await updatePatient(payload, patient.patientId || patient.id);
      okToast(toast, '✅ OK', next ? t('GEOFENCE_ALERTS_ENABLED') : t('GEOFENCE_ALERTS_DISABLED'));
    } catch (e) {
      setGeofenceAlertsEnabled(!next); // revertir
      errorToast(toast, '❌ Error', e?.message || String(e));
    }
  };

  // === Botones recuperados: SOS / Refresh / Find (versión anterior)
  const resendSOS = async () => {
    if (!isConnected)
      return errorToast(toast, 'ERROR', t('Device no connected'));
    try {
      const imeiEB = patient?.EmergencyButton?.imei || ebData?.imei;
      if (!imeiEB)
        return errorToast(toast, t('ERROR'), t('No IMEI available'));

      // Normaliza teléfonos (sólo dígitos) y elimina vacíos
      const p1 = String(patient?.phoneAlert1 || '').replace(/\D/g, '');
      const p2 = String(patient?.phoneAlert2 || '').replace(/\D/g, '');
      const p3 = String(patient?.phoneAlertCentral || '').replace(/\D/g, '');
      const phones = [p1, p2, p3].filter(Boolean);

      if (!phones.length)
        return errorToast(toast, t('ERROR'), t('No SOS phones configured'));

      await setSOSNumbersEmergencyButton(imeiEB, phones);
      if (p3) await setCenterSmsNumberEmergencyButton(imeiEB, p3);

      okToast(toast, t('Correct request'), t('SOS reconfiguration'));
    } catch (e) {
      errorToast(
        toast,
        t('ERROR SENDING'),
        e?.response?.data?.message || e.message
      );
    }
  };

  const handleFindEmergencyButton = async (imeiRaw) => {
    const imeiEB =
      String(imeiRaw || patient?.EmergencyButton?.imei || ebData?.imei || '').replace(
        /\D/g,
        ''
      );
    if (!imeiEB) return errorToast(toast, 'ERROR', t('IMEI not available'));
    if (!isConnected)
      return errorToast(toast, 'ERROR', t('Device no connected'));
    try {
      setFinding(true);
      await axios.post(
        `/emergencybutton/socket/find/${encodeURIComponent(imeiEB)}`,
        null,
        { withCredentials: true, headers: getCsrfHeaders(), validateStatus: (s) => s < 500 }
      );
      okToast(
        toast,
        t('Correct request'),
        t('Se ha enviado la señal al botón para emitir sonido')
      );
    } catch (error) {
      errorToast(toast, t('ERROR'), error?.message || String(error));
    } finally {
      setFinding(false);
    }
  };

  // === Fix solapamientos en modal (versión nueva)
  const footerRef = useRef(null);
  const [footerH, setFooterH] = useState(0);
  useLayoutEffect(() => {
    const update = () => setFooterH(footerRef.current?.offsetHeight || 0);
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);
  const [bottomInset, setBottomInset] = useState(0);
  const footerPadBottom = useMemo(
    () => `calc(${Math.max(0, bottomInset)}px + 8px)`,
    [bottomInset]
  );
  useLayoutEffect(() => {
    if (!footerRef.current) return;
    const el = footerRef.current;
    const ro = new ResizeObserver((entries) => {
      const h = Math.ceil(
        entries?.[0]?.contentRect?.height ?? el.offsetHeight ?? 0
      );
      setFooterH(h);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const ua = navigator.userAgent.toLowerCase();
    const isAndroid = ua.includes('android');
    const compute = () => {
      const vv = window.visualViewport;
      if (vv) {
        const unsafe = Math.max(
          0,
          Math.round(window.innerHeight - vv.height - vv.offsetTop)
        );
        setBottomInset(unsafe);
      } else {
        setBottomInset((prev) => prev || (isAndroid ? 24 : 0));
      }
    };
    compute();
    window.addEventListener('resize', compute);
    window.addEventListener('orientationchange', compute);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', compute);
      window.visualViewport.addEventListener('scroll', compute);
    }
    return () => {
      window.removeEventListener('resize', compute);
      window.removeEventListener('orientationchange', compute);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', compute);
        window.visualViewport.removeEventListener('scroll', compute);
      }
    };
  }, []);

  // === Remount del mini-mapa de última ubicación (fix gris)
  const [lastMiniMapKey, setLastMiniMapKey] = useState(0);
  const lastMiniMapRef = useRef(null);

  useEffect(() => {
    const el = lastMiniMapRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    let firstPaint = true;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries?.[0]?.isIntersecting;
        if (visible) {
          setTimeout(() => window.dispatchEvent(new Event('resize')), 0);
          if (!firstPaint) setLastMiniMapKey((k) => k + 1);
          firstPaint = false;
        }
      },
      { threshold: 0.01 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // === Render
  const geofenceAccuracyToShow = Number.isFinite(Number(localGeofence?.accuracy))
    ? Number(localGeofence.accuracy)
    : Number(radiusThreshold ?? 0);

  // Botón “Guardar” enfocado al abrir modal geovalla
  const geofenceSaveBtnRef = useRef(null);

  // === UI
  const primaryBtn = {
    bg: '#289285',
    color: 'white',
    fontSize: 'sm',
    h: '32px',
    px: 3,
    borderRadius: 'md',
    fontWeight: 'normal',
    _hover: { bg: '#289285', transform: 'translateY(-2px)', boxShadow: 'lg' },
    _active: { bg: '#289285' },
  };

  return (
    <>
      {/* ---------- Overlay de cuenta atrás / sincronización (antigua) ---------- */}
      {refreshDataPatientEmergencyButton && (
        <Box
          position="absolute"
          top="32px"
          right="32px"
          bg="rgba(255,255,255,0.80)"
          px={6}
          py={4}
          borderRadius="xl"
          boxShadow="lg"
          backdropFilter="blur(3px)"
          zIndex={999}
        >
          <Heading size="lg">{time}</Heading>
          <Text>{t('Collecting patient data')}</Text>
          <Spinner />
        </Box>
      )}

      {/* ====== Cabecera de acciones (recuperadas) ====== */}
      <Stack direction="row" justify="center" spacing={4} mb={3}>
        <Button {...primaryBtn} onClick={resendSOS}>
          <Text as="span" color="#fff" display="inline">
            {t('SOS')}
          </Text>
          <FiRepeat size={20} color="#fff" style={{ marginLeft: 8, marginRight: 4, verticalAlign: 'middle' }} />
          <MdWatch size={22} color="#fff" style={{ marginLeft: 2, verticalAlign: 'middle' }} />
        </Button>
        <Button
          {...primaryBtn}
          onClick={async () => {
            const clean = String(imei || '').replace(/\D/g, '');
            if (!clean) return;
            try {
              setIsRequesting(true);
              await axios.post(
                `/emergencybutton/socket/update/location/${encodeURIComponent(clean)}`,
                null,
                { withCredentials: true, headers: getCsrfHeaders(), validateStatus: (s) => s < 500 }
              );
            } catch {}
            // Reinicia ventana corta (EB directo)
            clearTimeout(delayRef.current);
            if (shortPollRef.current) { clearInterval(shortPollRef.current); shortPollRef.current = null; }
            if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }

            const initialTs = lastLocationAt ? new Date(lastLocationAt).getTime() : 0;

            delayRef.current = setTimeout(() => {
              // primer intento + cada 5s durante 25s
              (async () => {
                try {
                  const { loc, ts, meta } = await loadEBLocationMeta(clean);
                  console.log("🚀 loadEBLocationMeta ~ DataEmergencyButtonPatientProfile ~ meta:", meta)
                  console.log("🚀 loadEBLocationMeta ~ DataEmergencyButtonPatientProfile ~ ts:", ts)
                  console.log("🚀 loadEBLocationMeta ~ DataEmergencyButtonPatientProfile ~ loc:", loc)
                  if (loc && Number.isFinite(Number(loc?.lat)) && Number.isFinite(Number(loc?.lon))) {
                    setLiveWatchLoc({ lat: Number(loc.lat), lon: Number(loc.lon), accuracy: Number(loc?.accuracy) || 0 });
                  }
                  if (ts) setLastLocationAt(ts);
                  if (meta) setBackendMeta(meta);     // ⬅️ guarda metadatos del back también aquí
                } catch {}
              })();
              shortPollRef.current = setInterval(async () => {
                try {
                  const before = lastLocationAt ? new Date(lastLocationAt).getTime() : 0;
                  const { loc, ts } = await loadEBLocationMeta(clean);
                  console.log("🚀 ~ DataEmergencyButtonPatientProfile ~ loadEBLocationMeta ~ ts:", ts)
                  console.log("🚀 ~ DataEmergencyButtonPatientProfile ~ loadEBLocationMeta ~ loc:", loc)
                  if (loc && Number.isFinite(Number(loc?.lat)) && Number.isFinite(Number(loc?.lon))) {
                    setLiveWatchLoc({ lat: Number(loc.lat), lon: Number(loc.lon), accuracy: Number(loc?.accuracy) || 0 });
                  }
                  if (ts) setLastLocationAt(ts);
                  const after = ts ? new Date(ts).getTime() : before;
                  if (after > Math.max(before, initialTs)) {
                    setIsRequesting(false);
                  }
                } catch {}
              }, 5000);
              setTimeout(() => {
                if (shortPollRef.current) { clearInterval(shortPollRef.current); shortPollRef.current = null; }
                pollRef.current = setInterval(async () => {
                  try {
                    const { loc, ts } = await loadEBLocationMeta(clean);
                    console.log("🚀 setTimeout ~ DataEmergencyButtonPatientProfile ~ ts:", ts)
                    console.log("🚀 setTimeout ~ DataEmergencyButtonPatientProfile ~ loc:", loc)
                    if (loc && Number.isFinite(Number(loc?.lat)) && Number.isFinite(Number(loc?.lon))) {
                      setLiveWatchLoc({ lat: Number(loc.lat), lon: Number(loc.lon), accuracy: Number(loc?.accuracy) || 0 });
                    }
                    if (ts) setLastLocationAt(ts);
                  } catch {}
                }, 20000);
                setIsRequesting(false);
              }, 25000);
            }, 8000);

            await (refreschData || refreschDataEmergencyButton)?.();
          }}
        >
          <LuRefreshCcw size={20} color="#fff" style={{ marginRight: 8, verticalAlign: 'middle' }} />
          <Text as="span" color="#fff" display="inline">
            {t('Refresh')}
          </Text>
        </Button>
        <Button
          bg="#2D3748"
          color="white"
          borderRadius="md"
          fontWeight="normal"
          px={4}
          h="32px"
          onClick={() => handleFindEmergencyButton()}
          isDisabled={!isConnected || !imei}
          isLoading={finding}
          _hover={{ transform: 'translateY(-2px)', boxShadow: 'lg' }}
        >
          <HStack spacing={2}>
            <GiVibratingBall size={18} />
            <Text as="span" color="#fff">
              {t('Find')}
            </Text>
          </HStack>
        </Button>
      </Stack>

        {/* Encabezado: Última ubicación + selector de mapa */}
        <Flex align="center" justify="space-between" mb={2} w="100%">
          <Text
            as="h3"
            fontSize={{ base: 'xl', md: 'lg' }}
            fontWeight="normal"
            color="whiteAlpha.900"
            m={0}
          >
            {t('Last location')}
          </Text>

          <select
            value={mapType}
            onChange={(e) => setMapType(e.target.value)}
            style={{
              padding: '6px 10px',
              borderRadius: '6px',
              border: '1px solid #ccc',
              background: 'white',
              fontSize: '14px',
            }}
          >
            <option value="roadmap">{t('Map')}</option>
            <option value="satellite">{t('Satellite')}</option>
            <option value="terrain">{t('Land')}</option>
            <option value="hybrid">{t('Hybrid')}</option>
          </select>
        </Flex>
        <Stack
          h={{ base: 320, md: 380, lg: 420 }}
          bg="white"
          borderRadius={10}
          overflow="hidden"
          position="relative"
        >
          {/* Overlay clicable: expande modal última ubicación */}
          <Box
            position="absolute"
            top="0"
            right="0"
            bottom="0"
            left="0"
            zIndex={15}
            cursor="pointer"
            onClick={openLastLocationModal}
            aria-label={t('Expand')}
            title={t('Expand')}
            borderRadius="inherit"
          />

          <Box ref={lastMiniMapRef} borderRadius="inherit" overflow="hidden" h="100%" w="100%">
            <LocationPatientProfile
              key={`last-${lastMiniMapKey}`}
              patient={patient}
              latitude={viewLastLocation.lat}
              longitude={viewLastLocation.lon}
              accuracy={viewLastLocation.accuracy}
              center={{ lat: viewLastLocation.lat, lng: viewLastLocation.lon }}
              mapType={mapType}
              photoPatientUrl={patientPhotoUrl}
              disablePhotoClick={true}
              origin={origin}
              showDebug={false}
              isZoomed={true}
              isMiniMap={true}
              showRouteFromDevice={true}
              allowAlternatives={false}
              showBottomUI={false}
              interactive={false}
              autoModeByDistance={true}
              autoDrivingThresholdM={1000}
            />
          </Box>

          {/* Overlay de estado: última posición + badge (contenedor absoluto) */}
          <Flex
            position="absolute"
            bottom="12px"
            left="12px"
            right="12px"
            zIndex={10}
            alignItems="center"
            justifyContent="space-between"
            pointerEvents="none"
          >
            <Box
              bg="rgba(0,0,0,0.7)"
              color="white"
              px={{ base: 2, md: 3 }}
              py={{ base: 1.5, md: 2 }}
              borderRadius={8}
              pointerEvents="auto"
            >
              {lastLocationAt ? (
                <HStack spacing={3}>
                  <Text fontSize={{ base: 'xs', sm: 'sm', md: 'md' }} fontWeight="normal">
                    {t('Last position')}: {hhmm(lastLocationAt)} ({timeAgo(lastLocationAt)})
                  </Text>
                  <Text as="span" fontSize={{ base: 'xs', sm: 'sm', md: 'md' }}>
                    •
                  </Text>
                  <Text
                    as="span"
                    fontSize={{ base: 'xs', sm: 'sm', md: 'md' }}
                    opacity={0.9}
                    style={{
                      background: estimatedOnline ? 'rgba(56,161,105,0.25)' : 'rgba(113,128,150,0.25)',
                      padding: '2px 8px',
                      borderRadius: '999px',
                      border: `1px solid ${estimatedOnline ? 'rgba(56,161,105,0.75)' : 'rgba(113,128,150,0.75)'}`
                    }}
                  >
                    {estimatedOnline ? t('Estimated online') : t('Estimated offline')}
                  </Text>
                </HStack>
              ) : (
                <Text fontSize={{ base: 'xs', sm: 'sm', md: 'md' }} fontWeight="normal">
                  {t('NO_POSITION_YET')}
                </Text>
              )}
            </Box>

            {isRequesting && (
              <Box
                bg="rgba(0,0,0,0.7)"
                color="white"
                px={{ base: 2, md: 3 }}
                py={{ base: 1.5, md: 2 }}
                borderRadius={8}
                pointerEvents="auto"
              >
                <HStack spacing={2}>
                  <Spinner size="sm" />
                  <Text fontSize={{ base: 'xs', sm: 'sm', md: 'md' }}>
                    {t('Requesting new position…')}
                  </Text>
                </HStack>
              </Box>
            )}
          </Flex>
        </Stack>

        {/* FILA 2: Geovalla + Pasos (alineadas al borde inferior) */}
        <Flex
          direction={{ base: 'column', lg: 'row' }}
          align={{ base: 'stretch', lg: 'flex-end' }}
          gap={4}
          mt={0}
        >
          {/* Geovalla */}
          <Box w={{ base: '100%', lg: '66.667%' }} mt={6}>
            {/* Encabezado: título + switch alineados por la base */}
            <Flex align="center" justify="space-between" mb={2} px={1}>
              <Flex align="center" w="100%" gap={3}>
                <Text
                  as="h3"
                  fontSize={{ base: 'xl', md: 'lg' }}
                  fontWeight="normal"
                  color="whiteAlpha.900"
                  m={0}
                >
                  {t('Geofence')}
                </Text>

                {/* Alerts + Switch alineados a la derecha */}
                <HStack spacing={3} align="center" ml="auto">
                  <Text
                    color="whiteAlpha.900"
                    fontSize={{ base: 'sm', md: 'md' }}
                    m={0}
                  >
                    {t('ALERTS')}
                  </Text>
                  <Switch
                    size="md"
                    isChecked={geofenceAlertsEnabled}
                    onChange={onToggleFenceAlerts}
                    colorScheme="green"
                  />
                </HStack>
              </Flex>
            </Flex>

            <Stack
              h={{ base: '14rem', lg: '14rem' }}
              bg="white"
              borderRadius={10}
              overflow="hidden"
              position="relative"
            >
              {/* Overlay clicable: expande modal geovalla */}
              <Box
                position="absolute"
                top="0"
                right="0"
                bottom="0"
                left="0"
                zIndex={15}
                cursor="pointer"
                onClick={() => {
                  setEditedCenter({
                    lat: Number(localGeofence?.center?.lat) || 0,
                    lng: Number(localGeofence?.center?.lng) || 0,
                  });
                  setRadiusThreshold(Number(localGeofence?.accuracy ?? 100));
                  openGeofenceModal();
                }}
                aria-label={t('Expand')}
                title={t('Expand')}
                borderRadius="inherit"
              />
              <LocationPatientProfile
                key={`geo-${localGeofence.center.lat?.toFixed?.(6)}-${localGeofence.center.lng?.toFixed?.(6)}-${localGeofence.accuracy}`}
                latitude={localGeofence.center.lat}
                longitude={localGeofence.center.lng}
                accuracy={localGeofence.accuracy}
                center={localGeofence.center}
                mapType={mapType}
                photoPatientUrl={patientPhotoUrl}
                isGeofence={true}
                isZoomed={true}
                isMiniMap={true}
                showDebug={false}
                showRouteFromDevice={false}
                interactive={false}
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
              </Flex>
            </Stack>
          </Box>

          {/* Pasos semanales */}
          <Stack
            flex="1"
            mb={{ base: 6, lg: 0 }}
            w={{ base: '100%', lg: '33.333%' }}
            h={{ base: '14rem', lg: '14rem' }}
            bg="rgba(44,62,80,0.8)"
            borderRadius={10}
            p={{ base: 4, lg: 6 }}
            color="white"
          >
            <Flex align="flex-start">
              <Image src="/steps.png" alt="Steps" boxSize="40px" mt={1} objectFit="contain" />
              <Box ml={3}>
                <Flex align="flex-end">
                  <Text fontSize="2xl" fontWeight="bold" lineHeight={1}>
                    {stepStats.total7d.toLocaleString()}
                  </Text>
                  <Text fontSize="md" ml={1} mb={1}>
                    {t('steps')}
                  </Text>
                </Flex>
                <Text fontSize="md" color="whiteAlpha.800">
                  {t('Last 7 days')}
                </Text>
              </Box>
            </Flex>

            <Flex mt={4} justify="space-between" w="100%">
              <VStack spacing={0} align="flex-start">
                <Flex align="flex-end">
                  <Text fontSize="2xl" fontWeight="bold" lineHeight={1}>
                    {stepStats.yesterday.toLocaleString()}
                  </Text>
                  <Text fontSize="md" ml={1} mb={1}>
                    {t('steps')}
                  </Text>
                </Flex>
                <Text fontSize="sm" color="whiteAlpha.800">
                  {t('Yesterday')}
                </Text>
              </VStack>

              <VStack spacing={0} align="flex-start">
                <Flex align="flex-end">
                  <Text fontSize="2xl" fontWeight="bold" lineHeight={1}>
                    {stepStats.today.toLocaleString()}
                  </Text>
                  <Text fontSize="md" ml={1} mb={1}>
                    {t('steps')}
                  </Text>
                </Flex>
                <Text fontSize="sm" mt={-1}>
                  {t('Today')}
                </Text>
              </VStack>
            </Flex>

            <MiniChart
              data={stepStats.trend}
              dataKey="steps"
              stroke="#E56E1C"
            />
          </Stack>
        </Flex>

      {/* ====== Modal Geovalla ====== */}
      <Modal
        isOpen={isGeofenceMapExpanded}
        onClose={closeGeofenceModal}
        size={isMobile ? 'full' : '6xl'}
        isCentered
        initialFocusRef={geofenceSaveBtnRef}
      >
        <ModalOverlay />
        <ModalContent
          p={0}
          borderRadius={isMobile ? 0 : 'lg'}
          overflow="hidden"
          minH={isMobile ? '100dvh' : '90vh'}
          bg="transparent"
          maxW="100vw"
          m={0}
        >
          <Box
            position="relative"
            w="100vw"
            h={isMobile ? `calc(100dvh - ${footerH}px)` : `calc(90vh - ${footerH}px)`}
            minH={isMobile ? `calc(100dvh - ${footerH}px)` : `calc(90vh - ${footerH}px)`}
          >
            {showDesktopClose && (
              <ModalCloseButton
                position="absolute"
                top="16px"
                right="16px"
                zIndex={20}
                bg="whiteAlpha.900"
                borderRadius="full"
                boxShadow="md"
                _hover={{ bg: 'white' }}
              />
            )}
            <ModalBody
              p={0}
              w="100vw"
              h="100%"
              display="flex"
              flexDir="column"
              alignItems="stretch"
              justifyContent="stretch"
            >
              <Box flex="1" position="relative" pb={`${footerH + bottomInset}px`}>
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
                  isGeofence={true}
                  isZoomed={true}
                  showRouteFromDevice={false}
                  hideMobileCloseButton
                />
              </Box>

              <Flex
                ref={footerRef}
                position="sticky"
                bottom="0"
                zIndex={1000}
                bg="white"
                p={{ base: 3, md: 4 }}
                pb={{ base: footerPadBottom, md: 4 }}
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
                    onClick={closeGeofenceModal}
                  >
                    {t('Cancel')}
                  </Button>
                  <Button
                    ref={geofenceSaveBtnRef}
                    colorScheme="teal"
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

      {/* ====== Modal Última ubicación ====== */}
      <Modal
        isOpen={isLastLocationMapExpanded}
        onClose={closeLastLocationModal}
        size={isMobile ? 'full' : '6xl'}
        isCentered
      >
        <ModalOverlay />
        <ModalContent
          p={0}
          borderRadius={isMobile ? 0 : 'lg'}
          overflow="hidden"
          minH={isMobile ? '100dvh' : '90vh'}
          bg="transparent"
          maxW="100vw"
          m={0}
        >
          <Box
            position="relative"
            w="100vw"
            h={isMobile ? '100dvh' : '90vh'}
            minH={isMobile ? '100dvh' : '90vh'}
          >
            {showDesktopClose && (
              <ModalCloseButton
                position="absolute"
                top="16px"
                right="16px"
                zIndex={20}
                bg="whiteAlpha.900"
                borderRadius="full"
                boxShadow="md"
                _hover={{ bg: 'white' }}
              />
            )}

            <ModalBody p={0} w="100vw" h="100%">
              <LocationPatientProfile
                mapType={mapType}
                patient={patient}
                latitude={viewLastLocation.lat}
                longitude={viewLastLocation.lon}
                accuracy={viewLastLocation.accuracy}
                center={{ lat: viewLastLocation.lat, lng: viewLastLocation.lon }}
                photoPatientUrl={patientPhotoUrl}
                showDebug={false}
                isZoomed={true}
                isMiniMap={false}
                showRouteFromDevice={true}
                allowAlternatives={true}
                showBottomUI={true}
                origin={origin}
              />

              {!viewLastLocation?.hasReal && (
                <AbsoluteCenter
                  axis="both"
                  bg="whiteAlpha.900"
                  borderRadius="xl"
                  px={6}
                  py={4}
                  boxShadow="lg"
                >
                  <Stack spacing={2} align="center">
                    <Spinner />
                    <Text fontSize="sm" color="gray.700">
                      {t('Waiting for location update from the device')}
                    </Text>
                  </Stack>
                </AbsoluteCenter>
              )}
            </ModalBody>
          </Box>
        </ModalContent>
      </Modal>
    </>
  );
}
