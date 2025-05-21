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
import { FormOtherData } from './subcomponents/FormOtherData';
import { FormMedicineReminder } from './subcomponents/FormMedicineReminder';
import { FormDeviceData } from './subcomponents/FormDeviceData';
import { FormGpsFenceData } from './subcomponents/FormGpsFenceData';
import { FormScheduleData } from './subcomponents/FormScheduleData';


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

	// console.log(inputUser, 'inputUser');
	useEffect(() => {
		console.log(inputUser?.country)
		if (inputUser?.country) {
			const loadProvincies = async () => {
				const loadProvincies = await getProvincies(inputUser?.country);
				console.log(loadProvincies)
				setProvincies(loadProvincies);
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
				console.log(loadProvincies, "handleChange")
				setProvincies(loadProvincies);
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
				let tempState = prevState;

				for (let i = 0; i < nameParts.length - 1; i++) {
					// Si la propiedad no existe, inicialízala como un objeto vacío
					if (!tempState[nameParts[i]]) {
						tempState[nameParts[i]] = {};
					}

					// Si la propiedad es una cadena JSON, conviértela en un objeto
					if (typeof tempState[nameParts[i]] === 'string') {
						try {
							tempState[nameParts[i]] = JSON.parse(tempState[nameParts[i]]);
						} catch (error) {
							console.error(`Error al parsear JSON en ${nameParts[i]}:`, error);
							tempState[nameParts[i]] = {}; // Si falla, inicializa como un objeto vacío
						}
					}

					tempState = tempState[nameParts[i]];
				}

				tempState[nameParts[nameParts.length - 1]] = value;

				return { ...prevState };
			});
		} else {
			setInputUser({ ...inputUser, [name]: value });
		}
	};
	// console.log('Datos enviados al backend:', inputUser);
	const registerPatient = async () => {
		try {
			const register = await createPatient(inputUser);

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

	const update = async () => {
		try {
			const updatedUser = {
				...inputUser,
				schedule: JSON.stringify(inputUser.schedule || {}), // 🆕 serializamos el schedule
			};

			const update = await updatePatient(updatedUser);

			if (update) {
				onClose();
				setIsReload(!isReload);
				okToast(toast, t('Patient updated'));
				setInputUser(initiateDataPacient);
			}
		} catch (error) {
			if (error === 'Invalid JSON config.') {
				errorToast(
					toast,
					t('review values'),
					undefined,
					6000,
				);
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
				schedule, // ⬅️ accedemos a schedule
			} = inputUser;

			if (name.trim() === '' || lastname.trim() === '') {
				return errorToast(toast, t('required fields'));
			}

			if (user?.isAdmin && !centerId) {
				return errorToast(toast, t('required fields'));
			}

			const checkingCifDni = checkCifDni(dni);
			if (!checkingCifDni)
				return errorToast(toast, t('incorrect DNI'), t('Valid DNI'));

			if (!user?.isAdmin && !isUpdate) {
				setInputUser(prev => ({
					...prev,
					centerId: selectCenter?.centerId,
				}));
			}

			if (!contactName || !phoneContact || !phoneAlert1 || !phoneAlert2 || !phoneAlertCentral) {
				return onOpenAlert();
			}

			// 🔁 Preparar objeto actualizado con datos de schedule al nivel raíz
			const { schedule: scheduleData, ...rest } = inputUser;

			const updatedInputUser = {
				...rest,
				...(scheduleData && {
					scheduleTimestamp: scheduleData.timestamp || '',
					scheduleType: scheduleData.type || '',
					scheduleCaregiver: scheduleData.caregiver || '',
					scheduleNotes: scheduleData.notes || '',
					scheduleCountry: scheduleData.country || '',
					scheduleProvince: scheduleData.province || '',
					scheduleCity: scheduleData.city || '',
					schedulePostalCode: scheduleData.postalCode || '',
					scheduleAddressLine: scheduleData.addressLine || '',
				}),
				token: localStorage.getItem('token'), // ✅ aquí añades el token explícitamente
			};


			if (isUpdate) {
				await updatePatient(updatedInputUser); // ✅ lo envías con schedule en plano
				onClose();
				setIsReload(!isReload);
				okToast(toast, t('Patient updated'));
				setInputUser(initiateDataPacient);
				setIsUpdate(true);
			} else {
				await createPatient(updatedInputUser);
				onClose();
				okToast(toast, t('Patient created'));
				setIsReload(!isReload);
				setInputUser(initiateDataPacient);
			}
		} catch (error) {
			errorToast(toast, t('Error create patient'), error.message || 'Unknown error');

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
		<>
			{isLargerThanSm ? (
				<>
					<Select
						size='sm'
						value={selectProfileMenu}
						onChange={handleChangeSelect}
					>
						<option value='personal'>{t('Personal')}</option>
						<option value='medical'>{t('Medical')}</option>
						<option value='contact'>{t('Contact')}</option>
						<option value='device'>{t('Device')}</option>
						<option value='medicine'>{t('Reminders')}</option>
						<option value='gpsFence'>{t('GpsFence')}</option>
						<option value='other'>{t('Other')}</option>
						<option value='schedule'>{t('Schedule')}</option>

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
							isVisible={true} // ← se mostrará directamente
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
					{selectProfileMenu === 'gpsFence' && (
						<FormGpsFenceData
							handleChangeUser={handleChangeUser}
							inputUser={inputUser}
						/>
					)}
					{selectProfileMenu === 'schedule' && (
						<FormScheduleData
							inputUser={inputUser}
							setInputUser={setInputUser}
							clickOnSubmit={clickOnSubmit}
						/>
					)}

					{selectProfileMenu === 'other' && (
						<FormOtherData
							handleChangeUser={handleChangeUser}
							inputUser={inputUser}
							clickOnSubmit={clickOnSubmit}
						/>
					)}

				</>
			) : (
				<Tabs isFitted
					variant='enclosed'
					index={tabIndex}
					onChange={index => setTabIndex(index)}>
					<TabList mb='1em'>
						<Tab>{t('Personal')}</Tab>
						<Tab>{t('Medical')}</Tab>
						<Tab>{t('Contact')}</Tab>
						<Tab>{t('Device')}</Tab>
						<Tab>{t('Reminders')}</Tab>
						<Tab>{t('GpsFence')}</Tab>
						<Tab>{t('Schedule')}</Tab>
						<Tab>{t('Other')}</Tab>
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
								isVisible={tabIndex === 1} // index 1 = pestaña "Medical"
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
						<TabPanel>
							<FormGpsFenceData
								handleChangeUser={handleChangeUser}
								inputUser={inputUser}
							/>
						</TabPanel>
						<TabPanel>
							<FormScheduleData
								inputUser={inputUser}
								setInputUser={setInputUser}
								clickOnSubmit={clickOnSubmit}
							/>
						</TabPanel>

						<TabPanel>
							<FormOtherData
								handleChangeUser={handleChangeUser}
								inputUser={inputUser}
								clickOnSubmit={clickOnSubmit}
							/>
						</TabPanel>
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
					{t('Cancel')}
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
		</>
	);
};
