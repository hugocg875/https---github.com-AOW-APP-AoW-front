import {
	Modal,
	ModalOverlay,
	ModalContent,
	ModalHeader,
	ModalBody,
	ModalFooter,
	ModalCloseButton,
	Button,
	HStack,
	Text,
	PinInput,
	PinInputField,
	useToast,
	Box,
} from '@chakra-ui/react';
import { useState, useEffect } from 'react';
import { okToast, errorToast } from '../../utils/toast';
import { forgotPassword, verifyCode } from '../../services/UserServices';
import { useTranslation } from 'react-i18next';

export const VerificationCodeModal = ({ isOpen, onClose, emailToResend }) => {
	const [code, setCode] = useState('');
	const toast = useToast();
	const { t } = useTranslation();
	const handleChangeCode = value => setCode(value);
	const [counter, setCounter] = useState(60);
	const [isResendAvailable, setIsResendAvailable] = useState(false);

	useEffect(() => {
		if (isOpen && counter > 0) {
			const timer = setInterval(() => {
				setCounter(prevCounter => prevCounter - 1);
			}, 1000);
			return () => clearInterval(timer);
		} else {
			setIsResendAvailable(true);
		}
	}, [isOpen, counter]);

	const handleSubmitCode = async () => {
		try {
			const response = await verifyCode(code);
			if (!response) {
				return errorToast(
					toast,
					t('Incorrect code'),
					t('Check code'),
				);
			}

			okToast(
				toast,
				t('Code verified successfully'),
			);
			onClose();
		} catch (error) {
			errorToast(toast, t('Error verified code'));
		}
	};

	const handleResendCode = async () => {
		try {
			const response = await forgotPassword(emailToResend);

			if (!response) {
				return errorToast(
					toast,
					t('Error resend code'),
				);
			}

			okToast(
				toast,
				t('Resend code'),
				t('Check email'),
			);
			setCounter(60);
			setIsResendAvailable(true);
		} catch (error) {
			errorToast(
				toast,
				t('Error recover password'),
				error.message,
			);
		}
	};

	const handleClose = () => {
		setCode('');
		setCounter(60);
		onClose();
	};

	return (
		<Modal
			isOpen={isOpen}
			onClose={handleClose}
			isCentered
			closeOnOverlayClick={false}
		>
			<ModalOverlay />
			<ModalContent>
				<ModalHeader>{t('Verify Code')}</ModalHeader>
				<ModalCloseButton />
				<ModalBody>
					<p>
						{t('Sent code')}
					</p>
					<HStack justifyContent='center' mt={4}>
						<PinInput
							size='lg'
							value={code ?? ""}
							onChange={handleChangeCode}
							otp
						>
							{[1, 2, 3, 4, 5, 6].map(index => (
								<PinInputField key={index} />
							))}
						</PinInput>
					</HStack>
					<Box mt={5} minHeight='20px'>
						<Text mt={5}>
							{counter > 0 &&
								`Debe esperar ${counter} segundos para reenviar la solicitud`}
						</Text>
					</Box>
					<HStack justify='center' mt='4'>
						<Button variant={'teal300'} onClick={handleSubmitCode}>
							{t('Verify Code')}
						</Button>

						<Button
							variant={'teal300'}
							onClick={handleResendCode}
							isDisabled={counter > 0}
						>
							{t('Resend Code')}
						</Button>
					</HStack>
				</ModalBody>
				<ModalFooter>
					{!isResendAvailable && (
						<>
							<Button
								variant={'teal300'}
								mr={3}
								onClick={handleSubmitCode}
							>
								{t('Verify Code')}
							</Button>
							<Button variant='redAow' onClick={handleClose}>
								{t('Cancel')}
							</Button>
						</>
					)}
				</ModalFooter>
			</ModalContent>
		</Modal>
	);
};
