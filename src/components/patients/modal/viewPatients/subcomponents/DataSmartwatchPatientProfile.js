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
import {
  updatePatient,
  sendReconfigureSos,
  resetStepsSmartwatch,
} from '../../../../../services/PatientServices';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import axios from 'axios';
import { RefreshInterval } from './RefreshInterval';
import { GrExpand } from 'react-icons/gr';
import { FiRepeat } from 'react-icons/fi';
import { MdWatch } from 'react-icons/md';
import { LuRefreshCcw } from 'react-icons/lu';
import { GiVibratingBall } from 'react-icons/gi';

/* ------------------------------------------------------------------ */
/* Componente principal                                               */
/* ------------------------------------------------------------------ */

export const DataSmartwatchPatientProfile = ({
  dataPatient,
  refreschData,
  refreshDataPatient: refreshDataPatientProp,
  refreshCounter,
  patient,
}) => {
  const { t } = useTranslation();
  const toast = useToast();

  const [isGeofenceMapExpanded, setIsGeofenceMapExpanded] = useState(false);
  const [isLastLocationMapExpanded, setIsLastLocationMapExpanded] = useState(false);

  const refreshDataPatient =
    typeof refreshDataPatientProp === 'boolean'
      ? refreshDataPatientProp
      : false;

  /* ------------------------------------------------------------------ */
  /* Tiempo del contador                                                */
  /* ------------------------------------------------------------------ */
  const time = convertMinSeconds(refreshCounter);
  const isMobile = useBreakpointValue({ base: true, md: false });

  /* ------------------------------------------------------------------ */
  /* ✅ Pasos: priorizar stepsHistory del backend; si no, generarlo     */
  /* ------------------------------------------------------------------ */

  /** 1️⃣  Intentamos usar directamente lo que nos envía el backend
   *      (el mismo array que alimenta la gráfica del histórico). */
  let stepsHistory = Array.isArray(dataPatient?.stepsHistory)
    ? dataPatient.stepsHistory.map((s) => ({
        // Aseguramos los campos que ProgressBarSteps necesita
        steps: Number(s.steps ?? s.value ?? 0),
        createdAt: s.createdAt ?? s.timestamp ?? s.date,
      }))
    : [];

  /** 2️⃣  Fallback: si no existe stepsHistory, derivamos los pasos
   *      de TODOS los registros de vitals (cuando sea un array).      */
  if (!stepsHistory.length) {
    const vitalsArray = Array.isArray(dataPatient?.vitals)
      ? dataPatient.vitals
      : [];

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
  /*  Estados y funciones auxiliares                                    */
  /* ------------------------------------------------------------------ */
  const [isPaused, setIsPaused] = useState(false);
  const togglePause = () => setIsPaused((prev) => !prev);

  const resetSteps = async () => {
    try {
      await resetStepsSmartwatch(patient?.SmartWatch?.imei);
      okToast(toast, '✅ Pasos reiniciados');
    } catch (error) {
      errorToast(toast, '❌ Error al reiniciar los pasos', error);
    }
  };

  const [mapType, setMapType] = useState('hybrid');
  const [isEditing, setIsEditing] = useState(false);
  const [editedCenter, setEditedCenter] = useState({
    lat: Number(patient?.refLocation?.lat) || 0,
    lng: Number(patient?.refLocation?.lon) || 0,
  });
  const [editedRadius, setEditedRadius] = useState(
    patient?.refLocation?.accuracy || 100,
  );

  /* ------------------------------------------------------------------ */
  /* Lógica de geofence, SOS, temperaturas...                           */
  /* ------------------------------------------------------------------ */
  /* ------------------------------------------------------------------ */
  /* Si no hay datos del paciente                                       */
  /* ------------------------------------------------------------------ */

  const handleEditGeofence = () => {
    setEditedCenter({
      lat: patient?.refLocation?.lat,
      lng: patient?.refLocation?.lon,
    });
    setEditedRadius(patient?.refLocation?.accuracy || 100);
    setIsEditing(true);
  };

  const handleSaveGeofence = async () => {
    const newRefLocation = {
      lat: editedCenter.lat,
      lon: editedCenter.lng,
      accuracy: editedRadius,
    };

    try {
      await updatePatient({ ...patient, refLocation: newRefLocation });

      setEditedCenter({
        lat: newRefLocation.lat,
        lng: newRefLocation.lon,
      });
      setEditedRadius(newRefLocation.accuracy);
      okToast(toast, '✅ Guardado', 'Geovalla actualizada');
      setIsEditing(false);
      refreschData();
    } catch (error) {
      errorToast(toast, '❌ Error', error);
    }
  };

  const isConnected = dataPatient.connectionStatus === true;

  let bp = dataPatient?.vitals?.bloodPressure;
  if (typeof bp === 'string') {
    try {
      bp = JSON.parse(bp);
    } catch (e) {
      console.error('❌ JSON.parse failed', e);
      bp = null;
    }
  }
  const systolic  =
    bp?.bloodPressure1 ??
    bp?.systolic       ??
    bp?.SYSTOLIC;

  const diastolic =
    bp?.bloodPressure2 ??
    bp?.diastolic      ??
    bp?.DIASTOLIC;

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
      okToast(
        toast,
        t('Correct request'),
        t('Se ha enviado la señal al reloj para emitir sonido'),
      );
    } catch (error) {
      errorToast(toast, t('ERROR'), error);
    }
  };

  const getCropPhotoUrl = (photoPatient) => {
    if (!photoPatient) return 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';
    const nameWithoutExt = photoPatient.replace(/\.(jpg|jpeg|png)$/i, '');
    return `https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/${nameWithoutExt}_crop.png`;
  };
  const patientPhotoUrl = getCropPhotoUrl(patient?.photoPatient);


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
  }


  /* ------------------------------------------------------------------ */
  /* Render                                                             */
  /* ------------------------------------------------------------------ */

  return (
    <div style={{ position: 'relative', minHeight: '60vh' }}>
      <Stack
        w="100%"
        direction="column"
        gap={5}
        borderRadius={{ base: 5, lg: 10 }}
        pt={{ base: 2, md: 3, lg: 5 }}
        position="relative"
      >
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
            style={{
              backdropFilter: 'blur(3px)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              minWidth: '200px',
              maxWidth: '250px'
            }}
          >
            <Heading zIndex={5} size="lg" color="#222">{time}</Heading>
            <Text>{t('Collecting patient data')}</Text>
            <Spinner />
          </Box>
        )}
      </Stack>

      <Stack spacing={1} w="100%">
        <Stack direction="row" justify="center" spacing={4}>
          <Button
            bg="#289285"
            color="white"
            fontSize="sm"
            h="32px"
            px="3"
            borderRadius="md"
            fontWeight="normal"
            onClick={resendSOS}
            _hover={{ bg: '#289285', transform: 'translateY(-2px)', boxShadow: 'lg' }}
            _active={{ bg: '#289285' }}
          >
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
          <RefreshInterval
            onRefresh={refreschData}
            imei={patient?.SmartWatch?.imei}
            buttonProps={{
              bg: '#289285',
              color: 'white',
              fontSize: 'sm',
              fontWeight: 'normal',
              h: '32px',
              minW: '120px',
              borderRadius: 'md',
              _hover: {
                bg: '#289285',
                transform: 'translateY(-2px)',
                boxShadow: 'lg',
              },
              _active: { bg: '#289285' },
            }}
          >
            <HStack spacing={2}>
              <LuRefreshCcw size={20} color="#fff" />
              <Text as="span" color="#fff" display="inline">
                {t('Refresh')}
              </Text>
            </HStack>
          </RefreshInterval>
        </Stack>
      </Stack>

      <Stack direction="row" spacing={4} justify="center" mt={2} mb={4}>
        <Box
          sx={{
            '& button': {
              bg: '#3182ce',
              color: 'white',
              fontWeight: 'normal',
              _hover: { bg: '#3182ce' },
            },
          }}
        >
          <CreateMeetingComponent smartWatch={patient?.SmartWatch} />
        </Box>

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
            <GiVibratingBall size={20} color="#fff" />
            <Text as="span" color="#fff" display="inline">
              {t('Find')}
            </Text>
          </HStack>
        </Button>
      </Stack>

      <Stack direction="column" gap={{ base: 1, sm: 1, xl: 1 }}>
        <Stack direction={{ base: 'column', sm: 'row' }} gap={{ base: 1, sm: 1, xl: 1 }}>
          <Stack
            w="100%"
            bgColor="gray.200"
            borderRadius={10}
            p={{ base: 2, lg: 4 }}
            textAlign="center"
            justify="center"
          >
            <VStack gap={0}>
              <Text>BPM</Text>
              <Text fontSize={{ base: '3xl', lg: '4xl' }} fontWeight="bold">
                {dataPatient?.vitals?.heartRate || t('No data')}
              </Text>
            </VStack>
          </Stack>
          <Stack
            w="100%"
            bgColor="gray.200"
            borderRadius={10}
            p={{ base: 2, lg: 5 }}
            textAlign="center"
            justify="center"
          >
            <Text>{t('Blood pressure')}</Text>
            <Text fontSize={{ base: '3xl', lg: '4xl' }} fontWeight="bold">
              {systolic ?? 'NA'} / {diastolic ?? 'NA'}
            </Text>
          </Stack>
          <Stack
            w="100%"
            bgColor="gray.200"
            borderRadius={10}
            p={{ base: 2, lg: 5 }}
            textAlign="center"
            justify="center"
          >
            <Text>{t('Blood oxygen')}</Text>
            <Text fontSize={{ base: '3xl', lg: '4xl' }} fontWeight="bold">
              {dataPatient?.vitals?.oxygen || t('No data')}
            </Text>
          </Stack>
        </Stack>

        <Stack direction={{ base: 'column', sm: 'row' }} spacing={1} w="100%">
          
          {/* Temperatura */}
          <Stack
            w={{ base: '100%', lg: '50%' }}
            h={{ base: '12rem', sm: '14rem', xl: '14rem' }}
            bgColor="gray.200"
            borderRadius={10}
            justify="center"
            align="center"
            textAlign="center"
            p={4}
          >
            <VStack gap={0}>
              <Text>{t('Temperature')}</Text>
              <Text fontSize={{ base: '3xl', lg: '4xl' }} fontWeight="bold">
                {dataPatient?.temperatures?.temperature
                  ? `${dataPatient.temperatures?.temperature?.toFixed?.(1) ?? '-'} °C`
                  : 'Sin datos'}
              </Text>
            </VStack>
          </Stack>

          {/* Pasos diarios */}
          <Stack
            w={{ base: '100%', lg: '50%' }}
            h={{ base: '12rem', sm: '14rem', xl: '14rem' }}
            bgColor="gray.200"
            borderRadius={10}
            justify="center"
            align="center"
            p={4}
          >
            <ProgressBarSteps
              stepsRecords={stepsHistory}
              togglePause={togglePause}
              resetSteps={resetSteps}
              isPaused={isPaused}
            />
          </Stack>
        </Stack>

        <Stack direction="row" align="center" mb={2} mt={3}>
          <Text color="white" fontWeight="normal">{t('Map View')}</Text>
          <select
            value={mapType}
            onChange={(e) => setMapType(e.target.value)}
            style={{
              padding: '4px 8px',
              borderRadius: '6px',
              border: '1px solid #ccc',
            }}
          >
            <option value="roadmap">{t('Map')}</option>
            <option value="satellite">{t('Satellite')}</option>
            <option value="terrain">{t('Land')}</option>
            <option value="hybrid">{t('Hybrid')}</option>
          </select>
        </Stack>

        <Box h={350}>
          <Stack
            direction={{ base: 'column', lg: 'row' }}
            w="100%"
            h={{ base: '25rem', xl: '20rem' }}
            spacing={2}
          >
            <Stack
              w={{ base: '100%', lg: '50%' }}
              h="100%"
              bgColor="white"
              borderRadius={10}
              mt="2"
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
                _hover={{ bg: "gray.100" }}
                onClick={() => setIsGeofenceMapExpanded(true)}
              >
                <GrExpand size={20} color="#2A4365" />
              </Box>
              
              {isEditing ? (
                <LocationPatientProfile
                  center={editedCenter}
                  latitude={editedCenter.lat}
                  longitude={editedCenter.lng}
                  accuracy={editedRadius}
                  mapType={mapType}
                  editable
                  onCenterChange={setEditedCenter}
                  onRadiusChange={setEditedRadius}
                />
              ) : (
                <LocationPatientProfile
                  latitude={patient?.refLocation?.lat}
                  longitude={patient?.refLocation?.lon}
                  accuracy={patient?.refLocation?.accuracy}
                  center={{
                    lat: patient?.refLocation?.lat,
                    lng: patient?.refLocation?.lon,
                  }}
                  mapType={mapType}
                  photoPatientUrl={patientPhotoUrl}
                  isGeofence={true}
                />
              )}
              <AbsoluteCenter
                top={10}
                bg="rgba(0,0,0,0.7)"
                color="white"
                p={2}
                borderRadius={8}
              >
                <Text fontSize="md" fontWeight="normal">
                  {t('Geofence radius')}{' '}
                  {patient?.refLocation?.accuracy || 'N/A'} {t('Meters')}
                </Text>
              </AbsoluteCenter>
              <Box position="absolute" bottom="12px" right="12px" zIndex={10}>
                {isEditing ? (
                  <Stack direction="row" spacing={2}>
                    <input
                      type="number"
                      value={editedRadius}
                      onChange={(e) => setEditedRadius(Number(e.target.value))}
                      style={{
                        padding: '4px 8px',
                        borderRadius: '6px',
                        border: '1px solid #ccc',
                      }}
                      min={10}
                      max={1000}
                    />
                    <button
                      onClick={handleSaveGeofence}
                      style={{
                        padding: '8px 12px',
                        background: '#38a169',
                        color: 'white',
                        borderRadius: '6px',
                        border: 'none',
                        cursor: 'pointer',
                        fontWeight: 'bold',
                      }}
                    >
                      {t('Save')}
                    </button>
                  </Stack>
                ) : (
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
                )}
              </Box>
            </Stack>
            <Stack
              w={{ base: '100%', lg: '50%' }}
              h="100%"
              bgColor="white"
              borderRadius={10}
              mt="2"
              mb={6}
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
                _hover={{ bg: "gray.100" }}
                onClick={() => setIsLastLocationMapExpanded(true)}
              >
                <GrExpand size={20} color="#2A4365" />
              </Box>

              <LocationPatientProfile
                latitude={dataPatient?.lastLocation?.lat}
                longitude={dataPatient?.lastLocation?.lon}
                accuracy={dataPatient?.lastLocation?.accuracy}
                center={{
                  lat:
                    parseFloat(
                      dataPatient?.lastLocation?.lat || patient?.refLocation?.lat || 0,
                    ),
                  lng:
                    parseFloat(
                      dataPatient?.lastLocation?.lon || patient?.refLocation?.lon || 0,
                    ),
                }}
                mapType={mapType}
                photoPatientUrl={patientPhotoUrl}
                zoom={17}
              />
            </Stack>
          </Stack>
        </Box>

        {/* MODAL MAPA EXPANDIDO GEOVALLA */}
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
                    latitude={patient?.refLocation?.lat}
                    longitude={patient?.refLocation?.lon}
                    accuracy={patient?.refLocation?.accuracy}
                    center={{
                      lat: patient?.refLocation?.lat,
                      lng: patient?.refLocation?.lon,
                    }}
                    mapType={mapType}
                    photoPatientUrl={patientPhotoUrl}
                    isZoomed={true}
                    isGeofence={true}
                    enlargePatientPhoto={false}
                    key={isGeofenceMapExpanded ? "geo-expanded" : "geo-collapsed"}
                  />
                </Box>
              </ModalBody>
            </Box>
          </ModalContent>
        </Modal>

        {/* MODAL MAPA EXPANDIDO ÚLTIMA UBICACIÓN */}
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
                    isZoomed={true}
                    isGeofence={false}
                    enlargePatientPhoto={false}
                    key={isLastLocationMapExpanded ? "loc-expanded" : "loc-collapsed"}
                  />
                </Box>
              </ModalBody>
            </Box>
          </ModalContent>
        </Modal>
      </Stack>
    </div>
  );
};
