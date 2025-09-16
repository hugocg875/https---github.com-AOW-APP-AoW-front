import { useState, useEffect } from 'react';
import {
	Button,
	ButtonGroup,
	Tab,
	TabList,
	TabPanel,
	TabPanels,
	Tabs,
	useDisclosure,
	useToast,
	Select,
	Divider,
	useMediaQuery,
	Box
} from '@chakra-ui/react';
import { checkCifDni } from '../../../utils/CheckingData';
import { initiateDataPacient } from '../../../data/initData';
import { errorToast, okToast } from '../../../utils/toast';
import { useTranslation } from 'react-i18next';
import {
	createPatient,
	updatePatient,
} from '../../../services/PatientServices';
import { AlertNotContactNotPhoneAlertPatient } from './subcomponents/AlertNotContactNotPhoneAlertPatient';
import { useSelector } from 'react-redux';
import { getCities } from '../../../services/getCities';
import { getProvincies } from '../../../services/getProvincies';
import { RestoreModalPatients } from '../modal/RestoreModalPatients';
import { decodeToken } from '../../../utils/TokenUtils';
import { FormDataPacient } from './subcomponents/FormDataPacient';
import { FormMedicalData } from './subcomponents/FormMedicalData';
import { FormContactData } from './subcomponents/FormContactData';
// import { FormOtherData } from './subcomponents/FormOtherData';
import { FormMedicineReminder } from './subcomponents/FormMedicineReminder';
import { FormDeviceData } from './subcomponents/FormDeviceData';
import { FormGpsFenceData } from './subcomponents/FormGpsFenceData';
// import { FormScheduleData } from './subcomponents/FormScheduleData';

const ENABLE_GEOFENCE = process.env.REACT_APP_FEATURE_GEOFENCE === 'true';

