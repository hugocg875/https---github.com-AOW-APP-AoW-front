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

export const AlertMarkAsReadAllEvent = ({ isOpen, onClose, onConfirm }) => {
	const cancelRef = useRef();

	return (
		<AlertDialog
			isOpen={isOpen}
			leastDestructiveRef={cancelRef}
			onClose={onClose}
		>
			<AlertDialogOverlay>
				<AlertDialogContent>
					<AlertDialogHeader fontSize='lg' fontWeight='bold'>
						Marcar todos como leídos
					</AlertDialogHeader>

					<AlertDialogBody>
						¿Estás seguro de marcar todos los eventos como leídos?
						Esta acción{' '}
						<strong>
							afectará a todos los eventos asignados en la
							plataforma.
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
							Confirmar
						</Button>
						<Button
							variant={'teal300'}
							ref={cancelRef}
							onClick={onClose}
						>
							Cancelar
						</Button>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialogOverlay>
		</AlertDialog>
	);
};
