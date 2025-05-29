import {
	Text,
	Button,
	HStack,
	VStack,
	Heading,
	useToast,
	useDisclosure,
	Flex,
	Stack,
	Spacer,
	Image,
	GridItem,
	Grid,
} from '@chakra-ui/react';
import { errorToast, okToast } from '../../../utils/toast';
import { deletedPatient, restorePatient } from '../../../services/PatientServices';
import { ViewPatientModal } from '../modal/ViewPatientModal';
import { AlertDeletePatient } from './AlertDeletePatient';
import { AlertRestorePatient } from './AlertRestorePatient';
import {
	bloodPressure,
	heartRate,
	oxygen,
} from '../../../data/dataAlertMinMax';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { CheckIcon, CloseIcon } from '@chakra-ui/icons';

export const CardPatient = ({
	patient,
	setIsReload,
	isReload,
	setIsUpdate,
	onOpen,
	setInputUser,
}) => {
	const {
		isOpen: isOpenModalViewPatient,
		onOpen: onOpenModalViewPatient,
		onClose: onCloseModalViewPatient,
	} = useDisclosure();
	const {
		isOpen: isOpenAlert,
		onOpen: onOpenAlert,
		onClose: onCloseAlert,
	} = useDisclosure();
	const {
		isOpen: isOpenAlertRestore,
		onOpen: onOpenAlertRestore,
		onClose: onCloseAlertRestore,
	} = useDisclosure();

	const { user } = useSelector(state => state.auth);
	const { selectCenter } = useSelector(state => state.selectedCenter);
	const toast = useToast();
	const { t } = useTranslation();

	const onDelete = async () => {
		try {
			const deleted = await deletedPatient(patient?.patientId);

			if (deleted) {
				okToast(toast, t('Patient deleted'));
				setIsReload(!isReload);
			}
		} catch (error) {
			errorToast(toast, t('Error patient deleted'), error.message);
		}
	};

	const onRestore = async () => {
		try {
			const restored = await restorePatient(patient?.patientId);

			if (restored) {
				okToast(toast, t('Restored patient'));
				setIsReload(!isReload);
			}
		} catch (error) {
			errorToast(toast, t('Error patient restored'), error.message);
		}
	};

	return (
		<>
			<Grid
				templateColumns={{
					base: 'repeat(1,2fr)',
					xl: 'repeat(6, 1fr)',
				}}
				columnGap={3}
				bg={'white'}
				p={3}
				gap={3}
				h={'100%'}
				borderRadius={5}
			>
				<GridItem
                    w="100%"
                    colSpan={{ base: 0, xl: 1 }}
                    display="flex"
                    justifyContent="flex-start" 
                    alignItems="center"
                    pl={2} 
                >
                    {patient?.deletedAt ? (
                        <CloseIcon color="red" boxSize={5} />
                    ) : (
                        <CheckIcon color="green.500" boxSize={5} />
                    )}
                </GridItem>

				<GridItem colSpan={{ base: 0, xl: 2 }} display="flex" alignItems="center" justifyContent="flex-start">
					<VStack gap={{ base: 1, lg: 0 }} alignItems="center">
						{/* <HStack>
							<Text fontWeight={'bold'}>DNI:</Text>

							<Text fontSize={'sm'}>{patient?.dni}</Text>
						</HStack> */}
						<HStack>
							<Text fontWeight={'bold'}>{t('Name and surnames')}:</Text>
							<Text>
								{patient?.name} {patient?.lastname}
							</Text>
						</HStack>
						{/* <HStack>
							<Text fontWeight={'bold'}>{t('N social security')}:</Text>
							<Text>{patient?.inss}</Text>
						</HStack>

						<HStack>
							<Text fontWeight={'bold'}>{t('N private security')}:</Text>
							<Text>{patient?.privateInsurance}</Text>
						</HStack>

						<HStack>
							<Text fontWeight={'bold'}>{t('N Historical')}:</Text>
							<Text>{patient?.medicalHistory}</Text>
						</HStack> */}
					</VStack>
				</GridItem>
				<GridItem
					w={'100%'}
					colSpan={{ base: 1, xl: 1 }}
					alignContent={'center'}
					minHeight={{ base: 'auto', xl: '170px' }}
                    height={{ base: 'auto', xl: '170px' }}
                    minWidth={{ base: 'auto', xl: '310px' }}
                    width={{ base: 'auto', xl: '310px' }}
                    overflow={{ base: 'visible', xl: 'hidden' }}
                    textOverflow={{ base: 'unset', xl: 'ellipsis' }}
				>
					<VStack
						w={'100%'}
						bg={'gray.600'}
						color={'white'}
						borderRadius={10}
						p={2}
						gap={2}
						alignItems={'left'}
					>
						<Heading
							textAlign={'center'}
							size={'sm'}
							textDecoration={'underline'}
							mb={1}
						>
							{t('Contact')}
						</Heading>
						<Stack gap={0}>
							<Flex gap={2}>
								<Text fontWeight={'bold'} fontSize={'sm'}>
									{t('Name')}:
								</Text>
								<Text fontSize={'sm'}>
									{patient?.contactName}
								</Text>
							</Flex>

							<Flex gap={2}>
								<Text fontWeight={'bold'} fontSize={'sm'}>
									{t('Email')}:
								</Text>
								<Text fontSize={'sm'}>
									{patient?.emailContact}
								</Text>
							</Flex>

							<Flex gap={2}>
								<Text fontWeight={'bold'} fontSize={'sm'}>
									{t('Phone')}:
								</Text>
								<Text fontSize={'sm'}>
									{patient?.phoneContact === 0
										? ''
										: patient?.phoneContact}
								</Text>
							</Flex>
						</Stack>
					</VStack>
					<Spacer />
				</GridItem>
				<GridItem
					w={'100%'}
					colSpan={{ base: 0, xl: 1 }}
					alignContent={'center'}
					  
				>
					<Grid
						templateColumns={'repeat(3,2fr)'}
						columnGap={3}
						bg={'teal300'}
						borderRadius={10}
						p={3}
						gap={3}
						color={'white'}
						py={4}
					>
						<GridItem>
							<Stack
								h={'full'}
								direction={'column'}
								justify={'center'}
								alignItems={'center'}
								gap={0}
							>
								<Image src='/heartRate.png' boxSize={10} />
								<Text
									color={
										heartRate.min >= patient?.heartRate ||
											heartRate.max <= patient?.heartRate
											? 'red'
											: 'white'
									}
									fontWeight={
										heartRate.min >= patient?.heartRate ||
											heartRate.max <= patient?.heartRate
											? 'bold'
											: null
									}
									fontSize={'md'}
								>
									{patient?.heartRate
										? patient?.heartRate
										: 0}
								</Text>
								<Text fontSize={'2xs'}>{t('Pulsations')}</Text>
							</Stack>
						</GridItem>
						<GridItem>
							<Stack
								h={'full'}
								direction={'column'}
								justify={'center'}
								alignItems={'center'}
								gap={0}
							>
								<Image src='/sato2.png' boxSize={10} />
								<Text
									color={
										oxygen.min >= patient?.oxygen ||
											oxygen.max <= patient?.oxygen
											? 'red'
											: 'white'
									}
									fontWeight={
										oxygen.min >= patient?.oxygen ||
											oxygen.max <= patient?.oxygen
											? 'bold'
											: null
									}
									fontSize={'md'}
								>
									{patient?.oxygen ? patient?.oxygen : 0}
								</Text>
								<Text fontSize={'2xs'}>{t('Oxygen')}</Text>
							</Stack>
						</GridItem>
						<GridItem>
							<Stack
								h={'full'}
								direction={'column'}
								justify={'center'}
								alignItems={'center'}
								gap={0}
							>
								<Image src='/bloodPressure.png' boxSize={10} />
								<Text
									color={
										bloodPressure.min >=
											patient?.bloodPressure
												?.bloodPressure1 ||
											bloodPressure.max <=
											patient?.bloodPressure
												?.bloodPressure1 ||
											bloodPressure.min >=
											patient?.bloodPressure
												?.bloodPressure2 ||
											bloodPressure.max <=
											patient?.bloodPressure
												?.bloodPressure2
											? 'red'
											: 'white'
									}
									fontWeight={
										bloodPressure.min >=
											patient?.bloodPressure
												?.bloodPressure1 ||
											bloodPressure.max <=
											patient?.bloodPressure
												?.bloodPressure1 ||
											bloodPressure.min >=
											patient?.bloodPressure
												?.bloodPressure2 ||
											bloodPressure.max <=
											patient?.bloodPressure
												?.bloodPressure2
											? 'bold'
											: null
									}
									fontSize={'md'}
								>
									{patient?.bloodPressure?.bloodPressure1
										? patient?.bloodPressure?.bloodPressure1
										: '-'}
									/
									{patient?.bloodPressure?.bloodPressure2
										? patient?.bloodPressure?.bloodPressure2
										: '-'}
								</Text>
								<Text fontSize={'2xs'}>{t('Pressure')}</Text>
							</Stack>
						</GridItem>
					</Grid>
				</GridItem>
				<GridItem colSpan={{ base: 0, xl: 0 }} alignContent={'center'}>
					<VStack
						gap={2}
						justifyContent={'center'}
						alignItems={'center'}
					>
						<Button w={'full'} onClick={onOpenModalViewPatient}>
							{t('See patient')}
						</Button>
						<HStack w={'100%'}>
						{!['cuidadora', 'fisio','limpiadora', 'medico', 'enfermera', 'auxiliar'].includes(user?.role) && (
							<Button
								w={'100%'}
								bg={'teal300'}
								color={'white'}
								rounded={'md'}
								_hover={{
									transform: 'translateY(-2px)',
									boxShadow: 'lg',
								}}
								onClick={() => {
									setIsUpdate(true);
									setInputUser(patient);
									onOpen();
								}}
							>
								{t('Edit')}
							</Button>
						)}
							{(selectCenter?.role === 'admin' ||
								user?.isAdmin) && (
								<>
								{patient?.deletedAt ? (
									<Button
										w={'100%'}
										bg={'green'}
										color={'white'}
										rounded={'md'}
										_hover={{
											transform: 'translateY(-2px)',
											boxShadow: 'lg',
										}}
										onClick={() => {
											onOpenAlertRestore();
										}}
									>
										{t('restore')}
									</Button>
								) : ( <Button
										w={'100%'}
										bg={'red'}
										color={'white'}
										rounded={'md'}
										_hover={{
											transform: 'translateY(-2px)',
											boxShadow: 'lg',
										}}
										onClick={() => {
											onOpenAlert();
										}}
									>
										{t('defuse')}
									</Button> )}
							</>
								)}
						</HStack>
					</VStack>
				</GridItem>
			</Grid>
			<AlertDeletePatient
				isOpen={isOpenAlert}
				onClose={onCloseAlert}
				onDelete={onDelete}
			/>

			<AlertRestorePatient
				isOpen={isOpenAlertRestore}
				onClose={onCloseAlertRestore}
				onRestore={onRestore}
			/>

			<ViewPatientModal
				patient={patient}
				isReload={isReload}
				setIsReload={setIsReload}
				onClose={onCloseModalViewPatient}
				isOpen={isOpenModalViewPatient}
			/>
		</>
	);
};
