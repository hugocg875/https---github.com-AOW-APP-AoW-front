import { useState, useEffect, useRef } from 'react';
import {
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalOverlay,
  Box,
  Tag,
  TagLabel,
  useBreakpointValue,
} from '@chakra-ui/react';
import { ProfilePatient } from './viewPatients/ProfilePatient';
import { useTranslation } from 'react-i18next';

/* ------------------------------------------------------------------ */
/*  Modal principal                                                   */
/* ------------------------------------------------------------------ */
export const ViewPatientModal = ({
  onClose,
  isOpen,
  patient,
  isReload,
  setIsReload,
  initialTab,
}) => {
  console.log("🚀 ~ ViewPatientModal ~ patient:", patient)
  const { t } = useTranslation();

  /* ---------------------------------------------------------------- */
  /*  Estados locales                                                 */
  /* ---------------------------------------------------------------- */
  // ¿Está en la pestaña Smart-watch o Geolocalización?
  const [isSmartwatchTab, setIsSmartwatchTab] = useState(false);
  const [isGeolocationTab, setIsGeolocationTab] = useState(false);
  // ¿Está en la pestaña Botón de Emergencia?
  const [isEmergencyButtonTab, setIsEmergencyButtonTab] = useState(false);
  // Datos de conexión del botón de emergencia
  const [dataPatientEmergencyButton, setDataPatientEmergencyButton] = useState(
    {},
  );
  const showDesktopClose = useBreakpointValue({ base: true, lg: true });

  /* ---------------------------------------------------------------- */
  /*  Forzar que el modal abra en la pestaña solicitada               */
  /*  (evita que en móvil quede en "Personales" por race conditions). */
  /* ---------------------------------------------------------------- */
  // 👉 Orden actualizado de pestañas (tal cual lo solicitaste)
  const TAB_KEYS = [
    'personal',
    'smartwatch',
    'geolocation',
    'emergencyButton', // aceptamos 'emergencybutton' como alias (abajo)
    'reminders',
    'medical',
    'historical',
    'reports',
    'schedule',
  ];

  // 🔧 Normaliza el nombre de pestaña recibido a su clave canónica.
  // MUY IMPORTANTE: la pestaña del botón de emergencia es "emergencyButton".
  const TAB_ALIASES = {
    personal: ['personal', 'personales', 'profile'],
    smartwatch: ['smartwatch', 'watch', 'reloj', 'clock'],
    geolocation: ['geolocation', 'geo', 'location', 'geolocalización', 'geolocalizacion'],
    emergencyButton: [
      'emergencybutton', 'emergency_button', 'emergency', 'emergencia',
      'botonemergencia', 'botón de emergencia', 'boton emergencia', 'panic', 'sos'
    ],
    reminders: ['reminders', 'recordatorios', 'remind'],
    medical: ['medical', 'health', 'médico', 'medico', 'datosmédicos', 'datosmedicos'],
    historical: ['historical', 'history', 'histórico', 'historico', 'historial', 'charts', 'vitals'],
    reports: ['reports', 'informes', 'reportes'],
    schedule: ['schedule', 'horario', 'horarios'],
  };

  const normalizeTab = (tab) => {
    const raw = String(tab ?? '').toLowerCase().replace(/[\s_-]+/g, '');
    if (!raw) return 'personal';
    for (const [canonical, aliases] of Object.entries(TAB_ALIASES)) {
      if (aliases.some(a => a.replace(/[\s_-]+/g, '') === raw)) {
        return canonical;
      }
    }
    // Compat: si viene exactamente una clave de TAB_KEYS, la aceptamos
    if (TAB_KEYS.includes(tab)) return tab;
    return 'personal';
  };

  // Normaliza el tab pedido; si no viene o no existe, usa 'personal'
  const resolvedInitialTab = normalizeTab(initialTab);

  // “Nonce” para obligar a remontar ProfilePatient cuando cambia pestaña inicial
  const [profileKeyNonce, setProfileKeyNonce] = useState(0);

  // Puerta de montaje: des-montamos y re-montamos el hijo justo al abrir/cambiar tab
  // para asegurar que `initialTab` se aplique como valor inicial.
  const [mountGate, setMountGate] = useState(false);
  const contentRef = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      setMountGate(false);
      return;
    }
    // 1) Cerramos puerta y variamos la key
    setMountGate(false);
    setProfileKeyNonce((n) => n + 1);
    // 2) Reabrimos en el siguiente frame para montar con el tab correcto
    const id = requestAnimationFrame(() => setMountGate(true));
    return () => cancelAnimationFrame(id);
  }, [isOpen, resolvedInitialTab]);

  // --- Fallback DOM (por si el hijo ignora initialTab al montarse) ---
  // Busca dentro del modal la pestaña por su texto (multi-idioma) y hace click.
  useEffect(() => {
    if (!isOpen || !mountGate || resolvedInitialTab === 'personal') return;
    const scope = contentRef.current;
    if (!scope) return;

    // Palabras clave por pestaña, en varios idiomas, para localizar por texto.
    const MATCHES = {
      historical: [
        'hist', 'histó', 'histò', // es / ca / accents
        'histor', 'history',
        'storico', 'storici', // it
        'historique', // fr
        'histórico', 'históricos',
        'истор', // ru (prefijo)
        'تاريخ', // ar
        'histórico', 'histórico', // pt (prefijo similar)
      ],
      smartwatch: ['reloj', 'watch'],
      emergencyButton: ['emerg', 'emergency', 'botón', 'boton', 'sos', 'panic'],
      geolocation: ['geolo', 'geo', 'location'],
      reminders: ['record', 'remind'],
      reports: ['informe', 'report'],
      schedule: ['horario', 'schedule'],
      medical: ['méd', 'medic', 'health'],
    };

    const wanted = (MATCHES[resolvedInitialTab] || [resolvedInitialTab]).map((s) =>
      s.toLowerCase(),
    );

    const tryActivate = () => {
      // Chakra Tabs usa [role="tab"] en los botones de pestaña.
      const tabs = Array.from(scope.querySelectorAll('[role="tab"],button,[data-tab]'));
      const found = tabs.find((el) => {
        const txt = (el.textContent || '').trim().toLowerCase();
        const data = (el.getAttribute('data-tab') || '').toLowerCase();
        const aria = (el.getAttribute('aria-controls') || '').toLowerCase();
        return wanted.some(
          (w) => txt.includes(w) || data.includes(w) || aria.includes(w),
        );
      });
      if (found) {
        found.click();
        return true;
      }
      return false;
    };

    // Intentos escalonados (por si las tabs tardan en pintarse)
    const t1 = setTimeout(tryActivate, 60);
    const t2 = setTimeout(() => tryActivate(), 180);
    const t3 = setTimeout(() => tryActivate(), 360);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [isOpen, mountGate, resolvedInitialTab]);

  /* ---------------------------------------------------------------- */
  /*  Helpers centralizados para el estado de conexión                */
  /* ---------------------------------------------------------------- */
  // Calcula color y texto según la pestaña activa y el estado real de conexión
  const getStatusProps = () => {
    if (isSmartwatchTab || isGeolocationTab)       // ← añadimos geolocalización
      return {
        color: patient?.connectionStatus ? 'green' : 'red',
        text: patient?.connectionStatus ? t('Active') : t('Inactive'),
      };
    if (isEmergencyButtonTab) {
      const ebOnline = (dataPatientEmergencyButton?.isOnline ?? dataPatientEmergencyButton?.connectionStatus) === true;
      return {
        color: ebOnline ? 'green' : 'red',
        text: ebOnline ? t('Active') : t('Inactive'),
      };
    }
    return { color: 'gray', text: '' };
  };

  const statusProps = getStatusProps();

  /* ---------------------------------------------------------------- */
  /*  Render                                                          */
  /* ---------------------------------------------------------------- */
  return (
    <Modal
      size={{ base: 'full', lg: '6xl' }}
      closeOnOverlayClick={false}
      onClose={onClose}
      isOpen={isOpen}
      isCentered
    >
      {/* Overlay más “oscuro” para que resalte la tarjeta */}
      <ModalOverlay bg="blackAlpha.700" />

      {/* Contenedor con imagen + efecto glass */}
      <ModalContent
        ref={contentRef}
        h="90%"
        /* Imagen + glass-blur */
        bgImage="url(/bg.jpg)"
        bgSize="cover"
        bgPos="center"
        /* El blur y el color base se consiguen con un pseudo-fondo */
        _before={{
          content: '""',
          position: 'absolute',
          inset: 0,
          bg: 'rgba(0,0,0,0)',
          backdropFilter: 'blur(12px)',
          zIndex: -1,
        }}
        /* Todo el contenido encima del pseudo-fondo */
        position="relative"
        overflow="hidden"
        borderRadius="lg"
        boxShadow="2xl"
      >
        {/* Barra superior con estado y botón cerrar */}
        <Box
          w="98%"
          h="50px"
          display="flex"
          alignItems="center"
          borderTopRadius="md"
          mx="auto"
          position="relative"
          px={2}
          gap={2}
        >
          {/* Smartwatch, Geolocalización o Botón de emergencia */}
          {(isSmartwatchTab || isGeolocationTab || isEmergencyButtonTab) && (
            <Tag
              size="md"
              variant="solid"
              borderRadius="full"
              bgColor={statusProps.color}
            >
              <TagLabel>
                {statusProps.text}
              </TagLabel>
            </Tag>
          )}

          {showDesktopClose && (
            <ModalCloseButton
              aria-label={t('Close')}
              position="absolute"
              top="10px"
              right="10px"
              zIndex={20}
              bg="white"
              borderRadius="full"
              _hover={{ bg: 'gray.200' }}
              _focus={{ boxShadow: 'outline' }}
            />
          )}
        </Box>

        {/* Contenido scrollable */}
        <ModalBody h="100%" overflowY="auto" p={0} position="relative" zIndex={1}>
          {mountGate && patient && (
            <ProfilePatient
              /* La key fuerza el remount cuando cambia la pestaña inicial
                 o cuando (re)abrimos el modal; así garantizamos que la pestaña
                 solicitada (p.ej. 'historical') sea la visible incluso en móvil. */
              key={`profile-${resolvedInitialTab}-${profileKeyNonce}`}
              patient={patient}
              isReload={isReload}
              setIsReload={setIsReload}
              initialTab={resolvedInitialTab}
              setIsSmartwatchTab={setIsSmartwatchTab}
              setIsGeolocationTab={setIsGeolocationTab} 
              setIsEmergencyButtonTab={setIsEmergencyButtonTab}
              setDataPatientEmergencyButton={setDataPatientEmergencyButton}
            />
          )}
        </ModalBody>
      </ModalContent>
    </Modal>
  );
};
