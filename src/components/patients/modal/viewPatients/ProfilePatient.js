import {
  Stack,
  Tabs,
  TabList,
  Tab,
  TabPanel,
  TabPanels,
  useToast,
  useMediaQuery,
  Box,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  Button,
  useBreakpointValue,
} from '@chakra-ui/react';
import { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import {
  getDataSmartWatchPatient,
  getDataEmergencyButtonRefreshPatient,
  getDataSmartWatchRefreshPatient,
  getDataEmergencyButtonPatient,
  getPatient,
} from '../../../../services/PatientServices';
import { errorToast } from '../../../../utils/toast';
import { DataPersonalPatientProfile } from './subcomponents/DataPersonalPatientProfile';
import { DataMedicalPatientProfile } from './subcomponents/DataMedicalPatientProfile';
import { DataSmartwatchPatientProfile } from './subcomponents/DataSmartwatchPatientProfile';
import { DataCameraPatientProfile } from './subcomponents/DataCameraPatientProfile';
import { DataHistoricalPatientProfile } from './subcomponents/DataHistoricalPatientProfile';
import { DataMedicineReminderPatientProfile } from './subcomponents/DataMedicineReminderPatientProfile';
import { DataReportsPatientProfile } from './subcomponents/DataReportsPatientProfile';
import { DataEmergencyButtonPatientProfile } from './subcomponents/DataEmergencyButtonPatientProfile';
import { DataSchedulePatientProfile } from './subcomponents/DataSchedulePatientProfile';
import DataGeolocationPatientProfile from './subcomponents/DataGeolocationPatientProfile';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';

// --- Píldora de tab para móvil (look como el selector superior) ---
const MobileSegmentPill = ({ active, onClick, children }) => (
  <Button
    onClick={onClick}
    size="sm"
    borderRadius="full"
    px={4}
    py={2}
    fontWeight="medium"
    lineHeight="1"
    whiteSpace="nowrap"
    bg={active ? undefined : 'white'}
    bgGradient={active ? 'linear(to-b, #31a296, #289285)' : undefined}
    color={active ? 'white' : '#1F2937'}
    borderWidth="1px"
    borderColor={active ? 'transparent' : '#dbe5ee'}
    boxShadow={active ? 'md' : 'sm'}
    _hover={{ bg: active ? undefined : 'white' }}
    _active={{ bg: active ? undefined : 'white' }}
    _focus={{ boxShadow: 'outline' }}
    transition="all .15s ease"
  >
    {children}
  </Button>
);

export const ProfilePatient = ({
  patient,
  isReload,
  initialTab,
  setIsSmartwatchTab,
  setIsEmergencyButtonTab,
  setIsGeolocationTab,                 // ← informar al modal padre
  // Para subir datos del botón de emergencia al padre (aceptamos ambos nombres)
  onSetDataPatientEmergencyButton,
  setDataPatientEmergencyButton,
}) => {
  const toast = useToast();
  const [refreshDataPatient, setRefreshDataPatient] = useState(false);
  const [dataPatient, setDataPatient] = useState({});
  const [refreshDataPatientEmergencyButton, setRefreshDataPatientEmergencyButton] = useState(false);
  const [dataPatientEmergencyButton, setLocalDataPatientEmergencyButton] = useState({});
  const [refreshCounter, setRefreshCounter] = useState(3);
  const [refreshHistorical, setRefreshHistorical] = useState(false);
  const [patientData, setPatientData] = useState(patient);
  const [selectProfileMenu, setSelectProfileMenu] = useState('personal');
  const [historicalScrollTo, setHistoricalScrollTo] = useState(null);
  const [isSmallScreen] = useMediaQuery('(max-width: 1110px)');
  const [isReloadReports, setIsReloadReports] = useState(false);
  const [compactTabs, setCompactTabs] = useState(false);
  const tabListRef = useRef(null);
  const compactRef = useRef(false);
  useEffect(() => { compactRef.current = compactTabs; }, [compactTabs]);

  // notificador unificado al padre para EB
  const notifyEmergencyUp = useCallback(
    (data) => {
      onSetDataPatientEmergencyButton?.(data);
      setDataPatientEmergencyButton?.(data);
    },
    [onSetDataPatientEmergencyButton, setDataPatientEmergencyButton]
  );

  const refreshPatientInfo = useCallback(async () => {
    if (!patient?.patientId) return;
    try {
      const fresh = await getPatient(patient.patientId);
      setPatientData(fresh);
    } catch (e) {
      console.error('[refreshPatientInfo]', e);
    }
  }, [patient?.patientId]);

  const { t } = useTranslation();

  // ===== ORDEN NUEVO =====
  // Geolocalización/Histórico dependen de watchId. Cámara la mantenemos tras smartwatch.
  const tabMap = [
    'personal',
    patient?.watchId ? 'smartwatch' : null,
    patient?.cameraId ? 'camera' : null,
    patient?.watchId ? 'geolocation' : null,
    patient?.emergencyButtonId ? 'emergencybutton' : null,
    patient?.watchId ? 'historical' : null,        // ← Gráficas
    patient?.reminders ? 'medicine' : null,
    'medical',
    'reports',
    'schedule',
  ].filter(Boolean);

  const [tabIndex, setTabIndex] = useState(initialTab ? Math.max(tabMap.indexOf(initialTab), 0) : 0);

  const { user } = useSelector((state) => state.auth);
  const isCaregiver = user?.role === 'cuidadora';
  const caregiverPermissions = {
    personal: true,
    geolocation: true,
    medical: true,
    contact: true,
    smartwatch: true,
    reminders: true,
    historical: true,
    reports: true,
    schedule: true,
    files: true,
    emergencybutton: false,
    camera: false,
  };

  // menú / tabs (móvil) — ORDEN NUEVO
  const menuOptions = [
    { value: 'personal', label: t('Personal') },
    ...(patient?.watchId ? [{ value: 'smartwatch', label: t('Smartwatch') }] : []),
    ...(patient?.cameraId ? [{ value: 'camera', label: t('Camera') }] : []),
    ...(patient?.watchId ? [{ value: 'geolocation', label: t('Geolocation') }] : []),
    ...(patient?.emergencyButtonId ? [{ value: 'emergencybutton', label: t('Emergency Button') }] : []),
    ...(patient?.watchId ? [{ value: 'historical', label: t('Charts', { defaultValue: 'Charts' }) }] : []), // ← renombrado y recolocado
    { value: 'medicine', label: t('Reminders') },
    { value: 'medical', label: t('Health') },
    { value: 'reports', label: isCaregiver ? t('Nursing Record') : t('Reports') },
    { value: 'schedule', label: t('Schedules') },
  ];

  const tabModern = {
    borderRadius: 'md',
    fontWeight: 'normal',
    fontSize: compactTabs ? 'sm' : 'lg',
    px: compactTabs ? 3 : 6,
    py: compactTabs ? 2 : 3,
    whiteSpace: 'nowrap',       // evita salto a dos líneas
    _selected: {
      color: 'white',
      bg: '#289285',
      boxShadow: 'md',
      transform: 'translateY(-2px)',
    },
    _focus: { boxShadow: 'outline' },
    transition: 'all 0.2s',
  };

  const selectedMenuOption = menuOptions.find((opt) => opt.value === selectProfileMenu) || menuOptions[0];

  const handleMenuSelect = (value) => {
    setSelectProfileMenu(value);
    setIsSmartwatchTab?.(value === 'smartwatch');
    setIsEmergencyButtonTab?.(value === 'emergencybutton');
    setIsGeolocationTab?.(value === 'geolocation'); // informar arriba
    if (value === 'historical') setRefreshHistorical(true);
    requestAnimationFrame(() => centerActiveChip(value));
  };

  // --- Desde las tarjetas del "Reloj": abrir Gráficas y pedir una sección ---
  // section puede ser: 'bloodPressure' | 'heartRate' | 'oxygen' | 'temperature' | 'steps'
  const openHistorical = useCallback((section) => {
    setHistoricalScrollTo(section || null);
    setSelectProfileMenu('historical');
    setRefreshHistorical(true);
    // Evento estándar que escucha la vista "Gráficas"
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('historical-focus', { detail: { metric: section } }));
      // legado (si en algún sitio viejo siguen escuchando este nombre)
      window.dispatchEvent(new CustomEvent('aow-open-historical', { detail: { section } }));
    }, 50);
    requestAnimationFrame(() => centerActiveChip('historical'));
  }, []);

  // --- Auto-centrado de la pestaña activa (solo móvil) ---
  const scrollBoxRef = useRef(null);
  const tabBtnRefs = useRef({}); // { value: HTMLElement }
  const setBtnRef = (value) => (el) => {
    if (el) tabBtnRefs.current[value] = el;
  };
  const centerActiveChip = (value) => {
    const scroller = scrollBoxRef.current;
    const el = tabBtnRefs.current[value];
    if (!scroller || !el) return;
    const sRect = scroller.getBoundingClientRect();
    const eRect = el.getBoundingClientRect();
    // cuánto hay que desplazar para que el centro del botón coincida con el centro del scroller
    const delta = (eRect.left - sRect.left) - (sRect.width / 2 - eRect.width / 2);
    const target = scroller.scrollLeft + delta;
    scroller.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
  };
  // Al montar/cambiar de pestaña por otras vías, re-centrar
  useEffect(() => {
    centerActiveChip(selectProfileMenu);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectProfileMenu, menuOptions.length]);

  /* ============================================================
   *  SWIPE HORIZONTAL (solo móvil): contenedor + sincronización
   * ============================================================ */

  // 🔧🔧🔧 1) PARÁMETROS DE SENSIBILIDAD DEL SWIPE (TUNING KNOBS) 🔧🔧🔧
  //    Ajusta solo estas constantes para cambiar el “feeling” del arrastre.
  const SWIPE_MIN_PX = 56;            // distancia mínima (px) para cambiar de panel
  const SWIPE_MAX_STEP = 1;           // máximo de paneles que se avanza/retrocede por gesto
  const SWIPE_MIN_VELOCITY = 0.45;    // velocidad mínima (px/ms) para considerar “flick” rápido
  const SWIPE_SETTLE_MS = 350;        // ventana de tiempo para ignorar onScroll tras scroll programático

  // Índices por valor para mapear pestaña <-> panel
  const valueOrder = useMemo(() => menuOptions.map(o => o.value), [menuOptions]);
  const getIndexByValue = useCallback((v) => Math.max(0, valueOrder.indexOf(v)), [valueOrder]);

  const swipeRef = useRef(null);              // contenedor horizontal
  const panelRefs = useRef({});               // refs por panel
  const setPanelRef = (value) => (el) => { if (el) panelRefs.current[value] = el; };
  const isProgrammaticScroll = useRef(false); // evita bucles
  const scrollRaf = useRef(null);             // throttle por rAF

  // 🔧🔧🔧 2) ESTADO DE GESTO (para controlar sensibilidad) 🔧🔧🔧
  const isDraggingRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartTRef = useRef(0);
  const dragStartScrollRef = useRef(0);

  // Hace scroll a un panel concreto
  const scrollToPanel = useCallback((value, behavior = 'smooth') => {
    const scroller = swipeRef.current;
    if (!scroller) return;
    const idx = getIndexByValue(value);
    const targetLeft = idx * scroller.clientWidth; // 100% por panel
    isProgrammaticScroll.current = true;
    scroller.scrollTo({ left: targetLeft, behavior });
    // ventana para ignorar onScroll mientras anima
    setTimeout(() => { isProgrammaticScroll.current = false; }, behavior === 'smooth' ? SWIPE_SETTLE_MS : 0);
  }, [getIndexByValue]);

  // Cuando cambia la pestaña (por taps o initialTab), desplaza al panel
  useEffect(() => {
    if (!isSmallScreen) return;
    scrollToPanel(selectProfileMenu, 'smooth');
  }, [selectProfileMenu, isSmallScreen, scrollToPanel]);

  // Re-encajar al redimensionar (rotación móvil, etc.)
  useEffect(() => {
    const onResize = () => scrollToPanel(selectProfileMenu, 'instant');
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [selectProfileMenu, scrollToPanel]);

  // Detecta el panel centrado y sincroniza la pestaña activa
  const onSwipeScroll = useCallback(() => {
    if (isProgrammaticScroll.current || isDraggingRef.current) return; // ← ignora mientras arrastras o se anima
    const scroller = swipeRef.current;
    if (!scroller) return;
    if (scrollRaf.current != null) return;
    scrollRaf.current = requestAnimationFrame(() => {
      scrollRaf.current = null;
      const width = scroller.clientWidth || 1;
      const idx = Math.round(scroller.scrollLeft / width);
      const value = valueOrder[idx] ?? valueOrder[0];
      if (value && value !== selectProfileMenu) {
        setSelectProfileMenu(value);
        if (value === 'historical') setRefreshHistorical(true);
      }
    });
  }, [selectProfileMenu, valueOrder]);

  useEffect(() => () => { if (scrollRaf.current) cancelAnimationFrame(scrollRaf.current); }, []);

  // 🔧🔧🔧 3) HANDLERS DE GESTO (TOUCH) QUE APLICAN LAS REGLAS DE SENSIBILIDAD 🔧🔧🔧
  const onTouchStart = useCallback((e) => {
    if (!isSmallScreen) return;
    const t = e.touches?.[0];
    if (!t) return;
    isDraggingRef.current = true;
    dragStartXRef.current = t.clientX;
    dragStartTRef.current = performance.now();
    dragStartScrollRef.current = swipeRef.current?.scrollLeft || 0;
  }, [isSmallScreen]);

  const onTouchEnd = useCallback((e) => {
    if (!isSmallScreen) return;
    const scroller = swipeRef.current;
    if (!scroller) return;

    const endT = performance.now();
    const endX = (e.changedTouches && e.changedTouches[0]?.clientX) ?? dragStartXRef.current;
    const dx = endX - dragStartXRef.current;                 // + derecha, - izquierda
    const dt = Math.max(1, endT - dragStartTRef.current);
    const velocity = Math.abs(dx) / dt;                      // px/ms

    const width = scroller.clientWidth || 1;
    const currentIndex = Math.round(scroller.scrollLeft / width);

    let targetIndex = currentIndex;

    // Regla principal: solo movemos ±1 panel por gesto, según distancia o velocidad
    if (Math.abs(dx) >= SWIPE_MIN_PX || velocity >= SWIPE_MIN_VELOCITY) {
      const direction = dx < 0 ? 1 : -1;                     // arrastre hacia la izquierda ⇒ siguiente
      targetIndex = currentIndex + Math.max(-SWIPE_MAX_STEP, Math.min(SWIPE_MAX_STEP, direction));
      targetIndex = Math.max(0, Math.min(valueOrder.length - 1, targetIndex));
    }

    const targetValue = valueOrder[targetIndex] ?? valueOrder[0];
    isDraggingRef.current = false;
    scrollToPanel(targetValue, 'smooth');                    // hacemos snap al panel elegido
  }, [isSmallScreen, scrollToPanel, valueOrder]);

  // 🧭 Aplicar pestaña inicial también en MÓVIL
  useEffect(() => {
    if (!initialTab || !isSmallScreen) return;
    const allowed = new Set(menuOptions.map(o => o.value));
    if (allowed.has(initialTab) && initialTab !== selectProfileMenu) {
      setSelectProfileMenu(initialTab);
      if (initialTab === 'historical') setRefreshHistorical(true);
      requestAnimationFrame(() => centerActiveChip(initialTab));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTab, isSmallScreen, menuOptions.length]);

  // Refresco smartwatch
  const refreschData = async ({ silent = false, startTimer = true } = {}) => {
    if (!patient?.imei) return;
    try {
      await getDataSmartWatchRefreshPatient(patient.imei, undefined, { silent });
      if (startTimer) setRefreshDataPatient(true);
      getDataPatient();
    } catch (error) {
      if (!silent) errorToast(toast, t('Error refreshing data'), error);
    }
  };

  // Refresco botón emergencia
  const refreschDataEmergencyButton = async () => {
    if (patient?.imeiEmergencyButton) {
      try {
        await getDataEmergencyButtonRefreshPatient(patient?.imeiEmergencyButton);
        setRefreshDataPatientEmergencyButton(true);
        getDataPatientEmergencyButton();
      } catch (error) {
        if (error === ' location data frame not send.') {
          errorToast(toast, t('Disconnected emergency button'));
        } else {
          errorToast(toast, t('Error refreshing data'), error);
        }
      }
    }
  };

  const refrescarDatos = async () => {
    const updated = await getPatient(patient.patientId);
    setPatientData(updated);
  };

  // Fetch smartwatch (memoizado)
  const getDataPatient = useCallback(async () => {
    if (patient?.imei) {
      try {
        const data = await getDataSmartWatchPatient(patient?.imei);
        setDataPatient(data);
      } catch {
        setDataPatient({});
      }
    }
  }, [patient?.imei]);

  // Fetch botón emergencia (memoizado) + notificar al padre
  const getDataPatientEmergencyButton = useCallback(async () => {
    if (!patient?.imeiEmergencyButton) return;
    try {
      const data = await getDataEmergencyButtonPatient(patient?.imeiEmergencyButton);
      setLocalDataPatientEmergencyButton(data);
      notifyEmergencyUp(data);
    } catch {
      setLocalDataPatientEmergencyButton({});
      notifyEmergencyUp({});
    }
  }, [patient?.imeiEmergencyButton, notifyEmergencyUp]);

  // Carga inicial / cambios de imei
  useEffect(() => {
    getDataPatient();
    if (patient?.imeiEmergencyButton) getDataPatientEmergencyButton();
  }, [getDataPatient, getDataPatientEmergencyButton, patient?.imeiEmergencyButton]);

  // Activa el modo compacto de Tabs cuando hace falta por desbordamiento
  useEffect(() => {
    const el = tabListRef.current;
    if (!el) return;

    let raf = null;
    const HYST = 12; // px de margen para evitar flip-flop

    const check = () => {
      raf = null;

      const client = el.clientWidth || 0;
      const scroll = el.scrollWidth || 0;

      // Si ya estamos en compacto, pedimos que quepa "un poco más" (restamos HYST)
      // Si estamos en normal, toleramos un pelín de overflow (sumamos HYST)
      const fitsNow = compactRef.current
        ? scroll <= client - HYST
        : scroll <= client + HYST;

      const wantCompact = !fitsNow;
      if (wantCompact !== compactRef.current) {
        setCompactTabs(wantCompact);
      }
    };

    const schedule = () => {
      if (raf != null) return;
      raf = requestAnimationFrame(check);
    };

    const ro = new ResizeObserver(schedule);
    ro.observe(el);

    window.addEventListener('resize', schedule);

    // primer cálculo
    schedule();

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', schedule);
      if (raf != null) cancelAnimationFrame(raf);
    };
  }, [tabMap.length]);

  // Ajuste de tab inicial cuando cambian capacidades
  useEffect(() => {
    if (initialTab) {
      const idx = tabMap.indexOf(initialTab);
      if (idx >= 0) setTabIndex(idx);
    }
    // eslint-disable-next-line
  }, [initialTab, patient?.watchId, patient?.cameraId, patient?.emergencyButtonId, patient?.reminders]);

  // Temporizador de refresco visual
  useEffect(() => {
    let interval;
    if (refreshDataPatient || refreshDataPatientEmergencyButton) {
      interval = setInterval(() => {
        setRefreshCounter((prev) => {
          const next = prev - 1;
          if (next <= 0) {
            getDataPatient();
            setRefreshDataPatient(false);
            getDataPatientEmergencyButton();
            setRefreshDataPatientEmergencyButton(false);
            return 90;
          }
          return next;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshDataPatient, refreshDataPatientEmergencyButton]);

  useEffect(() => {
    getDataPatient();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Si cambian los datos EB, vuelve a notificar
  useEffect(() => {
    notifyEmergencyUp(dataPatientEmergencyButton);
  }, [dataPatientEmergencyButton, notifyEmergencyUp]);

  // Reconcilia paciente si otro modal emite el evento
  useEffect(() => {
    const handler = (e) => {
      if (e.detail?.patientId === patient.patientId) {
        refreshPatientInfo();
      }
    };
    window.addEventListener('patient-updated', handler);
    return () => window.removeEventListener('patient-updated', handler);
  }, [patient.patientId, refreshPatientInfo]);

  const tabListDirection = useBreakpointValue({ base: 'column', md: 'row' });

  // 🔧 Estilos base de cada panel del carrusel (móvil) para evitar recortes
  const panelBaseProps = {
    flex: '0 0 100%',
    minW: '100%',
    maxW: '100%',
    scrollSnapAlign: 'start',
    px: 0,
    sx: { minWidth: 0 }, // permite que los hijos flex “encojan” y no desborden
  };

  return (
    <Box px={2}>
      <Stack gap={5} mb={{ base: 0, lg: 5 }} direction="column" w="100%" h={{ base: 'full', lg: '80vh' }} pt={0} mt={0}>
        {/* Mobile menu + barra horizontal desplazable */}
        {isSmallScreen ? (
          <>
            {/* Barra de pestañas desplazable (slide con el dedo) */}
            <Box
              w="100%"
              overflowX="auto"
              whiteSpace="nowrap"
              px={2}
              py={2}
              mb={2}
              ref={scrollBoxRef}
              sx={{
                scrollbarWidth: 'none',
                '&::-webkit-scrollbar': { display: 'none' },
                scrollSnapType: 'x proximity'
              }}
            >
              <Stack direction="row" spacing={2} align="center" w="max-content">
                {menuOptions.map((opt) => {
                  const active = opt.value === selectProfileMenu;
                  return (
                    <Button
                      key={opt.value}
                      ref={setBtnRef(opt.value)}
                      size="sm"
                      borderRadius="full"
                      px={4}
                      py={2}
                      whiteSpace="nowrap"
                      sx={{ scrollSnapAlign: 'center' }}
                      onClick={() => handleMenuSelect(opt.value)}
                      bg={active ? '#2C3646' : '#E6EEF5'}
                      color={active ? 'white' : '#1F2937'}
                      _hover={{ bg: active ? '#2C3646' : '#dae7f0' }}
                      _active={{ bg: active ? '#2C3646' : '#d3e1ec' }}
                    >
                      {opt.label}
                    </Button>
                  );
                })}
              </Stack>
            </Box>

            {/* Render móvil: TODAS las vistas en carrusel horizontal con scroll-snap */}
            <Box
              ref={swipeRef}
              w="100%"
              maxW="100%"                // 🔧 evita que el contenedor crezca más que el viewport del modal
              overflowX="auto"
              overflowY="hidden"
              display="flex"
              flexDir="row"
              scrollSnapType="x mandatory"
              onScroll={onSwipeScroll}
              onTouchStart={onTouchStart}   // ← ← HANDLERS DE SWIPE (marcados para ajuste)
              onTouchEnd={onTouchEnd}       // ← ← HANDLERS DE SWIPE (marcados para ajuste)
              sx={{
                scrollbarWidth: 'none',
                '&::-webkit-scrollbar': { display: 'none' },
                WebkitOverflowScrolling: 'touch',
                overscrollBehaviorX: 'contain',
              }}
            >
              {/* Panel: Personal */}
              <Box ref={setPanelRef('personal')} {...panelBaseProps}>
                <DataPersonalPatientProfile patient={patient} isReload={isReload} />
              </Box>

              {/* Panel: Smartwatch (si aplica) */}
              {patient?.watchId && (
                <Box ref={setPanelRef('smartwatch')} {...panelBaseProps}>
                  <DataSmartwatchPatientProfile
                    refreschData={refreschData}
                    refreshDataPatient={refreshDataPatient}
                    refreshCounter={refreshCounter}
                    dataPatient={dataPatient}
                    patient={patient}
                    onGeofenceUpdated={refreshPatientInfo}
                    onOpenCharts={openHistorical}
                  />
                </Box>
              )}

              {/* Panel: Cámara (si aplica) */}
              {patient?.cameraId && (
                <Box ref={setPanelRef('camera')} {...panelBaseProps}>
                  <DataCameraPatientProfile cameraId={patient?.cameraId} />
                </Box>
              )}

              {/* Panel: Geolocalización (si aplica) */}
              {patient?.watchId && (
                <Box ref={setPanelRef('geolocation')} {...panelBaseProps}>
                  <DataGeolocationPatientProfile
                    patient={patient}
                    dataPatient={dataPatient}
                    refreschData={refreschData}
                    onGeofenceUpdated={refreshPatientInfo}
                  />
                </Box>
              )}

              {/* Panel: Botón de emergencia (si aplica) */}
              {patient?.emergencyButtonId && (
                <Box ref={setPanelRef('emergencybutton')} {...panelBaseProps}>
                  <DataEmergencyButtonPatientProfile
                    refreschDataEmergencyButton={refreschDataEmergencyButton}
                    refreshDataPatientEmergencyButton={refreshDataPatientEmergencyButton}
                    refreshCounter={refreshCounter}
                    dataPatientEmergencyButton={dataPatientEmergencyButton}
                    patient={patient}
                  />
                </Box>
              )}

              {/* Panel: Gráficas (si aplica) */}
              {patient?.watchId && (
                <Box ref={setPanelRef('historical')} {...panelBaseProps}>
                  <DataHistoricalPatientProfile
                    patient={patient}
                    refresh={refreshHistorical}
                    onRefreshed={() => setRefreshHistorical(false)}
                    scrollTo={historicalScrollTo}
                    onScrollConsumed={() => setHistoricalScrollTo(null)}
                  />
                </Box>
              )}

              {/* Panel: Recordatorios */}
              <Box ref={setPanelRef('medicine')} {...panelBaseProps}>
                <DataMedicineReminderPatientProfile inputUser={patient} setInputUser={setPatientData} />
              </Box>

              {/* Panel: Salud */}
              <Box ref={setPanelRef('medical')} {...panelBaseProps}>
                <DataMedicalPatientProfile patient={patient} />
              </Box>

              {/* Panel: Informes */}
              <Box ref={setPanelRef('reports')} {...panelBaseProps}>
                <DataReportsPatientProfile
                  patient={patient}
                  reminders={patient?.reminders}
                  isReload={isReloadReports}
                  setIsReload={setIsReloadReports}
                />
              </Box>

              {/* Panel: Agenda */}
              <Box ref={setPanelRef('schedule')} {...panelBaseProps}>
                <DataSchedulePatientProfile patient={patient} reminders={patient?.reminders} />
              </Box>
            </Box>
          </>
        ) : (
          <Tabs
            variant="unstyled"
            isFitted
            index={tabIndex}
            onChange={(i) => {
              setTabIndex(i);
              setIsSmartwatchTab?.(tabMap[i] === 'smartwatch');
              setIsEmergencyButtonTab?.(tabMap[i] === 'emergencybutton');
              setIsGeolocationTab?.(tabMap[i] === 'geolocation'); // ← informar al padre
              if (tabMap[i] === 'historical') setRefreshHistorical(true);
            }}
            mt={2}
            mb={6}
          >
            {/* Header: TabList + acciones a la derecha */}
            <Box bg="#F4F8FB" borderRadius="xl" p={2} boxShadow="md">
              <Stack direction="row" align="center" gap={2}>
                <Box flex="1" minW={0}>
                  <TabList
                    ref={tabListRef}
                    display="flex"
                    gap={2}
                    flexDirection={tabListDirection}
                    sx={{ scrollbarWidth: 'none' }}
                  >
                    {/* ORDEN NUEVO */}
                    <Tab {...tabModern}>{t('Personal')}</Tab>
                    {patient?.watchId && <Tab {...tabModern}>{t('Smartwatch')}</Tab>}
                    {patient?.cameraId && <Tab {...tabModern}>{t('Camera')}</Tab>}
                    {patient?.watchId && <Tab {...tabModern}>{t('Geolocation')}</Tab>}
                    {patient?.emergencyButtonId && <Tab {...tabModern}>{t('Emergency Button')}</Tab>}
                    {patient?.watchId && <Tab {...tabModern}>{t('Charts', { defaultValue: 'Charts' })}</Tab>}
                    {patient?.reminders && <Tab {...tabModern}>{t('Reminders')}</Tab>}
                    <Tab {...tabModern}>{t('Health')}</Tab>
                    <Tab {...tabModern}>{isCaregiver ? t('Nursing Record') : t('Reports')}</Tab>
                    <Tab {...tabModern}>{t('Schedule')}</Tab>
                  </TabList>
                </Box>

                {/* Acciones fijas a la derecha (si las tienes, colócalas aquí) */}
                <Stack direction="row" spacing={2} flexShrink={0}>
                  {/* Ejemplo: <Button size="sm">Acción</Button> */}
                </Stack>
              </Stack>
            </Box>

            <TabPanels>
              {/* ORDEN NUEVO */}
              <TabPanel>
                <DataPersonalPatientProfile patient={patient} isReload={isReload} />
              </TabPanel>

              {patient?.watchId && (
                <TabPanel>
                  <DataSmartwatchPatientProfile
                    refreschData={refreschData}
                    refreshDataPatient={refreshDataPatient}
                    refreshCounter={refreshCounter}
                    dataPatient={dataPatient}
                    patient={patient}
                    onGeofenceUpdated={refreshPatientInfo}
                    onOpenCharts={openHistorical}
                  />
                </TabPanel>
              )}

              {patient?.cameraId && (
                <TabPanel>
                  <DataCameraPatientProfile cameraId={patient?.cameraId} />
                </TabPanel>
              )}

              {patient?.watchId && (
                <TabPanel>
                  <DataGeolocationPatientProfile
                    patient={patient}
                    dataPatient={dataPatient}
                    refreschData={refreschData}
                    onGeofenceUpdated={refreshPatientInfo}
                  />
                </TabPanel>
              )}

              {patient?.emergencyButtonId && (
                <TabPanel>
                  <DataEmergencyButtonPatientProfile
                    refreschDataEmergencyButton={refreschDataEmergencyButton}
                    refreshDataPatientEmergencyButton={refreshDataPatientEmergencyButton}
                    refreshCounter={refreshCounter}
                    dataPatientEmergencyButton={dataPatientEmergencyButton}
                    patient={patient}
                  />
                </TabPanel>
              )}

              {patient?.watchId && (
                <TabPanel>
                  <DataHistoricalPatientProfile
                    patient={patient}
                    refresh={refreshHistorical}
                    onRefreshed={() => setRefreshHistorical(false)}
                    scrollTo={historicalScrollTo}
                    onScrollConsumed={() => setHistoricalScrollTo(null)}
                  />
                </TabPanel>
              )}

              {patient?.reminders && (
                <TabPanel>
                  <DataMedicineReminderPatientProfile inputUser={patient} setInputUser={setPatientData} />
                </TabPanel>
              )}

              <TabPanel>
                <DataMedicalPatientProfile patient={patientData} isVisible={true} onSaved={refrescarDatos} />
              </TabPanel>

              <TabPanel>
                <DataReportsPatientProfile
                  patient={patient}
                  reminders={patient?.reminders}
                  isReload={isReloadReports}
                  setIsReload={setIsReloadReports}
                />
              </TabPanel>

              <TabPanel>
                <DataSchedulePatientProfile patient={patient} reminders={patient?.reminders} />
              </TabPanel>
            </TabPanels>
          </Tabs>
        )}
      </Stack>
    </Box>
  );
};
