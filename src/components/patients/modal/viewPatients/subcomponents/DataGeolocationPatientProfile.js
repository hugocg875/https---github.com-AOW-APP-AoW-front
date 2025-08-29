/* Basado en DataGeolocationPatientProfile.js original  :contentReference[oaicite:0]{index=0} */
/* eslint-disable react/no-unescaped-entities */
import {
  Box,
  Button,
  Flex,
  HStack,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalOverlay,
  Stack,
  Text,
  useBreakpointValue,
  useToast,
  Switch,
} from '@chakra-ui/react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
// import { GrExpand } from 'react-icons/gr'; // Comentado: botón expandir minimapas queda deshabilitado
// import { LuRefreshCcw } from 'react-icons/lu'; // Oculto: botón Refresh no se usa ahora
import { LocationPatientProfile } from './LocationPatientProfile';
import { okToast, errorToast } from '../../../../../utils/toast';
import { updatePatient } from '../../../../../services/PatientServices';
import { formatMeters } from '../../../../../utils/formatNumber';
import useDeviceOrigin from '../../../../../hooks/useDeviceOrigin';
import { getWatchLastLocation } from '../../../../../services/WatchService';

/* -------------------------------------------------------------------
 * Helper foto paciente (mantiene compatibilidad con tus rutas S3)
 * ------------------------------------------------------------------- */
function getCropPhotoUrl(photoPatient) {
  if (!photoPatient)
    return 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';
  const nameWithoutExt = String(photoPatient).replace(/\.(jpg|jpeg|png)$/i, '');
  return `https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/${nameWithoutExt}_crop.png`;
}

/**
 * Muestra solo la parte de GEOLOCALIZACIÓN:
 * 1) Última ubicación (ancho completo, con modal ampliado y polling en modal)
 * 2) Geovalla (ancho completo, debajo, con modal edit)
 *
 * Mejoras clave:
 * - Polling de última ubicación SOLO cuando el modal está abierto (y cleanup).
 * - Uso de `useRef` en lugar de estado para el intervalID (no re-renderiza).
 * - `useMemo` para URL de foto y selección de la “mejor” ubicación a mostrar.
 * - Sincronización optimista de geovalla y persistencia segura.
 */
