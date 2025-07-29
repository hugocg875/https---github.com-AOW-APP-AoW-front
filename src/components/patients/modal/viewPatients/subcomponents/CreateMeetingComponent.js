import { Button, useToast } from '@chakra-ui/react';
import { requestVideoCall } from '../../../../../services/WatchService';
import { requestVideoCallEmergencyButton } from '../../../../../services/EmergencyButtonsServices';
import { errorToast } from '../../../../../utils/toast';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BsPeopleFill } from 'react-icons/bs'; // <-- Importa el icono aquí

const CreateMeetingComponent = ({ smartWatch, emergencyButton }) => {
  const toast = useToast();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const deviceType = smartWatch ? 'smartWatch' : 'emergencyButton';
  const activeDevice = smartWatch || emergencyButton;
  const hasValidDevice = Boolean(activeDevice);

  const submitCreateMeeting = async () => {
    if (!hasValidDevice) return;

    const imei = activeDevice.imei;
    let watchId = null;
    let emergencyButtonId = null;

    if (deviceType === 'smartWatch') {
      watchId = activeDevice.watchId;
      localStorage.setItem('meetWatchId', watchId);
      localStorage.setItem('meetWatchImei', imei);
    } else {
      emergencyButtonId = activeDevice.emergencyButtonId;
      localStorage.setItem('meetEmergencyButtonId', emergencyButtonId);
      localStorage.setItem('meetEmergencyButtonImei', imei);
    }

    localStorage.setItem('meetUsername', 'app');
    localStorage.setItem('meetRoomId', imei + '_AoW');
    localStorage.setItem('meetNickName', imei);
    localStorage.setItem('meetTag', '123456');
    localStorage.setItem('meetPassword', '123456');
    localStorage.setItem('aow_prev_path', window.location.pathname + window.location.search);

    try {
      if (deviceType === 'smartWatch') {
        await requestVideoCall(imei);
      } else {
        await requestVideoCallEmergencyButton(imei);
      }
      // No borrar nada aquí. Solo navega.
      navigate('/meeting', { replace: true });
    } catch (e) {
      errorToast(toast, t('Could not connect'));
    }
  };

  return (
    <Button
      leftIcon={<BsPeopleFill size={22} />} // <-- Icono a la izquierda del texto
      bg={'#319795'}
      color={'white'}
      rounded={'md'}
      _hover={{
        transform: 'translateY(-2px)',
        boxShadow: 'lg',
      }}
      onClick={submitCreateMeeting}
    >
      {deviceType === 'smartWatch' ? t('Make Video Call') : t('Make Call')}
    </Button>
  );
};

export default CreateMeetingComponent;
