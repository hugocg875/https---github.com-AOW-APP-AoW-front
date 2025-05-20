import {
	AbsoluteCenter,
	HStack,
	Heading,
	Image,
	Spacer,
	Spinner,
	Stack,
	Tag,
	TagLabel,
	Text,
	VStack,
	Box,
	useToast,
	WrapItem,
	Wrap,
	Button
} from '@chakra-ui/react';
import { LocationPatientProfile } from './LocationPatientProfile';
import { convertMinSeconds } from '../../../../../utils/ConvertMinSeconds';
import { ProgressBarSteps } from './ProgressBarSteps';
import CreateMeetingComponent from './CreateMeetingComponent';
import { errorToast, okToast } from '../../../../../utils/toast';
import { sendReconfigureSos, sendFindMyWatchCommand, resetPatientSteps, getDataSmartWatchPatient } from '../../../../../services/PatientServices';
import { useTranslation } from 'react-i18next';
import { useState, useEffect } from 'react';
import { wrap } from 'framer-motion';
import { RefreshInterval } from './RefreshInterval';
import axios from 'axios';

export const DataSmartwatchPatientProfile = ({
	dataPatient,
	refreschData,
	refreshDataPatient,
	refreshCounter,
	patient,
}) => {
	const time = convertMinSeconds(refreshCounter);
	const { t } = useTranslation();
	const toast = useToast();

	const [mapType, setMapType] = useState('roadmap');
	const [dailySteps, setDailySteps] = useState(dataPatient?.steps || 0);
	const [isPaused, setIsPaused] = useState(false);
	const [lastResetDate, setLastResetDate] = useState(new Date().toDateString());
	const [internalData, setInternalData] = useState(dataPatient);

	// Refresca con polling mientras refreshDataPatient es true
	useEffect(() => {
		if (!refreshDataPatient) return;

		let attempts = 0;
		const maxAttempts = 30;
		const interval = setInterval(async () => {
			attempts++;
			try {
				const updatedData = await getDataSmartWatchPatient(patient?.imei);
				if (updatedData?.vitals?.heartRate || updatedData?.temperatures?.temperature) {
					setInternalData(updatedData);
					clearInterval(interval);
				}
				if (attempts >= maxAttempts) {
					clearInterval(interval);
					errorToast(toast, t('Timeout'), t('No se pudo obtener los datos del reloj.'));
				}
			} catch (err) {
				clearInterval(interval);
				errorToast(toast, t('Error'), err.message);
			}
		}, 3000);

		return () => clearInterval(interval);
	}, [refreshDataPatient]);

	useEffect(() => {
		const resetStepsAtMidnight = () => {
			const now = new Date();
			const timeUntilMidnight =
				new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0) - now;

			const timeout = setTimeout(async () => {
				if (!isPaused) {
					try {
						await resetPatientSteps(patient.patientId);
						setDailySteps(0);
						setLastResetDate(new Date().toDateString());
						refreschData();
					} catch (error) {
						errorToast(toast, t('ERROR'), error.message || error);
					}
				}
				resetStepsAtMidnight();
			}, timeUntilMidnight);

			return () => clearTimeout(timeout);
		};

		resetStepsAtMidnight();
	}, [isPaused]);

	useEffect(() => {
		const today = new Date().toDateString();
		if (!isPaused && today === lastResetDate) {
			setDailySteps(internalData?.steps || 0);
		}
	}, [internalData, isPaused, lastResetDate]);

	const togglePause = () => {
		setIsPaused(prev => !prev);
	};

	const resetSteps = async () => {
		try {
			await resetPatientSteps(patient.patientId);
			setDailySteps(0);
			setLastResetDate(new Date().toDateString());
			refreschData();
			okToast(toast, t('Correct request'), t('Steps reset'));
		} catch (error) {
			errorToast(toast, t('ERROR'), error.message || error);
		}
	};

	const sharedCenter = {
		lat: parseFloat(internalData?.lastLocation?.lat || patient?.refLocation?.lat),
		lng: parseFloat(internalData?.lastLocation?.lon || patient?.refLocation?.lon),
	};

	const isConnected = internalData.connectionStatus === true;

	const resendSOS = async () => {
		if (!isConnected)
			return errorToast(toast, 'ERROR', t('Device no connected'));

		try {
			await sendReconfigureSos(patient.patientId);
			okToast(toast, t('Correct request'), t('SOS reconfiguration'));
		} catch (error) {
			errorToast(toast, t('ERROR SENDING'), error);
		}
	};

	const handleFindWatch = async (imei, toast) => {
		try {
			await axios.post(`/watch/socket/find/${imei}`);
			toast({
				title: 'Reloj localizado',
				description: 'Se ha enviado la señal al reloj para emitir un sonido.',
				status: 'success',
				duration: 3000,
				isClosable: true,
			});
		} catch (error) {
			toast({
				title: 'Error al encontrar el reloj',
				description: error.response?.data?.message || 'No se pudo enviar la señal',
				status: 'error',
				duration: 3000,
				isClosable: true,
			});
		}
	};


	return (
		<Stack
			w={'100%'}
			direction={'column'}
			gap={5}
			// pb={{ base: 5, lg: 10 }}
			borderRadius={{ base: 5, lg: 10 }}>
			<Wrap spacing={4} align="center">
				<WrapItem>
				<Stack direction={'row'} alignItems={'center'} gap={5} flexWrap={wrap}>
					<Text fontWeight={'bold'} fontSize={'sm'}>
						{t('Device status')}
					</Text>
					<Tag
						size={'sm'}
						p={2}
						borderRadius='full'
						variant='solid'
						bgColor={isConnected ? 'green' : 'red'}
					>
						<TagLabel>
							{isConnected ? t('Active') : t('Inactive')}
						</TagLabel>
					</Tag>
				</Stack>
				</WrapItem>
				<Spacer />
				<WrapItem>
				<Tag
					size={'sm'}
					p={2}
					borderRadius="md" 
					variant='solid'
					colorScheme='teal'
					cursor={'pointer'}
					onClick={() => resendSOS()}
				>
					<TagLabel>{t('Resend SOS')}</TagLabel>
				</Tag>
				</WrapItem>
				
				<WrapItem>
					<Stack spacing={0} align="center">
						<RefreshInterval onRefresh={refreschData} imei={patient?.SmartWatch?.imei} />
					</Stack>
				</WrapItem>

			</Wrap>
			<Stack direction="row" spacing={4} justify="center" mt={2}>
				<CreateMeetingComponent smartWatch={patient?.SmartWatch} />
				<Button
					bg="#2D3748" // Color similar al azul oscuro de la imagen
					color="white"
					_hover={{
						transform: 'translateY(-2px)',
						boxShadow: 'lg',
					}}
					borderRadius="md" // Le da esquinas suaves, no redondas como un Tag
					padding="0 16px"
					height="42px"
					onClick={() => handleFindWatch(patient?.SmartWatch?.imei, toast)}
				>
					{t('Find')}
				</Button>
			</Stack>


						{Object.keys(dataPatient).length === 0 ? (
				<Stack>
					<AbsoluteCenter>
						<Text>{t('No smartwatch assigned')}</Text>
					</AbsoluteCenter>
				</Stack>
			) : !refreshDataPatient ? (
				<Stack
					direction={'column'}
					gap={{ base: 1, sm: 3, xl: 1 }}
				>
					<Stack
						direction={{ base: 'column', sm: 'row' }}
						gap={{ base: 1, sm: 5, xl: 1 }}
					>
						<Stack
							w={'100%'}
							bgColor={'gray.200'}
							borderRadius={10}
							p={{ base: 2, lg: 4 }}
							textAlign={'center'}
							justify={'center'}
						>
							<VStack gap={0}>
								<Text>BPM</Text>
								<Text
									fontSize={{ base: '3xl', lg: '4xl' }}
									fontWeight={'bold'}
								>
									{dataPatient?.vitals?.heartRate ||
										t('No data')}
								</Text>
							</VStack>
							<HStack gap={1} justify={'center'}>
								<Image
									src='/bpmOk.png'
									w={{ base: '50px', lg: null }}
								/>
							</HStack>
						</Stack>
						<Stack
							w={'100%'}
							bgColor={'gray.200'}
							borderRadius={10}
							p={{ base: 2, lg: 5 }}
							textAlign={'center'}
							justify={'center'}
						>
							<Text>{t('Blood pressure')}</Text>
							<Text
								fontSize={{ base: '3xl', lg: '4xl' }}
								fontWeight={'bold'}
							>
								{dataPatient?.vitals?.bloodPressure
									?.bloodPressure1 || 'NA'}
								/
								{dataPatient?.vitals?.bloodPressure
									?.bloodPressure2 || 'NA'}
							</Text>
						</Stack>
						<Stack
							w={'100%'}
							bgColor={'gray.200'}
							borderRadius={10}
							p={{ base: 2, lg: 5 }}
							textAlign={'center'}
							justify={'center'}
						>
							<Text>{t('Blood oxygen')}</Text>
							<Text
								fontSize={{ base: '3xl', lg: '4xl' }}
								fontWeight={'bold'}
							>
								{dataPatient?.vitals?.oxygen || t('No data')}
							</Text>
						</Stack>
					</Stack>
					<Spacer />
					<Stack direction={{ base: 'column', lg: 'row' }}>
						<Stack
							w={{ base: '100%', lg: '50%' }}
							h={{ base: '12rem', sm: '14rem', xl: '14rem' }}
							bgColor={'gray.200'}
							borderRadius={10}
							justify={'center'}
							alignItems={'center'}
							textAlign={'center'}
						>
							<VStack gap={0}>
								<Text>{t('Temperature')}</Text>
								<Text
									fontSize={{ base: '3xl', lg: '4xl' }}
									fontWeight={'bold'}
								>
									{dataPatient?.temperatures?.temperature
										? `${dataPatient.temperatures.temperature.toFixed(1)} °C`
										: 'Sin datos'}
								</Text>
							</VStack>
						</Stack>
						<Stack
							w={{ base: '100%', lg: '50%' }}
							h={{ base: '12rem', sm: '14rem', xl: '14rem' }}
							bgColor="gray.200"
							borderRadius={10}
							justify="center"
							align="center"
							p={4}
						>
							<ProgressBarSteps
								dailySteps={dailySteps}
								togglePause={togglePause}
								resetSteps={resetSteps}
								isPaused={isPaused}
							/>
						</Stack>
					</Stack>
					

					<Box h={350}>
						<Stack
							direction={{ base: 'column', lg: 'row' }}
							w={'100%'}
							h={{ base: '25rem', xl: '20rem' }}
							spacing={2}
						>
							<Stack
								w={{ base: '100%', lg: '50%' }}
								h={'100%'}
								bgColor={'white'}
								borderRadius={10}
								mt={'2'}
								overflow={'hidden'}
								position={'relative'}
							>
								<LocationPatientProfile
									latitude={patient?.refLocation?.lat}
									longitude={patient?.refLocation?.lon}
									accuracy={patient?.refLocation?.accuracy}
									center={sharedCenter}
									mapType={mapType}
								/>

								<AbsoluteCenter
									top={6}
									bgColor={'rgba(0, 0, 0, 0.5)'}
									color={'white'}
									p={2}
									borderRadius={8}
								>
									<Text fontSize={'md'} fontWeight={'bold'}>
										{t('Geofence radius')}{' '}
										{patient?.refLocation?.accuracy ||
											'N/A'}{' '}
										{t('Meters')}
									</Text>
								</AbsoluteCenter>
							</Stack>
							<Stack
								w={{ base: '100%', lg: '50%' }}
								h={'100%'}
								bgColor={'white'}
								borderRadius={10}
								mt={'2'}
								overflow={'hidden'}
							>
								<LocationPatientProfile
									latitude={dataPatient?.lastLocation?.lat}
									longitude={dataPatient?.lastLocation?.lon}
									accuracy={dataPatient?.lastLocation?.accuracy}
									center={sharedCenter}
									mapType={mapType}
								/>

							</Stack>
						</Stack>
						<Stack
							direction={{ base: 'column', lg: 'row' }}
							w={'100%'}
							// h={{ base: '25rem', xl: '20rem' }}
							spacing={2}
							mt={4} // Espaciado entre filas
						>
							<Stack
								w={{ base: '100%', lg: '50%' }}
								h={{ base: '5rem', sm: '7rem', xl: '5rem' }}
								bgColor={'white'}
								borderRadius={10}
								justify={'center'}
								align={'center'}
							>
							</Stack>
						</Stack>
					</Box>
					<Stack direction="row" align="center" mb={2}>
					<Text fontWeight="bold">{t('Map View')}</Text>
						<select
							value={mapType}
							onChange={(e) => setMapType(e.target.value)}
							style={{ padding: '4px 8px', borderRadius: '6px' }}
						>
							<option value="roadmap">{t('Map')}</option>
							<option value="satellite">{t('Satellite')}</option>
							<option value="terrain">{t('Land')}</option>
							<option value="hybrid">{t('Hybrid')}</option>
						</select>
					</Stack>
				</Stack>
			) : (
				<VStack h={'70vh'} alignItems={'center'} justify={'center'}>
					<Heading zIndex={5}>{time}</Heading>
					<Text>{t('Collecting patient data')}</Text>
					<Spinner />
				</VStack>
			)}
		</Stack>
	);
};
