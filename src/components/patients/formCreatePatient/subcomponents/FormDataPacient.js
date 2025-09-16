import {
	Flex,
	FormControl,
	FormLabel,
	HStack,
	Input,
	Stack,
	Select,
	Avatar,
	Button,
	VStack,
	useToast,
	Box,
	Text,
} from '@chakra-ui/react';
import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { getAllCenter } from '../../../../services/CenterServices';
import { getCountries } from '../../../../services/getCountries';
import { errorToast } from '../../../../utils/toast';
import { useTranslation } from 'react-i18next';
import axios from 'axios';

export const FormDataPacient = ({
	handleChangeUser,
	inputUser,
	cities,
	provincies,
	clickOnSubmit,
}) => {
	const toast = useToast();
	const { user } = useSelector(state => state.auth);
	const { t } = useTranslation();
	const [allCenters, setAllCenters] = useState([]);
	const [countries, setCountries] = useState([]);
	const [zonas, setZonas] = useState([]);
	const [plantas, setPlantas] = useState([]);
	const [habitaciones, setHabitaciones] = useState([]);
	const [camas, setCamas] = useState([]);

	const [maxDate, setMaxDate] = useState('');
	const [cacheBuster, setCacheBuster] = useState(Date.now());

	// Construir la URL de la foto del paciente con cache busting real
	const getPatientImageUrl = () => {
	let url;

	if (inputUser?.photoPatient?.url) {
		url = inputUser.photoPatient.url;
	} else if (
		Array.isArray(inputUser?.photoPatient) &&
		inputUser.photoPatient.length > 0 &&
		inputUser.photoPatient[0]?.url
	) {
		url = inputUser.photoPatient[0].url;
	} else if (typeof inputUser?.photoPatient === "string" && inputUser.photoPatient !== "") {
		url = `https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/${inputUser.photoPatient}`;
	} else {
		// ⬇️ sin foto conocida -> usa siempre la default (nada de <DNI>.png)
		url = 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';
	}

	const param = inputUser?.photoUpdatedAt
		? new Date(inputUser.photoUpdatedAt).getTime()
		: cacheBuster;

	return `${url}?v=${param}`;
	};

	const [selectedImage, setSelectedImage] = useState(getPatientImageUrl());

	useEffect(() => {
		setSelectedImage(getPatientImageUrl());
		// eslint-disable-next-line
	}, [inputUser?.dni, inputUser?.photoUpdatedAt]);

	useEffect(() => {
		const AllCenters = async () => {
			const centers = await getAllCenter();
			setAllCenters(centers);
		};

		if (user?.isAdmin) {
			AllCenters();
		}
	}, [user?.isAdmin]);

	useEffect(() => {
		const loadCountries = async () => {
			try {
				const loadedCountries = await getCountries();
				if (loadedCountries) {
					setCountries(loadedCountries);
				} else {
					console.error(t('Countries not loaded'));
				}
			} catch (error) {
				console.error(t('Error loading countries'), error);
			}
		};

		loadCountries();
	}, [t]);

	useEffect(() => {
		const today = new Date();

		const year = today.getFullYear();
		const month = ('0' + (today.getMonth() + 1)).slice(-2);
		const day = ('0' + today.getDate()).slice(-2);
		const currentDate = `${year}-${month}-${day}`;

		setMaxDate(currentDate);
	}, []);

	useEffect(() => {
		if (!inputUser?.centerId || !allCenters?.length) return;

		const selectedCenter = allCenters.find(
			center => center.centerId === inputUser.centerId
		);

		const centerName = selectedCenter?.name;

		if (!centerName) return;

		axios
			.get(`/api/builds/full/${encodeURIComponent(centerName)}`)
			.then(res => {
				setZonas(res.data.zonas || []);
				setPlantas(res.data.plantas || []);
				setHabitaciones(res.data.habitaciones || []);
				setCamas(res.data.camas || []);
			})
			.catch(err => console.error("Error al cargar estructura:", err));
	}, [inputUser?.centerId, allCenters]);

	const checkValue = (value, isOptional = true) => {
		if (isOptional) return clickOnSubmit && !value;
		return clickOnSubmit && (!value || value.trim() === '');
	};

	const handleImageChange = e => {
		if (e.target.type === 'file') {
			const file = e.target.files[0];
			const fileName = file?.name.toLowerCase();
			const reader = new FileReader();

			reader.onload = function (e) {
				setSelectedImage(e.target.result);
			};

			reader.readAsDataURL(file);

			if (!fileName.endsWith('.jpg') && !fileName.endsWith('.png')) {
				return errorToast(toast, 'Solo se permite imagen .png o .jpg');
			}

			if (file.size > 10 * 1024 * 1024) {
				return errorToast(toast, 'La imagen es demasiado grande. Máximo 10 MB.');
			}
			handleChangeUser({ target: { name: 'photoPatient', value: file } });

			// Cada vez que cambias imagen, fuerza cache busting local
			setCacheBuster(Date.now());
		}
	};

	return (
		<Flex
			gap={{ base: 2, xl: 5 }}
			flexDirection={'column'}
			alignItems={'center'}
		>
			<FormControl id='photoPatient' w='30%'>
				<VStack
					direction={['column', 'row']}
					justify={'center'}
					alignItems={'center'}
					spacing={1}
				>
					<Box>
						<Avatar size='2xl' src={selectedImage}
							bgSize={'cover'}
							onError={e => {
								e.target.src = 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';
							}}
						/>
					</Box>
					<Stack
						w={{ base: '100%', xl: '50%' }}
						direction={'row'}
						justify={'center'}
						alignItems={'center'}
						spacing={2}
					>
						<Input
							type='file'
							accept='image/*'
							onChange={handleImageChange}
							style={{ display: 'none' }}
							id='photoPatient'
						/>
						<FormLabel htmlFor='photoPatient' mb="0">
							<Button
								as='span'
								w='150px'
								cursor={'pointer'}
								bg={'teal.300'}
								transition={'0.5s'}
								color={'white'}
								fontWeight="bold"
								fontSize="md"
								borderRadius="md"
								_hover={{ bg: 'gray.600' }}
							>
								{t('Load photo')}
							</Button>
						</FormLabel>
						<Button
							minW="150px"
							px={4}
							bg="red"
							color="white"
							fontWeight="bold"
							fontSize="md"
							borderRadius="md"
							ml={2}
							whiteSpace="normal"
							_hover={{ bg: "red", opacity: 0.8 }}
							onClick={() => {
								setSelectedImage('https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png');
								handleChangeUser({ target: { name: 'photoPatient', value: null } });
								setCacheBuster(Date.now());
							}}
							isDisabled={selectedImage.includes('default.png')}
						>
							{t('Delete photo')}
						</Button>
					</Stack>
					<Text fontSize="sm" color="gray.500" textAlign="center">
						{t('Image PNG JPG')}
					</Text>
				</VStack>
			</FormControl>


			<HStack w={'100%'}>
				<Stack flexDirection={'row'} w={'100%'}>
					<FormControl
						isRequired
						isInvalid={checkValue(inputUser?.dni, false)}
					>
						<FormLabel htmlFor='dni' fontWeight={'normal'}>
							{t('ID')}
						</FormLabel>
						<Input
							id='dni'
							name='dni'
							errorBorderColor='crimson'
							value={inputUser?.dni ?? ""}
							onChange={handleChangeUser}
						/>
					</FormControl>
					<FormControl
						isRequired
						isInvalid={checkValue(inputUser?.name, false)}
					>
						<FormLabel htmlFor='name' fontWeight={'normal'}>
							{t('Name')}
						</FormLabel>
						<Input
							id='name'
							name='name'
							errorBorderColor='crimson'
							value={inputUser?.name ?? ""}
							onChange={handleChangeUser}
						/>
					</FormControl>
				</Stack>
				<Stack flexDirection={'row'} w={'50%'}>
					<FormControl
						isRequired
						isInvalid={checkValue(inputUser?.lastname, false)}
					>
						<FormLabel htmlFor='lastname' fontWeight={'normal'}>
							{t('Surname')}
						</FormLabel>
						<Input
							id='lastname'
							name='lastname'
							errorBorderColor='crimson'
							value={inputUser?.lastname ?? ""}
							onChange={handleChangeUser}
						/>
					</FormControl>
				</Stack>
			</HStack>

			<Stack w={'100%'} direction={{ base: 'column', md: 'row' }}>
				<Stack
					direction={{ base: 'column', sm: 'row' }}
					w={{ base: '100%', md: '50%' }}
				>
					<FormControl>
						<FormLabel htmlFor='birthdate' fontWeight={'normal'}>
							{t('Birthdate')}
						</FormLabel>
						<Input
							id='birthdate'
							name='birthdate'
							type='date'
							value={inputUser?.birthdate ?? ""}
							onChange={handleChangeUser}
							max={maxDate}
						/>
					</FormControl>

					<FormControl>
						<FormLabel htmlFor='sex' fontWeight={'normal'}>
							{t('Sex')}
						</FormLabel>
						<Select
							id='sex'
							name='sex'
							placeholder={t('Select an option')}
							value={inputUser?.sex ?? ""}
							onChange={handleChangeUser}
						>
							<option value={'hombre' ?? ""}>{t('Man')}</option>
							<option value={'mujer' ?? ""}>{t('Women')}</option>
						</Select>
					</FormControl>
				</Stack>

				<Stack flexDirection={'row'} w={{ base: '100%', md: '50%' }}>
					<FormControl>
						<FormLabel htmlFor='phone' fontWeight={'normal'}>
							{t('Phone')}
						</FormLabel>
						<Input
							id='phone'
							name='phone'
							value={inputUser?.phone ?? ""}
							onChange={handleChangeUser}
						/>
					</FormControl>

					<FormControl>
						<FormLabel htmlFor='email' fontWeight={'normal'}>
							{t('Email')}
						</FormLabel>
						<Input
							id='email'
							name='email'
							value={inputUser?.email ?? ""}
							onChange={handleChangeUser}
						/>
					</FormControl>
				</Stack>
			</Stack>
			<Stack w={'100%'} direction={{ base: 'column', md: 'row' }}>
				<Stack flexDirection={'row'} w={{ base: '100%', md: '50%' }}>
					<FormControl>
						<FormLabel htmlFor='address' fontWeight={'normal'}>
							{t('Address')}
						</FormLabel>
						<Input
							id='address'
							name='address'
							value={inputUser?.address ?? ""}
							onChange={handleChangeUser}
						/>
					</FormControl>
				</Stack>
				<Stack
					direction={{ base: 'column', sm: 'row' }}
					w={{ base: '100%', md: '50%' }}
				>
					<FormControl id='country'>
						<FormLabel>{t('Country')}</FormLabel>
						<Select
							name='country'
							onChange={handleChangeUser}
							value={inputUser?.country ?? ""}
						>
							<option value={'' ?? ""}>{''}</option>
							{countries.map(country => (
								<option
									key={country?.id}
									value={country?.id ?? ""}
								>
									{country?.name}
								</option>
							))}
						</Select>
					</FormControl>
					<FormControl id='province'>
						<FormLabel>{t('Province')}</FormLabel>
						<Select
							name='province'
							value={inputUser?.province ?? ""}
							isDisabled={inputUser?.country === ''}
							onChange={handleChangeUser}
						>
							<option value={'' ?? ""}>{''}</option>
							{provincies?.map(province => (
								<option key={province?.id} value={province?.id ?? ""}>
									{province?.name}
								</option>
							))}
						</Select>
					</FormControl>
					<FormControl id='city'>
						<FormLabel>{t('City')}</FormLabel>
						<Select
							name='city'
							value={inputUser?.city ?? ""}
							isDisabled={inputUser?.province === ''}
							onChange={handleChangeUser}
						>
							<option value={'' ?? ""}>{''}</option>
							{cities?.map(city => (
								<option key={city?.id} value={city?.id ?? ""}>
									{city?.name}
								</option>
							))}
						</Select>
					</FormControl>
					<FormControl id='postalCode'>
						<FormLabel>{t('Postal code')}</FormLabel>
						<Input
							name='postalCode'
							type='text'
							value={inputUser?.postalCode ?? ""}
							onChange={handleChangeUser}
						/>
					</FormControl>
				</Stack>
			</Stack>
			<Stack direction={{ base: 'column', md: 'row' }} w={'100%'}>
				<FormControl>
					<FormLabel htmlFor='inss' fontWeight={'normal'}>
						{t('N social security')}
					</FormLabel>
					<Input
						id='inss'
						name='inss'
						value={inputUser?.inss ?? ""}
						onChange={handleChangeUser}
					/>
				</FormControl>
				<FormControl>
					<FormLabel htmlFor='privateInsurance' fontWeight={'normal'}>
						{t('N private security')}
					</FormLabel>
					<Input
						id='privateInsurance'
						name='privateInsurance'
						value={inputUser?.privateInsurance ?? ""}
						onChange={handleChangeUser}
					/>
				</FormControl>
				<FormControl>
					<FormLabel htmlFor='medicalHistory' fontWeight={'normal'}>
						{t('N Historical')}
					</FormLabel>
					<Input
						id='medicalHistory'
						name='medicalHistory'
						value={inputUser?.medicalHistory ?? ""}
						onChange={handleChangeUser}
					/>
				</FormControl>
			</Stack>

			{user?.isAdmin && (
				<FormControl
					isRequired
					isInvalid={clickOnSubmit && !inputUser?.centerId}
				>
					<FormLabel htmlFor='centerId' fontWeight={'normal'}>
						{t('Assign center')}
					</FormLabel>
					<Select
						placeholder={t('Select center')}
						value={inputUser?.centerId ?? ""}
						id='centerId'
						name='centerId'
						errorBorderColor='crimson'
						onChange={handleChangeUser}
					>
						{allCenters.map(center => (
							<option
								key={center?.centerId}
								value={center?.centerId ?? ""}
							>
								{center.name}
							</option>
						))}
					</Select>

					<Stack direction={{ base: 'column', md: 'row' }} w="100%">
						<FormControl>
							<FormLabel>{t('Zones')}</FormLabel>
							<Select
								name="zona"
								placeholder={t('Select a zone')}
								value={inputUser?.zona ?? ""}
								onChange={handleChangeUser}
							>
								{zonas.map(z => (
								<option key={z} value={z ?? ""}>{z}</option>
								))}
							</Select>
						</FormControl>

						<FormControl>
							<FormLabel>{t('Floors')}</FormLabel>
							<Select
								name="planta"
								placeholder={t('Select a floor')}
								value={inputUser?.planta ?? ""}
								onChange={handleChangeUser}
							>
								{plantas.map(p => (
								<option key={p} value={p ?? ""}>{p}</option>
								))}
							</Select>
						</FormControl>

						<FormControl>
							<FormLabel>{t('Rooms')}</FormLabel>
							<Select
								name="habitacion"
								placeholder={t('Select a room')}
								value={inputUser?.habitacion ?? ""}
								onChange={handleChangeUser}
							>
								{habitaciones.map(h => (
								<option key={h} value={h ?? ""}>{h}</option>
								))}
							</Select>
						</FormControl>

						<FormControl>
							<FormLabel>{t('Beds')}</FormLabel>
							<Select
								name="cama"
								placeholder={t('Select a bed')}
								value={inputUser?.cama ?? ""}
								onChange={handleChangeUser}
							>
								{camas.map(c => (
								<option key={c} value={c ?? ""}>{c}</option>
								))}
							</Select>
						</FormControl>
					</Stack>

				</FormControl>
			)}
		</Flex>
	);
};
// Nuevo método para actualizar datos y subir foto
export const submitPatientData = async (inputUser, toast) => {
	try {
		const { photoPatient, id, dni, ...rest } = inputUser;

		// 1. Actualizar datos como JSON
		await axios.patch(`/patient/update/${id}`, { ...rest, dni });

		// 2. Subir imagen si es File
		if (photoPatient instanceof File) {
			const formData = new FormData();
			formData.append("file", photoPatient);

			await axios.post(`/patients/${dni}/photo`, formData, {
				headers: { "Content-Type": "multipart/form-data" },
			});
		}

		toast({
			title: 'Paciente actualizado con éxito',
			status: 'success',
			duration: 3000,
			isClosable: true,
		});
	} catch (err) {
		console.error("Error actualizando paciente:", err);
		toast({
			title: 'Error al actualizar paciente',
			status: 'error',
			duration: 4000,
			isClosable: true,
		});
	}
};
