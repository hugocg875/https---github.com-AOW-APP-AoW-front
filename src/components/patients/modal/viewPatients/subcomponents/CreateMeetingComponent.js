import { Button, useToast } from '@chakra-ui/react';
import { requestVideoCall } from '../../../../../services/WatchService';
import { requestVideoCallEmergencyButton } from '../../../../../services/EmergencyButtonsServices';
import { errorToast } from '../../../../../utils/toast';
<<<<<<< HEAD
import { useTranslation } from 'react-i18next';
=======
import { useNavigate } from 'react-router-dom';
>>>>>>> 1f777ab1ee93240c231856866921bb6281737f44

const CreateMeetingComponent = ({ smartWatch, emergencyButton }) => {
	const toast = useToast();
<<<<<<< HEAD
	const { t } = useTranslation();
=======
	const navigate = useNavigate();
>>>>>>> 1f777ab1ee93240c231856866921bb6281737f44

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


<<<<<<< HEAD
=======
		// window.location.href = '/meeting';
		requestVideoCall(imei)
			.then(res => {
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
>>>>>>> 1f777ab1ee93240c231856866921bb6281737f44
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
