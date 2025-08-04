/* eslint-disable react/no-unescaped-entities */
import {
  AbsoluteCenter,
  Heading,
  Spinner,
  Stack,
  Text,
  Box,
  useToast,
  Button,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalBody,
  ModalCloseButton,
  useBreakpointValue
} from '@chakra-ui/react';
import { LocationPatientProfile } from './LocationPatientProfile';
import { convertMinSeconds } from '../../../../../utils/ConvertMinSeconds';
import { ProgressBarSteps } from './ProgressBarSteps';
import CreateMeetingComponent from './CreateMeetingComponent';
import { errorToast, okToast } from '../../../../../utils/toast';
import { sendReconfigureSos } from '../../../../../services/PatientServices';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { GrExpand } from 'react-icons/gr';
import { FiRepeat } from "react-icons/fi";
import { MdWatch } from "react-icons/md";
import { LuRefreshCcw } from "react-icons/lu";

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
  /* -------------------- Hooks & helpers -------------------- */
  const { t } = useTranslation();
  const toast       = useToast();
  const time        = convertMinSeconds(refreshCounter);
  const isMobile = useBreakpointValue({ base: true, md: false });
  const isConnected = dataPatientEmergencyButton.connectionStatus === true;

  /* ---------------------- UI state ------------------------- */
  const [mapType, setMapType]                                 = useState('hybrid');
  const [isGeofenceMapExpanded, setIsGeofenceMapExpanded]     = useState(false);
  const [isLastLocationMapExpanded, setIsLastLocationMapExpanded] = useState(false);

  /* ------------------- Early-return vacío ------------------ */
  if (!Object.keys(dataPatientEmergencyButton).length) {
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
      await sendReconfigureSos(patient.patientId);
      okToast(toast, t('Correct request'), t('SOS reconfiguration'));
    } catch (e) {
      errorToast(toast, t('ERROR SENDING'), e);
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
            <FiRepeat
              size={20}
              color="#fff"
              style={{ marginLeft: 8, marginRight: 4, verticalAlign: "middle" }}
            />
            <MdWatch
              size={22}
              color="#fff"
              style={{ marginLeft: 2, verticalAlign: "middle" }}
            />
          </Button>
          <Button {...primaryBtn} onClick={refreschDataEmergencyButton}>
            <LuRefreshCcw
              size={20}
              color="#fff"
              style={{ marginRight: 8, verticalAlign: "middle" }}
            />
            <Text as="span" color="#fff" display="inline">
              {t('Refresh')}
            </Text>
          </Button>
        </Stack>

        {/* Llamada */}
        <Stack direction="row" justify="center" mt={2} mb={4}>
          <Box
            sx={{
              '& button': {
                fontWeight: 'normal',
              },
            }}
          >
            <CreateMeetingComponent emergencyButton={patient?.EmergencyButton} />
          </Box>
        </Stack>

        {/* ------------- TARJETAS / MAPAS ------------- */}
        {/* FILA 1: geovalla y pasos */}
        <Stack direction={{ base: 'column', lg: 'row' }} gap={{ base: 4, sm: 4, xl: 5 }}>
          {/* Pasos */}
          <Stack
            w={{ base: '100%', lg: '33.333%' }}
            h={CARD_H}
            bg="gray.200"
            borderRadius={10}
            justify="center"
            align="center"
            p={2}
          >
            <ProgressBarSteps dataPatient={dataPatientEmergencyButton} />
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
              isGeofence={true}
              isZoomed={false}
              photoPatientUrl={patientPhotoUrl}
            />
            <AbsoluteCenter
              top={10}
              bg="rgba(0,0,0,0.7)"
              color="white"
              p={2}
              borderRadius={8}
            >
              <Text fontWeight="normal" fontSize="md">
                {t('Geofence radius')} {patient?.refLocation?.accuracy || 'N/A'} {t('Meters')}
              </Text>
            </AbsoluteCenter>
          </Stack>
        </Stack>

        {/* Selector de mapa (solo abajo, como en la imagen 2) */}
        <Box mt={4} mb={2} w="100%">
          <Stack direction="row" align="center">
            <Text color="white" fontWeight="normal">{t('Map View')}</Text>
            <select
              value={mapType}
              onChange={(e) => setMapType(e.target.value)}
              style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid #ccc', marginLeft: 8 }}
            >
              <option value="roadmap">{t('Map')}</option>
              <option value="satellite">{t('Satellite')}</option>
              <option value="terrain">{t('Land')}</option>
              <option value="hybrid">{t('Hybrid')}</option>
            </select>
          </Stack>
        </Box>

        {/* FILA 2: última ubicación */}
        <Stack
          w="100%"
          h={CARD_H}
          bg="gray.200"
          borderRadius={10}
          overflow="hidden"
          align="center"
          justify="center"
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

          {dataPatientEmergencyButton?.lastLocation?.lat ? (
            <LocationPatientProfile
              latitude={dataPatientEmergencyButton.lastLocation.lat}
              longitude={dataPatientEmergencyButton.lastLocation.lon}
              accuracy={dataPatientEmergencyButton.lastLocation.accuracy}
              mapType={mapType}
            />
          ) : (
            <Text color="gray.600" fontSize="lg">
              {t('No location data')}
            </Text>
          )}
        </Stack>

        {/* ---------------- MODALS EXPAND ---------------- */}
        {/* Geofence modal */}
<Modal
  isOpen={isGeofenceMapExpanded}
  onClose={() => setIsGeofenceMapExpanded(false)}
  size={isMobile ? "full" : "6xl"}
  isCentered
>
  <ModalOverlay />
  <ModalContent
    p={0}
    borderRadius={isMobile ? 0 : "lg"}
    overflow="hidden"
    minH={isMobile ? "100vh" : "90vh"}
    bg="transparent"
    maxW="100vw"
    m={0}
  >
    <Box
      position="relative"
      w="100vw"
      h={isMobile ? "100vh" : "90vh"}
      minH={isMobile ? "100vh" : "90vh"}
      maxH={isMobile ? "100vh" : "90vh"}
    >
      <ModalCloseButton
        position="absolute"
        top="16px"
        right="16px"
        zIndex={10}
        bg="whiteAlpha.800"
        borderRadius="full"
        boxShadow="md"
        _hover={{ bg: "white" }}
      />
      <ModalBody
        p={0}
        w="100vw"
        h={isMobile ? "100vh" : "90vh"}
        display="flex"
        alignItems="stretch"
        justifyContent="stretch"
      >
        <Box w="100vw" h={isMobile ? "100vh" : "90vh"} position="relative">
          <LocationPatientProfile
            latitude={Number(patient?.refLocation?.lat) || 0}
            longitude={Number(patient?.refLocation?.lon) || 0}
            accuracy={Number(patient?.refLocation?.accuracy) || 100}
            mapType={mapType}
            isGeofence={true}
            isZoomed={true}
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
  size={isMobile ? "full" : "6xl"}
  isCentered
>
  <ModalOverlay />
  <ModalContent
    p={0}
    borderRadius={isMobile ? 0 : "lg"}
    overflow="hidden"
    minH={isMobile ? "100vh" : "90vh"}
    bg="transparent"
    maxW="100vw"
    m={0}
  >
    <Box
      position="relative"
      w="100vw"
      h={isMobile ? "100vh" : "90vh"}
      minH={isMobile ? "100vh" : "90vh"}
      maxH={isMobile ? "100vh" : "90vh"}
    >
      <ModalCloseButton
        position="absolute"
        top="16px"
        right="16px"
        zIndex={10}
        bg="whiteAlpha.800"
        borderRadius="full"
        boxShadow="md"
        _hover={{ bg: "white" }}
      />
      <ModalBody
        p={0}
        w="100vw"
        h={isMobile ? "100vh" : "90vh"}
        display="flex"
        alignItems="stretch"
        justifyContent="stretch"
      >
        <Box w="100vw" h={isMobile ? "100vh" : "90vh"} position="relative">
          {dataPatientEmergencyButton?.lastLocation?.lat ? (
            <LocationPatientProfile
              latitude={Number(dataPatientEmergencyButton?.lastLocation?.lat) || 0}
              longitude={Number(dataPatientEmergencyButton?.lastLocation?.lon) || 0}
              accuracy={Number(dataPatientEmergencyButton?.lastLocation?.accuracy) || 100}
              mapType={mapType}
              isGeofence={false}
              isZoomed={true}
              photoPatientUrl={patientPhotoUrl}
            />
          ) : (
            <Box
              w="100%"
              h="100%"
              display="flex"
              alignItems="center"
              justifyContent="center"
              bg="gray.200"
            >
              <Text>{t('No location data')}</Text>
            </Box>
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
