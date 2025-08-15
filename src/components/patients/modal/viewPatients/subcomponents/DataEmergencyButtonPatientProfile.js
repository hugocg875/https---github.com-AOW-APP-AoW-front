/* eslint-disable react/no-unescaped-entities */
import {
  AbsoluteCenter,
  Heading,
  Spinner,
  Stack,
  Text,
  Box,
  Flex,
  Image,
  VStack,
  useToast,
  Button,
  HStack,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalBody,
  ModalCloseButton,
  useBreakpointValue
} from '@chakra-ui/react';
import { LocationPatientProfile } from './LocationPatientProfile';
import { convertMinSeconds } from '../../../../../utils/ConvertMinSeconds';
import CreateMeetingComponent from './CreateMeetingComponent';
import { errorToast, okToast } from '../../../../../utils/toast';
import { updatePatient } from '../../../../../services/PatientServices';
import {
  setSOSNumbersEmergencyButton,
  setCenterSmsNumberEmergencyButton,
} from '../../../../../services/EmergencyButtonsServices';
import { useTranslation } from 'react-i18next';
import { useMemo, useState, useEffect, useRef } from 'react';
import { GrExpand } from 'react-icons/gr';
import { FiRepeat } from 'react-icons/fi';
import { MdWatch } from 'react-icons/md';
import { LuRefreshCcw } from 'react-icons/lu';
import { GiVibratingBall } from 'react-icons/gi';
import axios from 'axios';
import { MiniChart } from '../../../../MiniChart';

/* -------------------------------------------------------------------
 * Hook local: medir ancho/alto de un contenedor con ResizeObserver
 * - Devuelve OBJETO => { ref, width, height }  (no un array)
 * - Aplica throttle (150ms por defecto) para evitar un render por píxel
 * ------------------------------------------------------------------- */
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
      // throttle: agrupa múltiples cambios en una única actualización cada X ms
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

