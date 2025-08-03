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

  // --- 1. Estado para forzar el remount del Marker ---
  const [showMarker, setShowMarker] = useState(true);

  // --- 2. Si cambia isZoomed, oculta el Marker 1 frame y vuelve a mostrarlo ---
  useEffect(() => {
    setShowMarker(false);
    const timeout = setTimeout(() => setShowMarker(true), 10); // 1 frame suficiente
    return () => clearTimeout(timeout);
  }, [isZoomed]);

  // --- 3. Objeto de icono SIEMPRE nuevo ---
  const markerIcon = isGeofence
    ? {
        url: '/faHouseUser.svg',
        scaledSize: { width: 60, height: 60 },
        origin: { x: 0, y: 0 },
        anchor: { x: 30, y: 30 }
      }
    : {
        url: getPatientImageUrl(),
        scaledSize: isZoomed
          ? { width: markerSizeZoomed, height: markerSizeZoomed }
          : { width: markerSizeNormal, height: markerSizeNormal },
        origin: { x: 0, y: 0 },
        anchor: isZoomed
          ? { x: markerSizeZoomed / 2, y: markerSizeZoomed / 2 }
          : { x: markerSizeNormal / 2, y: markerSizeNormal / 2 }
      };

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
                onClick={() => { setImageError(false); onOpen(); }}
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
