import {
  AbsoluteCenter,
  Heading,
  Spinner,
  Stack,
  Text,
  Box,
  useToast,
  Button,
} from '@chakra-ui/react';
import { LocationPatientProfile } from './LocationPatientProfile';
import { convertMinSeconds } from '../../../../../utils/ConvertMinSeconds';
import { ProgressBarSteps } from './ProgressBarSteps';
import CreateMeetingComponent from './CreateMeetingComponent';
import { errorToast, okToast } from '../../../../../utils/toast';
import { sendReconfigureSos } from '../../../../../services/PatientServices';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';

export const DataEmergencyButtonPatientProfile = ({
  dataPatientEmergencyButton,
  refreschDataEmergencyButton,
  refreshDataPatientEmergencyButton,
  refreshCounter,
  patient,
}) => {
  const time = convertMinSeconds(refreshCounter);
  const { t } = useTranslation();
  const toast = useToast();
  const isConnected = dataPatientEmergencyButton.connectionStatus === true;

  /* -------------- Selector de mapa -------------- */
  const [mapType, setMapType] = useState('hybrid');
  const MapSelector = (
    <Stack direction="row" align="center">
      <Text fontWeight="bold" whiteSpace="nowrap">
        {t('Map View')}
      </Text>
      <select
        value={mapType}
        onChange={(e) => setMapType(e.target.value)}
        style={{
          padding: '4px 8px',
          borderRadius: '6px',
          border: '1px solid #ccc',
        }}
      >
        <option value="roadmap">{t('Map')}</option>
        <option value="satellite">{t('Satellite')}</option>
        <option value="terrain">{t('Land')}</option>
        <option value="hybrid">{t('Hybrid')}</option>
      </select>
    </Stack>
  );

  /* -------------- Funciones -------------- */
  const resendSOS = async () => {
    if (!isConnected) return errorToast(toast, 'ERROR', t('Device no connected'));
    try {
      await sendReconfigureSos(patient.patientId);
      okToast(toast, t('Correct request'), t('SOS reconfiguration'));
    } catch (e) {
      errorToast(toast, t('ERROR SENDING'), e);
    }
  };

  /* -------------- Early return -------------- */
  if (!Object.keys(dataPatientEmergencyButton).length) {
    return (
      <Stack w="100%" pt={4}>
        <AbsoluteCenter>
          <Text>{t('No button assigned')}</Text>
        </AbsoluteCenter>
      </Stack>
    );
  }

  /* -------------- Constantes -------------- */
  const CARD_H = { base: '14rem', lg: '14rem' };
  const btn = {
    bg: '#289285',
    color: 'white',
    fontSize: 'sm',
    h: '32px',
    px: '3',
    borderRadius: 'md',
    fontWeight: 'normal',
    _hover: { bg: '#289285', transform: 'translateY(-2px)', boxShadow: 'lg' },
    _active: { bg: '#289285' },
  };

  /* ============== RENDER ============== */
  return (
    <div style={{ position: 'relative', minHeight: '60vh' }}>
      <Stack w="100%" gap={5} pt={{ base: 2, md: 3, lg: 5 }} position="relative">
        {/* Overlay de carga */}
        {refreshDataPatientEmergencyButton && (
          <Box
            position="absolute"
            top="32px"
            right="32px"
            bg="rgba(255,255,255,0.80)"
            px={6}
            py={4}
            borderRadius="xl"
            boxShadow="lg"
            backdropFilter="blur(3px)"
            zIndex={999}
          >
            <Heading size="lg">{time}</Heading>
            <Text>{t('Collecting patient data')}</Text>
            <Spinner />
          </Box>
        )}

        {/* Botones cabecera */}
        <Stack direction="row" justify="center" spacing={4}>
          <Button {...btn} onClick={resendSOS}>
            {t('Resend SOS')}
          </Button>
          <Button {...btn} onClick={refreschDataEmergencyButton}>
            {t('Refresh')}
          </Button>
        </Stack>

        {/* Videollamada */}
        <Stack direction="row" justify="center">
          <CreateMeetingComponent emergencyButton={patient?.EmergencyButton} />
        </Stack>

        {/* ------------- CONTENIDO ------------- */}
        <Stack gap={{ base: 1, sm: 3 }} overflowY="auto">
          {/* FILA 1 */}
          <Stack direction={{ base: 'column', lg: 'row' }} gap={2 /* gap 2 como en Reloj */}>
            {/* Pasos */}
            <Stack
              w={{ base: '100%', lg: '33.333%' }}
              h={CARD_H}
              bg="gray.200"
              borderRadius={10}
              p={2}
              justify="center"
              align="center"
            >
              <ProgressBarSteps dataPatient={dataPatientEmergencyButton} />
            </Stack>

            {/* Selector MAPA en móvil (entre tarjetas) */}
            <Box display={{ base: 'flex', lg: 'none' }} mt={1}>
              {MapSelector}
            </Box>

            {/* Geovalla */}
            <Stack
              w={{ base: '100%', lg: '66.667%' }}
              h={CARD_H}
              bg="white"
              borderRadius={10}
              overflow="hidden"
              position="relative"
            >
              <LocationPatientProfile
                latitude={patient?.refLocation?.lat}
                longitude={patient?.refLocation?.lon}
                accuracy={patient?.refLocation?.accuracy}
                mapType={mapType}
              />
              <AbsoluteCenter
                top={10}
                bg="rgba(0,0,0,0.5)"
                color="white"
                p={2}
                borderRadius={8}
              >
                <Text fontWeight="bold" fontSize="md">
                  {t('Geofence radius')} {patient?.refLocation?.accuracy || 'N/A'} {t('Meters')}
                </Text>
              </AbsoluteCenter>
            </Stack>
          </Stack>

          {/* Selector escritorio */}
          <Box display={{ base: 'none', lg: 'flex' }}>{MapSelector}</Box>

          {/* FILA 2 : Ubicación */}
          <Stack
            w="100%"
            h={CARD_H}
            bg="gray.200"
            borderRadius={10}
            overflow="hidden"
            align="center"
            justify="center"
            mb={6 /* margen inferior extra */}
          >
            {dataPatientEmergencyButton?.lastLocation?.lat ? (
              <LocationPatientProfile
                latitude={dataPatientEmergencyButton.lastLocation.lat}
                longitude={dataPatientEmergencyButton.lastLocation.lon}
                accuracy={dataPatientEmergencyButton.lastLocation.accuracy}
                mapType={mapType}
              />
            ) : (
              <Text color="gray.600" fontSize="lg">
                {t('No hay datos de ubicación')}
              </Text>
            )}
          </Stack>
        </Stack>
      </Stack>
    </div>
  );
};
