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
import { useEffect, useState, useCallback } from 'react';
import {
    getDataSmartWatchPatient,
    getDataEmergencyButtonRefreshPatient,
    getDataSmartWatchRefreshPatient,
    getDataEmergencyButtonPatient,
    getPatient,
} from '../../../../services/PatientServices';
import { ChevronDownIcon } from "@chakra-ui/icons";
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

// import { DataFilesPatientProfile} from './subcomponents/DataFilesPatientProfile';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';

/**
 * Componente de perfil de paciente principal, renderiza los tabs y sus contenidos.
 * Controla el refresco de los datos de smartwatch y botón de emergencia,
 * y pasa el estado a la cabecera mediante props.
 */
export const ProfilePatient = ({
    patient,
    isReload,
    setIsReload,
    initialTab,
    setIsSmartwatchTab,
    setIsEmergencyButtonTab,
}) => {
    const toast = useToast();
    const [refreshDataPatient, setRefreshDataPatient] = useState(false);
    const [dataPatient, setDataPatient] = useState({});
    const [refreshDataPatientEmergencyButton, setRefreshDataPatientEmergencyButton] = useState(false);
    const [dataPatientEmergencyButton, setDataPatientEmergencyButton] = useState({});
    const [refreshCounter, setRefreshCounter] = useState(3);
    const [refreshHistorical, setRefreshHistorical] = useState(false);
    const [patientData, setPatientData] = useState(patient);
    const [selectProfileMenu, setSelectProfileMenu] = useState('personal');
    const [isSmallScreen] = useMediaQuery('(max-width: 1110px)');
    const [isReloadReports, setIsReloadReports] = useState(false);

    const { t } = useTranslation();
    const tabMap = [
        "personal",
        "medical",
        patient?.watchId ? "smartwatch" : null,
        patient?.cameraId ? "camera" : null,
        patient?.emergencyButtonId ? "emergencybutton" : null,
        patient?.reminders ? "medicine" : null,
        "historical",
        "reports",
        "schedule"
    ].filter(Boolean);

    const [tabIndex, setTabIndex] = useState(
        initialTab ? Math.max(tabMap.indexOf(initialTab), 0) : 0
    );

    const { user } = useSelector(state => state.auth);
    const isCaregiver = user?.role === 'cuidadora';
    const caregiverPermissions = {
        personal: true,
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

    // Menú lateral para móviles
    const menuOptions = [
        { value: 'personal', label: t('Personal') },
        { value: 'medical', label: t('Medical') },
        ...(patient?.watchId ? [{ value: 'smartwatch', label: t('Smartwatch') }] : []),
        ...(patient?.cameraId ? [{ value: 'camera', label: t('Camera') }] : []),
        ...(patient?.emergencyButtonId ? [{ value: 'emergencybutton', label: t('Emergency Button') }] : []),
        { value: 'medicine', label: t('Reminders') },
        { value: 'historical', label: t('Historical') },
        { value: 'reports', label: isCaregiver ? t('Nursing Record') : t('Reports') },
        { value: 'schedule', label: t('Schedules') }
    ];

    const tabModern = {
        borderRadius: "md",
        fontWeight: "bold",
        fontSize: "lg",
        px: 6,
        py: 3,
        _selected: {
            color: "white",
            bg: "#289285",
            boxShadow: "md",
            transform: "translateY(-2px)",
        },
        _focus: { boxShadow: "outline" },
        transition: "all 0.2s",
    };

    const selectedMenuOption = menuOptions.find(opt => opt.value === selectProfileMenu) || menuOptions[0];

    const handleMenuSelect = (value) => {
        setSelectProfileMenu(value);
        setIsSmartwatchTab?.(value === 'smartwatch');
        setIsEmergencyButtonTab?.(value === 'emergencybutton');
        if (value === 'historical') {
            setRefreshHistorical(true);
        }
    };

    // Refrescar datos smartwatch
    const refreschData = async () => {
        if (patient?.imei) {
            try {
                await getDataSmartWatchRefreshPatient(patient?.imei);
                setRefreshDataPatient(true);
                getDataPatient();
            } catch (error) {
                if (error === 'Vitals and location data frame not send.') {
                    errorToast(toast, t('Disconnected watch'));
                } else {
                    errorToast(toast, t('Error refreshing data'), error);
                }
            }
        }
    };

    // Refrescar datos botón emergencia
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

    // Función para refrescar los datos tras guardar
    const refrescarDatos = async () => {
        const updated = await getPatient(patient.patientId);
        setPatientData(updated);
        // Si quieres, puedes disparar setIsReload(true) aquí también
    };

    // Fetch datos smartwatch
    const getDataPatient = useCallback(async () => {
        if (patient?.imei) {
            await getDataSmartWatchPatient(patient?.imei)
                .then(data => {
                    setDataPatient(data);
                })
                .catch(() => {
                    setDataPatient({});
                });
        }
    }, [patient]);

    // Fetch datos botón emergencia
    const getDataPatientEmergencyButton = async () => {
        if (patient?.imeiEmergencyButton) {
            try {
                const data = await getDataEmergencyButtonPatient(patient?.imeiEmergencyButton);
                setDataPatientEmergencyButton(data);
                // Levanta el estado al modal para la cabecera si se pasa el setter
                setDataPatientEmergencyButton && setDataPatientEmergencyButton(data);
            } catch (err) {
                setDataPatientEmergencyButton({});
                setDataPatientEmergencyButton && setDataPatientEmergencyButton({});
            }
        }
    };

    // Sincroniza datos internos y estado externo para el modal
    useEffect(() => {
        getDataPatient();
        if (patient?.imeiEmergencyButton) {
            getDataPatientEmergencyButton();
        }
    }, [getDataPatient, patient?.imeiEmergencyButton]);

    useEffect(() => {
        if (initialTab) {
            const idx = tabMap.indexOf(initialTab);
            if (idx >= 0) setTabIndex(idx);
        }
        // eslint-disable-next-line
    }, [initialTab, patient?.watchId, patient?.cameraId, patient?.emergencyButtonId, patient?.reminders]);

    useEffect(() => {
        let interval;

        if (refreshDataPatient) {
            interval = setInterval(() => {
                setRefreshCounter(prev => {
                    const currentCounter = prev - 1;

                    if (currentCounter <= 0) {
                        getDataPatient();
                        setRefreshDataPatient(false);
                        getDataPatientEmergencyButton();
                        setRefreshDataPatientEmergencyButton(false);
                        return 90;
                    } else {
                        return currentCounter;
                    }
                });
            }, 1000);
        }

        return () => {
            clearInterval(interval);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [refreshDataPatient, refreshDataPatientEmergencyButton]);

    useEffect(() => {
        getDataPatient();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Enlaza el estado para la cabecera del modal
    useEffect(() => {
        if (setDataPatientEmergencyButton) {
            setDataPatientEmergencyButton(dataPatientEmergencyButton);
        }
    }, [dataPatientEmergencyButton, setDataPatientEmergencyButton]);

    const tabListDirection = useBreakpointValue({ base: "column", md: "row" });

    return (
        <Box px={2}>
            <Stack
                gap={5}
                mb={{ base: 0, lg: 5 }}
                direction="column"
                w="100%"
                h={{ base: 'full', lg: '80vh' }}
                pt={0}
                mt={0}
            >
                {/* Vista móvil: menú hamburguesa */}
                {isSmallScreen ? (
                    <>
                        <Box
                            top={0}
                            zIndex={2000}
                            bg="white"
                            boxShadow="sm"
                            mb="50px"
                        >
                            <Menu>
                                <MenuButton
                                    as={Button}
                                    w="96%"
                                    h="50px"
                                    bg="#2C3646"
                                    color="white"
                                    rightIcon={<ChevronDownIcon color="white" boxSize={6} />}
                                    _hover={{ bg: "#243141" }}
                                    _active={{ bg: "#243141" }}
                                    _focus={{ bg: "#243141" }}
                                    fontSize="lg"
                                    fontWeight="bold"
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
                                    {menuOptions.map(option => (
                                        <MenuItem
                                            key={option.value}
                                            bg={option.value === selectProfileMenu ? "#289285" : "#2C3646"}
                                            color={option.value === selectProfileMenu ? "white" : "white"}
                                            minH="50px"
                                            fontSize="lg"
                                            fontWeight={option.value === selectProfileMenu ? "bold" : "normal"}
                                            _hover={{
                                                bg: option.value === selectProfileMenu ? "#289285" : "#394055",
                                                color: option.value === selectProfileMenu ? "white" : "#4FD1C5",
                                            }}
                                            onClick={() => handleMenuSelect(option.value)}
                                        >
                                            {option.label}
                                        </MenuItem>
                                    ))}
                                </MenuList>
                            </Menu>
                        </Box>
                        {/* Renderizado de componentes según tab activo en móvil */}
                        {!['cuidadora', 'auxiliar', 'enfermera', 'medico', 'familiar'].includes(user?.role) || caregiverPermissions.personal ? (
                            selectProfileMenu === 'personal' && (!isCaregiver || caregiverPermissions.medical) && (
                                <DataPersonalPatientProfile patient={patient} isReload={isReload} />
                            )
                        ) : null}
                        {selectProfileMenu === 'medical' && (!isCaregiver || caregiverPermissions.medical) && (
                            <DataMedicalPatientProfile patient={patient} />
                        )}
                        {selectProfileMenu === 'smartwatch' && (!isCaregiver || caregiverPermissions.medical) && (
                            <DataSmartwatchPatientProfile
                                refreschData={refreschData}
                                refreshDataPatient={refreshDataPatient}
                                refreshCounter={refreshCounter}
                                dataPatient={dataPatient}
                                patient={patient}
                            />
                        )}
                        {selectProfileMenu === 'emergencybutton' && (!isCaregiver || caregiverPermissions.medical) && (
                            <DataEmergencyButtonPatientProfile
                                refreschDataEmergencyButton={refreschDataEmergencyButton}
                                refreshDataPatientEmergencyButton={refreshDataPatientEmergencyButton}
                                refreshCounter={refreshCounter}
                                dataPatientEmergencyButton={dataPatientEmergencyButton}
                                patient={patient}
                            />
                        )}
                        {selectProfileMenu === 'camera' && (!isCaregiver || caregiverPermissions.medical) && (
                            <DataCameraPatientProfile
                                cameraId={patient?.cameraId}
                            />
                        )}
                        {selectProfileMenu === 'medicine' && (
                            <DataMedicineReminderPatientProfile
                                inputUser={patient} setInputUser={setPatientData}
                            />
                        )}
                        {selectProfileMenu === 'historical' && (!isCaregiver || caregiverPermissions.medical || user?.role === 'familiar') && (
                            <DataHistoricalPatientProfile
                                patient={patient}
                                refresh={refreshHistorical}
                                onRefreshed={() => setRefreshHistorical(false)}
                            />
                        )}
                        {selectProfileMenu === 'reports' && (!isCaregiver || caregiverPermissions.medical) && (
                            <DataReportsPatientProfile
                                patient={patient}
                                reminders={patient?.reminders}
                                isReload={isReloadReports}
                                setIsReload={setIsReloadReports}
                            />
                        )}
                        {selectProfileMenu === 'schedule' && (!isCaregiver || caregiverPermissions.medical) && (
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
                            if (tabMap[i] === 'historical') {
                                setRefreshHistorical(true);
                            }
                        }}
                        mt={2}
                        mb={6}
                    >
                        <TabList
                            display="flex"
                            bg="#F4F8FB"
                            borderRadius="xl"
                            p={2}
                            gap={2}
                            flexDirection={tabListDirection}
                            boxShadow="md"
                            overflowX="auto"
                            sx={{ scrollbarWidth: "none" }}
                        >
                            <Tab {...tabModern}>{t('Personal')}</Tab>
                            <Tab {...tabModern}>{t('Medical')}</Tab>
                            {patient?.watchId && <Tab {...tabModern}>{t('Smartwatch')}</Tab>}
                            {patient?.cameraId && <Tab {...tabModern}>{t('Camera')}</Tab>}
                            {patient?.emergencyButtonId && <Tab {...tabModern}>{t('Emergency Button')}</Tab>}
                            {patient?.reminders && <Tab {...tabModern}>{t('Reminders')}</Tab>}
                            <Tab {...tabModern}>{t('Historical')}</Tab>
                            <Tab {...tabModern}>{isCaregiver ? t('Nursing Record') : t('Reports')}</Tab>
                            <Tab {...tabModern}>{t('Schedule')}</Tab>
                        </TabList>
                        <TabPanels>
                            <TabPanel>
                                <DataPersonalPatientProfile patient={patient} isReload={isReload} />
                            </TabPanel>
                            <TabPanel>
                                <DataMedicalPatientProfile
                                    patient={patientData}
                                    isVisible={true} // o la lógica que uses
                                    onSaved={refrescarDatos}
                                />
                            </TabPanel>
                            {patient?.watchId && (
                                <TabPanel>
                                    <DataSmartwatchPatientProfile
                                        refreschData={refreschData}
                                        refreshDataPatient={refreshDataPatient}
                                        refreshCounter={refreshCounter}
                                        dataPatient={dataPatient}
                                        patient={patient}
                                    />
                                </TabPanel>
                            )}
                            {patient?.cameraId && (
                                <TabPanel>
                                    <DataCameraPatientProfile cameraId={patient?.cameraId} />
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
                            {patient?.reminders && (
                                <TabPanel>
                                    <DataMedicineReminderPatientProfile inputUser={patient} setInputUser={setPatientData} />
                                </TabPanel>
                            )}
                            <TabPanel>
                                <DataHistoricalPatientProfile
                                    patient={patient}
                                    refresh={refreshHistorical}
                                    onRefreshed={() => setRefreshHistorical(false)}
                                />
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
