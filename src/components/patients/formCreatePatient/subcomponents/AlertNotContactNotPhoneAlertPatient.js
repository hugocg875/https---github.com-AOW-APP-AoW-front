import {
	AlertDialog,
	AlertDialogBody,
	AlertDialogContent,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogOverlay,
	Button,
	Text,
} from '@chakra-ui/react';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';

export const AlertNotContactNotPhoneAlertPatient = ({
	isOpen,
	onClose,
	isUpdate,
	registerPatient,
	updatePatient,
}) => {
	const cancelRef = useRef();
	const { t } = useTranslation();
	return (
		<AlertDialog
			isOpen={isOpen}
			leastDestructiveRef={cancelRef}
			onClose={onClose}
		>
			<AlertDialogOverlay>
				<AlertDialogContent>
					<AlertDialogHeader fontSize='lg' fontWeight='bold'>
						{t('No contact information')}
					</AlertDialogHeader>

					<AlertDialogBody>
						{t('Save patient?')}{' '}
						<Text as='span' fontWeight='bold'>
							{t('Without contact person')}
						</Text>
						, {t('or')}{' '}
						<Text as='span' fontWeight='bold'>
							{t('without alert phones?')}
						</Text>
					</AlertDialogBody>

					<AlertDialogFooter
						display={'flex'}
						flexDirection={'row'}
						justifyContent={'center'}
						gap={5}
					>
						<Button
							onClick={() => {
								onClose();
								if (isUpdate) {
									updatePatient();
								} else {
									registerPatient();
								}
							}}
							ml={3}
						>
							{t('Accept')}
						</Button>
						<Button
							variant={'teal300'}
							ref={cancelRef}
							onClick={onClose}
						>
							{t('Cancel')}
						</Button>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialogOverlay>
		</AlertDialog>
	);
};
