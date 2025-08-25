import { useEffect, useMemo, useState, Suspense } from 'react';
import { APIProvider, Map, Marker } from '../../../../lazy/gmaps';
import {
  Box,
  AbsoluteCenter,
  Text,
  useDisclosure,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalBody,
  Image,
  IconButton,
  useToast,
} from '@chakra-ui/react';
import { CloseIcon } from '@chakra-ui/icons';
import { useTranslation } from 'react-i18next';
import { errorToast } from '../../../../utils/toast';

// Utilidad para obtener la url ORIGINAL de la foto sin _crop
const getOriginalPatientImageUrl = (photoPatient) => {
  if (!photoPatient)
    return 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';
  if (photoPatient.startsWith('http')) return photoPatient.replace('_crop', '');
  return `https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/${photoPatient.replace('_crop', '')}`;
};

export const LocationPatientMarker = ({
  latitude = null,
  longitude = null,
  onLocationChange,
  photoPatient, // url de la foto _crop
}) => {
  const { t } = useTranslation();
  const toast = useToast();
  const { isOpen, onOpen, onClose } = useDisclosure();

  const [position, setPosition] = useState(
    latitude != null && longitude != null ? { lat: latitude, lng: longitude } : null
  );
  const [imageError, setImageError] = useState(false);

  // Mantén el estado sincronizado si cambian las props
  useEffect(() => {
    if (latitude != null && longitude != null) {
      setPosition({ lat: latitude, lng: longitude });
    }
  }, [latitude, longitude]);

  // Map options memorizadas (evita re-inicializaciones)
  const mapOptions = useMemo(
    () => ({
      gestureHandling: 'greedy',
      disableDefaultUI: true,
      scrollwheel: true,
      draggable: true,
      keyboardShortcuts: true,
      clickableIcons: true,
      mapId: process.env.REACT_APP_GOOGLE_MAP_ID,
    }),
    []
  );

  // URLs de imagen (icono y original)
  const iconUrl =
    photoPatient || 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';
  const originalUrl = getOriginalPatientImageUrl(photoPatient);

  // Icono del marker (sin usar window.google.* para evitar dependencias)
  const markerIcon = useMemo(
    () => ({
      url: iconUrl,
      // El wrapper de vis.gl acepta {width,height} como scaledSize
      scaledSize: { width: 48, height: 48 },
      origin: { x: 0, y: 0 },
      anchor: { x: 24, y: 24 },
    }),
    [iconUrl]
  );

  // Drag end del marker
  const handleMarkerDragEnd = (e) => {
    try {
      const newLat = e.latLng.lat();
      const newLng = e.latLng.lng();
      const next = { lat: newLat, lng: newLng };
      setPosition(next);
      onLocationChange?.(next);
    } catch (err) {
      errorToast(toast, t('Not update marker position'), err);
    }
  };

  // Componente auxiliar para el marker + modal
  const MarkerWithClick = () => (
    <>
      <Marker
        position={position}
        draggable
        onDragEnd={handleMarkerDragEnd}
        icon={markerIcon}
        onClick={onOpen}
      />

      <Modal isOpen={isOpen} onClose={onClose} isCentered size="xl">
        <ModalOverlay bg="rgba(40,40,40,0.6)" />
        <ModalContent
          bg="white"
          boxShadow="lg"
          display="flex"
          alignItems="center"
          justifyContent="center"
          maxW="90vw"
          maxH="80vh"
        >
          <ModalBody
            display="flex"
            justifyContent="center"
            alignItems="center"
            p={0}
            position="relative"
          >
            <IconButton
              icon={<CloseIcon />}
              aria-label="Cerrar"
              position="absolute"
              top={4}
              right={4}
              zIndex={10}
              onClick={onClose}
              bg="white"
              borderRadius="full"
              size="sm"
              _hover={{ bg: 'gray.200' }}
            />
            <Image
              src={originalUrl}
              alt="Foto del paciente"
              maxW="80vw"
              maxH="70vh"
              borderRadius="xl"
              objectFit="contain"
              onError={() => setImageError(true)}
            />
            {imageError && (
              <Text color="red.500" mt={2}>
                {t('No se pudo cargar la foto')}
              </Text>
            )}
          </ModalBody>
        </ModalContent>
      </Modal>
    </>
  );

  const hasPosition =
    position && Number.isFinite(position.lat) && Number.isFinite(position.lng);

return (
  <Box w="100%" h="100%" bgColor="gray.200" borderRadius={10} position="relative">
    {hasPosition ? (
      <Suspense fallback={null}>
        <APIProvider apiKey={process.env.REACT_APP_GOOGLE_MAPS_KEY}>
          <Map
            defaultCenter={position}
            defaultZoom={13}
            options={mapOptions}
            style={{ width: '100%', height: '100%' }}
          >
            <MarkerWithClick />
          </Map>
        </APIProvider>
      </Suspense>
      ) : (
        <AbsoluteCenter>
          <Text>{t('No location data')}</Text>
        </AbsoluteCenter>
      )}
    </Box>
  );
};
