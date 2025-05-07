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
	assingCenterAndPatients,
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
import { decodeToken } from '../../../utils/TokenUtils';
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
		onOpen: onOpenRestoreModalUser,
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
	const toast = useToast();
	const { t } = useTranslation();
	
	useEffect(() => {
		let data;
	
		if (userIdSelect !== '' && userIdSelect !== null) {
			if (selectCenter?.role === 'admin') {
				data = {
					...inputLinkCenter,
					userId: userIdSelect,
					centerId: selectCenter.centerId,
				};
			} else {
				data = { ...inputLinkCenter, userId: userIdSelect };
			}
		} else if (userIdRestored !== '' && userIdRestored !== null) {
			data = { ...inputLinkCenter, userId: userIdRestored };
		}
	
		setLinkCenter(data);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [userIdSelect, userIdRestored]);

	const userCreated = async (userData) => {
		const userId = await createUser(userData, selectCenter);
	
		if (!userId) return false;

		const mappedRole =
		['cuidadora', 'familiar', 'fisio'].includes(inputCreateUser.role)
			? 'user'
			: inputCreateUser.role === 'corporacion'
			? 'admin'
			: '';

		setLinkCenter({
		...inputLinkCenter,
		userId,
		role: mappedRole,
		});


		return true;
	};

	const userUpdated = async () => {
		const { password, confPassword } = inputCreateUser;

		if (password !== confPassword)
			return errorToast(
				toast,
				t('Error password'),
				t('Passwords do not match'),
			);

		const updatedUser = await updateUser(inputCreateUser);

		if (!updatedUser) {
			return false;
		}

		return true;
	};

	const onSubmit = async () => {
		setClickOnSubmit(true);
		try {
			const { name, lastname, email, password, role } = inputCreateUser;
	
			if (name.trim() === '' || lastname.trim() === '' || email.trim() === '' || role.trim() === '') {
				return errorToast(toast, t('Empty fields'), t('required fields'));
			}
	
			const checkingEmail = checkEmail(email);
			if (!checkingEmail) {
				return errorToast(toast, t('Incorrect email'), t('valid email'));
			}
	
			if (!isUpdateData && password.trim() === '') {
				return errorToast(toast, t('Empty fields'), t('required fields'));
			}
	
			let register, update;
	
			if (isUpdateData) {
				update = await userUpdated();
				if (!update) return errorToast(toast, t('Error update user'));
			} else {
				if (password !== inputCreateUser.confPassword) {
					return errorToast(toast, t('Error password'), t('Passwords do not match'));
				} else {
					const { confPassword, ...userToSend } = inputCreateUser;
					register = await userCreated(userToSend);
	
					if (!register) {
						return errorToast(toast, t('Error create user'));
					}
				}
			}
	
			if (register) {
				okToast(toast, t('User created'));
			
				const role = inputCreateUser.role;

				if (role === 'administrador') {
					onClose();
					setStep(1);
				} else {
					setStep(2);
				}
				const mappedRole =
					['cuidadora', 'familiar', 'fisio'].includes(inputCreateUser.role)
						? 'user'
						: inputCreateUser.role === 'corporacion'
						? 'admin'
						: '';

				setLinkCenter(prev => ({
					...prev,
					role: mappedRole,
				}));

			} else if (update) {
				okToast(toast, t('User updated'));
				onClose();
			}
	
			setCreateUser(initialCreateUser);
			setIsReload(!isReload);
		} catch (error) {
			if (isUpdateData) {
				errorToast(toast, t('Error update user'));
			} else {
				if (error.message === 'User already exists but is deleted.') {
					let userId = error.data.token;
					userId = decodeToken(userId);
					setUserIdRestored(userId);
	
					onOpenRestoreModalUser();
				} else if (error.message === 'User already exists.') {
					setCreateUser(prevState => ({
						...prevState,
						password: '',
						confPassword: '',
					}));
					return errorToast(toast, t('user with email'));
				} else {
					errorToast(toast, t('Error create user'), error);
				}
			}
		}
	};
	

	const assingToUser = async () => {
		try {
			const result = await assingCenterAndPatients(inputLinkCenter);

			if (result) {
				okToast(toast, t('Correct assignment'));
				setIsReloadCentersByUser(!isReloadCentersByUser);
				setIsReloadPatientsByUser(!isReloadPatientsByUser);

				if (!onCloseStatus) {
					if (inputCreateUser.role === 'corporacion') {
						onClose();
						setStep(1);
					} else {
						setStep(3);
					}
				} else {
					setStep(1);
					onClose();
				}

				setOnCloseStatus(false);
			}
		} catch (error) {
			return errorToast(toast, t('Error assigning center/patients'));
		}
	};

	const onSubmitAssingCenterAndPacients = () => {
		let { userId, centerId, role } = inputLinkCenter;

		if (!role) {
		const inferredRole =
			['cuidadora', 'familiar', 'fisio'].includes(inputCreateUser.role)
			? 'user'
			: inputCreateUser.role === 'corporacion'
			? 'admin'
			: '';
		role = inferredRole;
		setLinkCenter(prev => ({ ...prev, role: inferredRole }));
		}

		if (!userId || !centerId) {
		return errorToast(toast, t('Select center/role'));
		}


		assingToUser();
	};

	const resetInputCreateUser = () => {
		setCreateUser(initialCreateUser);
	};

	console.log("step", step, "role", inputCreateUser.role);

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
												const realRole =
													dataUserUpdate?.role ||
													inputCreateUser.role ||
													inputLinkCenter.role ||
													'';
											
												const mappedRole = ['cuidadora', 'familiar', 'fisio'].includes(realRole)
													? 'user'
													: realRole === 'corporacion'
													? 'admin'
													: '';
											
												setLinkCenter({
													userId: inputLinkCenter.userId,
													centerId: '',
													role: mappedRole,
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
