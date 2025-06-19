import { useState } from 'react';
import { forgotPassword } from '../../services/UserServices';

import {
	Modal,
	ModalOverlay,
	ModalContent,
	ModalHeader,
	ModalFooter,
	ModalBody,
	ModalCloseButton,
	Button,
	FormControl,
	FormLabel,
	Input,
	useToast,
} from '@chakra-ui/react';
import { okToast, errorToast } from '../../utils/toast';
import { checkEmail } from '../../utils/CheckingData';
import { VerificationCodeModal } from './VerificationCodeModal';
import { useTranslation } from 'react-i18next';

export const ForgotPasswordModal = ({ isOpen, onClose }) => {
	const [email, setEmail] = useState('');
	const [emailToResend, setEmailToResend] = useState('');
	const [isVerificationOpen, setIsVerificationOpen] = useState(false);
	const toast = useToast();
	const { t } = useTranslation();
	const handleChangeEmail = event => setEmail(event.target.value);

	const storeEmailToResend = () => {
		setEmailToResend(email);
	};

	const handleSubmit = async () => {
		try {
			const checkingEmail = checkEmail(email);
			if (!checkingEmail)
				return errorToast(
					toast,
					t('Incorrect email'),
					t('valid email'),
				);

			const response = await forgotPassword(email);

			if (!response) {
				return errorToast(
					toast,
					t('Error recover password'),
				);
			}

			okToast(toast, t('Email reset password'));
			setEmail('');
			setIsVerificationOpen(true);
			storeEmailToResend();
		} catch (error) {
			errorToast(
				toast,
				t('Error recover password'),
				error.message,
			);
		}
	};

	const handleClose = () => {
		setEmail('');
		setIsVerificationOpen(false);
		onClose();
	};

	return (
		<>
			<Modal
				isOpen={isOpen}
				onClose={handleClose}
				isCentered
				closeOnOverlayClick={false}
			>
				<ModalOverlay />
				<ModalContent>
					<ModalHeader>{t('Recover password')}</ModalHeader>
					<ModalCloseButton />
					<ModalBody>
						<p>{t('Email register')}</p>
						<FormControl isRequired mt='4'>
							<FormLabel htmlFor='email'>Email</FormLabel>
							<Input
								id='email'
								type='email'
								value={email ?? ""}
								onChange={handleChangeEmail}
							/>
						</FormControl>
					</ModalBody>
					<ModalFooter>
						<Button
							colorScheme='teal'
							mr={3}
							onClick={handleSubmit}
						>
							{t('Send')}
						</Button>
						<Button variant='redAow' onClick={onClose}>
							{t('Cancel')}
						</Button>
					</ModalFooter>
				</ModalContent>
			</Modal>
			<VerificationCodeModal
				isOpen={isVerificationOpen}
				onClose={handleClose}
				emailToResend={emailToResend}
			/>
		</>
	);
};
