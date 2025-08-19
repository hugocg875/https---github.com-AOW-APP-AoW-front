import {
  useDisclosure,
  Box,
  Stack,
  Button,
  Text,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalBody,
  IconButton,
  Image,
} from '@chakra-ui/react';
import { APIProvider, Map, AdvancedMarker, useMap } from '@vis.gl/react-google-maps';
import { CloseIcon } from '@chakra-ui/icons';
import { FaWalking, FaCar } from 'react-icons/fa';
import { FaArrowsSplitUpAndLeft } from 'react-icons/fa6';
import { renderToStaticMarkup } from 'react-dom/server';
import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Circle } from './CircleMaps';
import { useTranslation } from 'react-i18next';
import { forceWatchLocation, getWatchLastLocation } from '../../../../../services/WatchService';
import '../../../../general/CountdownSpinner/CodepenSpinner.css';

const dbg = () => {};

function MapRefSetter({ onReady }) {
  const map = useMap();
  useEffect(() => {
    if (map) onReady(map);
  }, [map, onReady]);
  return null;
}

const distM = (a, b) => {
  if (!a || !b) return Infinity;
  const R = 6371000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s1 = Math.sin(dLat / 2);
  const s2 = Math.sin(dLng / 2);
  const aa =
    s1 * s1 +
    Math.cos((a.lat * Math.PI) / 180) *
      Math.cos((b.lat * Math.PI) / 180) *
      s2 * s2;
  return 2 * R * Math.atan2(Math.sqrt(aa), Math.sqrt(1 - aa));
};

// Formatea metros a "m" o "km" con 0–1 decimales
function fmtMeters(m = 0) {
  return m >= 1000
    ? `${(m / 1000).toFixed(m >= 10000 ? 0 : 1)} km`
    : `${Math.round(m)} m`;
}

// Helpers para lat/lng y muestreo de waypoints
const latOf = (p) => (typeof p?.lat === 'function' ? p.lat() : p?.lat);
const lngOf = (p) => (typeof p?.lng === 'function' ? p.lng() : p?.lng);
const fmtLL = (p) => `${(+latOf(p)).toFixed(6)},${(+lngOf(p)).toFixed(6)}`;

// Reduce puntos y toma una muestra homogénea (sin usar `via:`)
function sampleWaypoints(path = [], count = 12) {
  if (!Array.isArray(path) || path.length < 3) return [];
  const maxAllowed = Math.max(1, Math.min(count, 20));
  const step = Math.max(1, Math.floor(path.length / (maxAllowed + 1)));
  const picks = [];
  for (let i = step; i < path.length - 1 && picks.length < maxAllowed; i += step) {
    const lat = latOf(path[i]);
    const lng = lngOf(path[i]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) picks.push({ lat, lng });
  }
  return picks;
}

// ----------------------------
// Saneado de coordenadas
// ----------------------------
const isFiniteLL = (lat, lng) =>
  Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0);

// Fallback visual si nada es válido (evita (0,0)). Madrid por defecto.
const FALLBACK_CENTER = { lat: 40.4168, lng: -3.7038 };

