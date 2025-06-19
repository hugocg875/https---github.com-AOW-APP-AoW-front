import { ViewIcon, ViewOffIcon } from '@chakra-ui/icons';
import {
	Box,
	FormControl,
	FormLabel,
	Input,
	InputGroup,
	HStack,
	InputRightElement,
	Stack,
	Button,
	Select,
	Checkbox,
} from '@chakra-ui/react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';


export const FormUserData = ({
	inputCreateUser,
	setCreateUser,
	dataUserUpdate,
	isUpdateData,
	clickOnSubmit,
	setLinkCenter,
	changePassword,
	setChangePassword,
}) => {
	const [showPassword, setShowPassword] = useState(false);
	const { t } = useTranslation();
	const { user } = useSelector(state => state.auth);

	useEffect(() => {
		if (isUpdateData && dataUserUpdate) {
			setCreateUser(prev => ({
				...prev,
				...dataUserUpdate,
				role: dataUserUpdate.role || prev.role
			}));
		}
	}, [dataUserUpdate, isUpdateData, setCreateUser]);

	const handleChange = e => {
		const { name, value } = e.target;
	
		setCreateUser(prev => ({ ...prev, [name]: value }));
	
		if (name === 'role') {
			setLinkCenter(prev => ({ ...prev, role: value }));
		}
	};
	

	const checkValue = (value, isOptional = true) => {
		if (isOptional) return clickOnSubmit && !value;
		return clickOnSubmit && (!value || value.trim() === '');
	};

	return (
		<Stack spacing={8} mx={'auto'} maxW={'lg'} py={12} px={6}>
			{/* <FormControl id='userName'>
				<Stack direction={['column', 'row']} spacing={6}>
					<Center>
						<Avatar
							size='xl'
							src={`/avatars/${inputCreateUser.imageUrl}`}
							bgSize={'cover'}
						></Avatar>
					</Center>
					<Center w='full'>
						<Input
							type='file'
							accept='image/*'
							onChange={handleChange}
							style={{ display: 'none' }}
							id='imageInput'
						/>
						<FormLabel htmlFor='imageInput' w={'full'}>
							<Button
								as='span'
								w='full'
								cursor={'pointer'}
								bg={'teal300'}
								color={'white'}
								transition={'0.5s'}
								_hover={{
									bg: 'gray.600',
									color: 'white',
								}}
							>
								Cargar imagen
							</Button>
						</FormLabel>
					</Center>
				</Stack>
			</FormControl> */}
			<HStack>
				<Box>
					<FormControl
						id='name'
						isRequired
						isInvalid={checkValue(inputCreateUser.name, false)}
					>
						<FormLabel>{t('Name')}:</FormLabel>
						<Input
							name='name'
							type='text'
							errorBorderColor='crimson'
							value={inputCreateUser?.name || ''}
							onChange={handleChange}
						/>
					</FormControl>
				</Box>
				<Box>
					<FormControl
						id='lastname'
						isRequired
						isInvalid={checkValue(inputCreateUser.name, false)}
					>
						<FormLabel>{t('Surnames')}:</FormLabel>
						<Input
							name='lastname'
							type='text'
							errorBorderColor='crimson'
							value={inputCreateUser?.lastname || ''}
							onChange={handleChange}
						/>
					</FormControl>
				</Box>
			</HStack>
			<FormControl
				id='email'
				isRequired
				isInvalid={clickOnSubmit && !inputCreateUser.email}
			>
				<FormLabel>{t('Email')}:</FormLabel>
				<Input
					name='email'
					type='email'
					errorBorderColor='crimson'
					value={inputCreateUser?.email || ''}
					onChange={handleChange}
				/>
			</FormControl>
			<FormControl
				id='role'
				isRequired
				isInvalid={clickOnSubmit && !inputCreateUser.role}
			>
				<FormLabel>{t('Role')}:</FormLabel>
				<Select
					name="role"
					value={inputCreateUser.role ?? ""}
					onChange={handleChange}
				>
					{user?.role === 'corporacion' ? (
						<>
							<option value=""></option>
							<option value="fisio">{t('fisio')}</option>
							<option value="limpiadora">{t('limpiadora')}</option>
							<option value="cuidadora">{t('cuidadora')}</option>
						</>
					) : (
						<>
							<option value=""></option>
							<option value="familiar">{t('familiar')}</option>
							<option value="administrador">{t('administrador')}</option>
							<option value="fisio">{t('fisio')}</option>
							<option value="limpiadora">{t('limpiadora')}</option>
							<option value="cuidadora">{t('cuidadora')}</option>
							<option value="corporacion">{t('corporacion')}</option>
							<option value="medico">{t('medico')}</option>
							<option value="enfermera">{t('enfermera')}</option>
							<option value="auxiliar">{t('auxiliar')}</option>
							<option value="limpiadora">{t('limpiadora')}</option>
						</>
					)}
				</Select>
			</FormControl>

			{isUpdateData && (
				<Checkbox
					isChecked={changePassword}
					onChange={(e) => {
						setChangePassword(e.target.checked);
						if (!e.target.checked) {
							setCreateUser(prev => ({
								...prev,
								password: '',
								confPassword: '',
							}));
						}
					}}
				>
					{t('Change password')}
				</Checkbox>
			)}

			{(!isUpdateData || changePassword) && (
				<>
					<FormControl
						id='password'
						isRequired={!isUpdateData || changePassword}
						isInvalid={
							checkValue(inputCreateUser.password, false) && (!isUpdateData || changePassword)
						}
					>
						<FormLabel>{t('Password')}:</FormLabel>
						<InputGroup>
							<Input
								name='password'
								type={showPassword ? 'text' : 'password'}
								errorBorderColor='crimson'
								value={inputCreateUser?.password || ''}
								onChange={handleChange}
							/>
							<InputRightElement h={'full'}>
								<Button
									variant={'ghost'}
									onClick={() => {
										setShowPassword(showPassword => !showPassword);
									}}
								>
									{showPassword ? <ViewIcon /> : <ViewOffIcon />}
								</Button>
							</InputRightElement>
						</InputGroup>
					</FormControl>
					<FormControl id='confPassword' isRequired={!isUpdateData || changePassword}>
						<FormLabel>{t('Repeat password')}:</FormLabel>
						<InputGroup>
							<Input
								name='confPassword'
								type={showPassword ? 'text' : 'password'}
								errorBorderColor='crimson'
								value={inputCreateUser?.confPassword || ''}
								onChange={handleChange}
							/>
							<InputRightElement h={'full'}>
								<Button
									variant={'ghost'}
									onClick={() => {
										setShowPassword(showPassword => !showPassword);
									}}
								>
									{showPassword ? <ViewIcon /> : <ViewOffIcon />}
								</Button>
							</InputRightElement>
						</InputGroup>
					</FormControl>
				</>
			)}
		</Stack>
	);
};
