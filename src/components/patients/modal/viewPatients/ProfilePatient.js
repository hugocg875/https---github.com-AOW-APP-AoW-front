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

  /* ------------------------------
   * 1) PARÁMETROS DE SENSIBILIDAD
   * ------------------------------ */
  const SWIPE_ANIM_MS = 260;                 // duración de la animación
  const SWIPE_EASE_OUT = t => 1 - Math.pow(1 - t, 4); // easing suave sin rebote
  // Umbral dinámico: mitad + 1px -> se calcula en onTouchEnd con el ancho real

  /* ------------------------------
   * 2) REFS DE CONTROL DE SWIPE
   * ------------------------------ */
  const swipeRef = useRef(null);            // contenedor horizontal
  const isDraggingRef = useRef(false);      // estamos arrastrando con el dedo
  const isAutoScrollingRef = useRef(false); // animación programática en curso
  const dragStartXRef = useRef(0);          // x inicial del toque
  const dragStartTRef = useRef(0);          // timestamp inicial
  const dragStartScrollRef = useRef(0);     // scrollLeft inicial al empezar el gesto
  const scrollRafRef = useRef(0);           // raf para throttle del onScroll

  // Utilidad pequeña:
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

  // ---- Índices/orden de panels para swipe ----
  const valueOrder = useMemo(() => menuOptions.map(o => o.value), [menuOptions]);

  /* ------------------------------
   * Refs para sincronizar el MENÚ con el swipe
   * ------------------------------ */
  const menuSyncRafRef = useRef(0); // rAF para sincronía del menú

  const getMenuCenterLeftForValue = useCallback((value) => {
    const menu = scrollBoxRef.current;
    const btn = tabBtnRefs.current[value];
    if (!menu || !btn) return 0;
    const menuRect = menu.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();
    // centro del botón en coords del contenido scrolleable
    const btnCenter = (btnRect.left - menuRect.left) + menu.scrollLeft + (btnRect.width / 2);
    // scroll necesario para centrar ese botón
    let target = btnCenter - (menu.clientWidth / 2);
    target = clamp(target, 0, menu.scrollWidth - menu.clientWidth);
    return target;
  }, []);

  // Lerp del menú entre dos valores (i -> i+1) según fracción [0..1]
  const syncMenuToProgress = useCallback((progress) => {
    const menu = scrollBoxRef.current;
    if (!menu) return;
    const count = valueOrder.length;
    const p = clamp(progress, 0, Math.max(0, count - 1));
    const i = Math.floor(p);
    const f = p - i; // fracción dentro de [i, i+1]
    const v0 = valueOrder[i];
    const v1 = valueOrder[Math.min(i + 1, count - 1)];
    if (!v0) return;
    const s0 = getMenuCenterLeftForValue(v0);
    const s1 = getMenuCenterLeftForValue(v1 ?? v0);
    const target = s0 + (s1 - s0) * f;
    // rAF para evitar layout thrash en onTouchMove
    cancelAnimationFrame(menuSyncRafRef.current);
    menuSyncRafRef.current = requestAnimationFrame(() => {
      menu.scrollLeft = target;
    });
  }, [getMenuCenterLeftForValue, valueOrder]);

  /* ------------------------------------------------------------
   * 3) ANIMADOR SUAVE SIN “FLICKER” NI DOBLES ACTUALIZACIONES
   *    (bloquea onScroll durante la animación) + sincronía del menú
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

      // ---- Sincroniza menú con el progreso actual del carrusel ----
      const w = el.clientWidth || 1;
      const progress = el.scrollLeft / w; // p.ej., 2.3 = entre panel 2 y 3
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
      // al terminar la animación, sincronizamos la pestaña (sin bucles)
      if (selectProfileMenu !== tabValue) setSelectProfileMenu(tabValue);
    });
  }, [animateScrollTo, selectProfileMenu, setSelectProfileMenu, valueOrder]);

  /* ------------------------------------------------------------
   * 4) HANDLERS DE GESTO (drag clamped + umbral mitad+1)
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

    // Evita scroll “nativo” horizontal (reduce flicker y back-swipe del browser)
    e.preventDefault();

    const x = e.touches[0].clientX;
    const dx = x - dragStartXRef.current; // + derecha, - izquierda

    // Hacemos que el contenido siga al dedo, pero CLAMPED para no sobrepasar
    // más de UNA pantalla hacia cada lado.
    const w = scroller.clientWidth || 1;
    const currentIndex = Math.round(dragStartScrollRef.current / w);
    const minLeft = (currentIndex - 1) * w;
    const maxLeft = (currentIndex + 1) * w;

    const nextLeft = clamp(dragStartScrollRef.current - dx, minLeft, maxLeft);
    scroller.scrollLeft = nextLeft;

    // ---- mueve el menú en tiempo real según el progreso de arrastre ----
    const progress = nextLeft / (w || 1);
    syncMenuToProgress(progress);
  }, [isSmallScreen, syncMenuToProgress]);

  const onTouchEnd = useCallback((e) => {
    if (!isSmallScreen) return;
    const scroller = swipeRef.current;
    if (!scroller) return;

    const endX = (e.changedTouches && e.changedTouches[0]?.clientX) ?? dragStartXRef.current;
    const dx = endX - dragStartXRef.current; // + derecha, - izquierda

    const width = scroller.clientWidth || 1;
    const currentIndex = Math.round(dragStartScrollRef.current / width);

    // UMBRAL DINÁMICO: mitad + 1 px del ancho visible
    const HALF_PLUS_ONE = Math.floor(width / 2) + 1;

    let targetIndex = currentIndex; // por defecto, nos quedamos en la actual
    if (Math.abs(dx) >= HALF_PLUS_ONE) {
      // Solo un paso a izq/dcha (no saltamos de 2 en 2)
      const direction = dx < 0 ? 1 : -1; // arrastre a la izq -> siguiente
      targetIndex = currentIndex + direction;
    }

    targetIndex = clamp(targetIndex, 0, valueOrder.length - 1);
    const targetValue = valueOrder[targetIndex] ?? valueOrder[0];

    isDraggingRef.current = false;
    scrollToPanel(targetValue); // ← esto ya anima menú + carrusel en lockstep
  }, [isSmallScreen, scrollToPanel, valueOrder]);

  /* ------------------------------------------------------------
   * 5) OBSERVADOR DE SCROLL (sin parpadeos)
   *    Sincroniza la pestaña cuando NO hay drag ni animación
   *    y mantiene el menú acompasado.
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

      // Mantener menú acorde si alguien hizo scroll programático 3rd-party
      const progress = scroller.scrollLeft / (w || 1);
      syncMenuToProgress(progress);
    });
  }, [selectProfileMenu, setSelectProfileMenu, valueOrder, syncMenuToProgress]);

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

            {/* Render móvil: TODAS las vistas en carrusel horizontal controlado por swipe */}
            <Box
              ref={swipeRef}
              w="100%"
              maxW="100%"                // 🔧 evita que el contenedor crezca más que el viewport del modal
              overflowX="hidden"         // 🔧 importante para evitar parpadeos
              overflowY="hidden"
              display="flex"
              flexDir="row"
              // ❌ no usamos snap nativo, lo gestionamos nosotros
              // scrollSnapType="x mandatory"
              onScroll={onScroll}
              onTouchStart={onTouchStart}   // ← HANDLERS DE SWIPE
              onTouchMove={onTouchMove}     // ← HANDLERS DE SWIPE
              onTouchEnd={onTouchEnd}       // ← HANDLERS DE SWIPE
              sx={{
                scrollbarWidth: 'none',
                '&::-webkit-scrollbar': { display: 'none' },
                WebkitOverflowScrolling: 'auto',  // 🔧 sin momentum nativo (animamos nosotros)
                overscrollBehaviorX: 'contain',
                touchAction: 'pan-y',             // 🔧 el horizontal lo gestionamos, vertical por navegador
              }}
            >
              {/* Panel: Personal */}
              <Box {...panelBaseProps}>
                <DataPersonalPatientProfile patient={patient} isReload={isReload} />
              </Box>

              {/* Panel: Smartwatch (si aplica) */}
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

              {/* Panel: Cámara (si aplica) */}
              {patient?.cameraId && (
                <Box {...panelBaseProps}>
                  <DataCameraPatientProfile cameraId={patient?.cameraId} />
                </Box>
              )}

              {/* Panel: Geolocalización (si aplica) */}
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

              {/* Panel: Botón de emergencia (si aplica) */}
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

              {/* Panel: Gráficas (si aplica) */}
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

              {/* Panel: Recordatorios */}
              <Box {...panelBaseProps}>
                <DataMedicineReminderPatientProfile inputUser={patient} setInputUser={setPatientData} />
              </Box>

              {/* Panel: Salud */}
              <Box {...panelBaseProps}>
                <DataMedicalPatientProfile patient={patient} />
              </Box>

              {/* Panel: Informes */}
              <Box {...panelBaseProps}>
                <DataReportsPatientProfile
                  patient={patient}
                  reminders={patient?.reminders}
                  isReload={isReloadReports}
                  setIsReload={setIsReloadReports}
                />
              </Box>

              {/* Panel: Agenda */}
              <Box {...panelBaseProps}>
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

                {/* Acciones fijas a la derecha */}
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
