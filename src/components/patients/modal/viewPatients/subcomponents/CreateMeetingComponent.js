import { Button, useToast } from '@chakra-ui/react';
import { requestVideoCall } from '../../../../../services/WatchService';
import { requestVideoCallEmergencyButton } from '../../../../../services/EmergencyButtonsServices';
import { errorToast } from '../../../../../utils/toast';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

const CreateMeetingComponent = ({ smartWatch, emergencyButton }) => {
	const toast = useToast();
	const navigate = useNavigate();
	const { t } = useTranslation();
	// Determinar el tipo de dispositivo que se está utilizando
	const deviceType = smartWatch ? 'smartWatch' : 'emergencyButton';

	 // Obtener el dispositivo activo
	 const activeDevice = smartWatch || emergencyButton;

	 // Verificar si tenemos un dispositivo válido
	 const hasValidDevice = Boolean(activeDevice);
     let emergencyButtonId = null;
     let watchId = null;
	const submitCreateMeeting = () => {
		if (!hasValidDevice) return;
		const imei = activeDevice.imei;
		if(deviceType === 'smartWatch'){
		 watchId = activeDevice.watchId
		}else{
		  emergencyButtonId = activeDevice.emergencyButtonId
		}
		// const { imei, watchId } = smartWatch;

		localStorage.setItem('meetUsername', 'app');
		localStorage.setItem('meetRoomId', imei + '_AoW');
		localStorage.setItem('meetNickName', imei);
		localStorage.setItem('meetTag', '123456');
		localStorage.setItem('meetPassword', '123456');
		if(deviceType === 'smartWatch'){
			localStorage.setItem('meetWatchId', watchId);
		    localStorage.setItem('meetWatchImei', imei);

		    // window.location.href = '/meeting';
		    requestVideoCall(imei)
		        .then(res => {
			        window.location.href = '/meeting';
			        console.log('Response', res);
		        })
		        .catch(e => {
			        console.log('Error', e);
			        return errorToast(toast, t('Could not connect'));
		        });

		}else{
			localStorage.setItem('meetEmergencyButtonId', emergencyButtonId);
		    localStorage.setItem('meetEmergencyButtonImei', imei);

			// window.location.href = '/meeting';
		    requestVideoCallEmergencyButton(imei)
		        .then(res => {
			    window.location.href = '/meeting';
			    console.log('Response', res);
		    })
		    .catch(e => {
			console.log('Error', e);
			return errorToast(toast, t('Could not connect'));
		    });
		}


		// window.location.href = '/meeting';
		requestVideoCall(imei)
			.then(res => {
				localStorage.setItem('aow_prev_path', window.location.pathname + window.location.search);
				window.location.href = '/meeting';
				console.log('Response', res);
				// Redirigir a /home después de 5 segundos
				setTimeout(() => {
					navigate('/home');
				}, 5000);
			})
			.catch(e => {
				console.log('Error', e);
				return errorToast(toast, 'No se ha podido conectar.');
			});
	};

	if(deviceType === 'smartWatch'){

		return (
			<Button
				bg={'teal300'}
				color={'white'}
				rounded={'md'}
				_hover={{
					transform: 'translateY(-2px)',
					boxShadow: 'lg',
				}}
				onClick={submitCreateMeeting}
			>
				{t('Make Video Call')}
			</Button>
		);

	}else{

		return (
			<Button
				bg={'teal300'}
				color={'white'}
				rounded={'md'}
				_hover={{
					transform: 'translateY(-2px)',
					boxShadow: 'lg',
				}}
				onClick={submitCreateMeeting}
			>
				{t('Make Call')}
			</Button>
		);


	}

};
export default CreateMeetingComponent;
