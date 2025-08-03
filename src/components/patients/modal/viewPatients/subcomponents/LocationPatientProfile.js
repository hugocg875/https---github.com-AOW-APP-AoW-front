import {
  Modal, ModalOverlay, ModalContent, ModalBody, IconButton, useDisclosure,
  Box, Image
} from '@chakra-ui/react';
import { APIProvider, Map, Marker } from '@vis.gl/react-google-maps';
import { CloseIcon } from '@chakra-ui/icons';
import { useState } from 'react';
import { Circle } from './CircleMaps';

// Si tienes un componente Circle, impórtalo aquí
// import { Circle } from './CircleMaps';

export const LocationPatientProfile = ({
  latitude = null,
  longitude = null,
  accuracy = null,
  center = null,
  mapType = 'roadmap',
  editable = false,
  onCenterChange = () => {},
  patient = null,
  photoPatientUrl = null,
}) => {
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [imageError, setImageError] = useState(false);

  // Calcular zoom según la precisión
  const radius = accuracy;
  const zoom = !radius
    ? 15
    : radius <= 100 ? 17
    : radius <= 200 ? 16
    : radius <= 400 ? 15
    : radius <= 800 ? 14
    : radius <= 1600 ? 13
    : radius <= 3200 ? 12
    : radius <= 6400 ? 11
    : 10;

  const mapCenter = center ?? {
    lat: parseFloat(latitude),
    lng: parseFloat(longitude),
  };

  // URL de la imagen original (sin crop)
  const getPatientImageUrl = () => {
    if (imageError) return 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';

    // Si hay URL completa en la prop, úsala
    if (photoPatientUrl) return photoPatientUrl;

    // Si viene un objeto con url (caso special)
    if (patient?.photoPatient?.url) return patient.photoPatient.url;

    // Si es array de objetos con url
    if (
      Array.isArray(patient?.photoPatient) &&
      patient.photoPatient.length > 0 &&
      patient.photoPatient[0]?.url
    ) {
      return patient.photoPatient[0].url;
    }

    // Si es un string tipo xxx_crop.png o xxx_TIMESTAMP_crop.png
    if (typeof patient?.photoPatient === "string" && patient.photoPatient !== "") {
      // Elimina _crop SOLO si termina así
      let originalFileName = patient.photoPatient;
      if (originalFileName.endsWith('_crop.png')) {
        originalFileName = originalFileName.replace('_crop.png', '.png');
      }
      return `https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/${originalFileName}`;
    }

      // Fallback por dni
      if (patient?.dni) {
        return `https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/${patient.dni}.png`;
      }
      // Fallback default
      return 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';
  };

  // Icono del marcador
  const markerIcon = {
    url: photoPatientUrl ||
      (patient?.photoPatient
        ? `https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/${patient.photoPatient}`
        : 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png'
      ),
    scaledSize: { width: 48, height: 48 },
    origin: { x: 0, y: 0 },
    anchor: { x: 24, y: 24 }
  };

  const handleMarkerDragEnd = (e) => {
    const lat = e.latLng.lat();
    const lng = e.latLng.lng();
    onCenterChange({ lat, lng });
  };

  return (
    <Box w="100%" h="100%" bgColor="gray.200" borderRadius={10} position="relative">
      {mapCenter?.lat && mapCenter?.lng ? (
        <APIProvider apiKey={'AIzaSyCcTDxpBZfOkhD4lrj95jaSSwEO1vgfw6U'}>
          <Map
            defaultCenter={mapCenter}
            defaultZoom={zoom}
            gestureHandling={'greedy'}
            disableDefaultUI={true}
            mapTypeId={mapType}
          >
            <Marker
              position={mapCenter}
              draggable={editable}
              onDragEnd={editable ? handleMarkerDragEnd : undefined}
              icon={markerIcon}
              onClick={() => { setImageError(false); onOpen(); }}
            />
            {/* Si quieres mostrar un círculo, descomenta esto */}
            <Circle
              center={mapCenter}
              radius={parseFloat(radius) || 100}
              strokeColor={'#000'}
              strokeOpacity={1}
              strokeWeight={1}
              fillColor={'#00ff62ff'}
              fillOpacity={0.2}
            />
          </Map>
        </APIProvider>
      ) : (
        <Box position="absolute" top="50%" left="50%" transform="translate(-50%, -50%)">
          <p>No location data</p>
        </Box>
      )}

      {/* MODAL para imagen ampliada */}
      <Modal isOpen={isOpen} onClose={onClose} isCentered size="xl">
        <ModalOverlay bg="gray.700" />
        <ModalContent
          bg="transparent"
          boxShadow="none"
          display="flex"
          alignItems="center"
          justifyContent="center"
        >
          <ModalBody
            display="flex"
            justifyContent="center"
            alignItems="center"
            p={0}
          >
            <Box
              border="4px solid #3b539c"
              borderRadius="xl"
              bg="white"
              p={2}
              maxW="90vw"
              maxH="80vh"
              display="flex"
              alignItems="center"
              justifyContent="center"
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
                _hover={{ bg: "gray.200" }}
              />
              <Image
                src={getPatientImageUrl()}
                alt="Foto del paciente"
                maxW="80vw"
                maxH="70vh"
                borderRadius="lg"
                onError={() => setImageError(true)}
              />
            </Box>
          </ModalBody>
        </ModalContent>
      </Modal>
    </Box>
  );
};