export default function DataGeolocationPatientProfile({
  patient,
  dataPatient,
  refreschData,            // función que ya tienes para refrescar datos del reloj
  onGeofenceUpdated,       // callback para que el padre refresque patient
}) {
  const { t } = useTranslation();
  const toast = useToast();
  const isMobile = useBreakpointValue({ base: true, md: false });
  const showDesktopClose = useBreakpointValue({ base: true, lg: true }); // 👈 solo escritorio
  const { origin } = useDeviceOrigin(true);

  // Tipo de mapa
  const [mapType, setMapType] = useState('hybrid');

  // Estado modal “ampliado”
  const [isGeofenceMapExpanded, setIsGeofenceMapExpanded] = useState(false);
  const [isLastLocationMapExpanded, setIsLastLocationMapExpanded] = useState(false);

  /* ================================================================
   *  🔧 FIX GRIS EN MINIMAPA "ÚLTIMA UBICACIÓN"
   *     Forzar resize + remount cuando vuelve a ser visible
   *     (mismo patrón que DataEmergencyButtonPatientProfile.js)
   * ================================================================ */
  const [lastMiniMapKey, setLastMiniMapKey] = useState(0);
  const lastMiniMapRef = useRef(null);
  useEffect(() => {
    const el = lastMiniMapRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    let firstPaint = true;
    const io = new IntersectionObserver((entries) => {
      const visible = entries?.[0]?.isIntersecting;
      if (visible) {
        // dispara el handler de resize del mapa
        setTimeout(() => window.dispatchEvent(new Event('resize')), 0);
        // y en re-visitas, remonta para asegurar tiles correctas
        if (!firstPaint) setLastMiniMapKey((k) => k + 1);
        firstPaint = false;
      }
    }, { threshold: 0.01 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // ⇩ Control de historial al abrir/cerrar modales (evita salir a Home con un "back")
  const modalPushedRef = useRef(false);   // true si hicimos pushState para un modal


  // Estado local geovalla mostrado en la mini-tarjeta (optimista)
  const [localGeofence, setLocalGeofence] = useState({
    center: {
      lat: Number(patient?.refLocation?.lat) || 0,
      lng: Number(patient?.refLocation?.lon) || 0,
    },
    accuracy:
      Number(patient?.refLocation?.accuracy) ??
      Number(patient?.defaultValueAlarmConfig?.location?.radiusThreshold) ??
      100,
  });

  // Controles de edición dentro del modal de geovalla
  const [editedCenter, setEditedCenter] = useState({
    lat: Number(patient?.refLocation?.lat) || 0,
    lng: Number(patient?.refLocation?.lon) || 0,
  });
  const [radiusThreshold, setRadiusThreshold] = useState(
    Number(patient?.defaultValueAlarmConfig?.location?.radiusThreshold) || 100
  );

  // Empuja una entrada dummy al historial si no existe ya
  const pushModalHistoryOnce = () => {
    if (!modalPushedRef.current) {
      try { window.history.pushState({ aowModal: true }, ''); } catch {}
      modalPushedRef.current = true;
    }
  };

  // Abrir modales usando pushState
  const openLastLocationModal = () => {
    pushModalHistoryOnce();
    setIsLastLocationMapExpanded(true);
    setIsGeofenceMapExpanded(false);
  };
  const openGeofenceModal = () => {
    pushModalHistoryOnce();
    setIsGeofenceMapExpanded(true);
    setIsLastLocationMapExpanded(false);
  };

  // Cerrar modales consumiendo la entrada dummy (si existe)
  const closeLastLocationModal = () => {
    setIsLastLocationMapExpanded(false);
    if (modalPushedRef.current) {
      modalPushedRef.current = false;
      try { window.history.back(); } catch {}
    }
  };
  const closeGeofenceModal = () => {
    setIsGeofenceMapExpanded(false);
    if (modalPushedRef.current) {
      modalPushedRef.current = false;
      try { window.history.back(); } catch {}
    }
  };

  // -------------------------------------------------------------------
  // Polling de última ubicación SOLO en el modal ampliado
  // -------------------------------------------------------------------
  const [liveWatchLoc, setLiveWatchLoc] = useState(null);
  const pollRef = useRef(null); // ✅ ref (no estado) para no provocar renders

  // IMEI calculado de forma estable (usa cualquiera disponible)
  const imei = useMemo(
    () =>
      patient?.SmartWatch?.imei ||
      patient?.smartwatch?.imei ||
      patient?.watch?.imei ||
      dataPatient?.watch?.imei ||
      null,
    [
      patient?.SmartWatch?.imei,
      patient?.smartwatch?.imei,
      patient?.watch?.imei,
      dataPatient?.watch?.imei,
    ]
  );

  useEffect(() => {
    // Solo cuando el modal de "Última ubicación" está abierto y hay IMEI
    if (!isLastLocationMapExpanded || !imei) {
      if (pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
      setLiveWatchLoc(null);
      return;
    }

    let disposed = false;

    const fetchOnce = async () => {
      try {
        const loc = await getWatchLastLocation(imei);
        if (disposed) return;
        if (
          Number.isFinite(Number(loc?.lat)) &&
          Number.isFinite(Number(loc?.lon))
        ) {
          setLiveWatchLoc({
            lat: Number(loc.lat),
            lon: Number(loc.lon),
            accuracy: Number(loc?.accuracy) || 0,
          });
        }
      } catch {
        // silencioso; reintentará en el próximo tick
      }
    };

    // Primera petición inmediata + interval de 20 s
    fetchOnce();
    pollRef.current = setInterval(fetchOnce, 20000);

    return () => {
      disposed = true;
      if (pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    };
  }, [isLastLocationMapExpanded, imei]);

  // -------------------------------------------------------------------
  // Memo: URL de foto paciente
  // -------------------------------------------------------------------
  const patientPhotoUrl = useMemo(
    () => getCropPhotoUrl(patient?.photoPatient),
    [patient?.photoPatient]
  );

  // -------------------------------------------------------------------
  // Memo: última ubicación a mostrar (prioriza la viva del polling)
  // -------------------------------------------------------------------
  const viewLastLocation = useMemo(() => {
    // Preferimos la que viene del polling del reloj (modal abierto),
    // si no, la que llega en dataPatient.lastLocation, y como fallback refLocation.
    const fromPolling = liveWatchLoc && Number.isFinite(liveWatchLoc.lat) && Number.isFinite(liveWatchLoc.lon)
      ? { lat: liveWatchLoc.lat, lon: liveWatchLoc.lon, accuracy: liveWatchLoc.accuracy ?? 0 }
      : null;

    const fromData = Number.isFinite(Number(dataPatient?.lastLocation?.lat)) &&
                     Number.isFinite(Number(dataPatient?.lastLocation?.lon))
      ? {
          lat: Number(dataPatient.lastLocation.lat),
          lon: Number(dataPatient.lastLocation.lon),
          accuracy: Number(dataPatient?.lastLocation?.accuracy) || 0,
        }
      : null;

    const fromRef = Number.isFinite(Number(patient?.refLocation?.lat)) &&
                    Number.isFinite(Number(patient?.refLocation?.lon))
      ? {
          lat: Number(patient.refLocation.lat),
          lon: Number(patient.refLocation.lon),
          accuracy: Number(patient?.refLocation?.accuracy) || 0,
        }
      : { lat: 0, lon: 0, accuracy: 0 };

    const best = fromPolling || fromData || fromRef;
    const hasReal = Boolean(fromPolling || fromData);

    return { ...best, hasReal };
  }, [liveWatchLoc, dataPatient?.lastLocation, patient?.refLocation]);

  // -------------------------------------------------------------------
  // Sincroniza geovalla al cambiar el paciente
  // -------------------------------------------------------------------
  useEffect(() => {
    setLocalGeofence({
      center: {
        lat: Number(patient?.refLocation?.lat) || 0,
        lng: Number(patient?.refLocation?.lon) || 0,
      },
      accuracy:
        Number(patient?.refLocation?.accuracy) ??
        Number(patient?.defaultValueAlarmConfig?.location?.radiusThreshold) ??
        100,
    });

    setEditedCenter({
      lat: Number(patient?.refLocation?.lat) || 0,
      lng: Number(patient?.refLocation?.lon) || 0,
    });

    setRadiusThreshold(
      Number(patient?.defaultValueAlarmConfig?.location?.radiusThreshold) || 100
    );
  }, [patient]);

  useEffect(() => {
    const onPop = () => {
      // Si hay algún modal abierto, ciérralo y NO navegues a otra pestaña/ruta
      if (isGeofenceMapExpanded || isLastLocationMapExpanded) {
        setIsGeofenceMapExpanded(false);
        setIsLastLocationMapExpanded(false);
        modalPushedRef.current = false;
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [isGeofenceMapExpanded, isLastLocationMapExpanded]);

  // Si el input está vacío o no es numérico, guarda '' (no NaN)
  const handleRadiusChange = (e) => {
    const v = e.target.valueAsNumber;
    setRadiusThreshold(Number.isFinite(v) ? v : '');
  };

  // -------------------------------------------------------------------
  // Estado y persistencia del switch "Avisos geovalla"
  //   - PRIORIDAD: alertsEnabledWatch (reloj)
  //   - fallback legacy: alertsEnabled o !disableFenceAlerts
  //   - persistimos SOLO alertsEnabledWatch para no pisar EB ni legacy
  // -------------------------------------------------------------------
  const readAlertsEnabled = (p) => {
    const loc = p?.defaultValueAlarmConfig?.location || {};
    if (typeof loc.alertsEnabledWatch === 'boolean') return loc.alertsEnabledWatch;
    if (typeof loc.alertsEnabled === 'boolean') return loc.alertsEnabled;
    if (typeof loc.disableFenceAlerts === 'boolean') return !loc.disableFenceAlerts;
    return true;
  };
  const [geofenceAlertsEnabled, setGeofenceAlertsEnabled] = useState(readAlertsEnabled(patient));
  useEffect(() => {
    setGeofenceAlertsEnabled(readAlertsEnabled(patient));
  }, [patient]);

  const onToggleFenceAlerts = async () => {
    const next = !geofenceAlertsEnabled;
    setGeofenceAlertsEnabled(next); // optimista
    try {
      const newDefaultAlarmConfig = {
        ...(patient.defaultValueAlarmConfig || {}),
        location: {
          ...(patient.defaultValueAlarmConfig?.location || {}),
          alertsEnabledWatch: next
        },
      };

      const payload = {
        defaultValueAlarmConfig: JSON.stringify(newDefaultAlarmConfig)
      };

      await updatePatient(payload, patient.patientId || patient.id);
      okToast(toast, '✅ OK', next ? t('GEOFENCE_ALERTS_ENABLED') : t('GEOFENCE_ALERTS_DISABLED'));
    } catch (e) {
      setGeofenceAlertsEnabled(!next); // revertir
      errorToast(toast, '❌ Error', e?.message || String(e));
    }
  };

  const handleSaveGeofence = async () => {
    // Valor seguro para enviar al backend (sin NaN)
    const safeRadius = Number.isFinite(Number(radiusThreshold))
      ? Number(radiusThreshold)
      : Number(localGeofence?.accuracy ?? 100);

    const newRefLocation = {
      lat: Number(editedCenter.lat),
      lon: Number(editedCenter.lng),
      accuracy: safeRadius,
    };

    const newDefaultAlarmConfig = {
      ...(patient.defaultValueAlarmConfig || {}),
      location: {
        ...(patient.defaultValueAlarmConfig?.location || {}),
        radiusThreshold: safeRadius // 👈 no tocamos alerts aquí para no pisar el toggle
      }
    };

    // Optimista en UI
    setLocalGeofence({
      center: { lat: Number(editedCenter.lat), lng: Number(editedCenter.lng) },
      accuracy: safeRadius
    });

    try {
      // 👉 Enviamos sólo lo necesario, y defaultValueAlarmConfig como STRING JSON
      const payload = {
        refLocation: newRefLocation,
        defaultValueAlarmConfig: JSON.stringify(newDefaultAlarmConfig)
      };

      const result = await updatePatient(payload, patient.patientId || patient.id);
      if (!result || typeof result !== 'object') {
        errorToast(toast, '❌ Error', 'El backend no devolvió datos válidos');
        return;
      }

      okToast(toast, '✅ Guardado', 'Geovalla actualizada');
      setIsGeofenceMapExpanded(false);

      // refresca datos del reloj sin arrancar contador
      await refreschData?.({ silent: true, startTimer: false });
      onGeofenceUpdated?.();
    } catch (error) {
      errorToast(toast, '❌ Error', error?.message || String(error));
    }
  };

  // Valor seguro para mostrar el radio de la geovalla
  const geofenceAccuracyToShow = Number.isFinite(Number(localGeofence?.accuracy))
    ? Number(localGeofence.accuracy)
    : Number(radiusThreshold ?? 0);

  /* ================================================================
   *  🔧 FIX SOLAPAMIENTO: medir footer + inset inferior del viewport
   * ================================================================ */
  const footerRef = useRef(null);
  const [footerH, setFooterH] = useState(0);
  useLayoutEffect(() => {
    const update = () => setFooterH(footerRef.current?.offsetHeight || 0);
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);
  const [bottomInset, setBottomInset] = useState(0); // px
  // padding inferior en móvil = safe-area (píldora/barras) + 8px de aire
  const footerPadBottom = useMemo(
    () => `calc(${Math.max(0, bottomInset)}px + 8px)`,
    [bottomInset]
  );

  // 👉 para enfocar el botón Guardar al abrir el modal de geovalla
  const geofenceSaveBtnRef = useRef(null);

  // Observa la altura real del footer
  useLayoutEffect(() => {
    if (!footerRef.current) return;
    const el = footerRef.current;
    const ro = new ResizeObserver((entries) => {
      const h = Math.ceil(entries?.[0]?.contentRect?.height ?? el.offsetHeight ?? 0);
      setFooterH(h);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Calcula el "inset" inferior visible (píldora de gestos / barra SO)
  useEffect(() => {
    const ua = navigator.userAgent.toLowerCase();
    const isAndroid = ua.includes('android');

    const compute = () => {
      const vv = window.visualViewport;
      if (vv) {
        const unsafe = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
        setBottomInset(unsafe);
      } else {
        setBottomInset((prev) => prev || (isAndroid ? 24 : 0)); // fallback Android
      }
    };

    compute();
    window.addEventListener('resize', compute);
    window.addEventListener('orientationchange', compute);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', compute);
      window.visualViewport.addEventListener('scroll', compute);
    }
    return () => {
      window.removeEventListener('resize', compute);
      window.removeEventListener('orientationchange', compute);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', compute);
        window.visualViewport.removeEventListener('scroll', compute);
      }
    };
  }, []);

  return (
    <>
      {/* ====== MAPAS A PANTALLA COMPLETA (EN EL CONTENEDOR) ====== */}
      <Stack spacing={2} mb={6}>
        {/* 1) Última ubicación + selector tipo mapa a todo ancho */}
        <Flex align="center" justify="space-between" w="100%" gap={3}>
          <Text
            as="h3"
            fontSize={{ base: 'xl', md: 'lg' }}
            fontWeight="normal"
            color="whiteAlpha.900"
            mb={0}
          >
            {t('Last location')}
          </Text>
          <Box flexShrink={0}>
            <select
              value={mapType}
              onChange={(e) => setMapType(e.target.value)}
              style={{
                padding: '6px 10px',
                borderRadius: '6px',
                border: '1px solid #ccc',
                background: 'white',
                fontSize: '14px',
              }}
            >
              <option value="roadmap">{t('Map')}</option>
              <option value="satellite">{t('Satellite')}</option>
              <option value="terrain">{t('Land')}</option>
              <option value="hybrid">{t('Hybrid')}</option>
            </select>
          </Box>
        </Flex>

        <Stack
          h={{ base: 320, md: 380, lg: 420 }}
          bg="white"
          borderRadius={10}
          overflow="hidden"
          position="relative"
        >
          {/* Overlay clicable: bloquea interacción del mapa y abre el modal */}
          <Box
            position="absolute"
            top="0" right="0" bottom="0" left="0"
            zIndex={15}
            cursor="pointer"
            onClick={openLastLocationModal}
            aria-label={t('Expand')}
            title={t('Expand')}
            borderRadius="inherit"
          />

          <Box ref={lastMiniMapRef} borderRadius="inherit" overflow="hidden" h="100%" w="100%">
            <LocationPatientProfile
              key={`last-${lastMiniMapKey}`}
              patient={patient}
              latitude={viewLastLocation.lat}
              longitude={viewLastLocation.lon}
              accuracy={viewLastLocation.accuracy}
              center={{ lat: viewLastLocation.lat, lng: viewLastLocation.lon }}
              mapType={mapType}
              photoPatientUrl={patientPhotoUrl}
              disablePhotoClick={true}
              origin={origin}
              showDebug={false}
              isZoomed={true}
              isMiniMap={true}
              showRouteFromDevice={true}
              allowAlternatives={false}
              showBottomUI={false}        // ocultamos banda inferior
              interactive={false}         // ← mini-mapa no interactivo
              autoModeByDistance={true}
              autoDrivingThresholdM={1000}
            />
          </Box>
        </Stack>

        {/* Geovalla */}
        <Flex align="center" justify="space-between" mt={6} mb={2} px={1}>
          <Text
            as="h3"
            fontSize={{ base: 'xl', md: 'lg' }}
            fontWeight="normal"
            color="whiteAlpha.900"
            m={0}
          >
            {t('Geofence')}
          </Text>

          {/* Alerts + Switch alineados a la derecha (como EB) */}
          <HStack spacing={3} align="center">
            <Text color="whiteAlpha.900" fontSize={{ base: 'sm', md: 'md' }} m={0}>
              {t('ALERTS')}
            </Text>
            <Switch
              size="md"
              isChecked={geofenceAlertsEnabled}
              onChange={onToggleFenceAlerts}   // persistente (optimista + toasts)
              colorScheme="green"
            />
          </HStack>
        </Flex>

        <Stack
          h={{ base: 320, md: 380, lg: 420 }}
          bg="white"
          borderRadius={10}
          overflow="hidden"
          position="relative"
        >
          {/* Overlay clicable: bloquea interacción y abre modal de geovalla */}
          <Box
            position="absolute"
            top="0" right="0" bottom="0" left="0"
            zIndex={15}
            cursor="pointer"
            onClick={() => {
              setEditedCenter({
                lat: Number(localGeofence?.center?.lat) || 0,
                lng: Number(localGeofence?.center?.lng) || 0,
              });
              setRadiusThreshold(Number(localGeofence?.accuracy ?? 100));
              openGeofenceModal();
            }}
            aria-label={t('Expand')}
            title={t('Expand')}
            borderRadius="inherit"
          />

          <Box borderRadius="inherit" overflow="hidden" h="100%" w="100%">
            <LocationPatientProfile
              key={`geo-${localGeofence.center.lat?.toFixed?.(6)}-${localGeofence.center.lng?.toFixed?.(6)}-${localGeofence.accuracy}`}
              latitude={localGeofence.center.lat}
              longitude={localGeofence.center.lng}
              accuracy={localGeofence.accuracy}
              center={localGeofence.center}
              mapType={mapType}
              photoPatientUrl={patientPhotoUrl}
              isGeofence={true}
              isZoomed={true}
              isMiniMap={true}
              showDebug={false}
              showRouteFromDevice={false}
              interactive={false}          // ← mini-mapa no interactivo
            />
          </Box>

          {/* Banda inferior con info (radio) */}
          <Flex
            position="absolute"
            bottom="12px"
            left="12px"
            right="12px"
            zIndex={10}
            alignItems="center"
            justifyContent="space-between"
          >
            <Box
              bg="rgba(0,0,0,0.7)"
              color="white"
              px={{ base: 2, md: 3 }}
              py={{ base: 1.5, md: 2 }}
              borderRadius={8}
            >
              <Text fontSize={{ base: 'xs', sm: 'sm', md: 'md' }} fontWeight="normal">
                {t('Geofence radius')} {formatMeters(geofenceAccuracyToShow)} {t('Meters')}
              </Text>
            </Box>
          </Flex>
        </Stack>
      </Stack>

      {/* Modal Geovalla (ampliada) */}
      <Modal
        isOpen={isGeofenceMapExpanded}
        onClose={closeGeofenceModal}
        size={isMobile ? 'full' : '6xl'}
        isCentered
        initialFocusRef={geofenceSaveBtnRef}   // 👈 foco inicial en Guardar
      >
        <ModalOverlay />
        <ModalContent
          p={0}
          borderRadius={isMobile ? 0 : 'lg'}
          overflow="hidden"
          minH={isMobile ? '100dvh' : '90vh'}
          bg="transparent"
          maxW="100vw"
          m={0}
        >
          <Box
            position="relative"
            w="100vw"
            // Alto del mapa = alto del modal – alto del footer
            h={isMobile ? `calc(100dvh - ${footerH}px)` : `calc(90vh - ${footerH}px)`}
            minH={isMobile ? `calc(100dvh - ${footerH}px)` : `calc(90vh - ${footerH}px)`}
          >
            {showDesktopClose && (
              <ModalCloseButton
                position="absolute"
                top="16px"
                right="16px"
                zIndex={20}
                bg="whiteAlpha.900"
                borderRadius="full"
                boxShadow="md"
                _hover={{ bg: 'white' }}
              />
            )}
            <ModalBody
              p={0}
              w="100vw"
              h="100%"
              display="flex"
              flexDir="column"
              alignItems="stretch"
              justifyContent="stretch"
            >
              {/* Reservamos hueco = altura footer + inset inferior real */}
              <Box flex="1" position="relative" pb={`${footerH + bottomInset}px`}>
                <LocationPatientProfile
                  mapType={mapType}
                  editable={false}
                  latitude={editedCenter.lat}
                  longitude={editedCenter.lng}
                  accuracy={radiusThreshold}
                  onCenterChange={setEditedCenter}
                  onRadiusChange={setRadiusThreshold}
                  center={editedCenter}
                  photoPatientUrl={patientPhotoUrl}
                  showDebug={false}
                  isGeofence={true}
                  isZoomed={true}
                  showRouteFromDevice={false}
                  hideMobileCloseButton
                />
              </Box>

              {/* Barra inferior elevada */}
              <Flex
                ref={footerRef}
                position="sticky"
                bottom="0"
                zIndex={1000}
                bg="white"
                p={{ base: 3, md: 4 }}
                pb={{ base: footerPadBottom, md: 4 }}   // 👈 móvil: safe-area + 8px | desktop: 16px
                justify="space-between"
                align="center"
                borderTop="1px solid #eee"
              >
                <HStack spacing={{ base: 2, md: 3 }} align="center">
                  <Text fontSize={{ base: 'xs', md: 'sm' }} fontWeight="normal">
                    {t('Radio (metros):')}
                  </Text>

                  <input
                    type="number"
                    value={radiusThreshold ?? ''}
                    onChange={handleRadiusChange}
                    style={{
                      padding: isMobile ? '4px 8px' : '6px 10px',
                      borderRadius: '6px',
                      border: '1px solid #ccc',
                      width: isMobile ? '72px' : '90px',
                      fontSize: isMobile ? '12px' : '14px',
                    }}
                    min={10}
                    max={1000}
                  />
                </HStack>
                <HStack spacing={{ base: 2, md: 3 }}>
                  <Button
                    variant="ghost"
                    colorScheme="gray"
                    size={{ base: 'sm', md: 'md' }}
                    fontWeight="normal"
                    onClick={() => {
                      setEditedCenter({
                        lat: Number(patient?.refLocation?.lat) || 0,
                        lng: Number(patient?.refLocation?.lon) || 0,
                      });
                      setRadiusThreshold(
                        Number(patient?.defaultValueAlarmConfig?.location?.radiusThreshold) || 100
                      );
                      setIsGeofenceMapExpanded(false);
                    }}
                  >
                    {t('Cancel')}
                  </Button>

                  <Button
                    ref={geofenceSaveBtnRef}
                    colorScheme="green"
                    size={{ base: 'sm', md: 'md' }}
                    fontWeight="normal"
                    onClick={handleSaveGeofence}
                  >
                    {t('Save')}
                  </Button>
                </HStack>
              </Flex>
            </ModalBody>
          </Box>
        </ModalContent>
      </Modal>

      {/* Modal Última ubicación (ampliada) */}
      <Modal
        isOpen={isLastLocationMapExpanded}
        onClose={closeLastLocationModal}
        size={isMobile ? 'full' : '6xl'}
        isCentered
      >
        <ModalOverlay />
        <ModalContent
          p={0}
          borderRadius={isMobile ? 0 : 'lg'}
          overflow="hidden"
          minH={isMobile ? '100dvh' : '90vh'}
          bg="transparent"
          maxW="100vw"
          m={0}
        >
          <Box position="relative" w="100vw" h={isMobile ? '100dvh' : '90vh'} minH={isMobile ? '100dvh' : '90vh'}>
            {showDesktopClose && (
              <ModalCloseButton
                position="absolute"
                top="16px"
                right="16px"
                zIndex={20}
                bg="whiteAlpha.900"
                borderRadius="full"
                boxShadow="md"
                _hover={{ bg: 'white' }}
              />
            )}
            <ModalBody
              p={0}
              w="100vw"
              h="100%"
              display="flex"
              alignItems="stretch"
              justifyContent="stretch"
            >
              <LocationPatientProfile
                patient={patient}
                latitude={viewLastLocation.lat}
                longitude={viewLastLocation.lon}
                accuracy={viewLastLocation.accuracy}
                center={{ lat: viewLastLocation.lat, lng: viewLastLocation.lon }}
                mapType={mapType}
                photoPatientUrl={patientPhotoUrl}
                disablePhotoClick={false}
                origin={origin}
                showDebug={false}
                isZoomed={true}
                isMiniMap={false}
                showRouteFromDevice={true}
                allowAlternatives={true}    // en modal sí alternativas
                showBottomUI={true}         // en modal sí barra inferior
                autoModeByDistance={true}
                autoDrivingThresholdM={1000}
                hideMobileCloseButton
              />
            </ModalBody>
          </Box>
        </ModalContent>
      </Modal>
    </>
  );
}
