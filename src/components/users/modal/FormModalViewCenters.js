import { Modal, ModalBody, ModalContent, ModalOverlay } from '@chakra-ui/react';
import { FormViewCenters } from '../formViewCenters/FormViewCenters';

export const FormModalViewCenters = ({
	onClose,
	isOpen,
	allCenters,
	setAllCenters,
	setUserIdSelect,
	isFinishGetAllPatients,
	setIsFinishGetAllPatients,
	onOpenModalUser,
	setStep,
	userIdSelect,
	isReloadCentersByUser,
	setIsReloadCentersByUser,
	isReloadPatientsByUser,
	setIsReloadPatientsByUser,
	setOnCloseStatus,
}) => {
	return (
		<>
			<Modal isCentered onClose={onClose} isOpen={isOpen}>
				<ModalOverlay />
				<ModalContent>
					<ModalBody>
						<FormViewCenters
							onClose={onClose}
							allCenters={allCenters}
							setAllCenters={setAllCenters}
							setUserIdSelect={setUserIdSelect}
							isFinishGetAllPatients={isFinishGetAllPatients}
							setIsFinishGetAllPatients={
								setIsFinishGetAllPatients
							}
							onOpenModalUser={onOpenModalUser}
							setStep={setStep}
							userIdSelect={userIdSelect}
							isReloadCentersByUser={isReloadCentersByUser}
							setIsReloadCentersByUser={setIsReloadCentersByUser}
							isReloadPatientsByUser={isReloadPatientsByUser}
							setIsReloadPatientsByUser={
								setIsReloadPatientsByUser
							}
							setOnCloseStatus={setOnCloseStatus}
						/>
					</ModalBody>
				</ModalContent>
			</Modal>
		</>
	);
};
