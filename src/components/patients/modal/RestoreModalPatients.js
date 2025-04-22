import {
	Button,
	Modal,
	ModalBody,
	ModalCloseButton,
	ModalContent,
	ModalFooter,
	ModalHeader,
	ModalOverlay,
	Text,
	useToast,
} from '@chakra-ui/react';

import { updatePatient } from '../../../services/PatientServices';
import { okToast, errorToast } from '../../../utils/toast';
import { useTranslation } from 'react-i18next';

export const RestoreModalPatients = ({
	isOpen,
	onCloseRestoreModalPatient,
	onCloseFormCreatePatientModal,
	inputUser,
	patientIdRestored,
	isReload,
	setIsReload,
}) => {
	const toast = useToast();
	const { cifDni, name, lastname, centerId } = inputUser;
	const { t } = useTranslation();
	const handleRestorePatient = async () => {
		try {
			const response = await updatePatient({
				patientId: patientIdRestored,
				cifDni,
				name,
				lastname,
				centerId,
				notDeleted: true,
			});

			if (!response) {
				return errorToast(toast, t('Error restore patient'));
			}

			onCloseRestoreModalPatient();
			onCloseFormCreatePatientModal();
			setIsReload(!isReload);
			okToast(toast, t('restore patient'));
		} catch (error) {
			errorToast(toast, t('Error restore patient'), error.message);
		}
	};
	return (
		<>
			<Modal
				closeOnOverlayClick={false}
				isOpen={isOpen}
				onClose={onCloseRestoreModalPatient}
			>
				<ModalOverlay />
				<ModalContent>
					<ModalHeader display={'flex'} justifyContent={'center'}>
						{t('Patient recovery')}
					</ModalHeader>
					<ModalCloseButton />
					<ModalBody pb={6}>
						<Text>
							{t('Patient created and deleted')}{' '}
							<Text as='b'>{t('restore user?')}</Text>
						</Text>
					</ModalBody>

					<ModalFooter
						display={'flex'}
						flexDirection={'row'}
						justifyContent={'center'}
					>
						<Button
							variant={'teal300'}
							onClick={handleRestorePatient}
						>
							{t('restore')}
						</Button>
						<Button
							variant={'redAow'}
							onClick={onCloseRestoreModalPatient}
							ml={3}
						>
							{t('Cancel')}
						</Button>
					</ModalFooter>
				</ModalContent>
			</Modal>
		</>
	);
};
