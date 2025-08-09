import {
  Modal, ModalOverlay, ModalContent, ModalBody, IconButton, useDisclosure,
  Box, Image, Stack, Input, Button, Text, Flex
} from '@chakra-ui/react';
import { APIProvider, Map, Marker, useMap } from '@vis.gl/react-google-maps';
import { CloseIcon } from '@chakra-ui/icons';
import { FaWalking, FaCar } from 'react-icons/fa';
import { renderToStaticMarkup } from 'react-dom/server';
import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Circle } from './CircleMaps';
import { useTranslation } from 'react-i18next';

/* ====================== DEBUG ====================== */
const DEBUG = false;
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

/** Child helper: expose Map instance (guaranteed after APIProvider) */
function MapRefSetter({ onReady }) {
  const map = useMap();
  useEffect(() => {
    if (map) onReady(map);
  }, [map, onReady]);
  return null;
}

/** Child helper: compute & render a route once map is available */
function RouteRenderer({
  enabled,
  origin,
  destination,
  travelMode = 'WALKING',          // 'WALKING' | 'DRIVING'
  onStatus,
  onError,
  onRoutesFound,                   // ← callback con resúmenes de rutas (distancia/duración)
  autoFitMode = 'once',
  originThresholdM = 8,            // no recalcular por jitter < 8 m
  destThresholdM = 1,              // destino fijo; 1 m evita ruido
  provideAlternatives = false,     // calcular rutas alternativas
  selectedRouteIndex = 0,          // ruta activa a pintar
}) {
  const map = useMap();
  const activeRendererRef = useRef(null);
  const lastODRef = useRef({ origin: null, dest: null, mode: travelMode });
  const lastResultRef = useRef(null);

  // ————— util distancia en metros (haversine) —————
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

  // Bloquea refit si el usuario interactúa con el mapa
  const [lockViewport, setLockViewport] = useState(false);
  useEffect(() => {
    if (!map) return;
    const l1 = map.addListener('dragstart', () => setLockViewport(true));
    const l2 = map.addListener('zoom_changed', () => setLockViewport(true));
    return () => { l1.remove(); l2.remove(); };
  }, [map]);

  // Clave para “encajar solo una vez” (incluye modo)
  const pairKey = origin && destination
    ? `${origin.lat.toFixed(5)},${origin.lng.toFixed(5)}->${destination.lat.toFixed(5)},${destination.lng.toFixed(5)}#${travelMode}`
    : '';
  const [fittedKey, setFittedKey] = useState('');

  const compute = useCallback(() => {
    if (!map || !enabled || !origin || !destination) return;

    const gmaps = window.google;
    if (!gmaps?.maps) return;

    const svc = new gmaps.maps.DirectionsService();
    const req = {
      origin,
      destination,
      travelMode: gmaps.maps.TravelMode[travelMode] || gmaps.maps.TravelMode.WALKING,
      provideRouteAlternatives: !!provideAlternatives,
    };

    svc.route(req, (result, status) => {
      onStatus?.(status);
      const ok = status === 'OK' || status === gmaps.maps.DirectionsStatus?.OK;
      if (!ok || !result) {
        onError?.(status);
        onRoutesFound?.([]);
        return;
      }

      const shouldFit =
        !lockViewport &&
        (autoFitMode === 'always' || (autoFitMode === 'once' && fittedKey !== pairKey));

      const nextRenderer = new gmaps.maps.DirectionsRenderer({
        map,
        suppressMarkers: true,
        preserveViewport: !shouldFit,
      });
      nextRenderer.setDirections(result);

      const routesCount = result.routes?.length ?? 0;
      const safeIdx = Math.min(Math.max(0, selectedRouteIndex), Math.max(0, routesCount - 1));
      try { nextRenderer.setRouteIndex(safeIdx); } catch {}

      activeRendererRef.current?.setMap?.(null);
      activeRendererRef.current = nextRenderer;
      lastResultRef.current = result;

      // ———— construir resúmenes SIEMPRE (haya 1 o varias) ————
      const fmtDistance = (m=0)=> m>=1000?`${(m/1000).toFixed(m>=10000?0:1)} km`:`${Math.round(m)} m`;
      const fmtDuration = (s = 0) => {
        const h = Math.floor(s / 3600);
        const m = Math.round((s % 3600) / 60);
        return h > 0 ? `${h} h ${m} min` : `${m} min`;
      };

      const summaries = (result.routes || []).map((r, idx) => {
        const legs = r.legs || [];
        const meters = legs.reduce((acc, l) => acc + (l.distance?.value || 0), 0);
        const secs   = legs.reduce((acc, l) => acc + (l.duration?.value || 0), 0);
        return { index: idx, distanceText: fmtDistance(meters), durationText: fmtDuration(secs) };
      });
      onRoutesFound?.(summaries);

      if (shouldFit) {
        try {
          const route = result.routes?.[safeIdx];
          const bounds = new gmaps.maps.LatLngBounds();
          route?.overview_path?.forEach((p) => bounds.extend(p));
          map.fitBounds(bounds, 60);
          setFittedKey(pairKey);
        } catch {}
      }

      lastODRef.current = { origin, dest: destination, mode: travelMode };
    });
  }, [
    map, enabled,
    origin?.lat, origin?.lng,
    destination?.lat, destination?.lng,
    travelMode, autoFitMode, fittedKey, pairKey,
    lockViewport, onStatus, onError, onRoutesFound,
    provideAlternatives, selectedRouteIndex
  ]);

  // Reaplicar routeIndex si cambia desde la UI
  useEffect(() => {
    const r = activeRendererRef.current;
    const res = lastResultRef.current;
    if (!r || !res) return;
    try { r.setRouteIndex(selectedRouteIndex); } catch {}
  }, [selectedRouteIndex]);

  // Disparador: solo si cambió O o D por encima del umbral, o cambió el modo
  useEffect(() => {
    if (!enabled || !origin || !destination || !map) return;

    const last = lastODRef.current;
    const originMoved = !last.origin || distM(last.origin, origin) >= originThresholdM;
    const destMoved   = !last.dest   || distM(last.dest, destination) >= destThresholdM;
    const modeChanged = last.mode !== travelMode;

    if (originMoved || destMoved || modeChanged) {
      compute();
    }
  }, [
    enabled, map,
    origin?.lat, origin?.lng,
    destination?.lat, destination?.lng,
    travelMode, originThresholdM, destThresholdM, compute
  ]);

  useEffect(() => {
    return () => {
      activeRendererRef.current?.setMap?.(null);
      activeRendererRef.current = null;
    };
  }, []);

  return null;
}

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
  origin = null,                 // ← si llega desde fuera, lo usamos
  showRouteFromDevice = false,   // ← habilita el cálculo de ruta
  disablePhotoClick = false,
  showDebug = false,
  forcedTravelMode = null,
  allowAlternatives = false,     // ← habilita alternativas (sólo se piden en Driving)
}) => {
  const { t } = useTranslation();
  const { isOpen, onOpen, onClose } = useDisclosure();

  /* ---------------- state básicos ---------------- */
  const [imageError, setImageError] = useState(false);
  const [myPosition, setMyPosition] = useState(null); // fallback si no llega origin por props
  const [lastStatus, setLastStatus] = useState('—');
  const [lastError, setLastError] = useState(null);
  const [permState, setPermState] = useState('unknown');
  const mapInstanceRef = useRef(null);
  const [mapReady, setMapReady] = useState(false);

  // Barra inferior: rutas alternativas + seleccionada
  const [routeOptions, setRouteOptions] = useState([]); // [{index, distanceText, durationText}]
  const [selectedRouteIdx, setSelectedRouteIdx] = useState(0);

  // NUEVO: modo de ruta (solo afecta a RouteRenderer)
  const [routeMode, setRouteMode] = useState(forcedTravelMode || 'WALKING');
  useEffect(() => {
    if (forcedTravelMode) setRouteMode(forcedTravelMode);
  }, [forcedTravelMode]);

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
    if (patient?.dni)
      return `https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/${patient.dni}.png`;
    return 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';
  };

  /* ---------------- iconos markers ---------------- */
  const markerSizeNormal = 64;
  const markerIcon = {
    url: getPatientImageUrl(),
    scaledSize: { width: markerSizeNormal, height: markerSizeNormal },
    origin: { x: 0, y: 0 },
    anchor: { x: markerSizeNormal / 2, y: markerSizeNormal / 2 }
  };

  // Fondo circular blanco (56x56) como data-URL SVG
  const geofenceBgUrl = `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='56' height='56' viewBox='0 0 56 56'>
       <circle cx='28' cy='28' r='28' fill='white' fill-opacity='0.85'/>
     </svg>`
  )}`;
  const geofenceBgIcon = { url: geofenceBgUrl, scaledSize: { width: 56, height: 56 }, anchor: { x: 28, y: 28 } };
  const geofenceHouseIcon = { url: '/faHouseUser.svg', scaledSize: { width: 34, height: 34 }, anchor: { x: 17, y: 17 } };

  // Icono de ORIGEN: círculo blanco + pictograma (Walk/Car)
  const buildOriginIconFromReactIcon = (IconComp, bgSize = 44, iconSize = 22) => {
    const inner = renderToStaticMarkup(<IconComp size={iconSize} color="#d93025" />);
    const svg = `
      <svg xmlns='http://www.w3.org/2000/svg' width='${bgSize}' height='${bgSize}' viewBox='0 0 ${bgSize} ${bgSize}'>
        <circle cx='${bgSize / 2}' cy='${bgSize / 2}' r='${bgSize / 2}' fill='white' fill-opacity='0.85'/>
        <g transform='translate(${(bgSize - iconSize) / 2}, ${(bgSize - iconSize) / 2})'>
          ${inner}
        </g>
      </svg>`;
    return {
      url: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`,
      scaledSize: { width: bgSize, height: bgSize },
      anchor: { x: bgSize / 2, y: bgSize / 2 },
    };
  };

  const originIcon = useMemo(
    () => buildOriginIconFromReactIcon(routeMode === 'DRIVING' ? FaCar : FaWalking),
    [routeMode]
  );

  const isDraggable = editable || (isGeofence && isZoomed);

  /* ---------------- handlers mapa ---------------- */
  const [userDragging, setUserDragging] = useState(false);

  const handleMarkerDragStart = () => setUserDragging(true);

  const handleMarkerDrag = (e) => {
    const newPos = { lat: e.latLng.lat(), lng: e.latLng.lng() };
    setCurrentCenter(newPos); // mueve casita + fondo + círculo como bloque
  };

  const handleMarkerDragEnd = (e) => {
    const newPos = { lat: e.latLng.lat(), lng: e.latLng.lng() };
    setCurrentCenter(newPos);
    onCenterChange(newPos);
    mapInstanceRef.current?.panTo(newPos);
    setUserDragging(false);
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

  /* --------- encuadre de geovalla (solo 1ª vez y cuando cambie radio) -------- */
  const hasCenter = useMemo(
    () => Number.isFinite(currentCenter?.lat) && Number.isFinite(currentCenter?.lng),
    [currentCenter?.lat, currentCenter?.lng]
  );
  const didInitialFitRef = useRef(false);
  const lastRadiusRef = useRef(displayRadius);

  const fitGeofence = useCallback(() => {
    if (!mapInstanceRef.current || !isZoomed || !isGeofence || !hasCenter || !displayRadius) return;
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
    } catch (e) {
      dbg('fit geofence failed', e);
    }
  }, [isZoomed, isGeofence, hasCenter, displayRadius, currentCenter?.lat, currentCenter?.lng]);

  // 1ª vez
  useEffect(() => {
    if (!didInitialFitRef.current && mapReady && !userDragging) {
      fitGeofence();
      didInitialFitRef.current = true;
      lastRadiusRef.current = displayRadius;
    }
  }, [mapReady, fitGeofence, userDragging, displayRadius]);

  // Cuando cambia el radio, reajusta
  useEffect(() => {
    if (!didInitialFitRef.current) return;
    if (Math.abs(displayRadius - lastRadiusRef.current) >= 1 && !userDragging) {
      fitGeofence();
      lastRadiusRef.current = displayRadius;
    }
  }, [displayRadius, fitGeofence, userDragging]);

  /* --------------- geolocalización interna (fallback) --------------- */
  useEffect(() => {
    if (!showRouteFromDevice || origin) return; // si recibimos origin por props, no pedimos permisos aquí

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
      (pos) => {
        if (disposed) return;
        setMyPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        dbg('ORIGIN_READY (getCurrentPosition)');
      },
      (err) => setLastError(`getCurrentPosition error: [${err.code}] ${err.message}`),
      { enableHighAccuracy: true, timeout: 60000, maximumAge: 0 }
    );

    const id = navigator.geolocation.watchPosition(
      (pos) => {
        if (disposed) return;
        setMyPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        dbg('watchPosition tick');
      },
      (err) => setLastError(`watchPosition error: [${err.code}] ${err.message}`),
      { enableHighAccuracy: true, timeout: 120000, maximumAge: 5000 }
    );

    return () => {
      disposed = true;
      navigator.geolocation.clearWatch?.(id);
      dbg('geolocation cleanup');
    };
  }, [showRouteFromDevice, origin]);

  const usedOrigin =
    origin && Number.isFinite(origin?.lat) && Number.isFinite(origin?.lng)
      ? { lat: Number(origin.lat), lng: Number(origin.lng) }
      : (myPosition && Number.isFinite(myPosition?.lat) && Number.isFinite(myPosition?.lng)
          ? { lat: Number(myPosition.lat), lng: Number(myPosition.lng) }
          : null);

  const readyToRoute = showRouteFromDevice && !!usedOrigin && hasCenter && !!mapInstanceRef.current;

  // Si cambia el listado de rutas, asegura índice válido
  useEffect(() => {
    if (routeOptions.length === 0) {
      setSelectedRouteIdx(0);
      return;
    }
    if (selectedRouteIdx > routeOptions.length - 1) {
      setSelectedRouteIdx(0);
    }
  }, [routeOptions, selectedRouteIdx]);

  /* -------------------- UI -------------------- */
  const hasCenterCoords = Number.isFinite(currentCenter?.lat) && Number.isFinite(currentCenter?.lng);

  return (
    <Box w="100%" h="100%" bg="gray.200" borderRadius={10} position="relative">
      {hasCenterCoords ? (
        <APIProvider
          apiKey={process.env.REACT_APP_GOOGLE_MAPS_KEY || 'AIzaSyCcTDxpBZfOkhD4lrj95jaSSwEO1vgfw6U'}
        >
          <Map
            defaultCenter={currentCenter}
            defaultZoom={
              zoomProp ??
              (!displayRadius ? 15 :
                displayRadius <= 100 ? 17 :
                displayRadius <= 200 ? 16 :
                displayRadius <= 400 ? 15 :
                displayRadius <= 800 ? 14 :
                displayRadius <= 1600 ? 13 :
                displayRadius <= 3200 ? 12 :
                displayRadius <= 6400 ? 11 : 10)
            }
            gestureHandling="greedy"
            disableDefaultUI
            mapTypeId={mapType}
            onClick={handleMapClick}
            style={{ width: '100%', height: '100%' }}
          >
            {/* Get the real google.maps.Map instance from context */}
            <MapRefSetter
              onReady={(map) => {
                mapInstanceRef.current = map;
                setMapReady(true);
                dbg('MAP_READY');
              }}
            />

            {/* Dest marker (patient / geofence) */}
            {isGeofence ? (
              <>
                {/* Fondo circular blanco */}
                <Marker
                  key={`marker-bg-${isZoomed ? 'zoomed' : 'normal'}`}
                  position={currentCenter}
                  icon={geofenceBgIcon}
                  zIndex={1}
                  clickable={false}
                />
                {/* Casita encima */}
                <Marker
                  key={`marker-house-${isZoomed ? 'zoomed' : 'normal'}`}
                  position={currentCenter}
                  draggable={isDraggable}
                  icon={geofenceHouseIcon}
                  zIndex={2}
                  onDragStart={isDraggable ? handleMarkerDragStart : undefined}
                  onDrag={isDraggable ? handleMarkerDrag : undefined}
                  onDragEnd={isDraggable ? handleMarkerDragEnd : undefined}
                />
              </>
            ) : (
              <Marker
                key={`marker-${isZoomed ? 'zoomed' : 'normal'}-${markerIcon.scaledSize.width}`}
                position={currentCenter}
                draggable={isDraggable}
                icon={markerIcon}
                onDragEnd={isDraggable ? handleMarkerDragEnd : undefined}
                {...(isZoomed && !disablePhotoClick && {
                  onClick: () => { setImageError(false); onOpen(); },
                })}
              />
            )}

            {/* Origin marker (device) */}
            {showRouteFromDevice && usedOrigin && (
              <Marker position={usedOrigin} icon={originIcon} zIndex={3} />
            )}

            {/* Route renderer */}
            <RouteRenderer
              enabled={readyToRoute}
              origin={usedOrigin}
              destination={{ lat: Number(currentCenter.lat), lng: Number(currentCenter.lng) }}
              travelMode={routeMode}
              provideAlternatives={allowAlternatives && routeMode === 'DRIVING'}
              selectedRouteIndex={selectedRouteIdx}
              onRoutesFound={(summaries) => setRouteOptions(summaries)}
              onStatus={(s) => setLastStatus(s)}
              onError={(s) => { setLastError(`Directions failed: ${s}`); dbg('ROUTE_COMPUTE_FAIL', s); }}
              autoFitMode="once"   // encaja solo la primera vez por par O→D
            />

            {/* Geofence circle */}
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

          {/* --- BARRA INFERIOR: izquierda resumen, centro modos, derecha alternativas --- */}
          {isZoomed && showRouteFromDevice && usedOrigin && (
            <Box
              position="absolute"
              left="0"
              right="0"
              bottom="0"
              bg="white"
              borderTop="1px solid #eee"
              px={4}
              py={3}
              zIndex={15}
            >
              <Box position="relative" minHeight="40px">
                {/* Centro: Walking / Driving (si no está forzado) */}
                {!forcedTravelMode && (
                  <Stack
                    direction="row"
                    spacing={3}
                    position="absolute"
                    left="50%"
                    transform="translateX(-50%)"
                  >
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
                )}

                {/* --- OVERLAY de rutas alternativas (flotante, centrado sobre el mapa) --- */}
                {allowAlternatives &&
                routeMode === 'DRIVING' &&
                isZoomed &&
                showRouteFromDevice &&
                usedOrigin &&
                routeOptions.length > 1 && (
                  <Box
                    position="absolute"
                    left="50%"
                    transform="translateX(-50%)"
                    bottom="64px"
                    zIndex={16}
                    pointerEvents="none"     // no bloquea clicks fuera de los botones
                  >
                    <Stack
                      direction="row"
                      spacing={2}
                      align="center"
                      justify="center"
                      flexWrap="wrap"
                      pointerEvents="auto"   // los botones sí reciben click
                      // 🔥 sin bg / sin padding / sin borde / sin sombra
                    >
                      {routeOptions.map((r) => {
                        const selected = selectedRouteIdx === r.index;
                        return (
                          <Button
                            key={r.index}
                            size="sm"
                            variant={selected ? 'solid' : 'outline'}
                            colorScheme="teal"
                            bg={selected ? undefined : 'white'}
                            _hover={selected ? undefined : { bg: 'white' }}
                            _active={selected ? undefined : { bg: 'white' }}
                            onClick={() => setSelectedRouteIdx(r.index)}
                            fontWeight="normal"
                            whiteSpace="nowrap"
                            title={`${r.distanceText} • ${r.durationText}`}
                          >
                            {r.distanceText} • {r.durationText}
                          </Button>
                        );
                      })}
                    </Stack>
                  </Box>
                )}
              </Box>
            </Box>
          )}

          {(DEBUG && showDebug) && (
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
              maxW="300px"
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
            <Box position="absolute" bottom="12px" left="12px" zIndex={10} bg="rgba(255,255,255,0.9)" borderRadius="md" boxShadow="md" p={3}>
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

      {/* Modal: enlarged patient photo */}
      <Modal isOpen={isOpen} onClose={onClose} isCentered size="full">
        <ModalOverlay bg="gray.700" />
        <ModalContent bg="transparent" boxShadow="none" w="100vw" h="100vh">
          <ModalBody display="flex" justifyContent="center" alignItems="center" p={0} w="100%" h="100%">
            <Box position="relative" w={['70vw', '40vw']} maxW="600px" style={{ aspectRatio: 1 }}>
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
