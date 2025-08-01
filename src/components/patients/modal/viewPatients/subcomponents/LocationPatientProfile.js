import { APIProvider, Map, Marker } from '@vis.gl/react-google-maps';
import { Circle } from './CircleMaps';
import { AbsoluteCenter, Box, Text } from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';

function getZoomByRadius(radius) {
  if (!radius) return 15;
  if (radius <= 100) return 17;
  if (radius <= 200) return 16;
  if (radius <= 400) return 15;
  if (radius <= 800) return 14;
  if (radius <= 1600) return 13;
  if (radius <= 3200) return 12;
  if (radius <= 6400) return 11;
  return 10;
}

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
  const radius = accuracy; // accuracy es el radio en metros
  const zoom = getZoomByRadius(radius);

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
            defaultZoom={zoom}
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
              fillColor={'#00ff62ff'}
              fillOpacity={0.2}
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
