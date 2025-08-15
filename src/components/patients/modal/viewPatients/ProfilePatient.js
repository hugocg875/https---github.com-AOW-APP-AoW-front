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
import { useEffect, useState, useCallback, useRef } from 'react';
import {
  getDataSmartWatchPatient,
  getDataEmergencyButtonRefreshPatient,
  getDataSmartWatchRefreshPatient,
  getDataEmergencyButtonPatient,
  getPatient,
} from '../../../../services/PatientServices';
import { ChevronDownIcon } from '@chakra-ui/icons';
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
  };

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

  return (
    <Box px={2}>
      <Stack gap={5} mb={{ base: 0, lg: 5 }} direction="column" w="100%" h={{ base: 'full', lg: '80vh' }} pt={0} mt={0}>
        {/* Mobile menu */}
        {isSmallScreen ? (
          <>
            <Box top={0} zIndex={2000} bg="white" boxShadow="sm" mb="50px">
              <Menu>
                <MenuButton
                  as={Button}
                  w="96%"
                  h="50px"
                  bg="#2C3646"
                  color="white"
                  rightIcon={<ChevronDownIcon color="white" boxSize={6} />}
                  _hover={{ bg: '#243141' }}
                  _active={{ bg: '#243141' }}
                  _focus={{ bg: '#243141' }}
                  fontSize="lg"
                  fontWeight="normal"
                  borderRadius="md"
                  border="none"
                  position="absolute"
                  left="8px"
                  mx="auto"
                  mt={2}
                >
                  {selectedMenuOption.label}
                </MenuButton>
                <MenuList
                  bg="#2C3646"
                  color="white"
                  border="none"
                  p="0"
                  boxShadow="xl"
                  minW="unset"
                  w="300px"
                  ml="1"
                  left="0px"
                  position="absolute"
                  zIndex={2000}
                >
                  {menuOptions.map((option) => (
                    <MenuItem
                      key={option.value}
                      bg={option.value === selectProfileMenu ? '#289285' : '#2C3646'}
                      color="white"
                      minH="50px"
                      fontSize="lg"
                      fontWeight="normal"
                      _hover={{
                        bg: option.value === selectProfileMenu ? '#289285' : '#394055',
                        color: option.value === selectProfileMenu ? 'white' : '#4FD1C5',
                      }}
                      onClick={() => handleMenuSelect(option.value)}
                    >
                      {option.label}
                    </MenuItem>
                  ))}
                </MenuList>
              </Menu>
            </Box>

            {/* Render móvil según menú */}
            {selectProfileMenu === 'personal' && (
              <DataPersonalPatientProfile patient={patient} isReload={isReload} />
            )}

            {selectProfileMenu === 'smartwatch' && (
              <DataSmartwatchPatientProfile
                refreschData={refreschData}
                refreshDataPatient={refreshDataPatient}
                refreshCounter={refreshCounter}
                dataPatient={dataPatient}
                patient={patient}
                onGeofenceUpdated={refreshPatientInfo}
              />
            )}

            {selectProfileMenu === 'camera' && (
              <DataCameraPatientProfile cameraId={patient?.cameraId} />
            )}

            {selectProfileMenu === 'geolocation' && (
              <DataGeolocationPatientProfile
                patient={patient}
                dataPatient={dataPatient}
                refreschData={refreschData}
                onGeofenceUpdated={refreshPatientInfo}
              />
            )}

            {selectProfileMenu === 'emergencybutton' && (
              <DataEmergencyButtonPatientProfile
                refreschDataEmergencyButton={refreschDataEmergencyButton}
                refreshDataPatientEmergencyButton={refreshDataPatientEmergencyButton}
                refreshCounter={refreshCounter}
                dataPatientEmergencyButton={dataPatientEmergencyButton}
                patient={patient}
              />
            )}

            {selectProfileMenu === 'medicine' && (
              <DataMedicineReminderPatientProfile inputUser={patient} setInputUser={setPatientData} />
            )}

            {selectProfileMenu === 'medical' && (
              <DataMedicalPatientProfile patient={patient} />
            )}

            {selectProfileMenu === 'historical' && (
              <DataHistoricalPatientProfile
                patient={patient}
                refresh={refreshHistorical}
                onRefreshed={() => setRefreshHistorical(false)}
              />
            )}

            {selectProfileMenu === 'reports' && (
              <DataReportsPatientProfile
                patient={patient}
                reminders={patient?.reminders}
                isReload={isReloadReports}
                setIsReload={setIsReloadReports}
              />
            )}

            {selectProfileMenu === 'schedule' && (
              <DataSchedulePatientProfile patient={patient} reminders={patient?.reminders} />
            )}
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
                    {patient?.watchId && <Tab {...tabModern}>{t('Charts', { defaultValue: 'Charts' })}</Tab>}  {/* ← renombrado y recolocado */}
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
