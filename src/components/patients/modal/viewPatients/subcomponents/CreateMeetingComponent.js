import { Button, useToast } from '@chakra-ui/react';
import { requestVideoCall } from '../../../../../services/WatchService';
import { requestVideoCallEmergencyButton } from '../../../../../services/EmergencyButtonsServices';
import { errorToast } from '../../../../../utils/toast';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FaPhoneVolume } from "react-icons/fa"; // Para llamada (emergencyButton)
import { BsFillPeopleFill } from "react-icons/bs"; // Para videollamada (smartWatch)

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
    } else {
      emergencyButtonId = activeDevice.emergencyButtonId;
    }

    const meetData = {
      room: imei + '_AoW',
      nick: imei,
      tag: '123456',
      password: '123456',
      watchId,
      emergencyButtonId,
      username: 'app',
      prev: window.location.pathname + window.location.search,
      type: deviceType
    };

    try {
      if (deviceType === 'smartWatch') {
        await requestVideoCall(imei);
      } else {
        await requestVideoCallEmergencyButton(imei);
      }

      const params = new URLSearchParams(meetData).toString();
      navigate(`/meeting?${params}`, { replace: true });
    } catch (e) {
      errorToast(toast, t('Could not connect'));
    }
  };

  const icon = deviceType === 'smartWatch'
  ? <BsFillPeopleFill size={22} />
  : <FaPhoneVolume size={22} />;

  return (
    <Button
      leftIcon={icon}
      bg={'#3182ce'}
      color={'white'}
      rounded={'md'}
      fontWeight="normal" 
      _hover={{
        transform: 'translateY(-2px)',
        boxShadow: 'lg',
      }}
      onClick={submitCreateMeeting}
    >
      {deviceType === 'smartWatch' ? t('Video Call') : t('Call')}
    </Button>
  );
};

export default CreateMeetingComponent;
