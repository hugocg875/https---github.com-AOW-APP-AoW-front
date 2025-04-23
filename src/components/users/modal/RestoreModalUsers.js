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

import { updateUser } from '../../../services/UserServices';
import { okToast, errorToast } from '../../../utils/toast';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
export const RestoreModalUsers = ({
	isOpen,
	onCloseRestoreModalUser,
	onCloseFormCreateUserModal,
	inputCreateUser,
	userIdRestored,
	isReload,
	setIsReload,
	setStep,
	resetInputCreateUser,
}) => {
	const toast = useToast();
	const { user } = useSelector(state => state.auth);
	const { selectCenter } = useSelector(state => state.selectedCenter);
	const { name, lastname, password, email } = inputCreateUser;
    const { t } = useTranslation();
	const handleRestoreUser = async () => {
		try {
			const role = selectCenter?.role === 'admin';
			const response = await updateUser({
				userId: userIdRestored,
				name,
				lastname,
				password,
				email,
				notDeleted: true,
				role,
				centerId: selectCenter?.centerId,
			});

			if (!response) {
				return errorToast(toast, t('Error restore user'));
			}

			if (user?.isAdmin) {
				setStep(2);
			}
			onCloseRestoreModalUser();
			onCloseFormCreateUserModal();
			setIsReload(!isReload);
			okToast(toast, t('restore user'));
		} catch (error) {
			errorToast(toast, t('Error restore user'), error.message);
		}
	};

	const handleCancel = () => {
		resetInputCreateUser();
		onCloseRestoreModalUser();
	};

	return (
		<>
			<Modal
				closeOnOverlayClick={false}
				isOpen={isOpen}
				onClose={handleCancel}
			>
				<ModalOverlay />
				<ModalContent>
					<ModalHeader display={'flex'} justifyContent={'center'}>
						{t('User recovery')}
					</ModalHeader>
					<ModalCloseButton />
					<ModalBody pb={6}>
						<Text>
							{t('User created and deleted')}{' '}
							<Text as='b'>{t('restore user?')}</Text>
						</Text>
					</ModalBody>

					<ModalFooter
						gap={5}
						display={'flex'}
						flexDirection={'row'}
						justifyContent={'center'}
					>
						<Button
							variant={'redAow'}
							onClick={handleCancel}
							ml={3}
						>
							{t('Cancel')}
						</Button>
						<Button variant={'teal300'} onClick={handleRestoreUser}>
							{t('restore')}
						</Button>
					</ModalFooter>
				</ModalContent>
			</Modal>
		</>
	);
};
