import { useEffect, useState } from 'react';
import { GoogleMap, LoadScript, Marker } from '@react-google-maps/api';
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
  const containerStyle = { width: '100%', height: '100%' };
  const mapOptions = { gestureHandling: 'greedy', disableDefaultUI: true };

  const { t } = useTranslation();
  const toast = useToast();

  // Estado local del marker
  const [position, setPosition] = useState(
    latitude != null && longitude != null ? { lat: latitude, lng: longitude } : null
  );

  const { isOpen, onOpen, onClose } = useDisclosure();
  const [imageError, setImageError] = useState(false);

  // Mantén el estado sincronizado si cambian las props
  useEffect(() => {
    if (latitude != null && longitude != null) {
      setPosition({ lat: latitude, lng: longitude });
    }
  }, [latitude, longitude]);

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

  // URLs de imagen (icono y original)
  const iconUrl =
    photoPatient ||
    'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';
  const originalUrl = getOriginalPatientImageUrl(photoPatient);

  // Icono del marker (cuando Google Maps ya está cargado)
  const getMarkerIcon = () => {
    if (window.google?.maps) {
      return {
        url: iconUrl,
        scaledSize: new window.google.maps.Size(48, 48),
        origin: new window.google.maps.Point(0, 0),
        anchor: new window.google.maps.Point(24, 24),
      };
    }
    return undefined;
  };

  // Componente auxiliar para el marker + modal
  const MarkerWithClick = () => (
    <>
      <Marker
        position={position}
        draggable
        onDragEnd={handleMarkerDragEnd}
        icon={getMarkerIcon()}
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

  return (
    <Box w="100%" h="100%" bgColor="gray.200" borderRadius={10} position="relative">
      {position && Number.isFinite(position.lat) && Number.isFinite(position.lng) ? (
        <LoadScript googleMapsApiKey="AIzaSyCcTDxpBZfOkhD4lrj95jaSSwEO1vgfw6U">
          <GoogleMap
            mapContainerStyle={containerStyle}
            center={position}
            zoom={13}
            options={mapOptions}
          >
            <MarkerWithClick />
          </GoogleMap>
        </LoadScript>
      ) : (
        <AbsoluteCenter>
          <Text>{t('No location data')}</Text>
        </AbsoluteCenter>
      )}
    </Box>
  );
};