const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/* ------------------------------------------------------------------ */
/*  Componente principal – Emergency Button                           */
/* ------------------------------------------------------------------ */
export const DataEmergencyButtonPatientProfile = ({
  dataPatientEmergencyButton,
  refreschDataEmergencyButton,
  refreshDataPatientEmergencyButton,
  refreshCounter,
  patient,
}) => {
  /* -------- Hooks principales SIEMPRE al principio --------- */
  const { t } = useTranslation();
  const toast = useToast();
  const time = convertMinSeconds(refreshCounter);
  const isMobile = useBreakpointValue({ base: true, md: false });
  const isConnected = dataPatientEmergencyButton?.connectionStatus === true;

  /* ---------------------- UI state ------------------------- */
  const [mapType, setMapType] = useState('hybrid');
  const [isGeofenceMapExpanded, setIsGeofenceMapExpanded] = useState(false);
  const [isLastLocationMapExpanded, setIsLastLocationMapExpanded] = useState(false);

  // loader del botón FIND (si lo integras en el futuro)
  const [finding, setFinding] = useState(false);

  // Estado local de geovalla (como en relojes)
  const [localGeofence, setLocalGeofence] = useState({
    center: {
      lat: Number(patient?.refLocation?.lat) || 0,
      lng: Number(patient?.refLocation?.lon) || 0,
    },
    accuracy: Number(patient?.refLocation?.accuracy) || 100,
  });
  const [editedCenter, setEditedCenter] = useState({
    lat: Number(patient?.refLocation?.lat) || 0,
    lng: Number(patient?.refLocation?.lon) || 0,
  });
  const [radiusThreshold, setRadiusThreshold] = useState(
    Number(patient?.refLocation?.accuracy) || 100
  );

  /* ----------- Estados métricas también aquí -------------- */
  const [vitalsLastWeek] = useState([]);

  /* ---- Tamaño del contenedor del mini-chart de pasos (con throttle) ------ */
  const { ref: stepsChartRef, width: stepsW, height: stepsH } = useElementSize(150);

  /* -------------------- Memo hooks ------------------------- */
  const stepStats = useMemo(() => getStepsStats(vitalsLastWeek), [vitalsLastWeek]);

  /* ---- URL de foto del paciente memorizada (evita recomputar por render) -- */
  const getCropPhotoUrl = (photoPatient) => {
    if (!photoPatient) return 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';
    const nameWithoutExt = String(photoPatient).replace(/\.(jpg|jpeg|png)$/i, '');
    return `https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/${nameWithoutExt}_crop.png`;
  };
  const patientPhotoUrl = useMemo(
    () => getCropPhotoUrl(patient?.photoPatient),
    [patient?.photoPatient]
  );

  /* --------- Última localización (o referencia) memorizada --------- */
  const lastLoc = useMemo(() => {
    const hasLast =
      Number.isFinite(Number(dataPatientEmergencyButton?.lastLocation?.lat)) &&
      Number.isFinite(Number(dataPatientEmergencyButton?.lastLocation?.lon));

    const lat = hasLast
      ? Number(dataPatientEmergencyButton.lastLocation.lat)
      : Number(patient?.refLocation?.lat) || 0;

    const lon = hasLast
      ? Number(dataPatientEmergencyButton.lastLocation.lon)
      : Number(patient?.refLocation?.lon) || 0;

    const acc = hasLast
      ? Number(dataPatientEmergencyButton?.lastLocation?.accuracy) || 0
      : Number(patient?.refLocation?.accuracy) || 0;

    return { hasLast, lat, lon, acc };
  }, [dataPatientEmergencyButton?.lastLocation, patient?.refLocation]);

  /* --------- Sincroniza geovalla al cambiar el paciente ---- */
  useEffect(() => {
    setLocalGeofence({
      center: {
        lat: Number(patient?.refLocation?.lat) || 0,
        lng: Number(patient?.refLocation?.lon) || 0,
      },
      accuracy: Number(patient?.refLocation?.accuracy) || 100,
    });
    setEditedCenter({
      lat: Number(patient?.refLocation?.lat) || 0,
      lng: Number(patient?.refLocation?.lon) || 0,
    });
    setRadiusThreshold(Number(patient?.refLocation?.accuracy) || 100);
  }, [
    patient?.refLocation?.lat,
    patient?.refLocation?.lon,
    patient?.refLocation?.accuracy,
  ]);

  /* --------------------- Early return ---------------------- */
  if (!Object.keys(dataPatientEmergencyButton || {}).length) {
    return (
      <Stack w="100%" pt={4}>
        <AbsoluteCenter>
          <Text>{t('No button assigned')}</Text>
        </AbsoluteCenter>
      </Stack>
    );
  }

  /* -------------------- Handlers --------------------------- */
  const resendSOS = async () => {
    if (!isConnected) return errorToast(toast, 'ERROR', t('Device no connected'));
    try {
      const imei = patient?.EmergencyButton?.imei || dataPatientEmergencyButton?.imei;
      if (!imei) return errorToast(toast, t('ERROR'), t('No IMEI available'));

      // Normaliza teléfonos (sólo dígitos) y elimina vacíos
      const p1 = String(patient?.phoneAlert1 || '').replace(/\D/g, '');
      const p2 = String(patient?.phoneAlert2 || '').replace(/\D/g, '');
      const p3 = String(patient?.phoneAlertCentral || '').replace(/\D/g, '');
      const phones = [p1, p2, p3].filter(Boolean);

      if (!phones.length) return errorToast(toast, t('ERROR'), t('No SOS phones configured'));

      await setSOSNumbersEmergencyButton(imei, phones);
      if (p3) await setCenterSmsNumberEmergencyButton(imei, p3);

      okToast(toast, t('Correct request'), t('SOS reconfiguration'));
    } catch (e) {
      errorToast(toast, t('ERROR SENDING'), e?.response?.data?.message || e.message);
    }
  };

  // Enviar comando FIND al botón de emergencia (si decides mostrarlo en UI)
  const handleFindEmergencyButton = async (imeiRaw) => {
    const imei = String(imeiRaw || '').replace(/\D/g, '');
    if (!imei) return errorToast(toast, 'ERROR', t('IMEI not available'));
    if (!isConnected) return errorToast(toast, 'ERROR', t('Device no connected'));
    try {
      setFinding(true);
      await axios.post(`/emergencybutton/socket/find/${encodeURIComponent(imei)}`);
      okToast(toast, t('Correct request'), t('Se ha enviado la señal al botón para emitir sonido'));
    } catch (error) {
      errorToast(toast, t('ERROR'), error);
    } finally {
      setFinding(false);
    }
  };

  /* -------------------- Constantes UI ---------------------- */
  const CARD_H = { base: '14rem', lg: '14rem' };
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

  /* ---------------------------- PASOS -------------------------------- */
  // Suma de pasos de los últimos 7 días (hoy incluido) con máximos diarios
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

  const handleEditGeofence = () => {
    setEditedCenter({
      lat: Number(localGeofence?.center?.lat) || Number(patient?.refLocation?.lat) || 0,
      lng: Number(localGeofence?.center?.lng) || Number(patient?.refLocation?.lon) || 0,
    });
    setRadiusThreshold(Number(localGeofence?.accuracy ?? patient?.refLocation?.accuracy ?? 100));
    setIsGeofenceMapExpanded(true);
  };

  const handleSaveGeofence = async () => {
    try {
      // Optimista en UI
      setLocalGeofence({
        center: { lat: Number(editedCenter.lat), lng: Number(editedCenter.lng) },
        accuracy: Number(radiusThreshold),
      });

      // Persistir en paciente (firma correcta)
      const payload = {
        ...patient,
        refLocation: {
          lat: Number(editedCenter.lat),
          lon: Number(editedCenter.lng),
          accuracy: Number(radiusThreshold),
        },
      };
      await updatePatient(payload);
      okToast(toast, '✅', t('Geofence updated'));
      setIsGeofenceMapExpanded(false);
      // Nota: no forzamos refresco remoto para evitar 400; el estado local ya refleja el cambio.
    } catch (e) {
      errorToast(toast, t('ERROR'), e?.message || String(e));
    }
  };

  /* ------------------------ Render ------------------------- */
  return (
    <div style={{ position: 'relative,', minHeight: '60vh' }}>
      {/* ---------- Overlay de cuenta atrás / sincronización ---------- */}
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

      {/* -------------------- Contenido -------------------- */}
      <Stack spacing={1} w="100%" mt={{ base: 2, md: 2 }}>
        {/* Botones cabecera */}
        <Stack direction="row" justify="center" spacing={4}>
          <Button {...primaryBtn} onClick={resendSOS}>
            <Text as="span" color="#fff" display="inline">
              {t('SOS')}
            </Text>
            <FiRepeat size={20} color="#fff" style={{ marginLeft: 8, marginRight: 4, verticalAlign: 'middle' }} />
            <MdWatch size={22} color="#fff" style={{ marginLeft: 2, verticalAlign: 'middle' }} />
          </Button>
          <Button {...primaryBtn} onClick={refreschDataEmergencyButton}>
            <LuRefreshCcw size={20} color="#fff" style={{ marginRight: 8, verticalAlign: 'middle' }} />
            <Text as="span" color="#fff" display="inline">
              {t('Refresh')}
            </Text>
          </Button>
        </Stack>

        {/* Llamada (si quieres añadir FIND en el futuro, ya tienes el handler arriba) */}
        <Stack direction="row" spacing={4} justify="center" mt={4} mb={4}>
          <CreateMeetingComponent emergencyButton={patient?.EmergencyButton} />
          {/* Ejemplo para FIND (oculto si no lo usas):
          <Button
            bg="#2D3748"
            color="white"
            borderRadius="md"
            fontWeight="normal"
            px={4}
            h="42px"
            onClick={() => handleFindEmergencyButton(patient?.EmergencyButton?.imei)}
            isDisabled={!isConnected || !patient?.EmergencyButton?.imei}
            isLoading={finding}
            _hover={{ transform: 'translateY(-2px)', boxShadow: 'lg' }}
          >
            <HStack spacing={2}>
              <GiVibratingBall size={20} />
              <Text as="span" color="#fff">
                {t('Find')}
              </Text>
            </HStack>
          </Button>
          */}
        </Stack>

        {/* ------------- TARJETAS / MAPAS ------------- */}
        {/* FILA 1: geovalla y pasos */}
        <Stack direction={{ base: 'column', lg: 'row' }}>
          {/* -------- Pasos diarios -------- */}
          <Stack
            flex="1"
            h={CARD_H}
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
              {/* Ayer */}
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

              {/* Hoy */}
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
                <Text fontSize="sm" mt={-1}>{t('Steps today')}</Text>
              </VStack>
            </Flex>

            {/* Mini-gráfica con protección de tamaño */}
            <Box ref={stepsChartRef} w="100%" h="46px" mt={3}>
              {stepsW > 0 && stepsH > 0 && (
                <MiniChart data={stepStats.trend} dataKey="steps" stroke="#E56E1C" />
              )}
            </Box>
          </Stack>

          {/* Geovalla */}
          <Stack
            w={{ base: '100%', lg: '66.667%' }}
            h={CARD_H}
            bg="white"
            borderRadius={10}
            overflow="hidden"
            position="relative"
          >
            <Box
              position="absolute"
              top="12px"
              right="12px"
              zIndex={20}
              bg="whiteAlpha.800"
              borderRadius="full"
              boxShadow="md"
              w="32px"
              h="32px"
              display="flex"
              alignItems="center"
              justifyContent="center"
              cursor="pointer"
              _hover={{ bg: 'gray.100' }}
              onClick={() => setIsGeofenceMapExpanded(true)}
            >
              <GrExpand size={20} color="#2A4365" />
            </Box>

            <LocationPatientProfile
              key={`geo-${localGeofence.center.lat}-${localGeofence.center.lng}-${localGeofence.accuracy}`}
              latitude={localGeofence.center.lat}
              longitude={localGeofence.center.lng}
              accuracy={localGeofence.accuracy}
              center={localGeofence.center}
              mapType={mapType}
              photoPatientUrl={patientPhotoUrl}
              isGeofence
              isZoomed
              showRouteFromDevice={false}
              showBottomUI={false}   // ← oculta barra/controls en la tarjeta
            />

            <Flex
              position="absolute"
              bottom="12px"
              left="12px"
              right="12px"
              zIndex={10}
              align="center"
              justify="space-between"
            >
              <Box bg="rgba(0,0,0,0.7)" color="white" px={3} py={2} borderRadius={8}>
                <Text fontSize="sm">
                  {t('Geofence radius')} {Number(localGeofence.accuracy) || 0} {t('Meters')}
                </Text>
              </Box>

              <button
                onClick={handleEditGeofence}
                style={{ padding: '8px 12px', background: '#3182ce', color: '#fff', borderRadius: 6, border: 'none', cursor: 'pointer' }}
              >
                {t('Edit')}
              </button>
            </Flex>
          </Stack>
        </Stack>

        {/* Selector de mapa */}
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

        {/* FILA 2: última ubicación */}
        <Stack
          w="100%"
          h={CARD_H}
          bg="gray.200"
          borderRadius={10}
          overflow="hidden"
          align="center"
          justify="center"
          mt="2"
          mb={6}
          position="relative"
        >
          {/* Botón expandir */}
          <Box
            position="absolute"
            top="12px"
            right="12px"
            zIndex={20}
            bg="whiteAlpha.800"
            borderRadius="full"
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
            latitude={lastLoc.lat}
            longitude={lastLoc.lon}
            accuracy={lastLoc.acc}
            center={{ lat: lastLoc.lat, lng: lastLoc.lon }}
            mapType={mapType}
            isZoomed
            showRouteFromDevice
            allowAlternatives={false}
            showBottomUI={false}   // ← NO barra en minimapa
            photoPatientUrl={patientPhotoUrl}
          />
        </Stack>

        {/* ---------------- MODALS EXPAND ---------------- */}
        {/* Geofence modal */}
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
            <Box position="relative" w="100vw" h={isMobile ? '100vh' : '90vh'} minH={isMobile ? '100vh' : '90vh'}>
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
              <ModalBody p={0} w="100%" h="100%" display="flex" flexDir="column">
                <Box flex="1" position="relative">
                  <LocationPatientProfile
                    mapType={mapType}
                    editable
                    latitude={editedCenter.lat}
                    longitude={editedCenter.lng}
                    accuracy={radiusThreshold}
                    onCenterChange={setEditedCenter}
                    onRadiusChange={setRadiusThreshold}
                    center={editedCenter}
                    photoPatientUrl={patientPhotoUrl}
                    isGeofence
                    isZoomed
                    showRouteFromDevice={false}
                    showBottomUI={false}   // ← oculta el “modal flotante” de la izquierda
                  />
                </Box>

                <Flex
                  bg="white"
                  p={{ base: 3, md: 4 }}
                  justify="space-between"
                  align="center"
                  borderTop="1px solid #eee"
                >
                  <HStack spacing={3} align="center">
                    <Text>{t('Radius')}</Text>
                    <input
                      type="number"
                      min={10}
                      step={5}
                      value={radiusThreshold}
                      onChange={(e) => setRadiusThreshold(Number(e.target.value))}
                      style={{ width: 90, padding: '6px 8px', border: '1px solid #ddd', borderRadius: 6 }}
                    />
                    <Text>{t('Meters')}</Text>
                  </HStack>

                  <HStack spacing={2}>
                    <Button variant="ghost" onClick={() => setIsGeofenceMapExpanded(false)}>
                      {t('Cancel')}
                    </Button>
                    <Button colorScheme="teal" onClick={handleSaveGeofence}>
                      {t('Save')}
                    </Button>
                  </HStack>
                </Flex>
              </ModalBody>
            </Box>
          </ModalContent>
        </Modal>

        {/* Last-location modal */}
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
            <Box position="relative" w="100vw" h={isMobile ? '100vh' : '90vh'} minH={isMobile ? '100vh' : '90vh'}>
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
              <ModalBody
                p={0}
                w="100vw"
                h={isMobile ? '100vh' : '90vh'}
                display="flex"
                alignItems="stretch"
                justifyContent="stretch"
              >
                <Box w="100vw" h={isMobile ? '100vh' : '90vh'} position="relative">
                  <LocationPatientProfile
                    latitude={lastLoc.lat}
                    longitude={lastLoc.lon}
                    accuracy={lastLoc.acc}
                    center={{ lat: lastLoc.lat, lng: lastLoc.lon }}
                    mapType={mapType}
                    isGeofence={false}
                    isZoomed
                    photoPatientUrl={patientPhotoUrl}
                    showRouteFromDevice
                    allowAlternatives    // ← sí alternativas
                    showBottomUI         // ← sí barra de rutas aquí
                  />
                  {!lastLoc.hasLast && (
                    <AbsoluteCenter bg="rgba(0,0,0,0.6)" color="white" p={2} borderRadius={8}>
                      <Text fontWeight="normal">{t('No location data')}</Text>
                    </AbsoluteCenter>
                  )}
                </Box>
              </ModalBody>
            </Box>
          </ModalContent>
        </Modal>
      </Stack>
    </div>
  );
};
