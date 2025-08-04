import {
	Stack,
	VStack,
	Text,
	Box,
	Image,
	Flex,
	useDisclosure,
	Modal,
	ModalOverlay,
	ModalContent,
	ModalBody,
	IconButton
} from '@chakra-ui/react';
import { CloseIcon } from '@chakra-ui/icons';
import { calculateAge } from '../../../../../utils/CalculateAge';
import { useTranslation } from 'react-i18next';
import { useState, useEffect } from 'react';

export const DataPersonalPatientProfile = ({ patient, isReload }) => {
	const [cacheBuster, setCacheBuster] = useState(Date.now());
	const { isOpen, onOpen, onClose } = useDisclosure(); // Chakra modal para imagen
	const { t } = useTranslation();
	const [imageError, setImageError] = useState(false);


	useEffect(() => {
		setCacheBuster(Date.now());		
		setImageError(false);
	}, [isReload]);

	const getPatientImageUrl = () => {
		if (imageError) {
			// Si hubo error al cargar imagen, muestro la default
			return 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';
		}

		let url;

		if (patient?.photoPatient?.url) {
			url = patient.photoPatient.url;
		} else if (
			Array.isArray(patient?.photoPatient) &&
			patient.photoPatient.length > 0 &&
			patient.photoPatient[0]?.url
		) {
			url = patient.photoPatient[0].url;
		} else if (patient?.photoPatient && typeof patient.photoPatient === "string" && patient.photoPatient !== "") {
			url = `https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/${patient.photoPatient}`;
		} else if (patient?.dni) {
			url = `https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/${patient.dni}.png`;
		} else {
			url = 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';
		}

		const param = patient?.photoUpdatedAt
			? new Date(patient.photoUpdatedAt).getTime()
			: cacheBuster;

		return `${url}?v=${param}`;
	};

	const haveContact =
		patient?.contactName ||
		patient?.phoneContact ||
		patient?.addressContact ||
		patient?.emailContact;

	const havePhoneAlert =
		patient?.phoneAlert1 ||
		patient?.phoneAlert2 ||
		patient?.phoneAlertCentral;

	return (
		<Stack flexDirection={'column'} gap={{ base: 5, xl: 5 }}>
			<Flex
				direction='column'
				align='center'
				justify='center'
				w='100%'
				p={4}
				pt={{ base: 8, md: 4 }}
				borderRadius={10}
				position='relative'
			>
				{patient?.zona && (
					<Box
					position={{ base: 'relative', lg: 'absolute' }}
					top={{ base: 'auto', lg: 0 }}
					right={{ base: 'auto', lg: 4 }}
					left={{ base: 'auto', lg: 'unset' }}
					mx={{ base: 'auto', lg: 0 }}
					mt={{ base: 0, md: 0, lg: 0 }}
					mb={{ base: 2, md: 3, lg: 0 }}
					zIndex={2}
					px={3}
					py={1}
					border='1px solid #3b539c'
					borderRadius='10px'
					fontSize='sm'
					color='#3b539c'
					fontWeight='500'
					textAlign='center'
					w={{ base: 'fit-content', md: 'fit-content', lg: 'auto' }}
					minW={{ base: '70%', md: '40%', lg: 'auto' }}
					background="white"
					wordBreak='break-word'
					boxShadow="sm"
					>
					{patient.zona} {' > '}
					{patient.planta} {' > '}
					{patient.habitacion} {' > '}
					<Box
						as='span'
						px='2'
						py='0.5'
						border='1px solid #3b539c'
						borderRadius='md'
						display='inline-block'
					>
						{patient.cama}
					</Box>
					</Box>
				)}

				<Box
					border="4px solid #ECF0F3"
					borderRadius="full"
					overflow="hidden"
					boxShadow="sm"
					transition="box-shadow 0.2s, border-color 0.2s"
					cursor="pointer"
					_hover={{
						boxShadow: "0 0 0 0px #3b539c44",
						borderColor: "#279083"
					}}
					onClick={onOpen}
					w="120px"
					h="120px"
					display="flex"
					alignItems="center"
					justifyContent="center"
				>
					<Image
						boxSize="120px"
						rounded='full'
						objectFit='cover'
						src={getPatientImageUrl()}
						alt='Foto del paciente'
						onError={e => {
							e.target.src =
								'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';
						}}
					/>
				</Box>
				{/* Mostrar fecha de actualización de la foto */}
				{/* <Text fontSize='xs' color='gray.500' mt={1}>
					{patient.photoUpdatedAt
						? `Actualizada: ${new Date(
							patient.photoUpdatedAt
						).toLocaleString()}`
						: ''}
				</Text> */}
				<Text fontSize='lg' color='white' fontWeight='normal'>
					{patient?.name || 'Nombre del paciente'}
				</Text>
			</Flex>

			{/* MODAL de imagen ampliada */}
			<Modal isOpen={isOpen} onClose={onClose} isCentered size="xl" >
				<ModalOverlay bg="gray.700" />
				<ModalContent
					bg="transparent"
					boxShadow="none"
					display="flex"
					alignItems="center"
					justifyContent="center"
				>
					<ModalBody
						display="flex"
						justifyContent="center"
						alignItems="center"
						p={0}
					>
						<Box
							border="4px solid #3b539c"
							borderRadius="xl"
							bg="white"
							p={2}
							maxW="90vw"
							maxH="80vh"
							display="flex"
							alignItems="center"
							justifyContent="center"
							position="relative"
						>
							<IconButton
								icon={<CloseIcon />}
								aria-label="Cerrar"
								position="absolute"
								top={4}
								right={4}
								zIndex={10}
								onClick={onClose}
								bg="white"
								borderRadius="full"
								size="sm"
								_hover={{ bg: "gray.200" }}
							/>
							<Image
								src={getPatientImageUrl()}
								alt="Foto del paciente"
								maxW="80vw"
								maxH="70vh"
								borderRadius="lg"
								onError={() => setImageError(true)}
							/>
						</Box>
					</ModalBody>
				</ModalContent>
			</Modal>

			{/* Recuadros con datos */}
			<Stack
				direction={{ base: 'column', lg: 'row' }}
				spacing={2}
				w='100%'
			>
				{/* Datos personales */}
				<Box
					w={{ base: '100%', lg: '33%' }}
					bgColor='#7acfceff'
					p={4}
					borderRadius={10}
					boxShadow='md'
				>
					<Text
						fontWeight='bold'
						mb={3}
						textAlign='center'
						textTransform='uppercase'
					>
						{t('Personal Data')}
					</Text>
					<Stack gap={2}>
						<Stack spacing={0} align="center">
							<Text fontWeight={'bold'} textAlign="center">{t('ID Card')}</Text>
							<Text textAlign="center">{patient?.dni}</Text>
						</Stack>
						<Stack spacing={0} align="center">
							<Text fontWeight={'bold'} textAlign="center">{t('Name')}</Text>
							<Text textAlign="center">{patient?.name}</Text>
						</Stack>
						<Stack spacing={0} align="center">
							<Text fontWeight={'bold'} textAlign="center">{t('Surnames')}</Text>
							<Text textAlign="center">{patient?.lastname}</Text>
						</Stack>
						<Stack spacing={0} align="center">
							<Text fontWeight={'bold'} textAlign="center">{t('Sex')}</Text>
							<Text textAlign="center">
								{patient?.sex ? patient?.sex : t('No data')}
							</Text>
						</Stack>
						<Stack spacing={0} align="center">
							<Text fontWeight={'bold'} textAlign="center">{t('Age')}</Text>
							<Text textAlign="center">
								{patient?.birthdate
									? `${calculateAge(patient?.birthdate)} años`
									: t('No data')}
							</Text>
						</Stack>
					</Stack>
				</Box>

				{/* Datos médicos */}
				<Box
					w={{ base: '100%', lg: '33%' }}
					bgColor='#7acfceff'
					p={4}
					borderRadius={10}
					boxShadow='md'
				>
					<Text fontWeight='bold' mb={3} textAlign='center' textTransform='uppercase'>
						{t('Medic Data')}
					</Text>
					<Stack gap={2}>
						<Stack spacing={0} align="center">
							<Text fontWeight={'bold'} textAlign="center">
								{t('Social Security')}
							</Text>
							<Text textAlign="center">
								{patient?.inss ? patient?.inss : t('No data')}
							</Text>
						</Stack>
						<Stack spacing={0} align="center">
							<Text fontWeight={'bold'} textAlign="center">
								{t('Medical History')}
							</Text>
							<Text textAlign="center">
								{patient?.medicalHistory
									? patient?.medicalHistory
									: t('No data')}
							</Text>
						</Stack>
						<Stack spacing={0} align="center">
							<Text fontWeight={'bold'} textAlign="center">
								{t('Private Insurance')}
							</Text>
							<Text textAlign="center">
								{patient?.privateInsurance
									? patient?.privateInsurance
									: t('No data')}
							</Text>
						</Stack>
					</Stack>
				</Box>

				{/* Datos de contacto */}
				<Box
					w={{ base: '100%', lg: '33%' }}
					bgColor='#7acfceff'
					p={4}
					borderRadius={10}
					boxShadow='md'
				>
					<Text fontWeight='bold' mb={3} textAlign='center' textTransform='uppercase'>
						{t('Contact information')}
					</Text>
					<Stack gap={2}>
						<Stack spacing={0} align="center">
							<Text fontWeight={'bold'} textAlign="center">{t('Email')}</Text>
							<Text textAlign="center">{patient?.email}</Text>
						</Stack>
						<Stack spacing={0} align="center">
							<Text fontWeight={'bold'} textAlign="center">{t('Telephone')}</Text>
							<Text textAlign="center">
								{patient?.phone === 0
									? t('No Data')
									: patient?.phone}
							</Text>
						</Stack>
					</Stack>
				</Box>
			</Stack>

			{/* Persona de contacto y teléfonos de alerta */}
			{(haveContact || havePhoneAlert) && (
				<Box
					bgColor={'gray.700'}
					p={5}
					borderRadius={10}
					width={'100%'}
					mt={{ base: 0, xl: 0 }}
					mb={6}
					overflowY='auto'
					maxHeight={{ base: 'auto', sm: 'auto' }}
				>
					<Text
						fontWeight={'bold'}
						color={'white'}
						textAlign={'center'}
						textTransform={'uppercase'}
					>
						{t('Contact and alert')}
					</Text>

					<Stack
						direction={{ base: 'column', xl: 'row' }}
						spacing={{ base: 5, xl: 10 }}
						mt={5}
					>
						<VStack
							alignItems='center'
							spacing={3}
							flexBasis={{ base: '100%', xl: '50%' }}
						>
							<Stack spacing={0} align="center">
								<Text fontWeight={'bold'} color={'teal.300'} textAlign="center">
									{t('Name')}
								</Text>
								<Text color={'white'} textAlign="center">
									{patient?.contactName || t('Not specified')}
								</Text>
							</Stack>

							<Stack spacing={0} align="center">
								<Text fontWeight={'bold'} color={'teal.300'} textAlign="center">
									{t('Phone')}
								</Text>
								<Text color={'white'} textAlign="center">
									{patient?.phoneContact || t('Not specified')}
								</Text>
							</Stack>

							<Stack spacing={0} align="center">
								<Text fontWeight={'bold'} color={'teal.300'} textAlign="center">
									{t('Address')}
								</Text>
								<Text color={'white'} textAlign="center">
									{patient?.addressContact || t('Not specified')}
								</Text>
							</Stack>

							<Stack spacing={0} align="center">
								<Text fontWeight={'bold'} color={'teal.300'} textAlign="center">
									{t('Email')}
								</Text>
								<Text color={'white'} textAlign="center">
									{patient?.emailContact || t('Not specified')}
								</Text>
							</Stack>
						</VStack>

						<VStack
							alignItems='center'
							spacing={2}
							flexBasis={{ base: '100%', xl: '50%' }}
						>
							<Stack spacing={0} align="center">
								<Text fontWeight={'bold'} color={'teal.300'} textAlign="center">
									{t('Alert Telephone')} 1
								</Text>
								<Text color={'white'} textAlign="center">
									{patient?.phoneAlert1 || t('Not specified')}
								</Text>
							</Stack>

							<Stack spacing={0} align="center">
								<Text fontWeight={'bold'} color={'teal.300'} textAlign="center">
									{t('Alert Telephone')} 2
								</Text>
								<Text color={'white'} textAlign="center">
									{patient?.phoneAlert2 || t('Not specified')}
								</Text>
							</Stack>

							<Stack spacing={0} align="center">
								<Text fontWeight={'bold'} color={'teal.300'} textAlign="center">
									{t('Central Alert')}
								</Text>
								<Text color={'white'} textAlign="center">
									{patient?.phoneAlertCentral || t('Not specified')}
								</Text>
							</Stack>
						</VStack>
					</Stack>
				</Box>
			)}
		</Stack>
	);
};
