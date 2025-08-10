// LocationPatientProfile.js
import {
  Box,
  Image,
  Stack,
  Input,
  Button,
  Text,
  Flex,
  IconButton,
  useDisclosure,
} from '@chakra-ui/react';
import { APIProvider, Map, Marker, useMap } from '@vis.gl/react-google-maps';
import { CloseIcon } from '@chakra-ui/icons';
import { FaWalking, FaCar } from 'react-icons/fa';
import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Circle } from './CircleMaps';
import { useTranslation } from 'react-i18next';

/* ===== Debug helper (no-op por defecto) ===== */
const DEBUG = false;
const dbg = (...args) => { if (DEBUG) console.log(...args); };

/* ===== Helpers ===== */
function MapRefSetter({ onReady }) {
  const map = useMap();
  useEffect(() => { if (map) onReady(map); }, [map, onReady]);
  return null;
}

/** Distancia en metros (haversine) */
const distM = (a, b) => {
  if (!a || !b) return Infinity;
  const R = 6371000;
  const dLat = (b.lat - a.lat) * Math.PI / 180;
  const dLng = (b.lng - a.lng) * Math.PI / 180;
  const s1 = Math.sin(dLat / 2);
  const s2 = Math.sin(dLng / 2);
  const aa = s1 * s1 +
    Math.cos(a.lat * Math.PI / 180) *
    Math.cos(b.lat * Math.PI / 180) *
    s2 * s2;
  return 2 * R * Math.atan2(Math.sqrt(aa), Math.sqrt(1 - aa));
};

/** Ruta principal roja + alternativas azul claro, clicables */
function MultiRouteRenderer({
  enabled,
  origin,
  destination,
  travelMode = 'WALKING',   // 'WALKING' | 'DRIVING'
  allowAlternatives = true,
  onStatus,
  onError,
  autoFitMode = 'once',     // 'once' | 'always'
  selectedIndex = 0,
  onRoutesComputed,         // (meta[]) -> void
  onSelect,                 // (idx) -> void
}) {
  const map = useMap();
  const svcRef = useRef(null);
  const polylinesRef = useRef([]);      // [{polyline, idx}]
  const selectedIdxRef = useRef(0);
  const fittedKeyRef = useRef('');
  const routesRef = useRef([]);         // cache rutas para repintar

  const paint = useCallback((routes) => {
    const gmaps = window.google;
    if (!map || !gmaps?.maps) return;

    // limpia anteriores
    polylinesRef.current.forEach(p => p.polyline.setMap(null));
    polylinesRef.current = [];

    routes.forEach((r, idx) => {
      const isMain = idx === selectedIdxRef.current;
      const polyline = new gmaps.maps.Polyline({
        map,
        path: r.overview_path,
        strokeColor: isMain ? '#FF3B30' : '#7FB8FF',
        strokeOpacity: isMain ? 1 : 0.9,
        strokeWeight: isMain ? 6 : 4,
        zIndex: isMain ? 2 : 1,
        clickable: true,
      });

      polyline.addListener('click', () => {
        selectedIdxRef.current = idx;
        paint(routes);
        onSelect?.(idx);
      });

      polylinesRef.current.push({ polyline, idx });
    });

    // encuadre
    const fitKey = `${routes.length}:${selectedIdxRef.current}:${travelMode}`;
    const shouldFit =
      autoFitMode === 'always' || (autoFitMode === 'once' && fittedKeyRef.current !== fitKey);
    if (shouldFit) {
      try {
        const bounds = new gmaps.maps.LatLngBounds();
        const path = routes[selectedIdxRef.current]?.overview_path || [];
        path.forEach(p => bounds.extend(p));
        map.fitBounds(bounds, 60);
        fittedKeyRef.current = fitKey;
      } catch {}
    }
  }, [map, autoFitMode, travelMode, onSelect]);

  const compute = useCallback(() => {
    const gmaps = window.google;
    if (!map || !gmaps?.maps || !enabled || !origin || !destination) return;

    if (!svcRef.current) svcRef.current = new gmaps.maps.DirectionsService();
    const req = {
      origin,
      destination,
      travelMode: gmaps.maps.TravelMode[travelMode] || gmaps.maps.TravelMode.WALKING,
      provideRouteAlternatives: !!allowAlternatives,
    };

    svcRef.current.route(req, (result, status) => {
      onStatus?.(status);
      const ok = status === 'OK' || status === gmaps.maps.DirectionsStatus?.OK;
      if (!ok || !result) {
        onError?.(status);
        polylinesRef.current.forEach(p => p.polyline.setMap(null));
        polylinesRef.current = [];
        routesRef.current = [];
        onRoutesComputed?.([]);
        return;
      }

      const routes = result.routes || [];
      routesRef.current = routes;

      // meta para chips: summary, distancia, duración
      const meta = routes.map((r, idx) => {
        const l = r.legs?.[0];
        return {
          idx,
          summary: r.summary || `Ruta ${idx + 1}`,
          distanceText: l?.distance?.text || '',
          durationText: l?.duration?.text || '',
        };
      });
      onRoutesComputed?.(meta);

      selectedIdxRef.current = Number.isInteger(selectedIndex) ? selectedIndex : 0;
      paint(routes);
    });
  }, [map, enabled, origin?.lat, origin?.lng, destination?.lat, destination?.lng,
      travelMode, allowAlternatives, onStatus, onError, onRoutesComputed, paint, selectedIndex]);

  // calcula cuando cambien dependencias
  useEffect(() => { compute(); }, [compute]);

  // repinta si cambia la selección externa
  useEffect(() => {
    if (routesRef.current.length === 0) return;
    if (selectedIdxRef.current === selectedIndex) return;
    selectedIdxRef.current = selectedIndex;
    paint(routesRef.current);
  }, [selectedIndex, paint]);

  // cleanup
  useEffect(() => () => {
    polylinesRef.current.forEach(p => p.polyline.setMap(null));
    polylinesRef.current = [];
    routesRef.current = [];
  }, []);

  return null;
}

