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

export const AlertDeleteEvent = ({ isOpen, onClose, onDelete }) => {
	const cancelRef = useRef();
	const { t } = useTranslation();

	return (
		<>
			<AlertDialog
				isOpen={isOpen}
				leastDestructiveRef={cancelRef}
				onClose={onClose}
			>
				<AlertDialogOverlay>
					<AlertDialogContent>
						<AlertDialogHeader fontSize='lg' fontWeight='bold'>
							{t('Delete event')}
						</AlertDialogHeader>

						<AlertDialogBody>
							{t('Delete event?')}
						</AlertDialogBody>

						<AlertDialogFooter
							display={'flex'}
							flexDirection={'row'}
							justifyContent={'center'}
							gap={5}
						>
							<Button
								variant={'redAow'}
								onClick={() => {
									onClose();
									onDelete();
								}}
								ml={3}
							>
								{t('Delete')}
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
		</>
	);
};

export default AlertDeleteEvent;
