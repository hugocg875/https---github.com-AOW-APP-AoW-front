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
  Button,
  useBreakpointValue,
  Icon,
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
import { DataSmartwatchPatientProfile, WatchStatusPill } from './subcomponents/DataSmartwatchPatientProfile';
import { DataCameraPatientProfile } from './subcomponents/DataCameraPatientProfile';
import { DataHistoricalPatientProfile } from './subcomponents/DataHistoricalPatientProfile';
import { DataMedicineReminderPatientProfile } from './subcomponents/DataMedicineReminderPatientProfile';
import { DataReportsPatientProfile } from './subcomponents/DataReportsPatientProfile';
import { DataEmergencyButtonPatientProfile } from './subcomponents/DataEmergencyButtonPatientProfile';
import { DataSchedulePatientProfile } from './subcomponents/DataSchedulePatientProfile';
import DataGeolocationPatientProfile from './subcomponents/DataGeolocationPatientProfile';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';
import { FaUserLarge } from 'react-icons/fa6';
import { GiHealthNormal } from 'react-icons/gi';
import { IoWatch } from 'react-icons/io5';
import { FaMapMarkedAlt } from 'react-icons/fa';
import { IoMdWatch } from 'react-icons/io';
import { BsGraphUp } from 'react-icons/bs';
import { TfiAlarmClock } from 'react-icons/tfi';
import { GrDocumentText } from 'react-icons/gr';
import { TbClock24 } from 'react-icons/tb';
import { BiSolidCameraHome } from 'react-icons/bi';
// import { useNavigate } from 'react-router-dom';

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
  // const navigate = useNavigate();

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

  useEffect(() => {
    compactRef.current = compactTabs;
  }, [compactTabs]);

  // i18n
  const { t } = useTranslation();

  // ⚠️ Hooks siempre arriba: evita useBreakpointValue en JSX condicional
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
    patient?.watchId ? 'historical' : null, // Gráficas
    patient?.reminders ? 'medicine' : 'medicine',
    'medical',
    'reports',
    'schedule',
  ].filter(Boolean);

  const [tabIndex, setTabIndex] = useState(initialTab ? Math.max(tabMap.indexOf(initialTab), 0) : 0);

  const { user } = useSelector((state) => state.auth);
  const isCaregiver = user?.role === 'cuidadora';

  // Memoriza el array para que no cambie su referencia en cada render
  const menuOptions = useMemo(() => [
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
  ], [
    isCaregiver, patient?.watchId, patient?.cameraId, patient?.emergencyButtonId
  ]);

  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const valueOrder = useMemo(() => menuOptions.map(o => o.value), [menuOptions]);

  // Icono por pestaña (solo móvil).
  const tabIcon = {
    personal: FaUserLarge,
    smartwatch: IoWatch,
    camera: BiSolidCameraHome,
    geolocation: FaMapMarkedAlt,
    emergencybutton: IoMdWatch,
    historical: BsGraphUp,
    medicine: TfiAlarmClock,
    medical: GiHealthNormal,
    reports: GrDocumentText,
    schedule: TbClock24,
  };

  const tabModern = {
    borderRadius: 'md',
    fontWeight: 'normal',
    fontSize: compactTabs ? 'sm' : 'lg',
    px: compactTabs ? 3 : 6,
    py: compactTabs ? 2 : 3,
    whiteSpace: 'nowrap',
    _selected: {
      color: 'white',
      bg: '#2C3646',
      boxShadow: 'md',
      transform: 'translateY(-2px)',
    },
    _focus: { boxShadow: 'outline' },
    transition: 'all 0.2s',
  };

  /* ============================================================
   * SWIPE + SINCRONÍA TOTAL MENÚ↔CONTENIDO (MÓVIL)
   * ============================================================ */

  // 🧭 Refs para el menú (chips) y centrado del activo
  const scrollBoxRef = useRef(null);
  const tabBtnRefs = useRef({});
  const setBtnRef = (value) => (el) => { if (el) tabBtnRefs.current[value] = el; };

  // Cache de posiciones que centran cada chip
  const menuCentersRef = useRef([]); // índice -> scrollLeft que centra ese chip

  const measureMenuCenters = useCallback(() => {
    const menu = scrollBoxRef.current;
    if (!menu) return;
    const max = Math.max(0, menu.scrollWidth - menu.clientWidth);
    const centers = valueOrder.map((v) => {
      const btn = tabBtnRefs.current[v];
      if (!btn) return 0;
      // offsetLeft es rápido, no fuerza layout caro
      let target = btn.offsetLeft + (btn.offsetWidth / 2) - (menu.clientWidth / 2);
      if (target < 0) target = 0;
      if (target > max) target = max;
      return target;
    });
    menuCentersRef.current = centers;
  }, [valueOrder]);

  // Medir al montar/cambiar pestañas y al redimensionar
  useEffect(() => {
    const id = requestAnimationFrame(measureMenuCenters);
    const onResize = () => measureMenuCenters();
    window.addEventListener('resize', onResize);

    // Re-medición tardía por si cargan fuentes/iconos
    const tid = setTimeout(measureMenuCenters, 120);

    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener('resize', onResize);
      clearTimeout(tid);
    };
  }, [measureMenuCenters, menuOptions.length]);

  // Centro usando la cache
  const getMenuCenterLeftForValue = useCallback((value) => {
    const idx = valueOrder.indexOf(value);
    if (idx < 0) return 0;
    return menuCentersRef.current[idx] ?? 0;
  }, [valueOrder]);

  const centerActiveChip = useCallback((value) => {
    const menu = scrollBoxRef.current;
    if (!menu) return;

    // 1) Preferimos scrollIntoView nativo si existe (centrado robusto)
    const btn = tabBtnRefs.current[value];
    if (btn && typeof btn.scrollIntoView === 'function') {
      try {
        btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        return;
      } catch {/* fallback abajo */}
    }

    // 2) Fallback a nuestro cálculo actual
    const target = getMenuCenterLeftForValue(value);
    menu.scrollTo({ left: target, behavior: 'smooth' });
  }, [getMenuCenterLeftForValue]);

  useEffect(() => {
    centerActiveChip(selectProfileMenu);
  }, [selectProfileMenu, menuOptions, centerActiveChip]);

  /* ------------------------------
   * 1) PARÁMETROS DE SENSIBILIDAD
   * ------------------------------ */
  const SWIPE_ANIM_MS = 260; // duración suave
  const SWIPE_EASE_OUT = (t) => 1 - Math.pow(1 - t, 4); // easing sin rebote

  /* ------------------------------
   * 2) REFS DE CONTROL DE SWIPE
   * ------------------------------ */
  const swipeRef = useRef(null); // contenedor horizontal de vistas
  const isDraggingRef = useRef(false); // ¿dedo arrastrando?
  const isAutoScrollingRef = useRef(false); // ¿animación programática?
  const dragStartXRef = useRef(0);
  const dragStartYRef = useRef(0);
  const scrollRafRef = useRef(0);
  const menuSyncRafRef = useRef(0);
  const axisLockRef = useRef(null);        // 'x' | 'y' | null
  const LOCK_THRESHOLD = 8;                
  const touchStartIndexRef = useRef(0);

  // 🔧 estilo base de cada panel del carrusel
  const panelBaseProps = {
    position: 'relative',
    flex: '0 0 100%',
    minW: '100%',
    maxW: '100%',
    scrollSnapAlign: 'start',
    alignSelf: 'flex-start',
    px: 0,
    sx: { minWidth: 0 },
  };

  /* ===================================================================
   * === ALTURA DINÁMICA POR PANEL (MÓVIL) ==============================
   * =================================================================== */
  const carouselWrapRef = useRef(null);
  const panelRefs = useRef({});
  const setPanelRef = (value) => (el) => {
    if (el) panelRefs.current[value] = el;
  };

  const measureAndSetHeightFor = useCallback((value) => {
    const wrap = carouselWrapRef.current;
    const pnl = panelRefs.current[value];
    if (!wrap || !pnl) return;
    const rect = pnl.getBoundingClientRect();
    const h = Math.ceil(rect.height);
    wrap.style.height = `${h}px`;
  }, []);

  const updateWrapperHeightByScrollLeft = useCallback(
    (scrollLeft) => {
      const scroller = swipeRef.current;
      if (!scroller) return;
      const w = scroller.clientWidth || 1;
      const idx = clamp(Math.round(scrollLeft / w), 0, valueOrder.length - 1);
      const val = valueOrder[idx];
      if (val) measureAndSetHeightFor(val);
    },
    [measureAndSetHeightFor, valueOrder]
  );

  useEffect(() => {
    if (!isSmallScreen) return;
    measureAndSetHeightFor(selectProfileMenu);
    const onResize = () => measureAndSetHeightFor(selectProfileMenu);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [isSmallScreen, selectProfileMenu, menuOptions.length, measureAndSetHeightFor]);

  const activePanelRORef = useRef(null);

  useEffect(() => {
    if (!isSmallScreen) return;

    const wrap = carouselWrapRef.current;
    const activePanel = panelRefs.current[selectProfileMenu];
    if (!wrap || !activePanel) return;

    activePanelRORef.current?.disconnect();

    const ro = new ResizeObserver(() => {
      measureAndSetHeightFor(selectProfileMenu);
    });
    ro.observe(activePanel);
    activePanelRORef.current = ro;

    const t = requestAnimationFrame(() => measureAndSetHeightFor(selectProfileMenu));

    return () => {
      ro.disconnect();
      cancelAnimationFrame(t);
    };
  }, [isSmallScreen, selectProfileMenu, measureAndSetHeightFor]);

  /* ------------------------------------------------------------
   * 3) ANIMADOR SUAVE SIN “FLICKER”
   * ------------------------------------------------------------ */
  const syncMenuToProgress = useCallback((progress) => {
    const menu = scrollBoxRef.current;
    if (!menu) return;
    const count = valueOrder.length;
    if (!count) return;
    const p = clamp(progress, 0, Math.max(0, count - 1));
    const i = Math.floor(p);
    const f = p - i;
    const v0 = valueOrder[i];
    const v1 = valueOrder[Math.min(i + 1, count - 1)] ?? v0;

    const s0 = getMenuCenterLeftForValue(v0);
    const s1 = getMenuCenterLeftForValue(v1);
    const target = s0 + (s1 - s0) * f;

    cancelAnimationFrame(menuSyncRafRef.current);
    menuSyncRafRef.current = requestAnimationFrame(() => { menu.scrollLeft = target; });
  }, [getMenuCenterLeftForValue, valueOrder]);

  const animateScrollTo = useCallback(
    (el, to, duration = SWIPE_ANIM_MS, onDone) => {
      const from = el.scrollLeft;
      const delta = to - from;
      if (Math.abs(delta) < 1) {
        onDone?.();
        return;
      }

      isAutoScrollingRef.current = true;
      const start = performance.now();

      const step = (now) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = SWIPE_EASE_OUT(t);
        el.scrollLeft = from + delta * eased;

        const w = el.clientWidth || 1;
        const progress = el.scrollLeft / w;
        syncMenuToProgress(progress);
        updateWrapperHeightByScrollLeft(el.scrollLeft);

        if (t < 1) {
          requestAnimationFrame(step);
        } else {
          isAutoScrollingRef.current = false;
          onDone?.();
        }
      };
      requestAnimationFrame(step);
    },
    [syncMenuToProgress, updateWrapperHeightByScrollLeft]
  );

  const scrollViewportToTop = useCallback(() => {
    try { window.scrollTo({ top: 0, behavior: 'auto' }); } catch {}
    try {
      const root = document.scrollingElement || document.documentElement || document.body;
      root.scrollTop = 0;
    } catch {}
  }, []);

  const scrollToPanel = useCallback(
    (tabValue) => {
      const scroller = swipeRef.current;
      if (!scroller) return;

      scrollViewportToTop();

      const idx = valueOrder.indexOf(tabValue);
      if (idx < 0) return;

      if (selectProfileMenu !== tabValue) {
        setSelectProfileMenu(tabValue);
        requestAnimationFrame(() => centerActiveChip(tabValue));
      }

      const targetLeft = idx * (scroller.clientWidth || 0);
      // 👇 al terminar de deslizar el contenido, vuelve a centrar el chip
      animateScrollTo(scroller, targetLeft, SWIPE_ANIM_MS, () => centerActiveChip(tabValue));
    },
    [animateScrollTo, selectProfileMenu, valueOrder, scrollViewportToTop, centerActiveChip]
  );

  /* ------------------------------------------------------------
   * 4) GESTO TOUCH
   * ------------------------------------------------------------ */
  const onTouchStart = useCallback((e) => {
    if (!isSmallScreen) return;
    const scroller = swipeRef.current;
    if (!scroller) return;

    // interrumpe animaciones previas
    isAutoScrollingRef.current = false;
    cancelAnimationFrame(menuSyncRafRef.current);

    isDraggingRef.current = true;
    axisLockRef.current = null;
    dragStartXRef.current = e.touches[0].clientX;
    dragStartYRef.current = e.touches[0].clientY;

    const w = scroller.clientWidth || 1;
    touchStartIndexRef.current = Math.round(scroller.scrollLeft / w);
    const baseLeft = touchStartIndexRef.current * w;
    scroller.scrollLeft = baseLeft;
  }, [isSmallScreen]);

  const onTouchMove = useCallback((e) => {
    if (!isSmallScreen || !isDraggingRef.current) return;
    const scroller = swipeRef.current;
    if (!scroller) return;

    const x = e.touches[0].clientX;
    const y = e.touches[0].clientY;
    const dx = x - dragStartXRef.current;
    const dy = y - dragStartYRef.current;

    if (axisLockRef.current == null) {
      if (Math.abs(dx) > LOCK_THRESHOLD || Math.abs(dy) > LOCK_THRESHOLD) {
        axisLockRef.current = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
      } else {
        return;
      }
    }
    if (axisLockRef.current === 'y') return;

    const w = scroller.clientWidth || 1;
    const baseIndex = touchStartIndexRef.current;
    const baseLeft = baseIndex * w;
    const minLeft = Math.max(0, (baseIndex - 1) * w);
    const maxLeft = Math.min(scroller.scrollWidth - w, (baseIndex + 1) * w);

    const nextLeft = clamp(baseLeft - dx, minLeft, maxLeft);
    scroller.scrollLeft = nextLeft;

    const progress = nextLeft / (w || 1);
    syncMenuToProgress(progress);
    updateWrapperHeightByScrollLeft(nextLeft);
  }, [isSmallScreen, syncMenuToProgress, updateWrapperHeightByScrollLeft]);

  const onTouchEnd = useCallback((e) => {
    if (!isSmallScreen) return;
    const scroller = swipeRef.current;
    if (!scroller) return;

    if (axisLockRef.current === 'y') {
      isDraggingRef.current = false;
      axisLockRef.current = null;
      return;
    }

    const endX = (e.changedTouches && e.changedTouches[0]?.clientX) ?? dragStartXRef.current;
    const dx = endX - dragStartXRef.current;

    const width = scroller.clientWidth || 1;
    const startIndex = touchStartIndexRef.current;
    const HALF_PLUS_ONE = Math.floor(width / 2) + 1;

    let targetIndex = startIndex;
    if (Math.abs(dx) >= HALF_PLUS_ONE) {
      const direction = dx < 0 ? 1 : -1;
      targetIndex = startIndex + direction;
    }

    if (!valueOrder.length) return;
    targetIndex = clamp(targetIndex, 0, valueOrder.length - 1);
    const targetValue = valueOrder[targetIndex] ?? valueOrder[0];

    isDraggingRef.current = false;
    axisLockRef.current = null;
    scrollToPanel(targetValue);
  }, [isSmallScreen, scrollToPanel, valueOrder]);

  /* ------------------------------------------------------------
   * 5) OBSERVADOR DE SCROLL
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

      const progress = scroller.scrollLeft / (w || 1);
      syncMenuToProgress(progress);
      updateWrapperHeightByScrollLeft(scroller.scrollLeft);
    });
  }, [selectProfileMenu, valueOrder, syncMenuToProgress, updateWrapperHeightByScrollLeft]);

  // --- Abrir "Gráficas" desde tarjetas y focusear sección ---
  const openHistorical = useCallback((section) => {
    setHistoricalScrollTo(section || null);
    setSelectProfileMenu('historical');
    setRefreshHistorical(true);
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('historical-focus', { detail: { metric: section } }));
      window.dispatchEvent(new CustomEvent('aow-open-historical', { detail: { section } }));
    }, 50);
    requestAnimationFrame(() => centerActiveChip('historical'));
  }, [centerActiveChip]);

  const handleMenuSelect = (value) => {
    scrollViewportToTop();

    setIsSmartwatchTab?.(value === 'smartwatch');
    setIsGeolocationTab?.(value === 'geolocation'); 
    setIsEmergencyButtonTab?.(value === 'emergencybutton');
    setIsGeolocationTab?.(value === 'geolocation');
    if (value === 'historical') setRefreshHistorical(true);

    if (isSmallScreen) {
      scrollToPanel(value);
    } else {
      setSelectProfileMenu(value);
      requestAnimationFrame(() => centerActiveChip(value));
    }
  };

  // Aplicar pestaña inicial en móvil
  const initialAppliedRef = useRef(false);
  useEffect(() => {
    if (!isSmallScreen) return;
    if (initialAppliedRef.current) return;
    const allowed = new Set(menuOptions.map((o) => o.value));
    const target = (initialTab && allowed.has(initialTab)) ? initialTab : 'personal';

    setSelectProfileMenu(target);
    if (target === 'historical') setRefreshHistorical(true);
    requestAnimationFrame(() => centerActiveChip(target));

    initialAppliedRef.current = true;
  }, [isSmallScreen, initialTab, centerActiveChip]);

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
  }, [
    refreshDataPatient,
    refreshDataPatientEmergencyButton,
    getDataPatient,
    getDataPatientEmergencyButton,
  ]);

  useEffect(() => {
    getDataPatient();
  }, [getDataPatient]);

  // === Botón físico "Atrás" ===
  useEffect(() => {
    try {
      const cur = window.history.state || {};
      window.history.replaceState({ ...cur, aowPatientModal: true }, '');
    } catch {}
  }, []);

  useEffect(() => {
    notifyEmergencyUp(dataPatientEmergencyButton);
  }, [dataPatientEmergencyButton, notifyEmergencyUp]);

  useEffect(() => {
    const handler = (e) => {
      if (e.detail?.patientId === patient.patientId) refreshPatientInfo();
    };
    window.addEventListener('patient-updated', handler);
    return () => window.removeEventListener('patient-updated', handler);
  }, [patient.patientId, refreshPatientInfo]);

  // Tabs compactos si no caben (ESCRITORIO)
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

  return (
    <Box px={2}>
      <Stack gap={5} mb={{ base: 0, lg: 5 }} direction="column" w="100%" h="auto" minH="0" pt={0} mt={0}>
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
                willChange: 'scroll-position',   // 👈 hint de rendimiento
              }}
            >
              <Stack direction="row" spacing={2} align="center" w="max-content">
                {menuOptions.map((opt) => {
                  const active = opt.value === selectProfileMenu;
                  return (
                    <Button
                      key={opt.value}
                      ref={setBtnRef(opt.value)}
                      size="md"
                      borderRadius="8px"
                      whiteSpace="nowrap"
                      sx={{ scrollSnapAlign: 'center' }}
                      onClick={() => handleMenuSelect(opt.value)}
                      bg={active ? '#2C3646' : '#E6EEF5'}
                      color={active ? 'white' : '#1F2937'}
                      _hover={{ bg: active ? '#2C3646' : '#dae7f0' }}
                      _active={{ bg: active ? '#2C3646' : '#d3e1ec' }}
                      px={4}
                      py={{ base: 3.5, md: 3 }}
                      minH="50px"
                    >
                      <Stack spacing={1} align="center" lineHeight="1.1">
                        {tabIcon[opt.value] && <Icon as={tabIcon[opt.value]} boxSize="20px" />}
                        <Box as="span">{opt.label}</Box>
                      </Stack>
                    </Button>
                  );
                })}
              </Stack>
            </Box>

            {/* === WRAPPER que define la ALTURA visible de los contenidos === */}
            <Box ref={carouselWrapRef} w="100%" transition="height 260ms ease" overflow="hidden" pb="1px">
              {/* Carrusel horizontal controlado por SWIPE (contenido) */}
              <Box
                ref={swipeRef}
                w="100%"
                maxW="100%"
                overflowX="hidden"
                overflowY="hidden"
                display="flex"
                flexDir="row"
                alignItems="flex-start"
                onScroll={onScroll}
                onTouchStart={onTouchStart}
                onTouchMove={onTouchMove}
                onTouchEnd={onTouchEnd}
                sx={{
                  scrollbarWidth: 'none',
                  '&::-webkit-scrollbar': { display: 'none' },
                  WebkitOverflowScrolling: 'auto',
                  overscrollBehaviorX: 'contain',
                  touchAction: 'pan-y',
                }}
              >
                {/* Personal */}
                <Box {...panelBaseProps} ref={setPanelRef('personal')}>
                  <DataPersonalPatientProfile patient={patient} isReload={isReload} />
                </Box>

                {/* Smartwatch */}
                {patient?.watchId && (
                  <Box {...panelBaseProps} ref={setPanelRef('smartwatch')}>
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
                  <Box {...panelBaseProps} ref={setPanelRef('camera')}>
                    <DataCameraPatientProfile cameraId={patient?.cameraId} />
                  </Box>
                )}

                {/* Geolocalización */}
                {patient?.watchId && (
                  <Box {...panelBaseProps} ref={setPanelRef('geolocation')}>
                    <Box mb={3}>
                      <WatchStatusPill isActive={Boolean(dataPatient?.connectionStatus)} />
                    </Box>                    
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
                  <Box {...panelBaseProps} ref={setPanelRef('emergencybutton')}>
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
                  <Box {...panelBaseProps} ref={setPanelRef('historical')}>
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
                <Box {...panelBaseProps} ref={setPanelRef('medicine')}>
                  <DataMedicineReminderPatientProfile inputUser={patient} setInputUser={setPatientData} />
                </Box>

                {/* Salud */}
                <Box {...panelBaseProps} ref={setPanelRef('medical')}>
                  <DataMedicalPatientProfile patient={patient} />
                </Box>

                {/* Informes */}
                <Box {...panelBaseProps} ref={setPanelRef('reports')}>
                  <DataReportsPatientProfile
                    patient={patient}
                    reminders={patient?.reminders}
                    isReload={isReloadReports}
                    setIsReload={setIsReloadReports}
                  />
                </Box>

                {/* Agenda */}
                <Box {...panelBaseProps} ref={setPanelRef('schedule')}>
                  <DataSchedulePatientProfile patient={patient} reminders={patient?.reminders} />
                </Box>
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
              scrollViewportToTop();

              setTabIndex(i);
              setIsSmartwatchTab?.(tabMap[i] === 'smartwatch');
              setIsEmergencyButtonTab?.(tabMap[i] === 'emergencybutton');
              setIsGeolocationTab?.(tabMap[i] === 'geolocation');
              if (tabMap[i] === 'historical') setRefreshHistorical(true);
            }}
            mt={2}
            mb={6}
          >
            {/* Header */}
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
                <Stack direction="row" spacing={2} flexShrink={0}>
                  {/* Acciones opcionales */}
                </Stack>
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
                  <Box mb={3}>
                    <WatchStatusPill isActive={Boolean(dataPatient?.connectionStatus)} />
                  </Box>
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
