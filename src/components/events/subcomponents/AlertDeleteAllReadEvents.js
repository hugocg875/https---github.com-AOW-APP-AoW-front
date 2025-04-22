import {
	AlertDialog,
	AlertDialogBody,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogContent,
	AlertDialogOverlay,
	Button,
} from '@chakra-ui/react';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';

export const AlertDeleteAllReadEvents = ({ isOpen, onClose, onConfirm }) => {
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
						{t('Delete read events')}
					</AlertDialogHeader>

					<AlertDialogBody>
						{t('Delete read events?')}{' '}
						<strong>
							{t('Affect events')}
						</strong>
					</AlertDialogBody>

					<AlertDialogFooter
						display='flex'
						flexDirection='row'
						justifyContent='center'
						gap={5}
					>
						<Button
							variant={'redAow'}
							onClick={() => {
								onClose();
								onConfirm();
							}}
							ml={3}
						>
							{t('Confirm')}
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