export const FormCreatePatient = ({
	onClose,
	inputUser,
	setInputUser,
	isUpdate,
	setIsUpdate,
	isReload,
	setIsReload,
	updatePatients,
}) => {
	const {
		isOpen: isOpenAlert,
		onOpen: onOpenAlert,
		onClose: onCloseAlert,
	} = useDisclosure();
	const {
		isOpen: isOpenRestoreModalPatient,
		onOpen: onOpenRestoreModalPatient,
		onClose: onCloseRestoreModalPatient,
	} = useDisclosure();
	const [tabIndex, setTabIndex] = useState(0);
	const toast = useToast();

	// Si Geofence está desactivado y el índice apunta a esa pestaña, reajustar
	useEffect(() => {
	if (!ENABLE_GEOFENCE && tabIndex > 4) setTabIndex(4);
	}, [tabIndex]);
	const { user } = useSelector(state => state.auth);
	const { selectCenter } = useSelector(state => state.selectedCenter);
	const [cities, setCities] = useState([]);
	const [provincies, setProvincies] = useState([]);
	const [patientIdRestored, setPatientIdRestored] = useState(null);
	const [clickOnSubmit, setClickOnSubmit] = useState(false);
	const [selectProfileMenu, setSelectProfileMenu] = useState('personal');
	const [isLargerThanSm] = useMediaQuery('(max-width: 480px)');
	const { t } = useTranslation();


	useEffect(() => {
		if (inputUser?.province) {
			const loadCities = async () => {
				const loadCities = await getCities(inputUser?.province);
				setCities(loadCities);
			};
			loadCities();
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [inputUser?.province]);

	useEffect(() => {
		if (inputUser?.country) {
			const loadProvincies = async () => {
				const loadProvincies = await getProvincies(inputUser?.country);
				const sortedProvincies = loadProvincies.sort((a, b) =>
					a.name.localeCompare(b.name)
				);
				setProvincies(sortedProvincies);
			};
			loadProvincies();
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [inputUser?.country]);

	const handleChangeUser = e => {
		if (e.target.type === 'select-one' && e.target.name === 'province') {
			const loadCities = async () => {
				const loadCities = await getCities(e.target.value);
				setCities(loadCities);
			};
			loadCities();
		}

		if (e.target.type === 'select-one' && e.target.name === 'country') {
			const loadProvincies = async () => {
				const loadProvincies = await getProvincies(e.target.value);
				const sortedProvincies = loadProvincies.sort((a, b) =>
					a.name.localeCompare(b.name)
				);
				setProvincies(sortedProvincies);
				setCities([]);
			};
			loadProvincies();
		}

		const { name, value } = e.target;

		if (name === 'birthdate') {
			const selectedDate = new Date(value);
			const currentDate = new Date();

			if (selectedDate > currentDate) {
				errorToast(
					toast,
					t('Error date b'),
				);
				return;
			}
		}

		const nameParts = name.split('.');

		if (nameParts.length > 1) {
		setInputUser(prevState => {
			const newState = { ...prevState };
			let temp = newState;
			for (let i = 0; i < nameParts.length - 1; i++) {
			const key = nameParts[i];
			temp[key] = typeof temp[key] === 'object' && temp[key] !== null ? { ...temp[key] } : {};
			temp = temp[key];
			}
			temp[nameParts.at(-1)] = value;
			return newState;
		});
		}
		else {
			setInputUser({ ...inputUser, [name]: value });
		}
	};

	const registerPatient = async () => {
		try {
			const cleanedPatient = {
				...inputUser,
				initiateDate: inputUser.initiateDate?.trim() ? inputUser.initiateDate : null,
				finallyDate: inputUser.finallyDate?.trim() ? inputUser.finallyDate : null,
			};
			const register = await createPatient(cleanedPatient);

			if (register) {
				onClose();
				okToast(toast, t('Patient created'));
				setIsReload(!isReload);
				setInputUser(initiateDataPacient);
			}
		} catch (error) {
			const { message } = error;
			if (message === t('Patient created and deleted')) {
				const patientId = decodeToken(error.data.token);
				setPatientIdRestored(patientId);
				onOpenRestoreModalPatient();
			} else {
				return errorToast(
					toast,
					t('Error create patient'),
					error.message,
				);
			}
		}
	};

	const update = async (payloadFromSubmit = null) => {
		try {
			const payload = payloadFromSubmit
				? { ...payloadFromSubmit }
				: { ...inputUser };

			if (!(payload.photoPatient instanceof File)) {
				delete payload.photoPatient;
			}

			if (payload.defaultValueAlarmConfig && typeof payload.defaultValueAlarmConfig === 'object') {
				payload.defaultValueAlarmConfig = JSON.stringify(payload.defaultValueAlarmConfig);
			}

			const result = await updatePatient(payload, inputUser.patientId);
				// Después de un update exitoso refresca la ficha
				if (typeof window !== 'undefined' && window.dispatchEvent) {
					window.dispatchEvent(new CustomEvent('patient-updated', {
						detail: { patientId: inputUser.patientId }
					}));
				}

			if (result !== undefined && result !== null) {
				okToast(toast, t('Patient updated'));
				// Fuerza recarga para actualizar la foto con la nueva URL
				setIsReload(!isReload);
				// Si el backend devuelve la nueva URL, actualiza el estado local
				if (result.url) {
					setInputUser(prev => ({
						...prev,
						photoPatient: result.url,
					}));
				}
			}
		} catch (error) {
			console.error('[ERROR] updatePatient', error);
			if (error === 'Invalid JSON config.') {
				errorToast(toast, t('review values'), undefined, 6000);
				setIsUpdate(true);
			} else {
				errorToast(toast, t('Error update patient'));
				setIsUpdate(true);
			}
		}
	};

	const onSubmit = async () => {
		setClickOnSubmit(true);
		try {
			const {
				name,
				lastname,
				dni,
				contactName,
				phoneContact,
				centerId,
				phoneAlert1,
				phoneAlert2,
				phoneAlertCentral,
			} = inputUser;
			if (name.trim() === '' || lastname.trim() === '') {
				return errorToast(
					toast,
					t('required fields'),
				);
			}
			if (user?.isAdmin && !centerId) {
				return errorToast(
					toast,
					t('required fields'),
				);
			}
			const checkingCifDni = checkCifDni(dni);
			if (!checkingCifDni)
				return errorToast(
					toast,
					t('incorrect DNI'),
					t('Valid DNI'),
				);

			if (!user?.isAdmin && !isUpdate) {
				setInputUser({
					...inputUser,
					centerId: selectCenter?.centerId,
				});
			}

			if (
				!contactName ||
				!phoneContact ||
				!phoneAlert1 ||
				!phoneAlert2 ||
				!phoneAlertCentral
			) {
				return onOpenAlert();
			}

			if (isUpdate) {
				const payload = { ...inputUser };

				if (!(payload.photoPatient instanceof File)) {
					delete payload.photoPatient;
				}

				if (payload.defaultValueAlarmConfig && typeof payload.defaultValueAlarmConfig === 'object') {
					payload.defaultValueAlarmConfig = JSON.stringify(payload.defaultValueAlarmConfig);
				}
				await update(payload);
				setIsUpdate(true);
			}
			else {
				await registerPatient();
			}
		} catch (error) {
			errorToast(toast, t('Error create patient'), error);
		}
	};

	const handleChangeSelect = e => {
		setSelectProfileMenu(e.target.value);
	};

	const handleClose = () => {
		updatePatients();
		onClose();
		setInputUser(initiateDataPacient);
		setIsUpdate();
	};

	return (
		<Box
			bg="#fbf9f1"
			borderRadius="xl"
			p={6}
			w="100%"
			minH="80vh"
		>
			{isLargerThanSm ? (
				<>
					<Select
						size='sm'
						value={selectProfileMenu ?? ""}
						onChange={handleChangeSelect}
					>
						<option value='personal'>{t('Personal')}</option>
						<option value='medical'>{t('Medical')}</option>
						<option value='contact'>{t('Contact')}</option>
						<option value='device'>{t('Device')}</option>
						<option value='medicine'>{t('Reminders')}</option>
						{ENABLE_GEOFENCE && <option value='gpsFence'>{t('GpsFence')}</option>}
						{/* <option value='other'>{t('Other')}</option> */}
						{/* <option value='schedule'>{t('Schedule')}</option> */}
					</Select>
					<Divider />
					{selectProfileMenu === 'personal' && (
						<FormDataPacient
							handleChangeUser={handleChangeUser}
							inputUser={inputUser}
							cities={cities}
							provincies={provincies}
							clickOnSubmit={clickOnSubmit}
						/>
					)}
					{selectProfileMenu === 'medical' && (
						<FormMedicalData
							handleChangeUser={handleChangeUser}
							setInputUser={setInputUser}
							inputUser={inputUser}
							clickOnSubmit={clickOnSubmit}
							isVisible={true}
						/>
					)}
					{selectProfileMenu === 'contact' && (
						<FormContactData
							handleChangeUser={handleChangeUser}
							inputUser={inputUser}
							clickOnSubmit={clickOnSubmit}
						/>
					)}
					{selectProfileMenu === 'device' && (
						<FormDeviceData
							handleChangeUser={handleChangeUser}
							inputUser={inputUser}
							clickOnSubmit={clickOnSubmit}
						/>
					)}
					{selectProfileMenu === 'medicine' && (
						<FormMedicineReminder
							inputUser={inputUser}
							setInputUser={setInputUser}
						/>
					)}
					{ENABLE_GEOFENCE && selectProfileMenu === 'gpsFence' && (
						<FormGpsFenceData
							handleChangeUser={handleChangeUser}
							inputUser={inputUser}
						/>
					)}
					{/* selectProfileMenu === 'schedule' && (
						<FormScheduleData
							inputUser={inputUser}
							setInputUser={setInputUser}
							clickOnSubmit={clickOnSubmit}
						/>
					)} */}
					{/* {selectProfileMenu === 'other' && (
						<FormOtherData
							handleChangeUser={handleChangeUser}
							inputUser={inputUser}
							clickOnSubmit={clickOnSubmit}
						/>
					)} */}
				</>
			) : (
				<Tabs
					isFitted
					variant='enclosed'
					index={tabIndex}
					onChange={index => setTabIndex(index)}
				>
					<TabList mb='1em'>
						<Tab>{t('Personal')}</Tab>
						<Tab>{t('Medical')}</Tab>
						<Tab>{t('Contact')}</Tab>
						<Tab>{t('Device')}</Tab>
						<Tab>{t('Reminders')}</Tab>
						{ENABLE_GEOFENCE && <Tab>{t('GpsFence')}</Tab>}
						{/* <Tab>{t('Schedules')}</Tab> */}
						{/* <Tab>{t('Other')}</Tab> */}
					</TabList>
					<TabPanels minH={'60vh'}>
						<TabPanel>
							<FormDataPacient
								handleChangeUser={handleChangeUser}
								inputUser={inputUser}
								cities={cities}
								provincies={provincies}
								clickOnSubmit={clickOnSubmit}
							/>
						</TabPanel>
						<TabPanel>
							<FormMedicalData
								handleChangeUser={handleChangeUser}
								setInputUser={setInputUser}
								inputUser={inputUser}
								clickOnSubmit={clickOnSubmit}
								isVisible={tabIndex === 1}
							/>
						</TabPanel>
						<TabPanel>
							<FormContactData
								handleChangeUser={handleChangeUser}
								inputUser={inputUser}
								clickOnSubmit={clickOnSubmit}
							/>
						</TabPanel>
						<TabPanel>
							<FormDeviceData
								handleChangeUser={handleChangeUser}
								inputUser={inputUser}
								clickOnSubmit={clickOnSubmit}
							/>
						</TabPanel>
						<TabPanel>
							<FormMedicineReminder
								inputUser={inputUser}
								setInputUser={setInputUser}
							/>
						</TabPanel>
						{ENABLE_GEOFENCE && (
							<TabPanel>
								<FormGpsFenceData
									handleChangeUser={handleChangeUser}
									inputUser={inputUser}
								/>
							</TabPanel>
						)}
						{/* <TabPanel>
							<FormScheduleData
								handleChangeUser={handleChangeUser}
								inputUser={inputUser}
								setInputUser={setInputUser}
								clickOnSubmit={clickOnSubmit}
							/>
						</TabPanel> */}
						{/* <TabPanel>
							<FormOtherData
								handleChangeUser={handleChangeUser}
								inputUser={inputUser}
								clickOnSubmit={clickOnSubmit}
							/>
						</TabPanel> */}
					</TabPanels>
				</Tabs>
			)}

			<ButtonGroup my={5} w='100%'>
				<Button
					w={'100%'}
					onClick={handleClose}
					colorScheme='red'
					variant='redAow'
				>
					{t('Close')}
				</Button>
				<Button
					w={'100%'}
					colorScheme='redAow'
					variant='teal300'
					onClick={() => onSubmit()}
				>
					{isUpdate ? t('Update') : t('Save')}
				</Button>
			</ButtonGroup>
			<AlertNotContactNotPhoneAlertPatient
				isOpen={isOpenAlert}
				onClose={onCloseAlert}
				registerPatient={registerPatient}
				isUpdate={isUpdate}
				updatePatient={update}
			/>
			<RestoreModalPatients
				isOpen={isOpenRestoreModalPatient}
				onCloseRestoreModalPatient={onCloseRestoreModalPatient}
				onCloseFormCreatePatientModal={onClose}
				patientIdRestored={patientIdRestored}
				inputUser={inputUser}
				isReload={isReload}
				setIsReload={setIsReload}
			/>
		</Box>
	);
};
