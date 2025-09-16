import {
	Flex,
	Box,
	Stack,
	Button,
	useToast,
	useDisclosure,
} from '@chakra-ui/react';
import { useEffect, useState } from 'react';
import { FormUserData } from './subcomponents/FormUserData';
import { useTranslation } from 'react-i18next';
import {
	assignCenterAndPatients,
	createUser,
	updateUser,
} from '../../../services/UserServices';
import { errorToast, okToast } from '../../../utils/toast';
import { checkEmail } from '../../../utils/CheckingData';
import { FormAssingCentersAndPacients } from './subcomponents/FormAssingCentersAndPacients';
import { FormQuestionAddMore } from './subcomponents/FormQuestionAddMore';
import {
	initialCreateUser,
	initialUserCenterLink,
} from '../../../data/initData';
import { RestoreModalUsers } from '../modal/RestoreModalUsers';
import { useSelector } from 'react-redux';


export const FormCreateUser = ({
	onClose,
	isReload,
	setIsReload,
	isUpdateData,
	setIsUpdateData,
	dataUserUpdate,
	setDataUserUpdate,
	step,
	setStep,
	userIdSelect,
	isReloadCentersByUser,
	setIsReloadCentersByUser,
	isReloadPatientsByUser,
	setIsReloadPatientsByUser,
	onCloseStatus,
	setOnCloseStatus,
}) => {
	const {
		isOpen: isOpenRestoreModalUser,
		// onOpenRestoreModalUser eliminado por no uso
		onClose: onCloseRestoreModalUser,
	} = useDisclosure();
	const [inputCreateUser, setCreateUser] = useState({
		...initialCreateUser,
		role: '',
	});
	const [inputLinkCenter, setLinkCenter] = useState(initialUserCenterLink);
	const [selectRadio, setSelectRadio] = useState('all');
	const [userIdRestored, setUserIdRestored] = useState(null);
	const { selectCenter } = useSelector(state => state.selectedCenter);
	const [clickOnSubmit, setClickOnSubmit] = useState(false);
	const [changePassword, setChangePassword] = useState(false);
	const toast = useToast();
	const { t } = useTranslation();


	useEffect(() => {
		// Reescrito con actualización funcional para evitar dependencia de inputLinkCenter
		setLinkCenter(prev => {
			let data = prev;
			if (userIdSelect !== '' && userIdSelect !== null) {
				if (selectCenter?.role === 'admin') {
					data = {
						...prev,
						userId: userIdSelect,
						centerId: selectCenter.centerId,
					};
				} else {
					data = { ...prev, userId: userIdSelect };
				}
			} else if (userIdRestored !== '' && userIdRestored !== null) {
				data = { ...prev, userId: userIdRestored };
			}
			return data;
		});
	}, [userIdSelect, userIdRestored, selectCenter?.centerId, selectCenter?.role]);


	const userCreated = async (userData) => {
		const userId = await createUser(userData, selectCenter);
		if (!userId) return false;
		setLinkCenter({
			...inputLinkCenter,
			userId,
		});
		return userId;
	};

	// ------------------------------------------------------------------------------------
	// FIX: funciones referenciadas en JSX y definidas para compilar
	// ------------------------------------------------------------------------------------
	const onSubmit = async () => {
		try {
			setClickOnSubmit(true);

			if (inputCreateUser?.email && !checkEmail(inputCreateUser.email)) {
				errorToast(toast, t('ERROR'), t('Email not valid'));
				return;
			}

			if (!isUpdateData) {
				const newUserId = await userCreated(inputCreateUser);
				if (!newUserId) return;

				okToast(toast, t('Correct request'), t('User created'));
				setStep(2);
				setClickOnSubmit(false);
				setIsReload && setIsReload(true);
			} else {
				await updateUser(inputCreateUser);
				okToast(toast, t('Correct request'), t('User updated'));
				setIsUpdateData(false);
				setDataUserUpdate({});
				onClose && onClose();
			}
		} catch (e) {
			errorToast(toast, t('ERROR'), e?.message || String(e));
		}
	};

	const onSubmitAssingCenterAndPacients = async () => {
		try {
			await assignCenterAndPatients(inputLinkCenter, selectRadio);
			okToast(toast, t('Correct request'), t('Center assigned'));
			
			setIsReloadCentersByUser && setIsReloadCentersByUser(true);
			setIsReloadPatientsByUser && setIsReloadPatientsByUser(true);

			setStep(3);
		} catch (e) {
			errorToast(toast, t('ERROR'), e?.message || String(e));
		}
	};

	const resetInputCreateUser = () => {
		setCreateUser({ ...initialCreateUser, role: '' });
		setLinkCenter({ ...initialUserCenterLink });
		setSelectRadio('all');
		setClickOnSubmit(false);
		setChangePassword(false);
		setUserIdRestored(null);
	};
	// ------------------------------------------------------------------------------------

	return (
		<>
			<Flex align={'center'} justify={'center'}>
				<Stack spacing={8} mx={'auto'} maxW={'lg'}>
					<Box rounded={'lg'} bg={'white'} p={3}>
						{step === 1 ? (
							<FormUserData
								inputCreateUser={inputCreateUser}
								setCreateUser={setCreateUser}
								dataUserUpdate={dataUserUpdate}
								isUpdateData={isUpdateData}
								clickOnSubmit={clickOnSubmit}
								setLinkCenter={setLinkCenter}
								changePassword={changePassword}
								setChangePassword={setChangePassword}
							/>
						) : step === 2 ? (
							<FormAssingCentersAndPacients
								inputLinkCenter={inputLinkCenter}
								setLinkCenter={setLinkCenter}
								selectRadio={selectRadio}
								setSelectRadio={setSelectRadio}
								userRole={
									dataUserUpdate?.role ||
									inputCreateUser.role ||
									inputLinkCenter.role ||
									''
								}
								setCreateUser={setCreateUser}
							/>
						) : (
							step === 3 && <FormQuestionAddMore />
						)}
						
						<Flex
							w='100%'
							justifyContent={
								step === 1 ? 'right' : 'space-between'
							}
							gap={4}
						>
							{userIdSelect && isUpdateData && (
								<Button
									size='lg'
									w={'100%'}
									bg={'red'}
									color={'white'}
									transition={'0.5s'}
									_hover={{
										bg: 'gray.600',
										color: 'white',
									}}
									onClick={() => {
										isUpdateData && setIsUpdateData(false);
										setDataUserUpdate({});
										onClose();
									}}
								>
									{t('Cancel')}
								</Button>
							)}
							{step === 1 && !isUpdateData ? (
								<Button
									loadingText='Submitting'
									size='lg'
									w={'100%'}
									bg={'teal300'}
									transition={'0.5s'}
									_hover={{
										bg: 'gray.600',
										color: 'white',
									}}
									color={'white'}
									onClick={() => onSubmit()}
								>
									{t('Following')}
								</Button>
							) : step === 1 && isUpdateData ? (
								<>
									<Button
										loadingText='Submitting'
										size='lg'
										w={'100%'}
										bg={'teal300'}
										transition={'0.5s'}
										_hover={{
											bg: 'gray.600',
											color: 'white',
										}}
										color={'white'}
										onClick={() => onSubmit()}
									>
										{t('Update')}
									</Button>
								</>
							) : step === 2 ? (
								<>
									<Button
										loadingText='Submitting'
										size='lg'
										w={'100%'}
										bg={'teal300'}
										color={'white'}
										transition={'0.5s'}
										_hover={{
											bg: 'gray.600',
											color: 'white',
										}}
										onClick={() => {
											onSubmitAssingCenterAndPacients();
											setSelectRadio('all');
										}}
									>
										{t('Assign center')}
									</Button>
								</>
							) : (
								step === 3 && (
									<>
										<Button
											loadingText='Submitting'
											size='lg'
											w={'100%'}
											bg={'teal300'}
											color={'white'}
											transition={'0.5s'}
											_hover={{
												bg: 'gray.600',
												color: 'white',
											}}
											onClick={() => {

												setLinkCenter({
													userId: inputLinkCenter.userId,
													centerId: '',
													patients: [],
													viewAll: true,
												});
												setStep(2);
											}}
										>
											{t('Assign another center')}
										</Button>

										<Button
											loadingText='Submitting'
											size='lg'
											w={'80%'}
											bg={'teal300'}
											color={'white'}
											transition={'0.5s'}
											_hover={{
												bg: 'gray.600',
												color: 'white',
											}}
											onClick={() => {
												onClose();
												setStep(1);
											}}
										>
											{t('Close')}
										</Button>
									</>
								)
							)}
						</Flex>
					</Box>
				</Stack>
			</Flex>
			{isOpenRestoreModalUser && (
				<RestoreModalUsers
					isOpen={isOpenRestoreModalUser}
					onCloseRestoreModalUser={onCloseRestoreModalUser}
					onCloseFormCreateUserModal={onClose}
					inputCreateUser={inputCreateUser}
					userIdRestored={userIdRestored}
					isReload={isReload}
					setIsReload={setIsReload}
					setStep={setStep}
					resetInputCreateUser={resetInputCreateUser}
				/>
			)}
		</>
	);
};
