import {
	HStack,
	Stack,
	VStack,
	Text,
	Box,
	Image,
} from '@chakra-ui/react';
import { convertDateNow } from '../../../../../utils/ConvertDateNow';
import { calculateAge } from '../../../../../utils/CalculateAge';
import { useTranslation } from 'react-i18next';
import { useState, useEffect } from 'react';

export const DataPersonalPatientProfile = ({ patient, isReload }) => {
    const [cacheBuster, setCacheBuster] = useState(Date.now());

    useEffect(() => {
        setCacheBuster(Date.now());
    }, [isReload]);

	const haveContact =
		patient?.contactName ||
		patient?.phoneContact ||
		patient?.addressContact ||
		patient?.emailContact;

	const havePhoneAlert =
		patient?.phoneAlert1 ||
		patient?.phoneAlert2 ||
		patient?.phoneAlertCentral;

	// const extension = patient?.photoPatient.originalname.split('.').pop();

	const { t } = useTranslation();

	return (
		<Stack flexDirection={'column'} gap={{ base: 5, xl: 5 }}>
			{/* Información personal del paciente */}
			<Stack alignItems="center" justifyContent="center" w="100%" p={4} borderRadius={10}>
				{/* Contenedor de la imagen del paciente */}
				<Image
					w="120px"
					h="120px"
					rounded="full"
					src={`https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/${patient?.dni}.png?v=${cacheBuster}`}
					alt="Foto del paciente"
					onError={(e) => {
						e.target.src = 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';
					}}
				/>
				<Text fontSize="lg" fontWeight="bold">
					{patient?.name || 'Nombre del paciente'}
				</Text>
			</Stack>

			{/* Recuadros con datos */}
			<Stack direction={{ base: 'column', lg: 'row' }} spacing={5} w="100%">
				{/* Datos personales */}
				<Box
					w={{ base: '100%', lg: '33%' }}
					bgColor="gray.100"
					p={4}
					borderRadius={10}
					boxShadow="md"
				>
					<Text fontWeight="bold" mb={3} textAlign="center">
					{t('Personal Data')}
					</Text>
					<Stack gap={2}>
						<HStack>
							<Text fontWeight={'bold'}>{t('ID Card')}:</Text>
							<Text>{patient?.dni}</Text>
						</HStack>
						<HStack>
							<Text fontWeight={'bold'}>{t('Name')}:</Text>
							<Text>
								{patient?.name}
							</Text>
						</HStack>
						<HStack>
							<Text fontWeight={'bold'}>{t('Surnames')}:</Text>
							<Text>
								{patient?.lastname}
							</Text>
						</HStack>
						<HStack>
							<Text fontWeight={'bold'}>{t('Sex')}:</Text>
							<Text>{patient?.sex ? patient?.sex : t('No data')}</Text>
						</HStack>
						<HStack>
							<Text fontWeight={'bold'}>{t('Age')}:</Text>
							<Text>
								{patient?.birthdate
									? `${calculateAge(patient?.birthdate)} años`
									: t('No data')}
							</Text>
						</HStack>
						<HStack>
							<Text fontWeight={'bold'}>{t('Birthdate')}:</Text>
							<Text>{convertDateNow(patient?.birthdate)}</Text>
						</HStack>
					</Stack>
				</Box>

				{/* Datos médicos */}
				<Box
					w={{ base: '100%', lg: '33%' }}
					bgColor="gray.100"
					p={4}
					borderRadius={10}
					boxShadow="md"
				>
					<Text fontWeight="bold" mb={3} textAlign="center">
					{t('Medic Data')}
					</Text>
					<Stack gap={2}>
						<HStack>
							<Text fontWeight={'bold'}>{t('Social Security')}:</Text>
							<Text>{patient?.inss ? patient?.inss : t('No data')}</Text>
						</HStack>
						<HStack>
							<Text fontWeight={'bold'}>{t('Medical History')}:</Text>
							<Text>
								{patient?.medicalHistory ? patient?.medicalHistory : t('No data')}
							</Text>
						</HStack>
						<HStack>
							<Text fontWeight={'bold'}>{t('Private Insurance')}:</Text>
							<Text>
								{patient?.privateInsurance ? patient?.privateInsurance : t('No data')}
							</Text>
						</HStack>
					</Stack>
				</Box>

				{/* Datos de contacto */}
				<Box
					w={{ base: '100%', lg: '33%' }}
					bgColor="gray.100"
					p={4}
					borderRadius={10}
					boxShadow="md"
				>
					<Text fontWeight="bold" mb={3} textAlign="center">
					{t('Contact information')}
					</Text>
					<Stack gap={2}>
						<HStack>
							<Text fontWeight={'bold'}>{t('Email')}:</Text>
							<Text>{patient?.email}</Text>
						</HStack>
						<HStack>
							<Text fontWeight={'bold'}>{t('Telephone')}:</Text>
							<Text>
								{patient?.phone === 0 ? t('No Data') : patient?.phone}
							</Text>
						</HStack>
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
					mt={{ base: 5, xl: 0 }}
					overflowY="auto"
					maxHeight={{ base: 'auto', sm: '300px' }}
				>
					<Text
						textDecoration={'underline'}
						fontWeight={'bold'}
						color={'white'}
						textAlign={'center'}
					>
						{t('Contact and alert')}
					</Text>

					<Stack
						direction={{ base: 'column', xl: 'row' }}
						spacing={{ base: 5, xl: 10 }}
						mt={5}
					>
						<VStack
							alignItems="center"
							spacing={3}
							flexBasis={{ base: '100%', xl: '50%' }}
						>
							<HStack>
								<Text fontWeight={'bold'} color={'teal.300'}>
									{t('Name')}:
								</Text>
								<Text color={'white'}>
									{patient?.contactName || t('Not specified')}
								</Text>
							</HStack>

							<HStack>
								<Text fontWeight={'bold'} color={'teal.300'}>
									{t('Phone')}:
								</Text>
								<Text color={'white'}>
									{patient?.phoneContact || t('Not specified')}
								</Text>
							</HStack>

							<HStack>
								<Text fontWeight={'bold'} color={'teal.300'}>
									{t('Address')}:
								</Text>
								<Text color={'white'}>
									{patient?.addressContact || t('Not specified')}
								</Text>
							</HStack>

							<HStack>
								<Text fontWeight={'bold'} color={'teal.300'}>
									{t('Email')}:
								</Text>
								<Text color={'white'}>
									{patient?.emailContact || t('Not specified')}
								</Text>
							</HStack>
						</VStack>

						<VStack
							alignItems="center"
							spacing={3}
							flexBasis={{ base: '100%', xl: '50%' }}
						>
							<HStack>
								<Text fontWeight={'bold'} color={'teal.300'}>
									{t('Alert Telephone')} 1:
								</Text>
								<Text color={'white'}>
									{patient?.phoneAlert1 || t('Not specified')}
								</Text>
							</HStack>

							<HStack>
								<Text fontWeight={'bold'} color={'teal.300'}>
									{t('Alert Telephone')} 2:
								</Text>
								<Text color={'white'}>
									{patient?.phoneAlert2 || t('Not specified')}
								</Text>
							</HStack>

							<HStack>
								<Text fontWeight={'bold'} color={'teal.300'}>
									{t('Central Alert')}:
								</Text>
								<Text color={'white'}>
									{patient?.phoneAlertCentral || t('Not specified')}
								</Text>
							</HStack>
						</VStack>
					</Stack>
				</Box>
			)}
		</Stack>
	);
};
