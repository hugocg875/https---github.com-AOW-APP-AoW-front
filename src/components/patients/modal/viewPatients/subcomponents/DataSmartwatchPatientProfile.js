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
import {
  updatePatient,
  sendReconfigureSos,
  resetStepsSmartwatch
} from '../../../../../services/PatientServices';
import { useTranslation } from 'react-i18next';
import { useState, useEffect } from 'react';
import { wrap } from 'framer-motion';
import axios from 'axios';
import { RefreshInterval } from './RefreshInterval'; // ajusta la ruta si es necesario



export const DataSmartwatchPatientProfile = ({
	dataPatient,
	refreschData,
	refreshDataPatient,
	refreshCounter,
	patient,
}) => {
	const time = convertMinSeconds(refreshCounter);
	const { t } = useTranslation();
	console.log('datapatient: ', dataPatient);
	console.log('dataPatient.Vitals: ', dataPatient?.vitals);
	console.log('dataPatient.vitals.heratRate: ', dataPatient?.vitals?.heartRate);
	console.log("dataPatient.steps:", dataPatient.steps);
	console.log('dataPatient.vitals.steps: ', dataPatient?.vitals?.steps);
	const [dailySteps, setDailySteps] = useState(
		typeof dataPatient?.vitals?.steps === 'number' ? dataPatient.vitals.steps : 0

	);

	const [isPaused, setIsPaused] = useState(false);
	console.log("Daily Steps: ", dailySteps);
	const togglePause = () => setIsPaused(prev => !prev);

	const resetSteps = async () => {
	    try {
		    await resetStepsSmartwatch(patient?.SmartWatch?.imei);
		    setDailySteps(0);
		    okToast(toast, '✅ Pasos reiniciados');
	    } catch (error) {
		    errorToast(toast, '❌ Error al reiniciar los pasos', error);
	    }
    };
	console.log("dailySteps2: ", dailySteps);


	const [mapType, setMapType] = useState('hybrid');

	const [isEditing, setIsEditing] = useState(false);
	const [editedCenter, setEditedCenter] = useState({
	lat: Number(patient?.refLocation?.lat) || 0,
	lng: Number(patient?.refLocation?.lon) || 0,
	});
	const [editedRadius, setEditedRadius] = useState(
	patient?.refLocation?.accuracy || 100
	);

	const handleEditGeofence = () => {
		setEditedCenter({
			lat: patient?.refLocation?.lat,
			lng: patient?.refLocation?.lon,
		});
		setEditedRadius(patient?.refLocation?.accuracy || 100);
		setIsEditing(true);
	};



const handleSaveGeofence = async () => {
  console.log('📍 Centro actualizado:', editedCenter);
  console.log('📏 Radio actualizado:', editedRadius);

  const newRefLocation = {
    lat: editedCenter.lat,
    lon: editedCenter.lng,
    accuracy: editedRadius,
  };

  const updatedPatient = {
    ...patient,
    refLocation: newRefLocation,
  };

  try {
    await updatePatient(updatedPatient);

    // 🔁 Actualiza los datos para que se reflejen visualmente
    patient.refLocation = newRefLocation;
    setEditedCenter({
      lat: newRefLocation.lat,
      lng: newRefLocation.lon,
    });
    setEditedRadius(newRefLocation.accuracy);

    okToast(toast, '✅ Guardado', 'Geovalla actualizada');
    setIsEditing(false);
    refreschData(); // opcional, si quieres recargar desde el backend
  } catch (error) {
    errorToast(toast, '❌ Error', error);
  }
};


	
	const sharedCenter = {
		lat: parseFloat(dataPatient?.lastLocation?.lat || patient?.refLocation?.lat),
		lng: parseFloat(dataPatient?.lastLocation?.lon || patient?.refLocation?.lon),
	};


	const isConnected = dataPatient.connectionStatus === true;
	const toast = useToast();

	const resendSOS = async () => {
		if (!isConnected)
			return errorToast(
				toast,
				'ERROR',
				t('Device no connected'),
			);

		try {
			await sendReconfigureSos(patient.patientId);
			okToast(
				toast,
				t('Correct request'),
				t('SOS reconfiguration'),
			);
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

	useEffect(() => {
		if (typeof dataPatient?.vitals?.steps === 'number') {
			setDailySteps(dataPatient.vitals.steps);
		}
	}, [dataPatient?.vitals?.steps]);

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
					
					<Stack direction="row" align="center" mb={2} mt={3}>
					<Text fontWeight="bold">{t('Map View')}</Text>
						<select
							value={mapType}
							onChange={(e) => setMapType(e.target.value)}
							style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid #ccc'}}
						>
							<option value="roadmap">{t('Map')}</option>
							<option value="satellite">{t('Satellite')}</option>
							<option value="terrain">{t('Land')}</option>
							<option value="hybrid">{t('Hybrid')}</option>
						</select>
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
								{isEditing ? (
									<LocationPatientProfile
										center={editedCenter}
										latitude={editedCenter.lat}
										longitude={editedCenter.lng}
										accuracy={editedRadius}
										mapType={mapType}
										editable={true}
										onCenterChange={setEditedCenter}
										onRadiusChange={setEditedRadius}
									/>
									) : (
									<LocationPatientProfile
										latitude={patient?.refLocation?.lat}
										longitude={patient?.refLocation?.lon}
										accuracy={patient?.refLocation?.accuracy}
										center={{
										lat: patient?.refLocation?.lat,
										lng: patient?.refLocation?.lon,
										}}
										mapType={mapType}
									/>
									)}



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

								<Box position="absolute" bottom="12px" right="12px" zIndex="10">
									{isEditing ? (
										<Stack direction="row" spacing={2}>
										<input
											type="number"
											value={editedRadius}
											onChange={(e) => setEditedRadius(Number(e.target.value))}
											style={{
											padding: '4px 8px',
											borderRadius: '6px',
											border: '1px solid #ccc',
											}}
											min={10}
											max={1000}
										/>
										<button
											onClick={handleSaveGeofence}
											style={{
											padding: '8px 12px',
											background: '#38a169',
											color: 'white',
											borderRadius: '6px',
											border: 'none',
											cursor: 'pointer',
											fontWeight: 'bold',
											}}
										>
											{t('Save')}
										</button>
										</Stack>
									) : (
										<button
										onClick={handleEditGeofence}
										style={{
											padding: '8px 12px',
											background: '#3182ce',
											color: 'white',
											borderRadius: '6px',
											border: 'none',
											cursor: 'pointer',
											fontWeight: 'bold',
										}}
										>
										{t('Edit')}
										</button>
									)}
								</Box>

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
