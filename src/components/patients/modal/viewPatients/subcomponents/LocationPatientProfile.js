import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalBody,
  IconButton,
  useDisclosure,
  Box,
  Image,
  Stack,
  Input,
  Button,
} from '@chakra-ui/react';
import { APIProvider, Map, Marker } from '@vis.gl/react-google-maps';
import { CloseIcon } from '@chakra-ui/icons';
import { useState, useRef, useCallback, useEffect } from 'react';
import { Circle } from './CircleMaps';
import { useTranslation } from 'react-i18next';

export const LocationPatientProfile = ({
  latitude = null,
  longitude = null,
  accuracy = null,
  center = null,
  mapType = 'roadmap',
  editable = false,           // ← sigue controlando modo edición en miniatura
  showEditControls = true,
  onCenterChange = () => {},
  onRadiusChange = () => {},
  patient = null,
  photoPatientUrl = null,
  zoom: zoomProp = null,
  isZoomed = false,
  isGeofence = false,
  enlargePatientPhoto = false,
}) => {
  /* ------------------------------------------------------------------ */
  /* hooks & helpers                                                     */
  /* ------------------------------------------------------------------ */
  const { t } = useTranslation();
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [imageError, setImageError] = useState(false);
  const mapInstanceRef = useRef(null);

  /* ------------------------------------------------------------------ */
  /* estado del centro del mapa                                          */
  /* ------------------------------------------------------------------ */
  const [currentCenter, setCurrentCenter] = useState(() =>
    center ?? { lat: parseFloat(latitude), lng: parseFloat(longitude) },
  );
  useEffect(() => {
    if (center?.lat && center?.lng) setCurrentCenter(center);
  }, [center, center?.lat, center?.lng]);

  const displayRadius = parseFloat(accuracy) || 100;

  /* ------------------------------------------------------------------ */
  /* url/foto del paciente                                               */
  /* ------------------------------------------------------------------ */
  function getPatientImageUrl() {
    if (imageError) return 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';
    if (photoPatientUrl) return photoPatientUrl;
    if (patient?.photoPatient?.url) return patient.photoPatient.url;
    if (Array.isArray(patient?.photoPatient) && patient.photoPatient[0]?.url)
      return patient.photoPatient[0].url;
    if (typeof patient?.photoPatient === 'string' && patient.photoPatient !== '') {
      const original = patient.photoPatient.endsWith('_crop.png')
        ? patient.photoPatient.replace('_crop.png', '.png')
        : patient.photoPatient;
      return `https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/${original}`;
    }
    if (patient?.dni)
      return `https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/${patient.dni}.png`;
    return 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';
  }

  /* ------------------------------------------------------------------ */
  /* icono del marcador                                                  */
  /* ------------------------------------------------------------------ */
  const markerSizeNormal = 64;
  const markerIcon = isGeofence
    ? {
        url: '/faHouseUser.svg',
        scaledSize: { width: 50, height: 50 },
        origin: { x: 0, y: 0 },
        anchor: { x: 25, y: 25 },
      }
    : {
        url: getPatientImageUrl(),
        scaledSize: { width: markerSizeNormal, height: markerSizeNormal },
        origin: { x: 0, y: 0 },
        anchor: { x: markerSizeNormal / 2, y: markerSizeNormal / 2 },
      };

  /* ------------------------------------------------------------------ */
  /* ¿se puede arrastrar? – núcleo de la corrección                      */
  /* ------------------------------------------------------------------ */
  const isDraggable = editable || (isGeofence && isZoomed);

  /* ------------------------------------------------------------------ */
  /* handlers                                                            */
  /* ------------------------------------------------------------------ */
  const handleMarkerDragEnd = (e) => {
    const newPos = { lat: e.latLng.lat(), lng: e.latLng.lng() };
    setCurrentCenter(newPos);
    onCenterChange(newPos);
    mapInstanceRef.current?.panTo(newPos);   // centra la cámara sin bloquear el pan
  };

  const handleMapClick = (e) => {
    if (e && e.latLng && typeof e.latLng.lat === 'function' && typeof e.latLng.lng === 'function') {
      const newPos = { lat: e.latLng.lat(), lng: e.latLng.lng() };
      setMarkerPosition(newPos);
      // setMarkerPosition({
      //   lat: e.latLng.lat(),
      //   lng: e.latLng.lng()
      // });
      mapInstanceRef.current?.panTo(newPos); // centra la cámara sin bloquear el pan
    }
  };

  const handleMapLoad = useCallback(
    (map) => {
      mapInstanceRef.current = map;
      if (isZoomed && isGeofence && currentCenter?.lat && currentCenter?.lng && displayRadius) {
        const { google } = window;
        if (!google) return;
        const earthRadius = 6378137;
        const bounds = new google.maps.LatLngBounds();
        for (let angle = 0; angle < 360; angle += 10) {
          const rad = (angle * Math.PI) / 180;
          const latRadius = (displayRadius / earthRadius) * (180 / Math.PI);
          const lngRadius =
            (displayRadius / (earthRadius * Math.cos((currentCenter.lat * Math.PI) / 180))) *
            (180 / Math.PI);
          bounds.extend({
            lat: currentCenter.lat + latRadius * Math.cos(rad),
            lng: currentCenter.lng + lngRadius * Math.sin(rad),
          });
        }
        map.fitBounds(bounds, 80);
        setTimeout(() => map.setZoom(map.getZoom() + 2), 200);
      }
    },
    [isZoomed, isGeofence, currentCenter, displayRadius],
  );

  /* ------------------------------------------------------------------ */
  /* remount del marcador cuando se hace zoom                            */
  /* ------------------------------------------------------------------ */
  const [showMarker, setShowMarker] = useState(true);
  useEffect(() => {
    setShowMarker(false);
    const to = setTimeout(() => setShowMarker(true), 10);
    return () => clearTimeout(to);
  }, [isZoomed]);

  // Estado para la posición del marcador cuando se hace click en el mapa
  const [setMarkerPosition] = useState({ lat: null, lng: null });

  /* ------------------------------------------------------------------ */
  /* render                                                              */
  /* ------------------------------------------------------------------ */
  const hasCoords = Number.isFinite(currentCenter?.lat) && Number.isFinite(currentCenter?.lng);


  return (
    <Box w="100%" h="100%" bg="gray.200" borderRadius={10} position="relative">
      {hasCoords ? (
        <APIProvider apiKey={process.env.REACT_APP_GOOGLE_MAPS_KEY || 'AIzaSyCcTDxpBZfOkhD4lrj95jaSSwEO1vgfw6U'}>
          <Map
            defaultCenter={currentCenter}
            // center={currentCenter}           /* ← sigue las actualizaciones en drag/click */
            defaultZoom={
              zoomProp ??
              (!displayRadius
                ? 15
                : displayRadius <= 100
                ? 17
                : displayRadius <= 200
                ? 16
                : displayRadius <= 400
                ? 15
                : displayRadius <= 800
                ? 14
                : displayRadius <= 1600
                ? 13
                : displayRadius <= 3200
                ? 12
                : displayRadius <= 6400
                ? 11
                : 10)
            }
            gestureHandling="greedy"
            disableDefaultUI
            mapTypeId={mapType}
            onLoad={handleMapLoad}
            onClick={handleMapClick}
            style={{ width: '100%', height: '100%' }}
          >
            {showMarker && (
              <Marker
                key={`marker-${isZoomed ? 'zoomed' : 'normal'}-${markerIcon.scaledSize.width}`}
                position={currentCenter}
                draggable={isDraggable}
                icon={markerIcon}
                onDragEnd={isDraggable ? handleMarkerDragEnd : undefined}
                {...(!isGeofence &&
                  isZoomed && {
                    onClick: () => {
                      setImageError(false);
                      onOpen();
                    },
                  })}
              />
            )}

            <Circle
              center={currentCenter}
              radius={displayRadius}
              strokeColor="#000"
              strokeOpacity={1}
              strokeWeight={1}
              fillColor="#00ff62ff"
              fillOpacity={0.2}
            />
          </Map>

          {/* Controles flotantes solo cuando de verdad estamos editando */}
          {isDraggable && editable && showEditControls && (
            <Box
              position="absolute"
              bottom="12px"
              left="12px"
              zIndex={10}
              bg="rgba(255,255,255,0.9)"
              borderRadius="md"
              boxShadow="md"
              p={3}
            >
              <Stack direction="row" spacing={3} align="center">
                <Input
                  type="number"
                  value={accuracy}
                  onChange={(e) => onRadiusChange(Number(e.target.value))}
                  min={50}
                  max={1000}
                  w="100px"
                  size="sm"
                />
                <Button size="sm" colorScheme="teal" onClick={() => onCenterChange(currentCenter)}>
                  {t('Save')}
                </Button>
                <Button size="sm" onClick={() => onRadiusChange(accuracy)}>
                  {t('Cancel')}
                </Button>
              </Stack>
            </Box>
          )}
        </APIProvider>
      ) : (
        <Box position="absolute" top="50%" left="50%" transform="translate(-50%, -50%)">
          <p>No location data</p>
        </Box>
      )}

      {/* -------- Modal de foto ampliada -------- */}
      <Modal isOpen={isOpen} onClose={onClose} isCentered size="full">
        <ModalOverlay bg="gray.700" />
        <ModalContent bg="transparent" boxShadow="none" w="100vw" h="100vh">
          <ModalBody display="flex" justifyContent="center" alignItems="center" p={0} w="100%" h="100%">
            <Box position="relative" w={['70vw', '40vw']} maxW="600px" aspectRatio={1}>
              <Image
                src={getPatientImageUrl()}
                alt="Foto del paciente"
                w="100%"
                h="100%"
                borderRadius="full"
                objectFit="cover"
              />
              <IconButton
                icon={<CloseIcon boxSize="1.5em" />}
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
                _hover={{ bg: 'gray.200' }}
              />
            </Box>
          </ModalBody>
        </ModalContent>
      </Modal>
    </Box>
  );
};
