import {
  Modal, ModalOverlay, ModalContent, ModalBody, IconButton, useDisclosure,
  Box, Image
} from '@chakra-ui/react';
import { APIProvider, Map, Marker } from '@vis.gl/react-google-maps';
import { CloseIcon } from '@chakra-ui/icons';
import { useState, useRef, useCallback, useEffect } from 'react';
import { Circle } from './CircleMaps';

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
  zoom: zoomProp = null,
  isZoomed = false,
  isGeofence = false,
  enlargePatientPhoto = false,
}) => {
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [imageError, setImageError] = useState(false);
  const mapInstanceRef = useRef(null);

  const mapCenter = center ?? {
    lat: parseFloat(latitude),
    lng: parseFloat(longitude),
  };

  const displayRadius = parseFloat(accuracy) || 100;

  // Tamaños independientes
  const markerSizeNormal = 64;
  const markerSizeZoomed = 180;

  function getPatientImageUrl() {
    if (imageError) return 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';
    if (photoPatientUrl) return photoPatientUrl;
    if (patient?.photoPatient?.url) return patient.photoPatient.url;
    if (
      Array.isArray(patient?.photoPatient) &&
      patient.photoPatient.length > 0 &&
      patient.photoPatient[0]?.url
    ) {
      return patient.photoPatient[0].url;
    }
    if (typeof patient?.photoPatient === "string" && patient.photoPatient !== "") {
      let originalFileName = patient.photoPatient;
      if (originalFileName.endsWith('_crop.png')) {
        originalFileName = originalFileName.replace('_crop.png', '.png');
      }
      return `https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/${originalFileName}`;
    }
    if (patient?.dni) {
      return `https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/${patient.dni}.png`;
    }
    return 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';
  }

  // Estado para forzar el remount del Marker
  const [showMarker, setShowMarker] = useState(true);

  useEffect(() => {
    setShowMarker(false);
    const timeout = setTimeout(() => setShowMarker(true), 10);
    return () => clearTimeout(timeout);
  }, [isZoomed]);

  const markerIcon = isGeofence
    ? {
        url: '/faHouseUser.svg',
        // SIEMPRE mismo tamaño, NO escalar nunca:
        scaledSize: { width: 50, height: 50 },
        origin: { x: 0, y: 0 },
        anchor: { x: 25, y: 25 }
      }
    : {
        url: getPatientImageUrl(),
        // SIEMPRE mismo tamaño, NO escalar nunca:
        scaledSize: { width: markerSizeNormal, height: markerSizeNormal },
        origin: { x: 0, y: 0 },
        anchor: { x: markerSizeNormal / 2, y: markerSizeNormal / 2 }
      };;

  const handleMarkerDragEnd = (e) => {
    const lat = e.latLng.lat();
    const lng = e.latLng.lng();
    onCenterChange({ lat, lng });
  };

  const handleMapLoad = useCallback((map) => {
    mapInstanceRef.current = map;

    if (
      isZoomed &&
      isGeofence &&
      mapCenter?.lat &&
      mapCenter?.lng &&
      displayRadius &&
      window.google
    ) {
      const google = window.google;
      const earthRadius = 6378137;
      const bounds = new google.maps.LatLngBounds();

      for (let angle = 0; angle < 360; angle += 10) {
        const angleRad = (angle * Math.PI) / 180;
        const latRadius = (displayRadius / earthRadius) * (180 / Math.PI);
        const lngRadius = (displayRadius / (earthRadius * Math.cos(mapCenter.lat * Math.PI / 180))) * (180 / Math.PI);
        const lat = mapCenter.lat + latRadius * Math.cos(angleRad);
        const lng = mapCenter.lng + lngRadius * Math.sin(angleRad);
        bounds.extend({ lat, lng });
      }
      map.fitBounds(bounds, 80);
      setTimeout(() => {
        map.setZoom(map.getZoom() + 2);
      }, 200);
    }
  }, [isZoomed, isGeofence, mapCenter, displayRadius]);

  return (
    <Box w="100%" h="100%" bgColor="gray.200" borderRadius={10} position="relative">
      {mapCenter?.lat && mapCenter?.lng ? (
        <APIProvider apiKey={'AIzaSyCcTDxpBZfOkhD4lrj95jaSSwEO1vgfw6U'}>
          <Map
            defaultCenter={mapCenter}
            defaultZoom={zoomProp ?? (
              !displayRadius
                ? 15
                : displayRadius <= 100 ? 17
                : displayRadius <= 200 ? 16
                : displayRadius <= 400 ? 15
                : displayRadius <= 800 ? 14
                : displayRadius <= 1600 ? 13
                : displayRadius <= 3200 ? 12
                : displayRadius <= 6400 ? 11
                : 10
            )}
            gestureHandling={'greedy'}
            disableDefaultUI={true}
            mapTypeId={mapType}
            onLoad={handleMapLoad}
            style={{ width: '100%', height: '100%' }}
          >
            {showMarker && (
              <Marker
                key={`marker-${isZoomed ? 'zoomed' : 'normal'}-${markerIcon.scaledSize.width}-${getPatientImageUrl()}`}
                position={mapCenter}
                draggable={editable}
                onDragEnd={editable ? handleMarkerDragEnd : undefined}
                icon={markerIcon}
                // SOLO habilitar onClick para el mapa de ubicación ampliado (no reducido ni en mapas de geovalla)
                {...(!isGeofence && isZoomed && { onClick: () => { setImageError(false); onOpen(); } })}
              />
            )}
            <Circle
              center={mapCenter}
              radius={displayRadius}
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
      <Modal isOpen={isOpen} onClose={onClose} isCentered size="full">
        <ModalOverlay bg="gray.700" />
        <ModalContent
          bg="transparent"
          boxShadow="none"
          display="flex"
          alignItems="center"
          justifyContent="center"
          w="100vw"
          h="100vh"
          maxW="100vw"
          maxH="100vh"
        >
          <ModalBody
            display="flex"
            justifyContent="center"
            alignItems="center"
            p={0}
            w="100%"
            h="100%"
          >
            <Box
              position="relative"
              w={["70vw", "40vw"]}  // Responsive: 70vw en móvil, 40vw en desktop
              maxW="600px"
              aspectRatio={1}      // Mantiene cuadrada la caja y la imagen circular
              display="flex"
              alignItems="center"
              justifyContent="center"
            >
              <Image
                src={getPatientImageUrl()}
                alt="Foto del paciente"
                w="100%"
                h="100%"
                borderRadius="full"
                objectFit="cover"
                display="block"
              />
              <IconButton
                icon={<CloseIcon boxSize="1.5em" />} // Escalable según el tamaño del box padre
                aria-label="Cerrar"
                position="absolute"
                top="2%"
                right="2%"
                zIndex={10}
                onClick={onClose}
                bg="white"
                borderRadius="full"
                size="lg"
                boxShadow="md"
                _hover={{ bg: "gray.200" }}
              />
            </Box>
          </ModalBody>
        </ModalContent>
      </Modal>
    </Box>
  );
};
