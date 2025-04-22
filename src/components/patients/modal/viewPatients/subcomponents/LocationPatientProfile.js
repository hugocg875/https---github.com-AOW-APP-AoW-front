import { APIProvider, Map, Marker } from '@vis.gl/react-google-maps';
import { Circle } from './CircleMaps';
import { AbsoluteCenter, Box, Text } from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';

export const LocationPatientProfile = ({
	latitude = null,
	longitude = null,
	accuracy = null,
}) => {
	const radius = accuracy;
	let position = {};
	const { t } = useTranslation();

	if (latitude && longitude) {
		position = {
			lat: parseFloat(latitude),
			lng: parseFloat(longitude),
		};
	}

	return (
		<Box
			w={'100%'}
			h={'100%'}
			bgColor={'gray.200'}
			borderRadius={10}
			position={'relative'}
		>
			{latitude && longitude ? (
				<APIProvider apiKey={'AIzaSyA2725OQiRmODvVMD-L7NitBtkU9p2ieR8'}>
					<Map
						defaultCenter={position}
						defaultZoom={13}
						gestureHandling={'greedy'}
						disableDefaultUI={true}
					>
						{(!radius || radius <= 12) && (
							<Marker position={position} />
						)}
						<Circle
							center={position}
							radius={radius}
							strokeColor={'#000'}
							strokeOpacity={1}
							strokeWeight={1}
							fillColor={'#FF0000'}
							fillOpacity={0.3}
						/>
					</Map>
				</APIProvider>
			) : (
				<AbsoluteCenter>
					<Text>{t('No location data')}</Text>
				</AbsoluteCenter>
			)}
		</Box>
	);
};
