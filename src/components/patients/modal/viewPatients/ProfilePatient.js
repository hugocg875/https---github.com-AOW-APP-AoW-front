import {
	Stack,
	Tabs,
	TabList,
	Tab,
	TabPanel,
	TabPanels,
	useToast,
	useMediaQuery,
	Select,
	Divider,
} from '@chakra-ui/react';
import { useEffect, useState } from 'react';
import {
	getDataSmartWatchPatient,
	getDataEmergencyButtonRefreshPatient,
	getDataSmartWatchRefreshPatient,
	getDataEmergencyButtonPatient,
} from '../../../../services/PatientServices';
import { errorToast } from '../../../../utils/toast';
import { DataPersonalPatientProfile } from './subcomponents/DataPersonalPatientProfile';
import { DataMedicalPatientProfile } from './subcomponents/DataMedicalPatientProfile';
import { DataSmartwatchPatientProfile } from './subcomponents/DataSmartwatchPatientProfile';
import { DataCameraPatientProfile } from './subcomponents/DataCameraPatientProfile';
import { DataHistoricalPatientProfile } from './subcomponents/DataHistoricalPatientProfile';
import { DataMedicineReminderPatientProfile } from './subcomponents/DataMedicineReminderPatientProfile';
<<<<<<< HEAD
import { DataEmergencyButtonPatientProfile } from './subcomponents/DataEmergencyButtonPatientProfile';
import { useTranslation } from 'react-i18next';
=======
import { DataReportsPatientProfile } from './subcomponents/DataReportsPatientProfile';
>>>>>>> 1f777ab1ee93240c231856866921bb6281737f44

