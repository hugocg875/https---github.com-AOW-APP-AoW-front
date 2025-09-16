import {
	AlertDialog,
	AlertDialogBody,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogContent,
	AlertDialogOverlay,
	Button,
	Text,
	useToast,
} from '@chakra-ui/react';
import { useRef, useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
	getAllPatientsByUser,
	getAllCenterByUser,
	deleteUserCompletely,
} from '../../../services/UserServices';
import { errorToast, okToast } from '../../../utils/toast';

export const AlertDeleteUser = ({ isOpen, onClose, userId, reloadUsers }) => {
	const cancelRef = useRef();
	const { t } = useTranslation();
	const toast = useToast();

	const [hasPatients, setHasPatients] = useState(false);
	const [hasCenters, setHasCenters] = useState(false);
	const [isLoading, setIsLoading] = useState(false);

	const fetchRelations = useCallback(async () => {
		try {
			const patients = await getAllPatientsByUser(userId);
			const centers = await getAllCenterByUser(userId);
			setHasPatients(patients.length > 0);
			setHasCenters(centers.length > 0);
		} catch (err) {
			errorToast(toast, t('Error loading user relations'), err?.message);
		}
	}, [userId, toast, t]);

	useEffect(() => {
		if (isOpen && userId) {
			fetchRelations();
		}
	}, [isOpen, userId, fetchRelations]);

	const handleDelete = async () => {
		setIsLoading(true);
		try {
			await deleteUserCompletely(userId);
			okToast(toast, t('User deleted successfully'));

			if (reloadUsers) reloadUsers();
			onClose();
		} catch (err) {
			errorToast(toast, t('Error deleting user'), err?.message);
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<AlertDialog
			isOpen={isOpen}
			leastDestructiveRef={cancelRef}
			onClose={onClose}
		>
			<AlertDialogOverlay>
				<AlertDialogContent>
					<AlertDialogHeader fontSize="lg" fontWeight="bold">
						{t('Delete user')}
					</AlertDialogHeader>

					<AlertDialogBody>
						{userId ? (
							hasPatients || hasCenters ? (
								<Text color="red.500" fontWeight="normal">
									{t(
										'This user has assigned patients or centers. These will be unassigned before deletion.'
									)}
								</Text>
							) : (
								t('Are you sure you want to delete this user?')
							)
						) : (
							<Text color="gray.500">{t('Loading user data...')}</Text>
						)}
					</AlertDialogBody>

					<AlertDialogFooter justifyContent="flex-end" gap={4}>
						<Button ref={cancelRef} onClick={onClose}>
							{t('Cancel')}
						</Button>
						<Button
							colorScheme="teal"
							onClick={handleDelete}
							isLoading={isLoading}
							isDisabled={!userId}
							visibility={userId ? 'visible' : 'hidden'}
						>
							{t('Delete')}
						</Button>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialogOverlay>
		</AlertDialog>
	);
};
