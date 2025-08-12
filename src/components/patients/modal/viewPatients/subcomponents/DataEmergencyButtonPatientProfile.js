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
import { setSOSNumbersEmergencyButton, setCenterSmsNumberEmergencyButton }
  from '../../../../../services/EmergencyButtonsServices';
import { useTranslation } from 'react-i18next';
import { useMemo, useState, useEffect, useRef } from 'react';
import { GrExpand } from 'react-icons/gr';
import { FiRepeat } from 'react-icons/fi';
import { MdWatch } from 'react-icons/md';
import { LuRefreshCcw } from 'react-icons/lu';
import { GiVibratingBall } from 'react-icons/gi';
import axios from 'axios';
import { MiniChart } from '../../../../MiniChart';

/* ---------- Hook local: medir ancho/alto de un contenedor ---------- */
function useElementSize() {
  const ref = useRef(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const cr = entries[0]?.contentRect;
      if (cr) setSize({ width: cr.width, height: cr.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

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

  // --- NUEVO: loader del botón FIND ---
  const [finding, setFinding] = useState(false);

  /* ----------- Estados métricas también aquí -------------- */
  const [vitalsLastWeek] = useState([]);

  /* ---- Tamaño del contenedor del mini‑chart de pasos ------ */
  const { ref: stepsChartRef, width: stepsW, height: stepsH } = useElementSize();

  /* -------------------- Memo hooks ------------------------- */
  const stepStats = useMemo(() => getStepsStats(vitalsLastWeek), [vitalsLastWeek]);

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

  const getCropPhotoUrl = (photoPatient) => {
    if (!photoPatient) return 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';
    const nameWithoutExt = photoPatient.replace(/\.(jpg|jpeg|png)$/i, '');
    return `https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/${nameWithoutExt}_crop.png`;
  };
  const patientPhotoUrl = getCropPhotoUrl(patient?.photoPatient);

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

      // 1) Grabar teléfonos SOS en el botón
      await setSOSNumbersEmergencyButton(imei, phones);

      // 2) Grabar número CENTER (si lo hay)
      if (p3) await setCenterSmsNumberEmergencyButton(imei, p3);

      okToast(toast, t('Correct request'), t('SOS reconfiguration'));
    } catch (e) {
      errorToast(toast, t('ERROR SENDING'), e?.response?.data?.message || e.message);
    }
  };

  // --- Enviar comando FIND al botón de emergencia ---
  const handleFindEmergencyButton = async (imeiRaw) => {
    const imei = String(imeiRaw || '').replace(/\D/g, ''); // normaliza: sólo dígitos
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

  /* ------------------------ Render ------------------------- */
  return (
    <div style={{ position: 'relative', minHeight: '60vh' }}>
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
      <Stack spacing={1} w="100%" mt={{ base: 4, md: 4 }}>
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

        {/* Llamada */}
        <Stack direction="row" spacing={4} justify="center" mt={4} mb={4}>
          <CreateMeetingComponent emergencyButton={patient?.EmergencyButton} />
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

            {/* Mini‑gráfica (solo cuando haya tamaño) */}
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
              latitude={Number(patient?.refLocation?.lat) || 0}
              longitude={Number(patient?.refLocation?.lon) || 0}
              accuracy={Number(patient?.refLocation?.accuracy) || 100}
              mapType={mapType}
              isGeofence
              isZoomed={false}
              photoPatientUrl={patientPhotoUrl}
            />
            <AbsoluteCenter top={10} bg="rgba(0,0,0,0.7)" color="white" p={2} borderRadius={8}>
              <Text fontWeight="normal" fontSize="md">
                {t('Geofence radius')} {patient?.refLocation?.accuracy || 'N/A'} {t('Meters')}
              </Text>
            </AbsoluteCenter>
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

          {(() => {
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

            return (
              <>
                <LocationPatientProfile
                  latitude={lat}
                  longitude={lon}
                  accuracy={acc}
                  center={{ lat, lng: lon }}
                  mapType={mapType}
                  isGeofence={false}
                  isZoomed={true}
                  photoPatientUrl={patientPhotoUrl}
                />
                {!hasLast && (
                  <AbsoluteCenter bg="rgba(0,0,0,0.6)" color="white" p={2} borderRadius={8}>
                    <Text fontWeight="normal">{t('No location data')}</Text>
                  </AbsoluteCenter>
                )}
              </>
            );
          })()}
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
                    latitude={Number(patient?.refLocation?.lat) || 0}
                    longitude={Number(patient?.refLocation?.lon) || 0}
                    accuracy={Number(patient?.refLocation?.accuracy) || 100}
                    mapType={mapType}
                    isGeofence
                    isZoomed
                    photoPatientUrl={patientPhotoUrl}
                  />
                </Box>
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
                  {(() => {
                    const hasLast =
                      Number.isFinite(Number(dataPatientEmergencyButton?.lastLocation?.lat)) &&
                      Number.isFinite(Number(dataPatientEmergencyButton?.lastLocation?.lon));

                    const lat = hasLast
                      ? Number(dataPatientEmergencyButton?.lastLocation?.lat)
                      : Number(patient?.refLocation?.lat) || 0;

                    const lon = hasLast
                      ? Number(dataPatientEmergencyButton?.lastLocation?.lon)
                      : Number(patient?.refLocation?.lon) || 0;

                    const acc = hasLast
                      ? Number(dataPatientEmergencyButton?.lastLocation?.accuracy) || 0
                      : Number(patient?.refLocation?.accuracy) || 0;

                    return (
                      <>
                        <LocationPatientProfile
                          latitude={lat}
                          longitude={lon}
                          accuracy={acc}
                          center={{ lat, lng: lon }}
                          mapType={mapType}
                          isGeofence={false}
                          isZoomed
                          photoPatientUrl={patientPhotoUrl}
                        />
                        {!hasLast && (
                          <AbsoluteCenter bg="rgba(0,0,0,0.6)" color="white" p={2} borderRadius={8}>
                            <Text fontWeight="normal">{t('No location data')}</Text>
                          </AbsoluteCenter>
                        )}
                      </>
                    );
                  })()}
                </Box>
              </ModalBody>
            </Box>
          </ModalContent>
        </Modal>
      </Stack>
    </div>
  );
};