export const ProfilePatient = ({ patient }) => {
	const toast = useToast();
	const [refreshDataPatient, setRefreshDataPatient] = useState(false);
	const [dataPatient, setDataPatient] = useState({});
	const [refreshDataPatientEmergencyButton, setRefreshDataPatientEmergencyButton] = useState(false);
	const [dataPatientEmergencyButton, setDataPatientEmergencyButton] = useState({});
	const [refreshCounter, setRefreshCounter] = useState(90);
	const [selectProfileMenu, setSelectProfileMenu] = useState('personal');
	const [isLargerThanSm] = useMediaQuery('(max-width: 480px)');
    console.log(patient);
	const { t } = useTranslation();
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
	useEffect(() => {
		getDataPatient();
<<<<<<< HEAD
		getDataPatientEmergencyButton() ;
=======
>>>>>>> 1f777ab1ee93240c231856866921bb6281737f44
	}, []);

	const getDataPatient = async () => {
		if (patient?.imei) {
			await getDataSmartWatchPatient(patient?.imei)
				.then(data => {
					setDataPatient(data);
				})
				.catch(() => {
					setDataPatient({});
				});
		}
	};

	const getDataPatientEmergencyButton = async () => {
		if (patient?.imeiEmergencyButton) {
			await getDataEmergencyButtonPatient(patient?.imeiEmergencyButton)
				.then(data => {
					setDataPatientEmergencyButton(data);
				})
				.catch(() => {
					setDataPatientEmergencyButton({});
				});
		}
	};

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

	const hadlerChangeSelect = e => {
		setSelectProfileMenu(e.target.value);
	};

	return (
		<Stack
			gap={5}
			mb={{ base: 0, lg: 5 }}
			// pb={{ base: 5, lg: 10 }}
			direction={'column'}
			w={'100%'}
			h={{ base: 'full', lg: '80vh' }}
		>
			{isLargerThanSm ? (
				<>
					<Stack
						top={0}
						zIndex={10}
						bg="white"
						boxShadow="sm"
					>
<<<<<<< HEAD
						<option value='personal'>{t('Personal')}</option>
                        <option value='medical'>{t('Medical')}</option>
                        {patient?.watchId && (
                            <option value='smartwatch'>Smartwatch</option>
                        )}
                        {patient?.emergencyButtonId && (
                            <option value='emergencybutton'>{t('Emergency Button')}</option>
                        )}
                        {patient?.cameraId && (
                            <option value='camera'>{t('Camera')}</option>
                        )}
                        <option value='medicine'>{t('Reminders')}</option>
                        <option value='historical'>{t('Historical')}</option>
					</Select>
=======
						<Select
							size='sm'
							value={selectProfileMenu}
							onChange={hadlerChangeSelect}

						>
							<option value='personal'>Personales</option>
							<option value='medical'>Médicos</option>
							{patient?.watchId && (
								<option value='smartwatch'>Smartwatch</option>
							)}
							{patient?.cameraId && (
								<option value='camera'>Cámara</option>
							)}
							<option value='medicine'>Recordatorios</option>
							<option value='historical'>Histórico</option>
							<option value='reports'>Informes</option>
						</Select>
					</Stack>
>>>>>>> 1f777ab1ee93240c231856866921bb6281737f44
					<Divider />
					{selectProfileMenu === 'personal' && (
						<DataPersonalPatientProfile patient={patient} />
					)}
					{selectProfileMenu === 'medical' && (
						<DataMedicalPatientProfile patient={patient} />
					)}
					{selectProfileMenu === 'smartwatch' && (
						<DataSmartwatchPatientProfile
							// pb={{ base: 5, lg: 10 }}
							refreschData={refreschData}
							refreshDataPatient={refreshDataPatient}
							refreshCounter={refreshCounter}
							dataPatient={dataPatient}
							patient={patient}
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
					{selectProfileMenu === 'camera' && (
						<DataCameraPatientProfile
							cameraId={patient?.cameraId}
						/>
					)}
					{selectProfileMenu === 'medicine' && (
						<DataMedicineReminderPatientProfile
							reminders={patient?.reminders}
						/>
					)}
					{selectProfileMenu === 'historical' && (
						<DataHistoricalPatientProfile patient={patient} />
					)}
					{selectProfileMenu === 'reports' && (
						<DataReportsPatientProfile patient={patient} />
					)}
				</>
			) : (
				<Tabs size={{ base: 'md', lg: 'lg' }} variant='enclosed'>
<<<<<<< HEAD
					<TabList>
						<Tab>{t('Personal')}</Tab>
						<Tab>{t('Medical')}</Tab>
						{patient?.watchId && <Tab>Smartwatch</Tab>}
						{patient?.emergencyButtonId && <Tab>{t('Emergency Button')}</Tab>}
						{patient?.cameraId && <Tab>{t('Camera')}</Tab>}
						{patient?.reminders && <Tab>{t('Reminders')}</Tab>}
						<Tab>{t('Historical')}</Tab>
=======
					<TabList
						position="sticky"
						top={-5}
						zIndex={10}
						bg="white"
						boxShadow="sm"
						m={0}
						p={0}
					>
						<Tab>Personales</Tab>
						<Tab>Médicos</Tab>
						{patient?.watchId && <Tab>Smartwatch</Tab>}
						{patient?.cameraId && <Tab>Cámara</Tab>}
						{patient?.reminders && <Tab>Recordatorios</Tab>}
						<Tab>Histórico</Tab>
						<Tab>Informes</Tab>
>>>>>>> 1f777ab1ee93240c231856866921bb6281737f44
					</TabList>
					<TabPanels h={'full'} position={'relative'}>
						<TabPanel>
							<DataPersonalPatientProfile patient={patient} />
						</TabPanel>
						<TabPanel h={{ base: '100%' }}>
							<DataMedicalPatientProfile patient={patient} />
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
						{patient?.cameraId && (
							<TabPanel>
								<DataCameraPatientProfile
									cameraId={patient?.cameraId}
								/>
							</TabPanel>
						)}
						{patient?.reminders && (
							<TabPanel>
								<DataMedicineReminderPatientProfile
									reminders={patient?.reminders}
								/>
							</TabPanel>
						)}
						<TabPanel>
							<DataHistoricalPatientProfile patient={patient} />
						</TabPanel>
						<TabPanel>
							<DataReportsPatientProfile patient={patient} />
						</TabPanel>
					</TabPanels>
				</Tabs>
			)}
		</Stack>
	);
};
