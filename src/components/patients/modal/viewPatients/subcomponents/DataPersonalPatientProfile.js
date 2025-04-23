import { useState } from 'react';
import {
	Center,
	Divider,
	HStack,
	Stack,
	VStack,
	Text,
	Box,
} from '@chakra-ui/react';
import { convertDateNow } from '../../../../../utils/ConvertDateNow';
import { calculateAge } from '../../../../../utils/CalculateAge';
import { useTranslation } from 'react-i18next';
// comentario ejemplo
export const DataPersonalPatientProfile = ({ patient }) => {
	const haveContact =
		patient?.contactName ||
		patient?.phoneContact ||
		patient?.addressContact ||
		patient?.emailContact;

	const havePhoneAlert =
		patient?.phoneAlert1 ||
		patient?.phoneAlert2 ||
		patient?.phoneAlertCentral;

	const { t } = useTranslation();

	return (
		<Stack flexDirection={'column'} gap={{ base: 5, xl: 5 }}>
			<Stack
				flexDirection={{ base: 'column', xl: 'row' }}
				justifyContent={'center'}
			>
				<Stack flexDirection={'column'} gap={0}>
					<HStack>
						<Text fontWeight={'bold'}>DNI / NIE:</Text>
						<Text>{patient?.dni}</Text>
					</HStack>
					<HStack>
						<Text fontWeight={'bold'}>{t('Name and surnames')}:</Text>
						<Text>
							{patient?.name} {patient?.lastname}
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
								? `${calculateAge(patient?.birthdate)} ${t('Years')}`
								: t('No data')}
						</Text>
					</HStack>
					<HStack>
						<Text fontWeight={'bold'}>{t('Birthdate')}:</Text>
						<Text>{convertDateNow(patient?.birthdate)}</Text>
					</HStack>
				</Stack>
			</Stack>

			<Stack
				flexDirection={{ base: 'column', xl: 'row' }}
				gap={{ base: 5, lg: 10 }}
				justifyContent={'center'}
			>
				<Stack flexDirection={'column'} gap={0}>
					<HStack>
						<Text textDecoration={'underline'} fontWeight={'bold'}>
							{t('Medical data')}
						</Text>
					</HStack>

					<HStack>
						<Text fontWeight={'bold'}>INSS:</Text>
						<Text>
							{patient?.inss ? patient?.inss : t('No data')}
						</Text>
					</HStack>
					<HStack>
						<Text fontWeight={'bold'}>{t('Medical history')}:</Text>
						<Text>
							{patient?.medicalHistory
								? patient?.medicalHistory
								: t('No data')}
						</Text>
					</HStack>
					<HStack>
						<Text fontWeight={'bold'}>{t('Private Insurance')}</Text>
						<Text>
							{patient?.privateInsurance
								? patient?.privateInsurance
								: t('No data')}
						</Text>
					</HStack>
				</Stack>
				<Center>
					<Divider
						orientation={{ base: 'horizontal', xl: 'vertical' }}
						w={{ base: '100%', xl: '0px' }}
						h={{ base: '0px', xl: '100px' }}
						border={'2px solid gray'}
					/>
				</Center>
				<Stack flexDirection={'column'} gap={0}>
					<HStack>
						<Text textDecoration={'underline'} fontWeight={'bold'}>
						    {t('Contact information')}
						</Text>
					</HStack>

					<HStack>
						<Text fontWeight={'bold'}>Email:</Text>
						<Text>{patient?.email}</Text>
					</HStack>
					<HStack>
						<Text fontWeight={'bold'}>{t('Phone')}:</Text>
						<Text>
							{patient?.phone === 0
								? t('No data')
								: patient?.phone}
						</Text>
					</HStack>
				</Stack>
			</Stack>

			{(haveContact || havePhoneAlert) && (
				<Box
					bgColor={'gray.700'}
					p={5}
					borderRadius={10}
					width={'100%'}
					mt={{ base: 5, xl: 0 }}
					overflowY='auto'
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
							alignItems='center'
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
									Email:
								</Text>
								<Text color={'white'}>
									{patient?.emailContact || t('Not specified')}
								</Text>
							</HStack>
						</VStack>

						<VStack alignItems='center' spacing={3} flexBasis={{ base: '100%', xl: '50%' }}>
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
