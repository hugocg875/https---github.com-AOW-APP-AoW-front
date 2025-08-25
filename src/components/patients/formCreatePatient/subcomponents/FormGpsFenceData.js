import {
	Box,
	Text,
	VStack,
	Stack,
	FormControl,
	FormLabel,
	Input,
	Button,
	Spinner,
	useToast,
	useBreakpointValue,
	Select,
} from '@chakra-ui/react';
import { useState, useEffect, useCallback, Suspense } from 'react';
import { APIProvider, Map, Marker } from '../../../../lazy/gmaps';
import { errorToast } from '../../../../utils/toast';
import { Circle } from './../../modal/viewPatients/subcomponents/CircleMaps';
import { useTranslation } from 'react-i18next'

export const FormGpsFenceData = ({ handleChangeUser, inputUser }) => {
	const toast = useToast();
	const { t } = useTranslation();

	const houseUserIcon = '/faHouseUser.svg'; 
	const [mapType, setMapType] = useState('hybrid');

	// Estados para la localización y radio
	const [markerPosition, setMarkerPosition] = useState({
		lat: inputUser?.refLocation?.lat ?? null,
		lon: inputUser?.refLocation?.lon ?? null,
	});
	const [radiusThreshold, setRadiusThreshold] = useState(
		inputUser?.defaultValueAlarmConfig?.location?.radiusThreshold || 100 // Valor por defecto 100
	);
	// Inputs controlados para edición manual
	const [latInput, setLatInput] = useState(markerPosition.lat ?? "");
	const [lonInput, setLonInput] = useState(markerPosition.lon ?? "");

	const [initialLocationSet, setInitialLocationSet] = useState(false);
	const [isLoading, setIsLoading] = useState(false);

	// Sincroniza los inputs al cambiar markerPosition (desde drag o backend)
	useEffect(() => {
		setLatInput(markerPosition.lat ?? "");
		setLonInput(markerPosition.lon ?? "");
	}, [markerPosition.lat, markerPosition.lon]);

	// Sincroniza markerPosition con cambios externos (inputUser)
	useEffect(() => {
		setMarkerPosition({
			lat: inputUser?.refLocation?.lat ?? null,
			lon: inputUser?.refLocation?.lon ?? null,
		});
		setRadiusThreshold(
			inputUser?.defaultValueAlarmConfig?.location?.radiusThreshold || ''
		);
	}, [inputUser]);

	// Handler para mover marker arrastrando
	const handleMarkerDragEnd = useCallback(
		e => {
			try {
				const newLat = e.latLng.lat();
				const newLng = e.latLng.lng();
				setMarkerPosition({ lat: newLat, lon: newLng });
			} catch (error) {
				errorToast(toast, t('Not update marker position'));
			}
		},
		[toast, t]
	);

	// Inputs: al confirmar edición manual de latitud
	const commitLatChange = () => {
		const val = parseFloat(latInput);
		if (!isNaN(val)) {
			setMarkerPosition(mp => ({ ...mp, lat: val }));
		} else {
			errorToast(toast, t('Latitude not valid'));
		}
	};

	// Inputs: al confirmar edición manual de longitud
	const commitLonChange = () => {
		const val = parseFloat(lonInput);
		if (!isNaN(val)) {
			setMarkerPosition(mp => ({ ...mp, lon: val }));
		} else {
			errorToast(toast, t('Longitude not valid'));
		}
	};

	// Radio de la geovalla
	const handleRadiusChange = (e) => {
	const v = Number(e.target.value);
	setRadiusThreshold(Number.isFinite(v) ? v : 0);
	};

	// Obtener localización actual del navegador
	const getCurrentLocation = () => {
		setIsLoading(true);
		if (navigator.geolocation) {
			navigator.geolocation.getCurrentPosition(
				position => {
					try {
						const { latitude, longitude } = position.coords;
						setMarkerPosition({ lat: latitude, lon: longitude });
						setIsLoading(false);
					} catch (error) {
						errorToast(toast, t('Location not be established'));
						setIsLoading(false);
					}
				},
				error => {
					errorToast(toast, t('Location not be obtained'), error);
					setIsLoading(false);
				}
			);
		} else {
			errorToast(toast, t('Geolocation not supported'));
			setIsLoading(false);
		}
	};

	// Actualiza datos al backend
	useEffect(() => {
		try {
			// Solo si la localización inicial no está puesta o si hay cambios
			if (
				!initialLocationSet ||
				markerPosition.lat !== inputUser?.refLocation?.lat ||
				markerPosition.lon !== inputUser?.refLocation?.lon ||
				radiusThreshold !==
					inputUser?.defaultValueAlarmConfig?.location?.radiusThreshold
			) {
				handleChangeUser({
					target: {
						name: 'refLocation',
						value: markerPosition,
					},
				});
				handleChangeUser({
					target: {
						name: 'defaultValueAlarmConfig.location.radiusThreshold',
						value: radiusThreshold,
					},
				});

				setInitialLocationSet(true);
			}
		} catch (error) {
			errorToast(toast, t('Data not updated'));
		}
	}, [
		markerPosition,
		radiusThreshold,
		handleChangeUser,
		initialLocationSet,
		inputUser,
		toast,
		t,
	]);

	const mapHeight = useBreakpointValue({ base: '250px', md: '400px' });

	return (
		<VStack spacing={2} align='center'>
			<Box
				w={'100%'}
				h={mapHeight}
				bgColor={'gray.200'}
				borderRadius='md'
				overflow='hidden'
				position={'relative'}
			>
				{isLoading ? (
					<Box
						position='absolute'
						top='50%'
						left='50%'
						transform='translate(-50%, -50%)'
						display='flex'
						flexDirection='column'
						alignItems='center'
						justifyContent='center'
						w='100%'
						h='100%'
						bgColor='rgba(255, 255, 255, 0.8)'
					>
						<Spinner size='xl' color='teal.500' />
						<Text mt={4}>{t('Getting location')}</Text>
					</Box>
				) : markerPosition.lat && markerPosition.lon ? (
					<Suspense fallback={null}>
						<APIProvider apiKey={process.env.REACT_APP_GOOGLE_MAPS_KEY}>
							<Map
								defaultCenter={{ lat: markerPosition.lat, lng: markerPosition.lon }}
								defaultZoom={13}
								gestureHandling={'greedy'}
								disableDefaultUI={true}
								// center={{
								// 	lat: markerPosition.lat,
								// 	lng: markerPosition.lon,
								// }}
								mapTypeId={mapType}
							>
								{/* --------- AQUÍ CAMBIÓ EL MARKER PARA MOSTRAR EL ICONO SVG --------- */}
		
								<Marker
									position={{
										lat: markerPosition.lat,
										lng: markerPosition.lon,
									}}
									draggable={true}
									onDragEnd={handleMarkerDragEnd}
									icon={{
										url: houseUserIcon,                 // <- usa el svg del /public
										scaledSize: { width: 40, height: 40 },
										anchor: { x: 20, y: 20 }            // centra la casita
									}}
								/>
								<Circle
									center={{
										lat: markerPosition.lat,
										lng: markerPosition.lon,
									}}
									radius={parseFloat(radiusThreshold) || 200}
									strokeColor={'#000'}
									strokeOpacity={1}
									strokeWeight={1}
									fillColor={'#00ff62ff'}
									fillOpacity={0.23}
								/>
							</Map>
						</APIProvider>
					</Suspense>
				) : (
					<Box
						position='absolute'
						top='50%'
						left='50%'
						transform='translate(-50%, -50%)'
					>
						<Text>{t('No location data')}</Text>
					</Box>
				)}
			</Box>

			<Button onClick={getCurrentLocation} colorScheme='teal'>
				{t('Get Location')}
			</Button>

			<Stack
				direction={{ base: 'column', md: 'row' }}
				spacing={4}
				w='full'
				justify='center'
				align='center'
			>
				<FormControl>
					<FormLabel>{t('Latitude')}</FormLabel>
					<Input
						type="number"
						value={latInput}
						onChange={e => setLatInput(e.target.value)}
						onBlur={commitLatChange}
						onKeyDown={e => e.key === "Enter" && commitLatChange()}
						bgColor='white'
						placeholder={t('Latitude')}
					/>
				</FormControl>
				<FormControl>
					<FormLabel>{t('Longitude')}</FormLabel>
					<Input
						type="number"
						value={lonInput}
						onChange={e => setLonInput(e.target.value)}
						onBlur={commitLonChange}
						onKeyDown={e => e.key === "Enter" && commitLonChange()}
						bgColor='white'
						placeholder={t('Longitude')}
					/>
				</FormControl>
				<FormControl>
					<FormLabel>{t('Geofence Radius')}</FormLabel>
					<Input
						type='number'
						value={radiusThreshold ?? ""}
						onChange={handleRadiusChange}
						bgColor='white'
					/>
				</FormControl>
				<FormControl>
					<FormLabel>{t('Map View')}</FormLabel>
					<Select value={mapType ?? ""} onChange={(e) => setMapType(e.target.value)}>
						<option value="roadmap">{t('Map')}</option>
						<option value="satellite">{t('Satellite')}</option>
						<option value="terrain">{t('Land')}</option>
						<option value="hybrid">{t('Hybrid')}</option>
					</Select>
				</FormControl>
			</Stack>
		</VStack>
	);
};
