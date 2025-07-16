import {
    Stack,
    Tabs,
    TabList,
    Tab,
    TabPanel,
    TabPanels,
    useToast,
    useMediaQuery,
    Divider,
    Box,
    Menu,
    MenuButton,
    MenuList,
    MenuItem,
    Button,
} from '@chakra-ui/react';
import { useEffect, useState, useCallback } from 'react';
import {
    getDataSmartWatchPatient,
    getDataEmergencyButtonRefreshPatient,
    getDataSmartWatchRefreshPatient,
    getDataEmergencyButtonPatient,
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

export const ProfilePatient = ({ patient, isReload, setIsReload, initialTab }) => {
    const toast = useToast();
    const [refreshDataPatient, setRefreshDataPatient] = useState(false);
    const [dataPatient, setDataPatient] = useState({});
    const [refreshDataPatientEmergencyButton, setRefreshDataPatientEmergencyButton] = useState(false);
    const [dataPatientEmergencyButton, setDataPatientEmergencyButton] = useState({});
    const [refreshCounter, setRefreshCounter] = useState(3);
    const [selectProfileMenu, setSelectProfileMenu] = useState('personal');
    const [isLargerThanSm] = useMediaQuery('(max-width: 480px)');
    // console.log(patient);
    // console.log("Patient en ProfilePatient:", patient);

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

    // NUEVO MENÚ para sustituir <select> en pantallas pequeñas
    const menuOptions = [
        { value: 'personal', label: t('Personal') },
        { value: 'medical', label: t('Medical') },
        ...(patient?.watchId ? [{ value: 'smartwatch', label: t('Smartwatch') }] : []),
        ...(patient?.cameraId ? [{ value: 'camera', label: t('Camera') }] : []),
        ...(patient?.emergencyButtonId ? [{ value: 'emergencybutton', label: t('Emergency Button') }] : []),
        { value: 'medicine', label: t('Reminders') },
        { value: 'historical', label: t('Historical') },
        { value: 'reports', label: isCaregiver ? t('Nursing Record') : t('Informes') },
        { value: 'schedule', label: t('Schedules') }
    ];
    const selectedMenuOption = menuOptions.find(opt => opt.value === selectProfileMenu) || menuOptions[0];
    const handleMenuSelect = (value) => setSelectProfileMenu(value);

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

    const getDataPatient = useCallback(async () => {
        if (patient?.imei) {
            await getDataSmartWatchPatient(patient?.imei)
                .then(data => {
                    setDataPatient(data);
                    // console.log("dataPAtient:", data);
                })
                .catch(() => {
                    setDataPatient({});
                });
        }
    }, [patient]);

    useEffect(() => {
        getDataPatient();

        if (patient?.imeiEmergencyButton) {
            getDataPatientEmergencyButton();
        }
    }, [getDataPatient, patient?.imeiEmergencyButton]);

    const getDataPatientEmergencyButton = async () => {
        // console.log(patient.imeiEmergencyButton, "patient.imeiEmergencyButton")
        if (patient?.imeiEmergencyButton) {
            try {
                const data = await getDataEmergencyButtonPatient(patient?.imeiEmergencyButton);
                // console.log("📡 Datos del emergency button:", data);
                setDataPatientEmergencyButton(data);
            } catch (err) {
                // console.error("❌ Error obteniendo datos de emergency button:", err);
                setDataPatientEmergencyButton({});
            }
        } else {
            console.warn("❗ No hay imeiEmergencyButton en el paciente.");
        }
    };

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

    // ------ Elimina función hadlerChangeSelect, ya no se usa ------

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
                {isLargerThanSm ? (
                    <>
                        <Box
                            top={0}
                            zIndex={10}
                            bg="white"
                            boxShadow="sm"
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
                                    top="7%"
                                    left="0"
									mx={2}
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
									w="336px"       // 90% del modal. O pon "350px" si el modal mide eso.
									ml="1"
									left="0px"     // Centrado dentro del modal
									position="absolute"
									zIndex={2}
								>
                                    {menuOptions.map(option => (
                                        <MenuItem
                                            key={option.value}
                                            bg="#2C3646"
                                            color="white"
                                            minH="50px"
                                            fontSize="lg"
                                            _hover={{ bg: "#394055", color: "#4FD1C5" }}
                                            onClick={() => handleMenuSelect(option.value)}
                                        >
                                            {option.label}
                                        </MenuItem>
                                    ))}
                                </MenuList>
                            </Menu>
                        </Box>
                        <Divider />
                        {!['cuidadora', 'auxiliar', 'enfermera', 'medico'].includes(user?.role) || caregiverPermissions.personal ? (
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
                                reminders={patient?.reminders}
                            />
                        )}
                        {selectProfileMenu === 'historical' && (!isCaregiver || caregiverPermissions.medical) && (
                            <DataHistoricalPatientProfile patient={patient} />
                        )}
                        {selectProfileMenu === 'reports' && (!isCaregiver || caregiverPermissions.medical) && (
                            <DataReportsPatientProfile patient={patient} reminders={patient?.reminders} />
                        )}
                        {selectProfileMenu === 'schedule' && (!isCaregiver || caregiverPermissions.medical) && (
                            <DataSchedulePatientProfile patient={patient} reminders={patient?.reminders} />
                        )}
                    </>
                ) : (
                    <Tabs
                        size={{ base: 'md', lg: 'lg' }}
                        variant='enclosed'
                        index={tabIndex}
                        onChange={(index) => setTabIndex(index)}
                    >
                        <TabList
                            position="sticky"
                            top={0}
                            zIndex="1"
                            backgroundColor="white"
                            borderBottom="1px solid #e2e8f0"
                            p="2"
                            m="0"
                            overflowX="auto"
                            sx={{ scrollbarWidth: "none" }}
                        >
                            <Tab>{t('Personal')}</Tab>
                            <Tab>{t('Medical')}</Tab>
                            {patient?.watchId && <Tab>{t('Smartwatch')}</Tab>}
                            {patient?.cameraId && <Tab>{t('Camera')}</Tab>}
                            {patient?.emergencyButtonId && <Tab>{t('Emergency Button')}</Tab>}
                            {patient?.reminders && <Tab>{t('Reminders')}</Tab>}
                            <Tab>{t('Historical')}</Tab>
                            <Tab>{isCaregiver ? t('Nursing Record') : t('Reports')}</Tab>
                            <Tab>{t('Schedule')}</Tab>
                            {/*
                            <Tab>{t('Files')}</Tab>
                            */}
                        </TabList>
                        <TabPanels h="full" position="relative" marginTop="0px">
                            <TabPanel>
                                <DataPersonalPatientProfile patient={patient} />
                            </TabPanel>
                            <TabPanel>
                                <DataMedicalPatientProfile patient={patient} isVisible={tabIndex === 1} />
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
                                    <DataMedicineReminderPatientProfile reminders={patient?.reminders} />
                                </TabPanel>
                            )}
                            <TabPanel>
                                <DataHistoricalPatientProfile patient={patient} />
                            </TabPanel>
                            <TabPanel>
                                <DataReportsPatientProfile patient={patient} reminders={patient?.reminders} />
                            </TabPanel>
                            <TabPanel>
                                <DataSchedulePatientProfile patient={patient} reminders={patient?.reminders} />
                            </TabPanel>
                            {/*
                            <TabPanel>
                                <DataFilesPatientProfile patient={patient} />
                            </TabPanel>
                            */}
                        </TabPanels>
                    </Tabs>
                )}
            </Stack>
        </Box>
    );
};
