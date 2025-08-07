import { useEffect, useState } from 'react';
import { GoogleMap, LoadScript, Marker } from '@react-google-maps/api';
import { Box, AbsoluteCenter, Text, useDisclosure, Modal, ModalOverlay, ModalContent, ModalBody, Image, IconButton } from '@chakra-ui/react';
import { CloseIcon } from '@chakra-ui/icons';
import { useTranslation } from 'react-i18next';

// Utilidad para obtener la url ORIGINAL de la foto sin _crop
const getOriginalPatientImageUrl = (photoPatient) => {
	if (!photoPatient) return 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';
	// Si ya es una url completa
	if (photoPatient.startsWith('http')) return photoPatient.replace('_crop', '');
	// Si es un string simple
	return `https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/${photoPatient.replace('_crop', '')}`;
};

export const LocationPatientMarker = ({
	latitude = null,
	longitude = null,
	onLocationChange,
	photoPatient, // url de la foto _crop
}) => {
	const containerStyle = {
		width: '100%',
		height: '100%',
	};
	const { t } = useTranslation();

	const mapOptions = {
		gestureHandling: 'greedy',
		disableDefaultUI: true,
	};

	const [position, setPosition] = useState({ lat: latitude, lng: longitude });
	const { isOpen, onOpen, onClose } = useDisclosure();
	const [imageError, setImageError] = useState(false);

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

	useEffect(() => {
		if (latitude !== null && longitude !== null) {
			setPosition({ lat: latitude, lng: longitude });
		}
	}, [latitude, longitude]);

	// URL de la miniatura del marcador (crop) y la original para la modal
	const iconUrl = photoPatient || 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';
	const originalUrl = getOriginalPatientImageUrl(photoPatient);

	// Necesitamos usar window.google.maps.Size y Point después de que el script se haya cargado
	const getMarkerIcon = () => {
		if (window.google && window.google.maps) {
			return {
				url: iconUrl,
				scaledSize: new window.google.maps.Size(48, 48),   // tamaño
				origin: new window.google.maps.Point(0, 0),
				anchor: new window.google.maps.Point(24, 24),       // anclar al centro
			};
		}
		return undefined; // Hasta que cargue Google Maps
	};

	// Custom overlay para el marker, como workaround a la falta de onClick nativo en Google Marker
	const MarkerWithClick = () => (
		<>
			<Marker
				position={position}
				draggable={true}
				onDragEnd={handleMarkerDragEnd}
				icon={getMarkerIcon()}
				onClick={onOpen}
			/>
			{/* Modal de la foto */}
			<Modal isOpen={isOpen} onClose={onClose} isCentered size="xl">
				<ModalOverlay bg="rgba(40,40,40,0.6)" />
				<ModalContent
					bg="white"
					boxShadow="lg"
					display="flex"
					alignItems="center"
					justifyContent="center"
					maxW="90vw"
					maxH="80vh"
				>
					<ModalBody
						display="flex"
						justifyContent="center"
						alignItems="center"
						p={0}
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
							src={originalUrl}
							alt="Foto del paciente"
							maxW="80vw"
							maxH="70vh"
							borderRadius="xl"
							objectFit="contain"
							onError={() => setImageError(true)}
						/>
						{imageError && (
							<Text color="red.500" mt={2}>
								No se pudo cargar la foto
							</Text>
						)}
					</ModalBody>
				</ModalContent>
			</Modal>
		</>
	);

	return (
		<Box
			w={'100%'}
			h={'100%'}
			bgColor={'gray.200'}
			borderRadius={10}
			position={'relative'}
		>
			{position.lat && position.lng ? (
				<LoadScript googleMapsApiKey='AIzaSyCcTDxpBZfOkhD4lrj95jaSSwEO1vgfw6U'>
					<GoogleMap
						mapContainerStyle={containerStyle}
						center={position}
						zoom={13}
						options={mapOptions}
					>
						<MarkerWithClick />
					</GoogleMap>
				</LoadScript>
			) : (
				<AbsoluteCenter>
					<Text>{t('No location data')}</Text>
				</AbsoluteCenter>
			)}
		</Box>
	);
};
