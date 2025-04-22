import { useEffect, useState } from 'react';
import { GoogleMap, LoadScript, Marker } from '@react-google-maps/api';
import { Box, AbsoluteCenter, Text } from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';

export const LocationPatientMarker = ({
	latitude = null,
	longitude = null,
	onLocationChange,
	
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

	const handleMarkerDragEnd = event => {
		const { latLng } = event;
		const newLat = latLng.lat();
		const newLng = latLng.lng();
		setPosition({ lat: newLat, lng: newLng });

		if (onLocationChange) {
			onLocationChange({ lat: newLat, lon: newLng });
		}
	};

	useEffect(() => {
		if (latitude !== null && longitude !== null) {
			setPosition({ lat: latitude, lng: longitude });
		}
	}, [latitude, longitude]);

	return (
		<Box
			w={'100%'}
			h={'100%'}
			bgColor={'gray.200'}
			borderRadius={10}
			position={'relative'}
		>
			{position.lat && position.lng ? (
				<LoadScript googleMapsApiKey='AIzaSyDXGSYcqJdq1QT4p-VHLANFN5dpidX-Myw'>
					<GoogleMap
						mapContainerStyle={containerStyle}
						center={position}
						zoom={13}
						options={mapOptions}
					>
						<Marker
							position={position}
							draggable={true}
							onDragEnd={handleMarkerDragEnd}
						/>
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
