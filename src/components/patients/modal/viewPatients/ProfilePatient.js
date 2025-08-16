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

// --- Píldora de tab para móvil (estilo del selector superior) ---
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
  setIsGeolocationTab,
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

  // i18n
  const { t } = useTranslation();

  // ⚠️ IMPORTANTE: los hooks deben ir SIEMPRE al principio del componente.
  // 👉 Esta constante evita llamar useBreakpointValue dentro de JSX/condicionales:
  const tabListDirection = useBreakpointValue({ base: 'column', md: 'row' });

  // notificar datos EB al padre (ambos props por compatibilidad)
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

  // ===== ORDEN NUEVO =====
  const tabMap = [
    'personal',
    patient?.watchId ? 'smartwatch' : null,
    patient?.cameraId ? 'camera' : null,
    patient?.watchId ? 'geolocation' : null,
    patient?.emergencyButtonId ? 'emergencybutton' : null,
    patient?.watchId ? 'historical' : null,  // Gráficas
    patient?.reminders ? 'medicine' : null,
    'medical',
    'reports',
    'schedule',
  ].filter(Boolean);

  const [tabIndex, setTabIndex] = useState(initialTab ? Math.max(tabMap.indexOf(initialTab), 0) : 0);

  const { user } = useSelector((state) => state.auth);
  const isCaregiver = user?.role === 'cuidadora';

  const menuOptions = [
    { value: 'personal', label: t('Personal') },
    ...(patient?.watchId ? [{ value: 'smartwatch', label: t('Smartwatch') }] : []),
    ...(patient?.cameraId ? [{ value: 'camera', label: t('Camera') }] : []),
    ...(patient?.watchId ? [{ value: 'geolocation', label: t('Geolocation') }] : []),
    ...(patient?.emergencyButtonId ? [{ value: 'emergencybutton', label: t('Emergency Button') }] : []),
    ...(patient?.watchId ? [{ value: 'historical', label: t('Charts', { defaultValue: 'Charts' }) }] : []),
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
    whiteSpace: 'nowrap',
    _selected: {
      color: 'white',
      bg: '#289285',
      boxShadow: 'md',
      transform: 'translateY(-2px)',
    },
    _focus: { boxShadow: 'outline' },
    transition: 'all 0.2s',
  };

  const selectedMenuOption =
    menuOptions.find((opt) => opt.value === selectProfileMenu) || menuOptions[0];

  const handleMenuSelect = (value) => {
    setSelectProfileMenu(value);
    setIsSmartwatchTab?.(value === 'smartwatch');
    setIsEmergencyButtonTab?.(value === 'emergencybutton');
    setIsGeolocationTab?.(value === 'geolocation');
    if (value === 'historical') setRefreshHistorical(true);
    requestAnimationFrame(() => centerActiveChip(value));
  };

  // --- Abrir "Gráficas" desde tarjetas (Reloj/Home) y focusear sección ---
  const openHistorical = useCallback((section) => {
    setHistoricalScrollTo(section || null);
    setSelectProfileMenu('historical');
    setRefreshHistorical(true);
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('historical-focus', { detail: { metric: section } }));
      window.dispatchEvent(new CustomEvent('aow-open-historical', { detail: { section } }));
    }, 50);
    requestAnimationFrame(() => centerActiveChip('historical'));
  }, []);

  // --- Auto-centrado de la pestaña activa (móvil) ---
  const scrollBoxRef = useRef(null);
  const tabBtnRefs = useRef({});
  const setBtnRef = (value) => (el) => { if (el) tabBtnRefs.current[value] = el; };

  const centerActiveChip = (value) => {
    const scroller = scrollBoxRef.current;
    const el = tabBtnRefs.current[value];
    if (!scroller || !el) return;
    const sRect = scroller.getBoundingClientRect();
    const eRect = el.getBoundingClientRect();
    const delta = (eRect.left - sRect.left) - (sRect.width / 2 - eRect.width / 2);
    const target = scroller.scrollLeft + delta;
    scroller.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
  };

  useEffect(() => {
    centerActiveChip(selectProfileMenu);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectProfileMenu, menuOptions.length]);

  /* ============================================================
   * SWIPE + SINCRONÍA TOTAL MENÚ↔CONTENIDO (MÓVIL)
   * ============================================================ */

  /* ------------------------------
   * 1) PARÁMETROS DE SENSIBILIDAD
   * ------------------------------ */
  const SWIPE_ANIM_MS = 260;                 // duración de la animación (suave)
  const SWIPE_EASE_OUT = (t) => 1 - Math.pow(1 - t, 4); // easing sin rebote
  // Umbral dinámico: "mitad + 1" se calcula en onTouchEnd con el ancho real.

  /* ------------------------------
   * 2) REFS DE CONTROL DE SWIPE
   * ------------------------------ */
  const swipeRef = useRef(null);            // contenedor horizontal de vistas
  const isDraggingRef = useRef(false);      // ¿dedo arrastrando?
  const isAutoScrollingRef = useRef(false); // ¿animación programática en curso?
  const dragStartXRef = useRef(0);          // x inicial del toque
  const dragStartTRef = useRef(0);          // timestamp inicial
  const dragStartScrollRef = useRef(0);     // scrollLeft al empezar el gesto
  const scrollRafRef = useRef(0);           // rAF para throttlear onScroll
  const menuSyncRafRef = useRef(0);         // rAF para sincronizar el menú durante drag/animación

  // Utilidad
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const valueOrder = useMemo(() => menuOptions.map((o) => o.value), [menuOptions]);

  // ---- helpers de sincronía del MENÚ (centrar chips) ----
  const getMenuCenterLeftForValue = useCallback((value) => {
    const menu = scrollBoxRef.current;
    const btn = tabBtnRefs.current[value];
    if (!menu || !btn) return 0;
    const menuRect = menu.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();
    const btnCenter = (btnRect.left - menuRect.left) + menu.scrollLeft + (btnRect.width / 2);
    let target = btnCenter - (menu.clientWidth / 2);
    target = clamp(target, 0, menu.scrollWidth - menu.clientWidth);
    return target;
  }, []);

  // Interpola la posición del menú según el progreso del carrusel (p.ej. 2.3 entre panel 2 y 3)
  const syncMenuToProgress = useCallback((progress) => {
    const menu = scrollBoxRef.current;
    if (!menu) return;
    const count = valueOrder.length;
    const p = clamp(progress, 0, Math.max(0, count - 1));
    const i = Math.floor(p);
    const f = p - i;
    const v0 = valueOrder[i];
    const v1 = valueOrder[Math.min(i + 1, count - 1)];
    if (!v0) return;
    const s0 = getMenuCenterLeftForValue(v0);
    const s1 = getMenuCenterLeftForValue(v1 ?? v0);
    const target = s0 + (s1 - s0) * f;
    cancelAnimationFrame(menuSyncRafRef.current);
    menuSyncRafRef.current = requestAnimationFrame(() => {
      menu.scrollLeft = target;
    });
  }, [getMenuCenterLeftForValue, valueOrder]);

  /* ------------------------------------------------------------
   * 3) ANIMADOR SUAVE SIN “FLICKER”
   *    (bloquea onScroll y mueve MENÚ en lockstep)
   * ------------------------------------------------------------ */
  const animateScrollTo = useCallback((el, to, duration = SWIPE_ANIM_MS, onDone) => {
    const from = el.scrollLeft;
    const delta = to - from;
    if (Math.abs(delta) < 1) { onDone?.(); return; }

    isAutoScrollingRef.current = true;
    const start = performance.now();

    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = SWIPE_EASE_OUT(t);
      el.scrollLeft = from + delta * eased;

      // sincronía menú
      const w = el.clientWidth || 1;
      const progress = el.scrollLeft / w;
      syncMenuToProgress(progress);

      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        isAutoScrollingRef.current = false;
        onDone?.();
      }
    };
    requestAnimationFrame(step);
  }, [syncMenuToProgress]);

  const scrollToPanel = useCallback((tabValue) => {
    const scroller = swipeRef.current;
    if (!scroller) return;
    const idx = valueOrder.indexOf(tabValue);
    if (idx < 0) return;

    const targetLeft = idx * (scroller.clientWidth || 0);
    animateScrollTo(scroller, targetLeft, SWIPE_ANIM_MS, () => {
      if (selectProfileMenu !== tabValue) setSelectProfileMenu(tabValue);
    });
  }, [animateScrollTo, selectProfileMenu, valueOrder]);

  /* ------------------------------------------------------------
   * 4) GESTO TOUCH (drag 1 pantalla máx. + umbral mitad+1)
   * ------------------------------------------------------------ */
  const onTouchStart = useCallback((e) => {
    if (!isSmallScreen) return;
    const scroller = swipeRef.current;
    if (!scroller) return;

    isDraggingRef.current = true;
    dragStartXRef.current = e.touches[0].clientX;
    dragStartTRef.current = performance.now();
    dragStartScrollRef.current = scroller.scrollLeft;
  }, [isSmallScreen]);

  const onTouchMove = useCallback((e) => {
    if (!isSmallScreen || !isDraggingRef.current) return;
    const scroller = swipeRef.current;
    if (!scroller) return;

    // evitar momentum/back-swipe del navegador
    e.preventDefault();

    const x = e.touches[0].clientX;
    const dx = x - dragStartXRef.current; // + derecha, - izquierda

    const w = scroller.clientWidth || 1;
    const currentIndex = Math.round(dragStartScrollRef.current / w);
    const minLeft = (currentIndex - 1) * w;
    const maxLeft = (currentIndex + 1) * w;

    const nextLeft = clamp(dragStartScrollRef.current - dx, minLeft, maxLeft);
    scroller.scrollLeft = nextLeft;

    // sincronía del menú en tiempo real
    const progress = nextLeft / (w || 1);
    syncMenuToProgress(progress);
  }, [isSmallScreen, syncMenuToProgress]);

  const onTouchEnd = useCallback((e) => {
    if (!isSmallScreen) return;
    const scroller = swipeRef.current;
    if (!scroller) return;

    const endX = (e.changedTouches && e.changedTouches[0]?.clientX) ?? dragStartXRef.current;
    const dx = endX - dragStartXRef.current;

    const width = scroller.clientWidth || 1;
    const currentIndex = Math.round(dragStartScrollRef.current / width);

    // 👉 UMBRAL NATURAL: mitad + 1 px del ancho de pantalla
    const HALF_PLUS_ONE = Math.floor(width / 2) + 1;

    let targetIndex = currentIndex;
    if (Math.abs(dx) >= HALF_PLUS_ONE) {
      const direction = dx < 0 ? 1 : -1; // izq → siguiente
      targetIndex = currentIndex + direction;
    }

    targetIndex = clamp(targetIndex, 0, valueOrder.length - 1);
    const targetValue = valueOrder[targetIndex] ?? valueOrder[0];

    isDraggingRef.current = false;
    scrollToPanel(targetValue); // anima contenido + menú en lockstep
  }, [isSmallScreen, scrollToPanel, valueOrder]);

  /* ------------------------------------------------------------
   * 5) OBSERVADOR DE SCROLL (sin parpadeos)
   * ------------------------------------------------------------ */
  const onScroll = useCallback(() => {
    if (isDraggingRef.current || isAutoScrollingRef.current) return;
    const scroller = swipeRef.current;
    if (!scroller) return;

    cancelAnimationFrame(scrollRafRef.current);
    scrollRafRef.current = requestAnimationFrame(() => {
      const w = scroller.clientWidth || 1;
      const idx = Math.round(scroller.scrollLeft / w);
      const clamped = clamp(idx, 0, valueOrder.length - 1);
      const val = valueOrder[clamped];

      if (val && val !== selectProfileMenu) {
        setSelectProfileMenu(val);
        if (val === 'historical') setRefreshHistorical(true);
      }

      // mantener menú en fase si hubiera scroll programático 3rd party
      const progress = scroller.scrollLeft / (w || 1);
      syncMenuToProgress(progress);
    });
  }, [selectProfileMenu, valueOrder, syncMenuToProgress]);

  // Aplicar pestaña inicial en móvil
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

  // --------- Fetch / refrescos ----------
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

  useEffect(() => {
    getDataPatient();
    if (patient?.imeiEmergencyButton) getDataPatientEmergencyButton();
  }, [getDataPatient, getDataPatientEmergencyButton, patient?.imeiEmergencyButton]);

  // Tabs compactos si no caben
  useEffect(() => {
    const el = tabListRef.current;
    if (!el) return;

    let raf = null;
    const HYST = 12;

    const check = () => {
      raf = null;
      const client = el.clientWidth || 0;
      const scroll = el.scrollWidth || 0;
      const fitsNow = compactRef.current ? scroll <= client - HYST : scroll <= client + HYST;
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
    schedule();

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', schedule);
      if (raf != null) cancelAnimationFrame(raf);
    };
  }, [tabMap.length]);

  useEffect(() => {
    if (initialTab) {
      const idx = tabMap.indexOf(initialTab);
      if (idx >= 0) setTabIndex(idx);
    }
    // eslint-disable-next-line
  }, [initialTab, patient?.watchId, patient?.cameraId, patient?.emergencyButtonId, patient?.reminders]);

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

  useEffect(() => { getDataPatient(); }, [getDataPatient]);
  useEffect(() => { notifyEmergencyUp(dataPatientEmergencyButton); }, [dataPatientEmergencyButton, notifyEmergencyUp]);

  useEffect(() => {
    const handler = (e) => {
      if (e.detail?.patientId === patient.patientId) refreshPatientInfo();
    };
    window.addEventListener('patient-updated', handler);
    return () => window.removeEventListener('patient-updated', handler);
  }, [patient.patientId, refreshPatientInfo]);

  // 🔧 estilo base de cada panel del carrusel (para que nunca se corte contenido)
  const panelBaseProps = {
    flex: '0 0 100%',
    minW: '100%',
    maxW: '100%',
    scrollSnapAlign: 'start',
    px: 0,
    sx: { minWidth: 0 },
  };

  return (
    <Box px={2}>
      <Stack gap={5} mb={{ base: 0, lg: 5 }} direction="column" w="100%" h={{ base: 'full', lg: '80vh' }} pt={0} mt={0}>
        {/* ======== MÓVIL: Tabs como chips + carrusel swipe ======== */}
        {isSmallScreen ? (
          <>
            {/* Barra horizontal desplazable de pestañas (chips) */}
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
                scrollSnapType: 'x proximity',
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

            {/* Carrusel horizontal controlado por SWIPE (contenido) */}
            <Box
              ref={swipeRef}
              w="100%"
              maxW="100%"
              overflowX="hidden"
              overflowY="hidden"
              display="flex"
              flexDir="row"
              onScroll={onScroll}
              onTouchStart={onTouchStart}  // ← SWIPE: inicio
              onTouchMove={onTouchMove}    // ← SWIPE: arrastre
              onTouchEnd={onTouchEnd}      // ← SWIPE: fin (snap mitad+1)
              sx={{
                scrollbarWidth: 'none',
                '&::-webkit-scrollbar': { display: 'none' },
                WebkitOverflowScrolling: 'auto', // sin momentum nativo (animamos nosotros)
                overscrollBehaviorX: 'contain',
                touchAction: 'pan-y',             // el horizontal lo gestionamos nosotros
              }}
            >
              {/* Personal */}
              <Box {...panelBaseProps}>
                <DataPersonalPatientProfile patient={patient} isReload={isReload} />
              </Box>

              {/* Smartwatch */}
              {patient?.watchId && (
                <Box {...panelBaseProps}>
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

              {/* Cámara */}
              {patient?.cameraId && (
                <Box {...panelBaseProps}>
                  <DataCameraPatientProfile cameraId={patient?.cameraId} />
                </Box>
              )}

              {/* Geolocalización */}
              {patient?.watchId && (
                <Box {...panelBaseProps}>
                  <DataGeolocationPatientProfile
                    patient={patient}
                    dataPatient={dataPatient}
                    refreschData={refreschData}
                    onGeofenceUpdated={refreshPatientInfo}
                  />
                </Box>
              )}

              {/* Botón de emergencia */}
              {patient?.emergencyButtonId && (
                <Box {...panelBaseProps}>
                  <DataEmergencyButtonPatientProfile
                    refreschDataEmergencyButton={refreschDataEmergencyButton}
                    refreshDataPatientEmergencyButton={refreshDataPatientEmergencyButton}
                    refreshCounter={refreshCounter}
                    dataPatientEmergencyButton={dataPatientEmergencyButton}
                    patient={patient}
                  />
                </Box>
              )}

              {/* Gráficas */}
              {patient?.watchId && (
                <Box {...panelBaseProps}>
                  <DataHistoricalPatientProfile
                    patient={patient}
                    refresh={refreshHistorical}
                    onRefreshed={() => setRefreshHistorical(false)}
                    scrollTo={historicalScrollTo}
                    onScrollConsumed={() => setHistoricalScrollTo(null)}
                  />
                </Box>
              )}

              {/* Recordatorios */}
              <Box {...panelBaseProps}>
                <DataMedicineReminderPatientProfile inputUser={patient} setInputUser={setPatientData} />
              </Box>

              {/* Salud */}
              <Box {...panelBaseProps}>
                <DataMedicalPatientProfile patient={patient} />
              </Box>

              {/* Informes */}
              <Box {...panelBaseProps}>
                <DataReportsPatientProfile
                  patient={patient}
                  reminders={patient?.reminders}
                  isReload={isReloadReports}
                  setIsReload={setIsReloadReports}
                />
              </Box>

              {/* Agenda */}
              <Box {...panelBaseProps}>
                <DataSchedulePatientProfile patient={patient} reminders={patient?.reminders} />
              </Box>
            </Box>
          </>
        ) : (
          /* ======== ESCRITORIO: Tabs de Chakra ======== */
          <Tabs
            variant="unstyled"
            isFitted
            index={tabIndex}
            onChange={(i) => {
              setTabIndex(i);
              setIsSmartwatchTab?.(tabMap[i] === 'smartwatch');
              setIsEmergencyButtonTab?.(tabMap[i] === 'emergencybutton');
              setIsGeolocationTab?.(tabMap[i] === 'geolocation');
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
                    // ⛑️ ¡USAR la constante! (evita hook condicional)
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
                <Stack direction="row" spacing={2} flexShrink={0}>{/* Acciones opcionales */}</Stack>
              </Stack>
            </Box>

            <TabPanels>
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