/* ===== Componente principal ===== */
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
  origin = null,
  showRouteFromDevice = false,
  disablePhotoClick = false,
  showDebug = false,
  forcedTravelMode = null,
  autoModeByDistance = false,
  autoDrivingThresholdM = 1000,
  allowAlternatives = true,
  enlargePatientPhoto = true,
}) => {
  const { t } = useTranslation();
  const { isOpen, onOpen, onClose } = useDisclosure();

  const [imageError, setImageError] = useState(false);
  const [myPosition, setMyPosition] = useState(null);
  const [lastStatus, setLastStatus] = useState('—');
  const [lastError, setLastError] = useState(null);
  const [permState, setPermState] = useState('unknown');
  const mapInstanceRef = useRef(null);
  const [mapReady, setMapReady] = useState(false);

  // Alternativas + selección actual (para chips)
  const [routesMeta, setRoutesMeta] = useState([]);      // [{idx, summary, distanceText, durationText}]
  const [selectedRouteIdx, setSelectedRouteIdx] = useState(0);

  const [currentCenter, setCurrentCenter] = useState(() =>
    center ?? (
      Number.isFinite(parseFloat(latitude)) && Number.isFinite(parseFloat(longitude))
        ? { lat: parseFloat(latitude), lng: parseFloat(longitude) }
        : null
    )
  );
  useEffect(() => { if (center?.lat && center?.lng) setCurrentCenter(center); }, [center?.lat, center?.lng]);

  const displayRadius = Number.isFinite(parseFloat(accuracy)) ? parseFloat(accuracy) : 100;

  const getPatientImageUrl = () => {
    if (imageError) return 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';
    if (photoPatientUrl) return photoPatientUrl;
    if (patient?.photoPatient?.url) return patient.photoPatient.url;
    if (Array.isArray(patient?.photoPatient) && patient.photoPatient[0]?.url) return patient.photoPatient[0].url;
    if (typeof patient?.photoPatient === 'string' && patient.photoPatient !== '') {
      const original = patient.photoPatient.endsWith('_crop.png')
        ? patient.photoPatient.replace('_crop.png', '.png')
        : patient.photoPatient;
      return `https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/${original}`;
    }
    if (patient?.dni) return `https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/${patient.dni}.png`;
    return 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';
  };

  const markerSizeNormal = 64;
  const markerIcon = isGeofence
    ? { url: '/faHouseUser.svg', scaledSize: { width: 50, height: 50 }, origin: { x: 0, y: 0 }, anchor: { x: 25, y: 25 } }
    : { url: getPatientImageUrl(), scaledSize: { width: markerSizeNormal, height: markerSizeNormal }, origin: { x: 0, y: 0 }, anchor: { x: markerSizeNormal / 2, y: markerSizeNormal / 2 } };

  const gmapsForIcon = window.google;
  const myDeviceIcon =
    gmapsForIcon?.maps?.SymbolPath?.CIRCLE
      ? { path: gmapsForIcon.maps.SymbolPath.CIRCLE, scale: 6, fillColor: '#4285F4', fillOpacity: 1, strokeWeight: 2, strokeColor: '#fff' }
      : undefined;

  const isDraggable = editable || (isGeofence && isZoomed);

  // modo de ruta (si no está forzado)
  const [routeMode, setRouteMode] = useState(forcedTravelMode || 'WALKING');
  useEffect(() => { if (forcedTravelMode) setRouteMode(forcedTravelMode); }, [forcedTravelMode]);

  const handleMarkerDragEnd = (e) => {
    const newPos = { lat: e.latLng.lat(), lng: e.latLng.lng() };
    setCurrentCenter(newPos);
    onCenterChange(newPos);
    mapInstanceRef.current?.panTo(newPos);
  };

  const handleMapClick = (e) => {
    if (!isDraggable || !e?.latLng?.lat || !e?.latLng?.lng) return;
    const newPos = { lat: e.latLng.lat(), lng: e.latLng.lng() };
    setCurrentCenter(newPos);
    mapInstanceRef.current?.panTo(newPos);
  };

  // encuadre de geovalla
  useEffect(() => {
    if (!mapInstanceRef.current || !isZoomed || !isGeofence || !currentCenter?.lat || !currentCenter?.lng || !displayRadius) return;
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
      mapInstanceRef.current.fitBounds(bounds, 80);
      setTimeout(() => mapInstanceRef.current?.setZoom?.(mapInstanceRef.current.getZoom() + 2), 200);
    } catch {}
  }, [isZoomed, isGeofence, currentCenter?.lat, currentCenter?.lng, displayRadius]);

  // geolocalización del dispositivo (si no llega origin por props)
  useEffect(() => {
    if (!showRouteFromDevice || origin) return;

    try {
      navigator.permissions?.query({ name: 'geolocation' }).then((s) => {
        setPermState(s.state);
        s.onchange = () => setPermState(s.state);
      });
    } catch {}

    if (!navigator.geolocation) {
      setLastError('Geolocation API not available');
      return;
    }
    let disposed = false;

    navigator.geolocation.getCurrentPosition(
      (pos) => { if (!disposed) setMyPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude }); },
      (err) => setLastError(`getCurrentPosition error: [${err.code}] ${err.message}`),
      { enableHighAccuracy: true, timeout: 60000, maximumAge: 0 }
    );

    const id = navigator.geolocation.watchPosition(
      (pos) => { if (!disposed) setMyPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude }); },
      (err) => setLastError(`watchPosition error: [${err.code}] ${err.message}`),
      { enableHighAccuracy: true, timeout: 120000, maximumAge: 5000 }
    );

    return () => {
      disposed = true;
      navigator.geolocation.clearWatch?.(id);
    };
  }, [showRouteFromDevice, origin]);

  const hasCenter = useMemo(
    () => Number.isFinite(currentCenter?.lat) && Number.isFinite(currentCenter?.lng),
    [currentCenter?.lat, currentCenter?.lng]
  );

  const usedOrigin =
    origin && Number.isFinite(origin?.lat) && Number.isFinite(origin?.lng)
      ? { lat: Number(origin.lat), lng: Number(origin.lng) }
      : (myPosition && Number.isFinite(myPosition?.lat) && Number.isFinite(myPosition?.lng)
          ? { lat: Number(myPosition.lat), lng: Number(myPosition.lng) }
          : null);

  const readyToRoute = showRouteFromDevice && !!usedOrigin && hasCenter && !!mapInstanceRef.current;

  // auto modo por distancia (si no está forzado)
  useEffect(() => {
    if (!autoModeByDistance || forcedTravelMode || !usedOrigin || !hasCenter) return;
    const meters = distM(
      { lat: usedOrigin.lat, lng: usedOrigin.lng },
      { lat: currentCenter.lat, lng: currentCenter.lng }
    );
    setRouteMode(meters >= (autoDrivingThresholdM || 1000) ? 'DRIVING' : 'WALKING');
  }, [autoModeByDistance, autoDrivingThresholdM, forcedTravelMode, usedOrigin?.lat, usedOrigin?.lng, currentCenter?.lat, currentCenter?.lng, hasCenter]);

  const hasCenterCoords = hasCenter;

  return (
    <Box w="100%" h="100%" bg="gray.200" borderRadius={10} position="relative">
      {hasCenterCoords ? (
        <APIProvider apiKey={process.env.REACT_APP_GOOGLE_MAPS_KEY || 'AIzaSyCcTDxpBZfOkhD4lrj95jaSSwEO1vgfw6U'}>
          <Map
            defaultCenter={currentCenter}
            defaultZoom={
              zoomProp ?? (
                !displayRadius ? 15 :
                displayRadius <= 100 ? 17 :
                displayRadius <= 200 ? 16 :
                displayRadius <= 400 ? 15 :
                displayRadius <= 800 ? 14 :
                displayRadius <= 1600 ? 13 :
                displayRadius <= 3200 ? 12 :
                displayRadius <= 6400 ? 11 : 10
              )
            }
            gestureHandling="greedy"
            disableDefaultUI
            mapTypeId={mapType}
            onClick={handleMapClick}
            style={{ width: '100%', height: '100%' }}
          >
            <MapRefSetter onReady={(map) => { mapInstanceRef.current = map; setMapReady(true); }} />

            {/* Destino (paciente / geovalla) */}
            <Marker
              key={`marker-${isZoomed ? 'zoomed' : 'normal'}-${markerIcon.scaledSize.width}`}
              position={currentCenter}
              draggable={isDraggable}
              icon={markerIcon}
              onDragEnd={isDraggable ? handleMarkerDragEnd : undefined}
              {...(!isGeofence && isZoomed && !disablePhotoClick && enlargePatientPhoto && {
                onClick: () => { setImageError(false); onOpen(); },
              })}
            />

            {/* Origen (mi dispositivo) */}
            {showRouteFromDevice && usedOrigin && (
              <Marker
                position={usedOrigin}
                icon={myDeviceIcon}
                label={{ text: routeMode === 'DRIVING' ? '🚗' : '🚶', fontSize: '16px' }}
              />
            )}

            {/* Ruta principal + alternativas */}
            <MultiRouteRenderer
              enabled={readyToRoute}
              origin={usedOrigin}
              destination={{ lat: Number(currentCenter.lat), lng: Number(currentCenter.lng) }}
              travelMode={routeMode}
              allowAlternatives={allowAlternatives}
              onStatus={(s) => setLastStatus(s)}
              onError={(s) => { setLastError(`Directions failed: ${s}`); dbg('ROUTE_COMPUTE_FAIL', s); }}
              autoFitMode="once"
              selectedIndex={selectedRouteIdx}
              onRoutesComputed={(meta) => { setRoutesMeta(meta); setSelectedRouteIdx(0); }}
              onSelect={(idx) => setSelectedRouteIdx(idx)}
            />

            {/* Chips de alternativas (centrados arriba) */}
            {routesMeta.length > 0 && (
              <Flex
                position="absolute"
                top="12px"
                left="50%"
                transform="translateX(-50%)"
                zIndex={20}
                gap="8px"
                align="center"
                wrap="wrap"
                px="8px"
              >
                {routesMeta.map((r) => (
                  <Button
                    key={r.idx}
                    size="sm"
                    onClick={() => setSelectedRouteIdx(r.idx)}
                    variant={selectedRouteIdx === r.idx ? 'solid' : 'outline'}
                    colorScheme="teal"
                    borderRadius="full"
                    boxShadow="md"
                  >
                    {r.idx === 0 ? t('Main') : `${t('Alt')} ${r.idx + 1}`} • {r.durationText} • {r.distanceText}
                  </Button>
                ))}
              </Flex>
            )}

            {/* Geovalla */}
            {isGeofence && displayRadius > 0 && (
              <Circle
                center={currentCenter}
                radius={displayRadius}
                strokeColor="#000"
                strokeOpacity={1}
                strokeWeight={1}
                fillColor="#00ff62ff"
                fillOpacity={0.2}
              />
            )}
          </Map>

          {/* Selector de modo centrado (si no está forzado) */}
          {isZoomed && showRouteFromDevice && usedOrigin && !forcedTravelMode && (
            <Flex
              position="absolute"
              left="0"
              right="0"
              bottom="0"
              bg="white"
              borderTop="1px solid #eee"
              px={4}
              py={3}
              align="center"
              justify="center"
              zIndex={15}
            >
              <Stack direction="row" spacing={3} align="center" justify="center">
                <Button
                  leftIcon={<FaWalking />}
                  variant={routeMode === 'WALKING' ? 'solid' : 'outline'}
                  colorScheme="teal"
                  onClick={() => setRouteMode('WALKING')}
                  fontWeight="normal"
                >
                  {t('Walking')}
                </Button>
                <Button
                  leftIcon={<FaCar />}
                  variant={routeMode === 'DRIVING' ? 'solid' : 'outline'}
                  colorScheme="teal"
                  onClick={() => setRouteMode('DRIVING')}
                  fontWeight="normal"
                >
                  {t('Driving')}
                </Button>
              </Stack>
            </Flex>
          )}

          {showDebug && (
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
              <Text>mode: {routeMode}</Text>
              <Text>perm: {permState}</Text>
              <Text>origin: {usedOrigin ? `${usedOrigin.lat.toFixed(5)}, ${usedOrigin.lng.toFixed(5)}` : '—'}</Text>
              <Text>dest: {currentCenter ? `${Number(currentCenter.lat).toFixed(5)}, ${Number(currentCenter.lng).toFixed(5)}` : '—'}</Text>
              <Text>status: {String(lastStatus)}</Text>
              {lastError && <Text color="tomato">err: {lastError}</Text>}
            </Box>
          )}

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
                  min={10}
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

      {/* Modal foto ampliada (simple) */}
      {enlargePatientPhoto && (
        <ModalPhoto
          isOpen={isOpen}
          onClose={onClose}
          src={getPatientImageUrl()}
          onError={() => setImageError(true)}
        />
      )}
    </Box>
  );
};

/* ===== Foto ampliada ===== */
function ModalPhoto({ isOpen, onClose, src, onError }) {
  return (
    <Box as="div">
      <Box display={isOpen ? 'block' : 'none'}>
        <Box
          position="fixed"
          inset="0"
          bg="rgba(0,0,0,0.7)"
          zIndex={1000}
          onClick={onClose}
        />
        <Box
          position="fixed"
          inset="0"
          zIndex={1001}
          display="flex"
          alignItems="center"
          justifyContent="center"
          p={4}
        >
          <Box position="relative" w={['70vw', '40vw']} maxW="600px" style={{ aspectRatio: 1 }}>
            <Image
              src={src}
              alt="Foto del paciente"
              w="100%"
              h="100%"
              borderRadius="full"
              objectFit="cover"
              onError={onError}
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
        </Box>
      </Box>
    </Box>
  );
}