function MultiRouteRenderer({
  enabled,
  origin,
  destination,
  travelMode = 'WALKING',
  allowAlternatives = true,
  onStatus,
  onError,
  autoFitMode = 'once',
  selectedIndex = 0,
  onRoutesFound,
  onSelect,
}) {
  const map = useMap();
  const svcRef = useRef(null);
  const polylinesRef = useRef([]);
  const selectedRef = useRef(0);
  const fittedKeyRef = useRef('');
  const routesRef = useRef([]);
  const lastBoundsRef = useRef(null);

  const lastCallRef = useRef({
    t: 0,
    origin: null,
    dest: null,
    mode: null,
    alts: null,
  });
  const debounceRef = useRef(null);
  const movedMoreThan = (a, b, m = 25) => distM(a, b) > m;

  const doFit = useCallback(() => {
    const g = window.google;
    if (!map || !g?.maps || !lastBoundsRef.current) return;
    try {
      map.fitBounds(lastBoundsRef.current, 60);
    } catch {}
  }, [map]);

  const paint = useCallback(
    (routes) => {
      const g = window.google;
      if (!map || !g?.maps) return;

      polylinesRef.current.forEach((p) => p.polyline.setMap(null));
      polylinesRef.current = [];

      routes.forEach((r, idx) => {
        const isMain = idx === selectedRef.current;
        const isWalking = (travelMode || '').toLowerCase() === 'walking';

        const polyline = new g.maps.Polyline({
          map,
          path: r.overview_path,
          strokeColor: isMain ? '#FF3B30' : '#7FB8FF',
          strokeOpacity: (isMain && isWalking) ? 0 : (isMain ? 1 : 0.9),
          strokeWeight: isMain ? 6 : 4,
          zIndex: isMain ? 100 : 50,
          clickable: true,
          icons: (isMain && isWalking)
            ? [{
                icon: {
                  path: g.maps.SymbolPath.CIRCLE,
                  fillOpacity: 1,
                  strokeOpacity: 1,
                  scale: 2.6,
                  strokeColor: '#FF3B30',
                  fillColor: '#FF3B30'
                },
                offset: '0',
                repeat: '12px'
              }]
            : undefined
        });

        polyline.addListener('click', () => {
          selectedRef.current = idx;
          paint(routes);
          onSelect?.(idx);
        });
        polylinesRef.current.push({ polyline, idx });
      });

      const fitKey = `${routes.length}:${selectedRef.current}:${travelMode}`;
      const shouldFit =
        autoFitMode === 'always' ||
        (autoFitMode === 'once' && fittedKeyRef.current !== fitKey);
      if (shouldFit) {
        try {
          const b = new g.maps.LatLngBounds();
          (routes[selectedRef.current]?.overview_path || []).forEach((p) =>
            b.extend(p)
          );
          lastBoundsRef.current = b;
          doFit();
          setTimeout(doFit, 0);
          setTimeout(doFit, 250);
          fittedKeyRef.current = fitKey;
        } catch {}
      }
    },
    [map, autoFitMode, travelMode, onSelect, doFit]
  );

  const compute = useCallback(() => {
    const g = window.google;
    if (!map || !g?.maps || !enabled || !origin || !destination) return;

    const now = Date.now();
    if (now - lastCallRef.current.t < 1500) return;

    const last = lastCallRef.current;
    const needByMove =
      !last.origin ||
      !last.dest ||
      movedMoreThan(last.origin, origin, 25) ||
      movedMoreThan(last.dest, destination, 25);
    const needByMode = last.mode !== travelMode;
    const needByAlts = last.alts !== !!allowAlternatives;
    if (!needByMove && !needByMode && !needByAlts) return;

    if (!svcRef.current) svcRef.current = new g.maps.DirectionsService();

    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      svcRef.current.route(
        {
          origin,
          destination,
          travelMode:
            g.maps.TravelMode[travelMode] || g.maps.TravelMode.WALKING,
            provideRouteAlternatives:
              !!allowAlternatives &&
              (g.maps.TravelMode[travelMode] === g.maps.TravelMode.DRIVING),
        },
        (result, status) => {
          lastCallRef.current = {
            t: Date.now(),
            origin,
            dest: destination,
            mode: travelMode,
            alts: !!allowAlternatives,
          };
          onStatus?.(status);

          const ok = status === 'OK' || status === g.maps.DirectionsStatus?.OK;
          if (!ok || !result) {
            onError?.(status);
            polylinesRef.current.forEach((p) => p.polyline.setMap(null));
            polylinesRef.current = [];
            routesRef.current = [];
            onRoutesFound?.([]);
            return;
          }
          const routes = result.routes || [];
          routesRef.current = routes;

          const fmtDur = (s = 0) => {
            const h = Math.floor(s / 3600);
            const m = Math.round((s % 3600) / 60);
            return h ? `${h} h ${m} min` : `${m} min`;
          };

          onRoutesFound?.(
            routes.map((r, idx) => {
              const legs = r.legs || [];
              const meters = legs.reduce((a, l) => a + (l.distance?.value || 0), 0);
              const secs = legs.reduce((a, l) => a + (l.duration?.value || 0), 0);

              // Path denso con steps (fallback a overview)
              const dense = [];
              legs.forEach((leg) => {
                (leg.steps || []).forEach((st) => {
                  (st.path || []).forEach((p) => {
                    const lat = latOf(p);
                    const lng = lngOf(p);
                    if (Number.isFinite(lat) && Number.isFinite(lng)) dense.push({ lat, lng });
                  });
                });
              });
              const overview = (r.overview_path || []).map((p) => ({
                lat: latOf(p),
                lng: lngOf(p),
              }));
              const path = dense.length ? dense : overview;

              return {
                index: idx,
                distanceText:
                  meters >= 1000
                    ? `${(meters / 1000).toFixed(meters >= 10000 ? 0 : 1)} km`
                    : `${Math.round(meters)} m`,
                durationText: fmtDur(secs),
                path,
              };
            })
          );

          selectedRef.current = Number.isInteger(selectedIndex) ? selectedIndex : 0;
          paint(routes);
        }
      );
    }, 400);
  }, [
    map,
    enabled,
    origin?.lat,
    origin?.lng,
    destination?.lat,
    destination?.lng,
    travelMode,
    allowAlternatives,
    onStatus,
    onError,
    onRoutesFound,
    paint,
    selectedIndex,
  ]);

  useEffect(() => {
    compute();
  }, [compute]);

  useEffect(() => {
    if (!routesRef.current.length) return;
    if (selectedRef.current === selectedIndex) return;
    selectedRef.current = selectedIndex;
    paint(routesRef.current);
  }, [selectedIndex, paint]);

  useEffect(() => {
    if (!map) return;
    const div = map.getDiv?.();
    if (!div) return;
    const ro = new ResizeObserver(() => setTimeout(doFit, 0));
    ro.observe(div);
    return () => ro.disconnect();
  }, [map, doFit]);

  useEffect(
    () => () => {
      polylinesRef.current.forEach((p) => p.polyline.setMap(null));
      polylinesRef.current = [];
      routesRef.current = [];
    },
    []);

  return null;
}

