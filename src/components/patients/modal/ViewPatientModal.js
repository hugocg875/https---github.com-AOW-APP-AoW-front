import {
	Modal,
	ModalBody,
	ModalCloseButton,
	ModalContent,
	ModalHeader,
	ModalOverlay,
} from '@chakra-ui/react';
import { ProfilePatient } from './viewPatients/ProfilePatient';
import { useTranslation } from 'react-i18next';
export const ViewPatientModal = ({ onClose, isOpen, patient, isReload, setIsReload, initialTab }) => {
	const { t } = useTranslation();
	return (
		<>
			<Modal
				size={{ base: 'full', lg: '6xl' }}
				closeOnOverlayClick={false}
				onClose={onClose}
				isOpen={isOpen}
				isCentered
			>
				<ModalOverlay />
				<ModalContent h='90%'>
					<ModalHeader>{t('Patient data')}</ModalHeader>
					<ModalCloseButton />
					<ModalBody h='100%' overflowY='auto' p={0}>
						<ProfilePatient patient={patient} isReload={isReload} setIsReload={setIsReload} initialTab={initialTab} />
					</ModalBody>
				</ModalContent>
			</Modal>
		</>
	);
};
