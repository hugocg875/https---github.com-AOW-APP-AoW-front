import { APIProvider, Map, Marker } from '@vis.gl/react-google-maps';
import { Circle } from './CircleMaps';
import { AbsoluteCenter, Box, Text } from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';

export const LocationPatientProfile = ({
  latitude = null,
  longitude = null,
  accuracy = null,
  center = null,
  mapType = 'roadmap',
  editable = false,
  onCenterChange = () => {},
}) => {
  const { t } = useTranslation();
  const radius = accuracy;

  const mapCenter = center ?? {
    lat: parseFloat(latitude),
    lng: parseFloat(longitude),
  };

  const handleMarkerDragEnd = (e) => {
    const lat = e.latLng.lat();
    const lng = e.latLng.lng();
    onCenterChange({ lat, lng });
  };

  return (
    <Box
      w={'100%'}
      h={'100%'}
      bgColor={'gray.200'}
      borderRadius={10}
      position={'relative'}
    >
      {mapCenter?.lat && mapCenter?.lng ? (
        <APIProvider apiKey={'AIzaSyA2725OQiRmODvVMD-L7NitBtkU9p2ieR8'}>
          <Map
            defaultCenter={mapCenter}
            defaultZoom={13}
            gestureHandling={'greedy'}
            disableDefaultUI={true}
            mapTypeId={mapType}
          >

            <Marker
              position={mapCenter}
              draggable={editable}
              onDragEnd={editable ? handleMarkerDragEnd : undefined}
            />

            <Circle
              center={mapCenter}
              radius={parseFloat(radius) || 100}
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
