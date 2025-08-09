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
  Text,
} from '@chakra-ui/react';
import { APIProvider, Map, Marker } from '@vis.gl/react-google-maps';
import { CloseIcon } from '@chakra-ui/icons';
import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Circle } from './CircleMaps';
import { useTranslation } from 'react-i18next';

/* ====================== DEBUG ====================== */
const DEBUG = true;
const dbg = (label, payload) => {
  if (!DEBUG) return;
  const ts = new Date().toISOString().split('T')[1]?.replace('Z', '');
  if (payload !== undefined) {
    console.groupCollapsed(`[MapsDBG ${ts}] ${label}`);
    console.log(payload);
    console.groupEnd();
  } else {
    console.log(`[MapsDBG ${ts}] ${label}`);
  }
};
/* =================================================== */

// opcional: activar para forzar un origen de fallback si el GPS falla
const ALLOW_ORIGIN_FALLBACK = false;

export const LocationPatientProfile = ({
  latitude = null,
  longitude = null,
  accuracy = null,
  center = null,
  mapType = 'roadmap',
  editable = false,
  showEditControls = true,
  onCenterChange = () => {},
  onRadiusChange = () => {},
  patient = null,
  photoPatientUrl = null,
  zoom: zoomProp = null,
  isZoomed = false,
  isGeofence = false,
  enlargePatientPhoto = false,
  showRouteFromDevice = false,
  disablePhotoClick = false,
}) => {
  const { t } = useTranslation();
  const { isOpen, onOpen, onClose } = useDisclosure();

  /* ---------------- state básicos ---------------- */
  const [imageError, setImageError] = useState(false);
  const [myPosition, setMyPosition] = useState(null);
  const [lastStatus, setLastStatus] = useState('—');
  const [lastError, setLastError] = useState(null);
  const [permState, setPermState] = useState('unknown');

  const [currentCenter, setCurrentCenter] = useState(() =>
    center ?? { lat: parseFloat(latitude), lng: parseFloat(longitude) }
  );
  useEffect(() => {
    if (center?.lat && center?.lng) {
      setCurrentCenter(center);
      dbg('DEST_READY', center);
    }
  }, [center?.lat, center?.lng]);

  const displayRadius = parseFloat(accuracy) || 100;

  /* ------------- instancia de mapa con onLoad ------------- */
  const mapInstanceRef = useRef(null);
  const [mapReady, setMapReady] = useState(false);

  const handleMapLoad = (map) => {
    mapInstanceRef.current = map;
    dbg('MAP_LOADED');
    const gmaps = window.google;
    if (gmaps?.maps && map) {
      gmaps.maps.event.addListenerOnce(map, 'idle', () => {
        setMapReady(true);
        dbg('MAP_IDLE_READY');
      });
    } else {
      setMapReady(true);
    }
  };

  /* ------------- logs props para trazabilidad ------------- */
  useEffect(() => {
    dbg('props change', {
      latitude,
      longitude,
      accuracy,
      center,
      mapType,
      editable,
      isZoomed,
      isGeofence,
      showRouteFromDevice,
    });
  }, [latitude, longitude, accuracy, center, mapType, editable, isZoomed, isGeofence, showRouteFromDevice]);

  /* ---------------- imagen paciente ---------------- */
  const getPatientImageUrl = () => {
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
    if (patient?.dni) return `https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/${patient.dni}.png`;
    return 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';
  };

  /* ---------------- iconos markers ---------------- */
  const markerSizeNormal = 64;
  const markerIcon = isGeofence
    ? { url: '/faHouseUser.svg', scaledSize: { width: 50, height: 50 }, origin: { x: 0, y: 0 }, anchor: { x: 25, y: 25 } }
    : {
        url: getPatientImageUrl(),
        scaledSize: { width: markerSizeNormal, height: markerSizeNormal },
        origin: { x: 0, y: 0 },
        anchor: { x: markerSizeNormal / 2, y: markerSizeNormal / 2 },
      };

  const gmapsForIcon = window.google;
  const myDeviceIcon =
    gmapsForIcon?.maps?.SymbolPath?.CIRCLE
      ? {
          path: gmapsForIcon.maps.SymbolPath.CIRCLE,
          scale: 6,
          fillColor: '#4285F4',
          fillOpacity: 1,
          strokeWeight: 2,
          strokeColor: '#fff',
        }
      : undefined;

  const isDraggable = editable || (isGeofence && isZoomed);

  /* ---------------- handlers mapa ---------------- */
  const handleMarkerDragEnd = (e) => {
    const newPos = { lat: e.latLng.lat(), lng: e.latLng.lng() };
    setCurrentCenter(newPos);
    onCenterChange(newPos);
    mapInstanceRef.current?.panTo(newPos);
    dbg('marker drag end → center', newPos);
  };

  const handleMapClick = (e) => {
    if (e?.latLng?.lat && e?.latLng?.lng) {
      const newPos = { lat: e.latLng.lat(), lng: e.latLng.lng() };
      setCurrentCenter(newPos);
      mapInstanceRef.current?.panTo(newPos);
      dbg('map click → center', newPos);
    }
  };

  /* --------- encuadre de geovalla cuando hay mapa -------- */
  useEffect(() => {
    if (!mapReady || !isZoomed || !isGeofence || !currentCenter?.lat || !currentCenter?.lng || !displayRadius) return;
    const gmaps = window.google;
    if (!gmaps?.maps) return;

    try {
      const earthRadius = 6378137;
      const bounds = new gmaps.maps.LatLngBounds();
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
      mapInstanceRef.current?.fitBounds(bounds, 80);
      setTimeout(() => mapInstanceRef.current?.setZoom?.(mapInstanceRef.current.getZoom() + 2), 200);
    } catch (e) {
      dbg('fit geofence failed', e);
    }
  }, [mapReady, isZoomed, isGeofence, currentCenter?.lat, currentCenter?.lng, displayRadius]);

  /* ---- permisos de geolocalización: solo logging ---- */
  useEffect(() => {
    if (!showRouteFromDevice) return;
    if (navigator.permissions?.query) {
      try {
        navigator.permissions.query({ name: 'geolocation' }).then((res) => {
          setPermState(res.state);
          dbg('GEO_PERMISSION', res.state);
          res.onchange = () => {
            setPermState(res.state);
            dbg('GEO_PERMISSION_CHANGE', res.state);
          };
        });
      } catch (e) {
        // ignore
      }
    }
  }, [showRouteFromDevice]);

  /* --------------- geolocalización --------------- */
  useEffect(() => {
    if (!showRouteFromDevice) return;
    if (!navigator.geolocation) {
      setLastError('Geolocation API not available');
      dbg('geolocation not available');
      return;
    }

    let disposed = false;
    let fallbackTimer = null;

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (disposed) return;
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setMyPosition(p);
        dbg('ORIGIN_READY (getCurrentPosition)', p);
      },
      (err) => {
        setLastError(`getCurrentPosition error: [${err.code}] ${err.message}`);
        dbg('getCurrentPosition error', err);
        if (ALLOW_ORIGIN_FALLBACK && center?.lat && center?.lng) {
          fallbackTimer = setTimeout(() => {
            if (!disposed) {
              const near = { lat: Number(center.lat) + 0.001, lng: Number(center.lng) + 0.001 };
              setMyPosition(near);
              dbg('ORIGIN_FALLBACK_USED', near);
            }
          }, 3000);
        }
      },
      // prueba distintos parámetros si tu equipo no entrega señal rápida
      { enableHighAccuracy: true, timeout: 60000, maximumAge: 10000 }
    );

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        if (disposed) return;
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setMyPosition(p);
        dbg('watchPosition tick', p);
      },
      (err) => {
        setLastError(`watchPosition error: [${err.code}] ${err.message}`);
        dbg('watchPosition error', err);
      },
      { enableHighAccuracy: true, timeout: 120000, maximumAge: 10000 }
    );

    return () => {
      disposed = true;
      if (fallbackTimer) clearTimeout(fallbackTimer);
      navigator.geolocation.clearWatch?.(watchId);
      dbg('geolocation cleanup');
    };
  }, [showRouteFromDevice, isZoomed, center?.lat, center?.lng]);

  const hasCenter = useMemo(
    () => Number.isFinite(currentCenter?.lat) && Number.isFinite(currentCenter?.lng),
    [currentCenter?.lat, currentCenter?.lng]
  );

  /* --------------- cálculo de ruta --------------- */
  const directionsRendererRef = useRef(null);

  const computeRoute = useCallback(() => {
    const gmaps = window.google;
    const mapObj = mapInstanceRef.current;

    if (!gmaps?.maps || !mapObj || !myPosition || !hasCenter) return;

    directionsRendererRef.current?.setMap?.(null);
    directionsRendererRef.current = null;

    const svc = new gmaps.maps.DirectionsService();
    const req = {
      origin: myPosition,
      destination: { lat: Number(currentCenter.lat), lng: Number(currentCenter.lng) },
      travelMode: gmaps.maps.TravelMode.WALKING,
      provideRouteAlternatives: false,
    };

    dbg('ROUTE_COMPUTE_START', req);

    svc.route(req, (result, status) => {
      setLastStatus(status);
      const ok = status === 'OK' || status === gmaps.maps.DirectionsStatus?.OK;
      if (ok && result) {
        const renderer = new gmaps.maps.DirectionsRenderer({
          map: mapObj,
          suppressMarkers: true,
          preserveViewport: true,
        });
        renderer.setDirections(result);
        directionsRendererRef.current = renderer;

        try {
          const route = result.routes?.[0];
          const leg = route?.legs?.[0];
          dbg('ROUTE_RENDERED', {
            distance: leg?.distance?.text,
            duration: leg?.duration?.text,
            overviewPoints: route?.overview_path?.length,
          });

          const bounds = new gmaps.maps.LatLngBounds();
          route.overview_path.forEach((p) => bounds.extend(p));
          mapObj.fitBounds(bounds, 60);
        } catch (e) {
          dbg('fitBounds failed', e);
        }
      } else {
        dbg('ROUTE_COMPUTE_FAIL', { status, result });
        setLastError(`Directions failed: ${status}`);
      }
    });
  }, [myPosition?.lat, myPosition?.lng, currentCenter?.lat, currentCenter?.lng, hasCenter]);

  // Evita recalcular si no cambia la pareja origen/destino
  const lastSigRef = useRef('');
  const readyToRoute = mapReady && isZoomed && showRouteFromDevice && !!myPosition && hasCenter;

  useEffect(() => {
    dbg('GATE_CHECK', { mapReady, isZoomed, showRouteFromDevice, hasCenter, myPosition });
    if (!readyToRoute) {
      dbg('READY_TO_ROUTE = false');
      return;
    }

    dbg('READY_TO_ROUTE = true');

    const sig = `${myPosition.lat.toFixed(6)},${myPosition.lng.toFixed(6)}->${Number(currentCenter.lat).toFixed(6)},${Number(currentCenter.lng).toFixed(6)}`;
    if (sig === lastSigRef.current) {
      return;
    }
    lastSigRef.current = sig;
    computeRoute();

    return () => {
      directionsRendererRef.current?.setMap?.(null);
      directionsRendererRef.current = null;
      dbg('directions cleanup');
    };
  }, [readyToRoute, myPosition?.lat, myPosition?.lng, currentCenter?.lat, currentCenter?.lng, computeRoute]);

  /* -------------------- UI -------------------- */
  const hasCenterCoords = Number.isFinite(currentCenter?.lat) && Number.isFinite(currentCenter?.lng);

  return (
    <Box w="100%" h="100%" bg="gray.200" borderRadius={10} position="relative">
      {hasCenterCoords ? (
        <APIProvider
          apiKey={process.env.REACT_APP_GOOGLE_MAPS_KEY || 'AIzaSyCcTDxpBZfOkhD4lrj95jaSSwEO1vgfw6U'}
          libraries={['routes']}   // necesario para Directions (Maps JS v3.62+)
        >
          <Map
            defaultCenter={currentCenter}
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
            <Marker
              key={`marker-${isZoomed ? 'zoomed' : 'normal'}-${markerIcon.scaledSize.width}`}
              position={currentCenter}
              draggable={isDraggable}
              icon={markerIcon}
              onDragEnd={isDraggable ? handleMarkerDragEnd : undefined}
              {...(!isGeofence &&
                isZoomed &&
                !disablePhotoClick && {
                  onClick: () => {
                    setImageError(false);
                    onOpen();
                  },
                })}
            />

            {showRouteFromDevice && myPosition && <Marker position={myPosition} icon={myDeviceIcon} />}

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

          {/* HUD de depuración */}
          {DEBUG && (
            <Box
              position="absolute"
              top="10px"
              left="10px"
              bg="rgba(0,0,0,0.6)"
              color="white"
              p="8px"
              borderRadius="8px"
              fontSize="12px"
              zIndex={20}
              maxW="320px"
            >
              <Text>mapReady: {String(mapReady)}</Text>
              <Text>isZoomed: {String(isZoomed)}</Text>
              <Text>showRoute: {String(showRouteFromDevice)}</Text>
              <Text>readyToRoute: {String(readyToRoute)}</Text>
              <Text>perm: {permState}</Text>
              <Text>
                myPosition:{' '}
                {myPosition ? `${myPosition.lat.toFixed(5)}, ${myPosition.lng.toFixed(5)}` : '—'}
              </Text>
              <Text>
                dest:{' '}
                {currentCenter
                  ? `${Number(currentCenter.lat).toFixed(5)}, ${Number(currentCenter.lng).toFixed(5)}`
                  : '—'}
              </Text>
              <Text>status: {String(lastStatus)}</Text>
              {lastError && <Text color="tomato">err: {lastError}</Text>}
              <Stack direction="row" mt={2} spacing={2}>
                <Button
                  size="xs"
                  onClick={() => {
                    lastSigRef.current = '';
                    computeRoute();
                  }}
                  isDisabled={!readyToRoute}
                  title={!readyToRoute ? 'Esperando mapa/origen/destino…' : 'Recalcular'}
                >
                  Recalcular ruta
                </Button>
                {DEBUG && (
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={() => {
                      if (currentCenter?.lat && currentCenter?.lng) {
                        const near = {
                          lat: Number(currentCenter.lat) + 0.001,
                          lng: Number(currentCenter.lng) + 0.001,
                        };
                        setMyPosition(near);
                        lastSigRef.current = '';
                        dbg('DEBUG_SET_FAKE_ORIGIN', near);
                      }
                    }}
                  >
                    Usar centro como origen
                  </Button>
                )}
              </Stack>
            </Box>
          )}

          {/* Controles de edición */}
          {editable && isDraggable && showEditControls && (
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

      {/* Foto ampliada */}
      <Modal isOpen={isOpen} onClose={onClose} isCentered size="full">
        <ModalOverlay bg="gray.700" />
        <ModalContent bg="transparent" boxShadow="none" w="100vw" h="100vh">
          <ModalBody
            display="flex"
            justifyContent="center"
            alignItems="center"
            p={0}
            w="100%"
            h="100%"
          >
            <Box position="relative" w={['70vw', '40vw']} maxW="600px" aspectRatio={1}>
              <Image
                src={getPatientImageUrl()}
                alt="Foto del paciente"
                w="100%"
                h="100%"
                borderRadius="full"
                objectFit="cover"
                onError={() => setImageError(true)}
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
