import {
  Box,
  Button,
  Flex,
  HStack,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalOverlay,
  Stack,
  Text,
  useBreakpointValue,
  useToast,
} from '@chakra-ui/react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GrExpand } from 'react-icons/gr';
import { LuRefreshCcw } from 'react-icons/lu';
import { LocationPatientProfile } from './LocationPatientProfile';
import { RefreshInterval } from './RefreshInterval';
import { okToast, errorToast } from '../../../../../utils/toast';
import { updatePatient } from '../../../../../services/PatientServices';
import { formatMeters } from '../../../../../utils/formatNumber';
import useDeviceOrigin from '../../../../../hooks/useDeviceOrigin';
import { getWatchLastLocation } from '../../../../../services/WatchService';

function getCropPhotoUrl(photoPatient) {
  if (!photoPatient)
    return 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';
  const nameWithoutExt = photoPatient.replace(/\.(jpg|jpeg|png)$/i, '');
  return `https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/${nameWithoutExt}_crop.png`;
}

/**
 * Muestra solo la parte de GEOLOCALIZACIÓN:
 * 1) Última ubicación (ancho completo)
 * 2) Geovalla (ancho completo, debajo)
 */
export default function DataGeolocationPatientProfile({
  patient,
  dataPatient,
  refreschData,            // función que ya tienes para refrescar datos del reloj
  onGeofenceUpdated,       // callback para que el padre refresque patient
}) {
  const { t } = useTranslation();
  const toast = useToast();
  const isMobile = useBreakpointValue({ base: true, md: false });
  const { origin } = useDeviceOrigin(true);
  const [liveWatchLoc, setLiveWatchLoc] = useState(null);
  const [watchPollId, setWatchPollId] = useState(null);

  // Tipo de mapa
  const [mapType, setMapType] = useState('hybrid');

  // Estado modal “ampliado”
  const [isGeofenceMapExpanded, setIsGeofenceMapExpanded] = useState(false);
  const [isLastLocationMapExpanded, setIsLastLocationMapExpanded] = useState(false);

  // Estado local geovalla mostrado en la mini-tarjeta (optimista)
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

  // Controles de edición dentro del modal de geovalla
  const [editedCenter, setEditedCenter] = useState({
    lat: Number(patient?.refLocation?.lat) || 0,
    lng: Number(patient?.refLocation?.lon) || 0,
  });
  const [radiusThreshold, setRadiusThreshold] = useState(
    Number(patient?.defaultValueAlarmConfig?.location?.radiusThreshold) || 100
  );

  useEffect(() => {
    // Mantener sincronizado con patient (cuando refresca)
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
      Number(patient?.defaultValueAlarmConfig?.location?.radiusThreshold) || 100
    );
  }, [
    patient?.refLocation?.lat,
    patient?.refLocation?.lon,
    patient?.refLocation?.accuracy,
    patient?.defaultValueAlarmConfig?.location?.radiusThreshold,
  ]);

  useEffect(() => {
    // Sólo en el mapa ampliado de "Última ubicación"
    if (!isLastLocationMapExpanded) {
      if (watchPollId) clearInterval(watchPollId);
      setWatchPollId(null);
      setLiveWatchLoc(null);
      return;
    }

    const imei =
      patient?.SmartWatch?.imei ||
      patient?.smartwatch?.imei ||
      patient?.watch?.imei ||
      dataPatient?.watch?.imei;

    if (!imei) return;

    let disposed = false;

    const fetchOnce = async () => {
      try {
        const loc = await getWatchLastLocation(imei);
        if (disposed) return;
        if (Number.isFinite(loc?.lat) && Number.isFinite(loc?.lon)) {
          setLiveWatchLoc(loc);
        }
      } catch (e) {
        // silencioso; reintentará en el próximo tick
      }
    };

    // Primera petición inmediata + interval de 20 s
    fetchOnce();
    const id = setInterval(fetchOnce, 20000);
    setWatchPollId(id);

    return () => {
      disposed = true;
      clearInterval(id);
      setWatchPollId(null);
    };
  }, [
    isLastLocationMapExpanded,
    patient?.SmartWatch?.imei,
    patient?.smartwatch?.imei,
    patient?.watch?.imei,
    dataPatient?.watch?.imei,
  ]);

  const handleRadiusChange = (e) => setRadiusThreshold(Number(e.target.value));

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

    // Optimista en UI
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
      setIsGeofenceMapExpanded(false);

      // refresca datos del reloj sin arrancar contador
      await refreschData?.({ silent: true, startTimer: false });
      onGeofenceUpdated?.();
    } catch (error) {
      errorToast(toast, '❌ Error', error?.message || String(error));
    }
  };

  const patientPhotoUrl = getCropPhotoUrl(patient?.photoPatient);

  // Valor seguro para mostrar el radio de la geovalla
  const geofenceAccuracyToShow = Number.isFinite(Number(localGeofence?.accuracy))
    ? Number(localGeofence.accuracy)
    : Number(radiusThreshold ?? 0);

  return (
    <>
      {/* Barra: Refresh */}
      <Stack
        direction={{ base: 'column', md: 'row' }}
        align="center"
        justify="flex-start"
        mb={2}
        mt={1}
        spacing={3}
      >
        <RefreshInterval
          onRefresh={() => refreschData?.({ silent: true })}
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

      {/* ====== MAPAS A PANTALLA COMPLETA (EN EL CONTENEDOR) ====== */}
      <Stack spacing={2} mb={6}>
        {/* 1) Última ubicación + selector tipo mapa a todo ancho */}
        <Flex align="center" justify="space-between" w="100%" gap={3}>
          <Text
            as="h3"
            fontSize={{ base: 'md', md: 'lg' }}
            fontWeight="normal"
            color="whiteAlpha.900"
            mb={0}
          >
            {t('Last location')}
          </Text>

          <Box flexShrink={0}>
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
          </Box>
        </Flex>
        <Stack
          h={{ base: 320, md: 380, lg: 420 }}
          bg="white"
          borderRadius={10}
          position="relative"
        >
          {/* Botón ampliar */}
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
            onClick={() => setIsLastLocationMapExpanded(true)}
          >
            <GrExpand size={20} color="#2A4365" />
          </Box>

          <LocationPatientProfile
            patient={patient}
            latitude={dataPatient?.lastLocation?.lat}
            longitude={dataPatient?.lastLocation?.lon}
            accuracy={dataPatient?.lastLocation?.accuracy}
            center={
              dataPatient?.lastLocation?.lat && dataPatient?.lastLocation?.lon
                ? { lat: Number(dataPatient.lastLocation.lat), lng: Number(dataPatient.lastLocation.lon) }
                : (patient?.refLocation?.lat && patient?.refLocation?.lon
                    ? { lat: Number(patient.refLocation.lat), lng: Number(patient.refLocation.lon) }
                    : null)
            }
            mapType={mapType}
            photoPatientUrl={patientPhotoUrl}
            disablePhotoClick={true}
            origin={origin}
            showDebug={false}
            isZoomed={true}
            isMiniMap={true}
            showRouteFromDevice={true}
            allowAlternatives={false}
            showBottomUI={false}        // ocultamos banda inferior
            autoModeByDistance={true}
            autoDrivingThresholdM={1000}
          />
        </Stack>

        {/* 2) Geovalla - ocupa todo el ancho */}
        <Text
          as="h3"
          fontSize={{ base: 'md', md: 'lg' }}
          fontWeight="normal"
          color="whiteAlpha.900"
          mt={6}
        >
          {t('Geofence')}
        </Text>
        <Stack
          h={{ base: 320, md: 380, lg: 420 }}
          bg="white"
          borderRadius={10}
          position="relative"
        >
          {/* Botón ampliar */}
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
          />

          {/* Banda inferior con info + botón Editar */}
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
                {t('Geofence radius')} {formatMeters(
                  Number.isFinite(Number(localGeofence?.accuracy))
                    ? Number(localGeofence.accuracy)
                    : Number(radiusThreshold ?? 0)
                )} {t('Meters')}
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
      </Stack>

      {/* Modal Geovalla (ampliada) */}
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
            <ModalBody
              p={0}
              w="100vw"
              h="100%"
              display="flex"
              flexDir="column"
              alignItems="stretch"
              justifyContent="stretch"
            >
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
                  isGeofence={true}
                  isZoomed={true}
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
                        Number(patient?.defaultValueAlarmConfig?.location?.radiusThreshold) || 100
                      );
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

      {/* Modal Última ubicación (ampliada) */}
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
            <ModalBody
              p={0}
              w="100vw"
              h="100%"
              display="flex"
              alignItems="stretch"
              justifyContent="stretch"
            >
              <LocationPatientProfile
                patient={patient}
                latitude={dataPatient?.lastLocation?.lat}
                longitude={dataPatient?.lastLocation?.lon}
                accuracy={dataPatient?.lastLocation?.accuracy}
                center={
                  dataPatient?.lastLocation?.lat && dataPatient?.lastLocation?.lon
                    ? { lat: Number(dataPatient.lastLocation.lat), lng: Number(dataPatient.lastLocation.lon) }
                    : (patient?.refLocation?.lat && patient?.refLocation?.lon
                        ? { lat: Number(patient.refLocation.lat), lng: Number(patient.refLocation.lon) }
                        : null)
                }
                mapType={mapType}
                photoPatientUrl={patientPhotoUrl}
                disablePhotoClick={false}
                origin={origin}
                showDebug={false}
                isZoomed={true}
                isMiniMap={false}
                showRouteFromDevice={true}
                allowAlternatives={false}
                showBottomUI={true}
                autoModeByDistance={true}
                autoDrivingThresholdM={1000}
              />
            </ModalBody>
          </Box>
        </ModalContent>
      </Modal>
    </>
  );
}