export const LocationPatientProfile = ({
  latitude = null,
  longitude = null,
  accuracy = null,
  center = null,
  interactive = true,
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
  allowAlternatives = true,
  showBottomUI = true,
  autoModeByDistance = false,
  autoDrivingThresholdM = 1000,
  isMiniMap = false,
}) => {
  const { t } = useTranslation();
  const { isOpen, onOpen, onClose } = useDisclosure();

  const [imageError, setImageError] = useState(false);  
  const [photoHover, setPhotoHover] = useState(false);
  const [myPosition, setMyPosition] = useState(null);
  const advMarkerRef = useRef(null);

  // ▶️ Spinner (debe vivir dentro del componente)
  const [spinnerSeconds, setSpinnerSeconds] = useState(20);
  const [remainingSec, setRemainingSec] = useState(20);
  const spinnerElRef = useRef(null);

  useEffect(() => {
    const el = spinnerElRef.current;
    if (!el) return;

    // 1) Intento: variable CSS --aow-duration
    const varVal = getComputedStyle(el).getPropertyValue('--aow-duration')?.trim();
    let sec = 0;
    if (varVal) {
      if (varVal.endsWith('ms')) sec = parseFloat(varVal) / 1000;
      else if (varVal.endsWith('s')) sec = parseFloat(varVal);
    }

    // 2) Fallback: animation-duration del primer <li><div>
    if (!sec || !Number.isFinite(sec)) {
      const inner = el.querySelector('li > div');
      const ad = inner ? getComputedStyle(inner).animationDuration : '';
      const first = String(ad || '').split(',')[0].trim();
      if (first.endsWith('ms')) sec = parseFloat(first) / 1000;
      else if (first.endsWith('s')) sec = parseFloat(first);
    }

    if (sec && Number.isFinite(sec)) {
      const clamped = Math.max(5, Math.min(120, Math.round(sec)));
      setSpinnerSeconds(clamped);
      setRemainingSec(clamped);
    }
  }, []);

  const [lastStatus, setLastStatus] = useState('—');
  const [lastError, setLastError] = useState(null);
  const [permState, setPermState] = useState('unknown');
  const mapInstanceRef = useRef(null);
  const [mapReady, setMapReady] = useState(false);

  const [originHover, setOriginHover] = useState(false);
  const [routeOptions, setRouteOptions] = useState([]);
  const [selectedRouteIdx, setSelectedRouteIdx] = useState(0);

  // Polling reloj: cuenta atrás sin re-render y control de "encontrado"
  const countdownElRef = useRef(null);      // <Text ref=...>20s</Text>
  const pollRef = useRef(null);
  const abortRef = useRef(null);
  const lastWatchTsRef = useRef(null);      // timestamp último fix (si viene)
  const lastWatchPosRef = useRef(null);     // {lat, lng} último fix
  const foundTimeoutRef = useRef(null);
  const [foundVisible, setFoundVisible] = useState(false); // muestra "Watch finded"

  const [routeMode, setRouteMode] = useState(forcedTravelMode || 'WALKING');
  useEffect(() => {
    if (forcedTravelMode) setRouteMode(forcedTravelMode);
  }, [forcedTravelMode]);

  // Elegimos el mejor centro posible evitando (0,0)
  const pickInitialCenter = () => {
    // 1) center explícito
    if (isFiniteLL(Number(center?.lat), Number(center?.lng))) {
      return { lat: Number(center.lat), lng: Number(center.lng) };
    }
    // 2) lat/long sueltos
    const lat = Number(latitude);
    const lng = Number(longitude);
    if (isFiniteLL(lat, lng)) return { lat, lng };
    // 3) refLocation del paciente (si lo hubiera)
    const refLat = Number(patient?.refLocation?.lat);
    const refLng = Number(patient?.refLocation?.lon);
    if (isFiniteLL(refLat, refLng)) return { lat: refLat, lng: refLng };
    // 4) nada válido aún -> null (mostraremos overlay “sin datos”)
    return null;
  };

  // Nota: no ponemos FALLBACK aquí para no dibujar mapa sin datos reales
  const [currentCenter, setCurrentCenter] = useState(() => pickInitialCenter());

  // Si cambian center / lat-lng / refLocation
  // solo fijamos centro si NO teníamos uno válido (evita saltos de cámara).
  useEffect(() => {
    const next = pickInitialCenter();
    if (!next) return;
    setCurrentCenter((prev) =>
      isFiniteLL(Number(prev?.lat), Number(prev?.lng)) ? prev : next
    );
  }, [
    center?.lat, center?.lng,
    latitude, longitude,
    patient?.refLocation?.lat, patient?.refLocation?.lon
  ]);

  const displayRadius = parseFloat(accuracy) || 100;

  const getPatientImageUrl = () => {
    if (imageError)
      return 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';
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

  // Nombre mostrable
  const getPatientDisplayName = (p) => {
    const pp = p ?? {};
    const direct =
      pp.fullName ||
      pp.displayName ||
      pp.patientName ||
      pp.name ||
      pp.nombre ||
      '';
    if (direct) return direct;
    const first = pp.firstName || pp.nombre || pp.name || '';
    const last =
      pp.lastName ||
      pp.lastNames ||
      pp.surname ||
      pp.surnames ||
      pp.apellidos ||
      pp.firstSurname ||
      pp.secondSurname ||
      '';
    return [first, last].filter(Boolean).join(' ').trim();
  };
  const patientName = useMemo(() => getPatientDisplayName(patient), [patient]);

  // IMEI del reloj
  const imei = useMemo(() => {
    const p = patient || {};
    return (
      p?.SmartWatch?.imei ||
      p?.smartWatch?.imei ||
      p?.watch?.imei ||
      p?.imei ||
      p?.watchImei ||
      null
    );
  }, [patient]);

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

  const [userDragging, setUserDragging] = useState(false);

  const handleMarkerDragStart = () => setUserDragging(true);

  const handleMarkerDrag = (e) => {
    const newPos = { lat: e.latLng.lat(), lng: e.latLng.lng() };
    setCurrentCenter(newPos);
  };

  const handleMarkerDragEnd = (e) => {
    const newPos = { lat: e.latLng.lat(), lng: e.latLng.lng() };
    setCurrentCenter(newPos);
    onCenterChange(newPos);
    mapInstanceRef.current?.panTo(newPos);
    setUserDragging(false);
  };

  const handleMapClick = (e) => {
    if (!interactive) return;  // ← bloquea cualquier click en mini-mapa
    if (e?.latLng?.lat && e?.latLng?.lng) {
      const newPos = { lat: e.latLng.lat(), lng: e.latLng.lng() };
      setCurrentCenter(newPos);
      mapInstanceRef.current?.panTo(newPos);
    }
  };

  // Necesario antes de usarlo en otros handlers
  const hasCenter = useMemo(
    () => Number.isFinite(currentCenter?.lat) && Number.isFinite(currentCenter?.lng),
    [currentCenter?.lat, currentCenter?.lng]
  );
  const didInitialFitRef = useRef(false);
  const lastRadiusRef = useRef(displayRadius);

  const fitGeofence = useCallback(() => {
    if (!mapInstanceRef.current || !isZoomed || !isGeofence || !hasCenter || !displayRadius)
      return;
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
  }, [isZoomed, isGeofence, hasCenter, displayRadius, currentCenter?.lat, currentCenter?.lng]);

  useEffect(() => {
    if (!didInitialFitRef.current && mapReady && !userDragging) {
      fitGeofence();
      didInitialFitRef.current = true;
      lastRadiusRef.current = displayRadius;
    }
  }, [mapReady, fitGeofence, userDragging, displayRadius]);

  useEffect(() => {
    if (!didInitialFitRef.current) return;
    if (Math.abs(displayRadius - lastRadiusRef.current) >= 1 && !userDragging) {
      fitGeofence();
      lastRadiusRef.current = displayRadius;
    }
  }, [displayRadius, fitGeofence, userDragging]);

  const lastGeoRef = useRef({ t: 0, pos: null });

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
      (pos) => {
        if (disposed) return;
        const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        lastGeoRef.current = { t: Date.now(), pos: next };
        setMyPosition(next);
      },
      (err) => setLastError(`getCurrentPosition error: [${err.code}] ${err.message}`),
      { enableHighAccuracy: true, timeout: 60000, maximumAge: 0 }
    );

    const id = navigator.geolocation.watchPosition(
      (pos) => {
        if (disposed) return;
        const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        const now = Date.now();

        const last = lastGeoRef.current;
        const movedEnough = !last.pos || distM(last.pos, next) > 15;
        const spacedEnough = now - last.t > 2000;

        if (movedEnough && spacedEnough) {
          lastGeoRef.current = { t: now, pos: next };
          setMyPosition(next);
        }
      },
      (err) => setLastError(`watchPosition error: [${err.code}] ${err.message}`),
      { enableHighAccuracy: true, timeout: 120000, maximumAge: 10000 }
    );

    return () => {
      disposed = true;
      navigator.geolocation.clearWatch?.(id);
    };
  }, [showRouteFromDevice, origin]);

  const usedOrigin =
    origin && Number.isFinite(origin?.lat) && Number.isFinite(origin?.lng)
      ? { lat: Number(origin.lat), lng: Number(origin.lng) }
      : myPosition && Number.isFinite(myPosition?.lat) && Number.isFinite(myPosition?.lng)
      ? { lat: Number(myPosition.lat), lng: Number(myPosition.lng) }
      : null;

  const readyToRoute =
    showRouteFromDevice && !!usedOrigin && hasCenter && !!mapInstanceRef.current;

  // Distancia en línea recta (fallback) y texto final a mostrar
  const straightLineM = useMemo(
    () =>
      usedOrigin && hasCenter
        ? distM(
            { lat: Number(usedOrigin.lat), lng: Number(usedOrigin.lng) },
            { lat: Number(currentCenter.lat), lng: Number(currentCenter.lng) }
          )
        : null,
    [usedOrigin?.lat, usedOrigin?.lng, currentCenter?.lat, currentCenter?.lng, hasCenter]
  );

  // Si hay rutas calculadas, usamos la distancia de la ruta seleccionada; si no, Haversine.
  const liveDistanceText =
    routeOptions?.[selectedRouteIdx]?.distanceText ??
    (Number.isFinite(straightLineM) ? fmtMeters(straightLineM) : null);

  useEffect(() => {
    if (!autoModeByDistance) return;
    if (forcedTravelMode) return;
    if (!usedOrigin || !hasCenter) return;

    const d = distM(
      { lat: Number(usedOrigin.lat), lng: Number(usedOrigin.lng) },
      { lat: Number(currentCenter.lat), lng: Number(currentCenter.lng) }
    );
    const target = d > autoDrivingThresholdM ? 'DRIVING' : 'WALKING';
    setRouteMode((prev) => (prev === target ? prev : target));
  }, [
    autoModeByDistance,
    autoDrivingThresholdM,
    forcedTravelMode,
    usedOrigin?.lat,
    usedOrigin?.lng,
    currentCenter?.lat,
    currentCenter?.lng,
    hasCenter,
  ]);

  useEffect(() => {
    if (routeOptions.length === 0) {
      setSelectedRouteIdx(0);
      return;
    }
    if (selectedRouteIdx > routeOptions.length - 1) {
      setSelectedRouteIdx(0);
    }
  }, [routeOptions, selectedRouteIdx]);

  const hasCenterCoords =
    Number.isFinite(currentCenter?.lat) && Number.isFinite(currentCenter?.lng);

  // Centro seguro para inicializar el mapa si lo necesitamos en algún flujo
  const safeDefaultCenter = isFiniteLL(Number(currentCenter?.lat), Number(currentCenter?.lng))
    ? currentCenter
    : FALLBACK_CENTER;

  const mapOptions = useMemo(() => {
    const base = {
      disableDefaultUI: true,
      mapId: process.env.REACT_APP_GOOGLE_MAP_ID,
      mapTypeControl: false,
      fullscreenControl: false,
    };
    if (interactive) {
      return {
        ...base,
        gestureHandling: 'greedy',
        scrollwheel: true,
        draggable: true,
        keyboardShortcuts: true,
        clickableIcons: true,
        disableDoubleClickZoom: false,
      };
    }
    // Modo NO interactivo (mini-mapa)
    return {
      ...base,
      gestureHandling: 'none',
      scrollwheel: false,
      draggable: false,
      keyboardShortcuts: false,
      clickableIcons: false,
      disableDoubleClickZoom: true,
    };
  }, [interactive]);

  const defaultZoom = useMemo(
    () =>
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
        : 10),
    [zoomProp, displayRadius]
  );

  // Altura nominal de la caja blanca inferior (para overlays superiores)
  const bottomBarHeight = 78;

  // Auto-detección de minimapa por tamaño real del contenedor
  const [isMiniAuto, setIsMiniAuto] = useState(false);
  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current) return;
    const div = mapInstanceRef.current.getDiv?.();
    if (!div) return;

    const evalSize = () => {
      const w = div.clientWidth || 0;
      const h = div.clientHeight || 0;
      setIsMiniAuto(w <= 360 || h <= 260);
    };
    evalSize();
    const ro = new ResizeObserver(evalSize);
    ro.observe(div);
    return () => ro.disconnect();
  }, [mapReady]);

  const hideGoToFab = (!isZoomed) && (isMiniMap || isMiniAuto);

  // El padre decide: bloquea si disablePhotoClick o si es geovalla.
  // (no usamos isZoomed para forzar excepciones)
  const allowPhotoClick = !isGeofence && !disablePhotoClick;

  // "Ir a …"
  const handleGoTo = useCallback(() => {
    if (!usedOrigin || !hasCenter) return;

    const o = `${Number(usedOrigin.lat).toFixed(6)},${Number(usedOrigin.lng).toFixed(6)}`;
    const d = `${Number(currentCenter.lat).toFixed(6)},${Number(currentCenter.lng).toFixed(6)}`;
    const selectedPath = routeOptions?.[selectedRouteIdx]?.path || [];
    const wps = sampleWaypoints(selectedPath, 12).map(fmtLL).join('|');

    const travelModeParam = routeMode.toLowerCase(); // 'driving' | 'walking'
    const dirFlagApple = routeMode === 'WALKING' ? 'w' : 'd';

    const webUrl =
      `https://www.google.com/maps/dir/?api=1` +
      `&origin=${encodeURIComponent(o)}` +
      `&destination=${encodeURIComponent(d)}` +
      (wps ? `&waypoints=${encodeURIComponent(wps)}` : '') +
      `&travelmode=${travelModeParam}&dir_action=navigate`;

    const ua = navigator.userAgent || '';
    const isAndroid = /Android/i.test(ua);
    const isIOS = /iPhone|iPad|iPod/i.test(ua);

    if (isAndroid) {
      window.open(webUrl, '_blank', 'noopener');
      return;
    }

    if (isIOS) {
      const gmapsScheme =
        `comgooglemaps://?saddr=${encodeURIComponent(o)}` +
        `&daddr=${encodeURIComponent(d)}` +
        `&directionsmode=${travelModeParam}`;
      const appleMaps =
        `http://maps.apple.com/?saddr=${encodeURIComponent(o)}` +
        `&daddr=${encodeURIComponent(d)}` +
        `&dirflg=${dirFlagApple}`;

      const win = window.open(gmapsScheme, '_blank');
      setTimeout(() => {
        try { win?.close?.(); } catch {}
        const ok = window.open(appleMaps, '_blank', 'noopener');
        if (!ok) window.open(webUrl, '_blank', 'noopener');
      }, 600);
      return;
    }

    window.open(webUrl, '_blank', 'noopener');
  }, [
    routeMode,
    usedOrigin?.lat,
    usedOrigin?.lng,
    currentCenter?.lat,
    currentCenter?.lng,
    hasCenter,
    routeOptions,
    selectedRouteIdx,
  ]);

  /**
   * Polling de localización del reloj (solo mapa ampliado y NO geovalla).
   * - Cuenta atrás visible (20s).
   * - En cada tick: fuerza localización y consulta la última enviada.
   * - Si hay nueva posición, centra el mapa y muestra "Watch finded".
   */
  useEffect(() => {
    // Solo en mapa ampliado, no geovalla, y con IMEI
    const canPoll = isZoomed && !isGeofence && Boolean(imei) && !isMiniMap && !isMiniAuto;

    const stop = () => {
      if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
      if (abortRef.current) { try { abortRef.current.abort(); } catch {} abortRef.current = null; }
      if (foundTimeoutRef.current) { clearTimeout(foundTimeoutRef.current); foundTimeoutRef.current = null; }
    };

    if (!canPoll) { stop(); return () => stop(); }

    const MOVED_THRESHOLD_M = 5;  // solo consideramos cambio real > 5 m

    const tick = async () => {
      try {
        // cancela petición anterior si sigue en vuelo
        abortRef.current?.abort?.();
        abortRef.current = new AbortController();

        // 1) pedir al reloj que publique posición
        await forceWatchLocation(imei, { signal: abortRef.current.signal, silent: true });

        // 2) leer última posición
        const loc = await getWatchLastLocation(imei, { signal: abortRef.current.signal, silent: true });
        const ts = loc?.ts || null;
        const lat = Number(loc?.lat);
        const lon = Number(loc?.lon);
        const valid = Number.isFinite(lat) && Number.isFinite(lon);

        if (!valid) return;

        const newPos = { lat, lng: lon };
        const hadTsChange = ts ? ts !== lastWatchTsRef.current : true;
        const hadPosChange = !lastWatchPosRef.current ||
                            distM(lastWatchPosRef.current, newPos) > MOVED_THRESHOLD_M;

        // Solo si cambia algo de verdad, re-renderizamos/centramos
        if (hadTsChange || hadPosChange) {
          lastWatchTsRef.current = ts || Date.now();
          lastWatchPosRef.current = newPos;
          setCurrentCenter(newPos);
          mapInstanceRef.current?.panTo?.(newPos);

          // Mensaje "Watch finded" 3s sin mantener re-render por el contador
          setFoundVisible(true);
          if (foundTimeoutRef.current) clearTimeout(foundTimeoutRef.current);
          foundTimeoutRef.current = setTimeout(() => setFoundVisible(false), 3000);
        }
      } catch (_) {
        /* silencioso */
      }
    };

    // Inicia contador visual y primer tick
    let sec = spinnerSeconds;
    setRemainingSec(sec);
    if (countdownElRef.current) countdownElRef.current.textContent = `${sec}`;
    tick();

    pollRef.current = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;

      sec = (sec <= 1) ? spinnerSeconds : (sec - 1);
      setRemainingSec(sec);
      if (countdownElRef.current) countdownElRef.current.textContent = `${sec}`;
      if (sec === spinnerSeconds) tick();   // sincronizado con el ciclo del spinner
    }, 1000);

    return () => stop();
  }, [isZoomed, isGeofence, imei, isMiniMap, isMiniAuto, spinnerSeconds]);

  return (
    <Box w="100%" h="100%" bg="gray.200" borderRadius={10} position="relative">
      {Number.isFinite(currentCenter?.lat) && Number.isFinite(currentCenter?.lng) ? (
        <>
          {/* 🔑 Provider añadido para que <Map/> funcione también dentro de modales/portals */}
          <APIProvider apiKey={process.env.REACT_APP_GOOGLE_MAPS_KEY}>
            <Map
              defaultCenter={safeDefaultCenter}
              defaultZoom={defaultZoom}
              options={mapOptions}
              mapTypeId={mapType}
              onClick={handleMapClick}
              style={{
                width: '100%',
                height: '100%',
                // En mini-mapa, anulamos eventos del propio mapa
                pointerEvents: interactive ? 'auto' : 'none',
              }}
            >
              <MapRefSetter
                onReady={(map) => {
                  mapInstanceRef.current = map;
                  setMapReady(true);
                }}
              />

              {isGeofence ? (
                <>
                  <AdvancedMarker position={currentCenter} zIndex={1000}>
                    <div
                      style={{
                        width: 56,
                        height: 56,
                        borderRadius: '50%',
                        background: 'rgba(255,255,255,0.85)',
                        transform: 'translateY(50%)',
                      }}
                    />
                  </AdvancedMarker>

                  <AdvancedMarker
                    position={currentCenter}
                    draggable={isDraggable}
                    zIndex={1000}
                    onDragStart={isDraggable ? () => setUserDragging(true) : undefined}
                    onDrag={isDraggable ? (e) => {
                      const newPos = { lat: e.latLng.lat(), lng: e.latLng.lng() };
                      setCurrentCenter(newPos);
                    } : undefined}
                    onDragEnd={isDraggable ? (e) => {
                      const newPos = { lat: e.latLng.lat(), lng: e.latLng.lng() };
                      setCurrentCenter(newPos);
                      onCenterChange(newPos);
                      mapInstanceRef.current?.panTo(newPos);
                      setUserDragging(false);
                    } : undefined}
                  >
                    <div
                      style={{
                        width: 34,
                        height: 34,
                        transform: 'translateY(50%)',
                        display: 'grid',
                        placeItems: 'center',
                      }}
                    >
                      <img src="/faHouseUser.svg" alt="home" width={34} height={34} />
                    </div>
                  </AdvancedMarker>
                </>
              ) : (
                <AdvancedMarker
                  position={currentCenter}
                  draggable={isDraggable}
                  zIndex={1500}
                  onDragEnd={isDraggable ? (e) => {
                    const newPos = { lat: e.latLng.lat(), lng: e.latLng.lng() };
                    setCurrentCenter(newPos);
                    onCenterChange(newPos);
                    mapInstanceRef.current?.panTo(newPos);
                  } : undefined}
                >
                  <div
                    style={{
                      position: 'relative',
                      width: 260,
                      height: 260,
                      transform: 'translateY(50%)',
                      pointerEvents: 'none', // clave
                    }}
                  >
                    <div
                      className="aow-loader"
                      style={{
                        '--ring-size': '80px',
                        '--ring-border': '20px',
                        '--ring-color': '#0aec30ff',
                        '--ring-blur': '4px',
                      }}
                      role="status"
                      aria-label={t('Next refresh')}
                    >
                      <div className="loader-ring">
                        <div className="loader-ring-light"></div>
                        <div className="loader-ring-track"></div>
                      </div>
                      <div className="aow-count">{remainingSec}</div>
                    </div>

                    {/* Capa clicable para abrir foto */}
                    <div
                      style={{
                        position: 'absolute',
                        left: '50%',
                        top: '50%',
                        width: 64,
                        height: 64,
                        marginLeft: -32,
                        marginTop: -32,
                        borderRadius: '50%',
                        overflow: 'hidden',
                        cursor: !isGeofence && !disablePhotoClick ? 'pointer' : 'default',
                        background: '#fff',
                        transform: photoHover ? 'scale(1.18)' : 'scale(1)',
                        transformOrigin: 'center center',
                        transition: 'transform 220ms cubic-bezier(0.2,0.8,0.2,1), box-shadow 200ms ease',
                        pointerEvents: 'auto',
                        userSelect: 'none',
                        touchAction: 'none',
                        zIndex: 10,
                        outline: 'none',
                      }}
                      tabIndex={-1}
                      aria-label={t('Patient photo')}
                      title={!isGeofence && !disablePhotoClick ? t('Open photo') : undefined}
                      onMouseEnter={() => setPhotoHover(true)}
                      onMouseLeave={() => setPhotoHover(false)}
                      onClick={
                        !isGeofence && !disablePhotoClick
                          ? (e) => {
                              e.stopPropagation?.();
                              e.nativeEvent?.stopImmediatePropagation?.();
                              setImageError(false);
                              onOpen();
                            }
                          : undefined
                      }
                      onKeyDown={(e) => {
                        if (isGeofence || disablePhotoClick) return;
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          e.stopPropagation?.();
                          setImageError(false);
                          onOpen();
                        }
                      }}
                    >
                      <img
                        src={getPatientImageUrl()}
                        alt={t('Patient photo')}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                        onError={() => setImageError(true)}
                        draggable={false}
                      />
                    </div>
                  </div>
                </AdvancedMarker>
              )}

              {showRouteFromDevice && usedOrigin && (
                <AdvancedMarker position={usedOrigin} zIndex={1000} gmpClickable>
                  <div
                    onClick={!usedOrigin || !hasCenter ? undefined : handleGoTo}
                    onKeyDown={(e) => {
                      if (!usedOrigin || !hasCenter) return;
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleGoTo();
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    aria-label={t('Go to')}
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: '50%',
                      overflow: 'hidden',
                      background: 'white',
                      display: 'grid',
                      placeItems: 'center',
                      transform: originHover ? 'scale(1.18)' : 'scale(1)',
                      transition: 'transform 220ms cubic-bezier(0.2,0.8,0.2,1), box-shadow 200ms ease',
                      cursor: !usedOrigin || !hasCenter ? 'not-allowed' : 'pointer',
                      opacity: !usedOrigin || !hasCenter ? 0.5 : 1,
                      pointerEvents: 'auto',
                    }}
                    onMouseEnter={() => setOriginHover(true)}
                    onMouseLeave={() => setOriginHover(false)}
                  >
                    <img
                      src={originIcon.url}
                      alt="origen"
                      width="44"
                      height="44"
                      style={{ display: 'block' }}
                      draggable={false}
                    />
                  </div>
                </AdvancedMarker>
              )}

              <MultiRouteRenderer
                enabled={readyToRoute}
                origin={usedOrigin}
                destination={{ lat: Number(currentCenter.lat), lng: Number(currentCenter.lng) }}
                travelMode={routeMode}
                allowAlternatives={isZoomed && routeMode === 'DRIVING'}
                selectedIndex={selectedRouteIdx}
                onSelect={(idx) => setSelectedRouteIdx(idx)}
                onRoutesFound={(summaries) => {
                  setRouteOptions(summaries);
                  setSelectedRouteIdx((prev) => {
                    const max = (summaries?.length || 1) - 1;
                    return Math.min(Math.max(prev ?? 0, 0), max);
                  });
                }}
                onStatus={(s) => setLastStatus(s)}
                onError={(s) => setLastError(`Directions failed: ${s}`)}
                autoFitMode={isZoomed ? 'once' : 'always'}
              />
              {isGeofence && (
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
          </APIProvider>

          {/* Modal simple con la foto ampliada */}
          <Modal isOpen={isOpen} onClose={onClose} isCentered size="full">
            <ModalOverlay bg="rgba(30, 41, 59, 0.85)" />
            <ModalContent bg="transparent" boxShadow="none" w="100vw" h="100vh">
              <ModalBody
                display="flex"
                justifyContent="center"
                alignItems="center"
                p={0}
                w="100%"
                h="100%"
              >
                <Box position="relative" w={['72vw', '48vw', '420px']} style={{ aspectRatio: 1 }}>
                  <Image
                    src={getPatientImageUrl()}
                    alt={t('Patient photo')}
                    w="100%"
                    h="100%"
                    borderRadius="full"
                    objectFit="cover"
                    onError={() => setImageError(true)}
                  />
                  <IconButton
                    icon={<CloseIcon boxSize="1em" />}
                    aria-label={t('Close')}
                    position="absolute"
                    top="2%"
                    right="2%"
                    zIndex={10}
                    onClick={onClose}
                    bg="whiteAlpha.800"
                    borderRadius="full"
                    size="lg"
                    boxShadow="md"
                    _hover={{ bg: 'whiteAlpha.900' }}
                  />
                </Box>
              </ModalBody>
            </ModalContent>
          </Modal>
        </>
      ) : (
        <Box position="absolute" top="50%" left="50%" transform="translate(-50%, -50%)">
          <p>No location data</p>
        </Box>
      )}
      
      {isZoomed && showRouteFromDevice && usedOrigin && showBottomUI && (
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
          <Box position="relative" minHeight={`${bottomBarHeight}px`}>
            {liveDistanceText && (
              <Box
                position="absolute"
                left="50%"
                transform="translateX(-50%)"
                top="0"
                zIndex={16}
                pointerEvents="none"
              >
                <Text fontSize="sm" fontWeight="normal" color="gray.700" textAlign="center" whiteSpace="nowrap" px={2}>
                  {`${t('Distance to')} ${patientName || t('patient')}: `}
                  <Box as="span" fontWeight="semibold">{liveDistanceText}</Box>
                </Text>
              </Box>
            )}

            {/* ✅ Selector de modo de ruta */}
            {!forcedTravelMode && (
              <Stack
                direction="row"
                spacing={3}
                position="absolute"
                left="50%"
                transform="translateX(-50%)"
                top="30px"
                zIndex={16}
              >
                <Button
                  leftIcon={<FaWalking />}
                  variant={routeMode === 'WALKING' ? 'solid' : 'outline'}
                  colorScheme="teal"
                  onClick={() => {
                    setRouteMode('WALKING');
                    setSelectedRouteIdx(0); // opcional: resetea a la 1ª ruta
                  }}
                  fontWeight="normal"
                >
                  {t('Walking')}
                </Button>
                <Button
                  leftIcon={<FaCar />}
                  variant={routeMode === 'DRIVING' ? 'solid' : 'outline'}
                  colorScheme="teal"
                  onClick={() => {
                    setRouteMode('DRIVING');
                    setSelectedRouteIdx(0); // opcional
                  }}
                  fontWeight="normal"
                >
                  {t('Driving')}
                </Button>
              </Stack>
            )}
          </Box>
        </Box>
      )}

      {/* FAB “Go to…” */}
      {showBottomUI && !hideGoToFab && isZoomed && showRouteFromDevice && usedOrigin && (
        <Box
          position="absolute"
          right="6px"
          bottom={`${bottomBarHeight + 30}px`}
          zIndex={21}
        >
          <Box
            bg="rgba(0,0,0,0.8)"
            color="white"
            borderRadius="12px"
            display="inline-flex"
            alignItems="center"
            justifyContent="center"
            w="max-content"
            px={3}
            py={3}
            style={{ aspectRatio: '1 / 1' }}
            cursor={!usedOrigin || !hasCenter ? 'not-allowed' : 'pointer'}
            opacity={!usedOrigin || !hasCenter ? 0.5 : 1}
            onClick={!usedOrigin || !hasCenter ? undefined : handleGoTo}
            role="button"
            aria-label={`${t('Go to')}${t(' ...')}`}
            _hover={{ bg: 'rgba(0,0,0,0.72)' }}
          >
            <FaArrowsSplitUpAndLeft style={{ marginRight: 6 }} />
            <Text fontWeight="medium" fontSize="sm" m={0}>
              {t('Go to')}
              <Box as="span" aria-hidden="true">
                {t(' ...')}
              </Box>
            </Text>
          </Box>
        </Box>
      )}

      {/** Muestra los chips SI y solo SI hay >1 ruta, independientemente del prop allowAlternatives o del modo. */}
      {showBottomUI &&
        isZoomed &&
        showRouteFromDevice &&
        usedOrigin &&
        routeOptions.length > 1 && (
          <Box
            position="absolute"
            // ⬅️ en móvil a la izquierda; en >= md centrado
            left={{ base: '10px', md: '50%' }}
            transform={{ base: 'none', md: 'translateX(-50%)' }}
            bottom={`${bottomBarHeight + 28}px`}
            zIndex={40}
            // que no se corte si hay muchos chips
            maxW={{ base: 'calc(100% - 20px)', md: 'unset' }}
          >
            <Stack
              // ⬅️ En móvil, SIEMPRE apiladas; en >= md, fila como antes
              direction={{ base: 'column', md: 'row' }}
              spacing={{ base: 2, md: 1 }}
              align={{ base: 'stretch', md: 'center' }}
              justify={{ base: 'flex-start', md: 'center' }}
              flexWrap={{ base: 'nowrap', md: 'wrap' }}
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
                    // ⬅️ En móvil ocupan todo el ancho para apilarse cómodas
                    w={{ base: '100%', md: 'auto' }}
                    title={`${r.distanceText} • ${r.durationText}`}
                  >
                    {r.distanceText} • {r.durationText}
                  </Button>
                );
              })}
            </Stack>
          </Box>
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
          maxW="300px"
        >
          <Text>mapReady: {String(mapReady)}</Text>
          <Text>isZoomed: {String(isZoomed)}</Text>
          <Text>isGeofence: {String(isGeofence)}</Text>
          <Text>showRoute: {String(showRouteFromDevice)}</Text>
          <Text>mode: {routeMode}</Text>
          <Text>perm: {permState}</Text>
          <Text>
            origin: {usedOrigin ? `${usedOrigin.lat.toFixed(6)}, ${usedOrigin.lng.toFixed(6)}` : '—'}
          </Text>
          <Text>
            dest:{' '}
            {currentCenter
              ? `${Number(currentCenter.lat).toFixed(6)}, ${Number(currentCenter.lng).toFixed(6)}`
              : '—'}
          </Text>
          <Text>status: {String(lastStatus)}</Text>
          {/* countdown visible en el spinner; evitamos re-render debug cada 1s */}
          {lastError && <Text color="tomato">err: {lastError}</Text>}
        </Box>
      )}
    </Box>
  );
};
