// src/components/centers/modal/RestoreModalCenter.js

import {
	Modal,
	ModalOverlay,
	ModalContent,
	ModalHeader,
	ModalBody,
	ModalFooter,
	Button,
	Text,
	useToast,
} from '@chakra-ui/react';
import { restoreCenter } from '../../../services/CenterServices';

const RestoreModalCenter = ({ isOpen, onClose, centerId, data, onRestored }) => {
	const toast = useToast();

	const handleRestore = async () => {
		try {
			await restoreCenter(centerId, data);
			toast({
				title: 'Centro restaurado',
				status: 'success',
				duration: 3000,
				isClosable: true,
			});
			onRestored(); // Actualiza la lista o datos
		} catch (error) {
			toast({
				title: 'Error al restaurar el centro',
				status: 'error',
				duration: 3000,
				isClosable: true,
			});
		}
	};

	return (
		<Modal isOpen={isOpen} onClose={onClose} isCentered>
			<ModalOverlay />
			<ModalContent>
				<ModalHeader>¿Restaurar centro?</ModalHeader>
				<ModalBody>
					<Text>
						Este centro ya existía pero fue eliminado. ¿Deseas restaurarlo con los nuevos datos?
					</Text>
				</ModalBody>
				<ModalFooter justifyContent="flex-end">
					<Button onClick={onClose} variant="ghost" mr={3}>
						Cancelar
					</Button>
					<Button onClick={handleRestore} colorScheme="blue">
						Restaurar
					</Button>
				</ModalFooter>
			</ModalContent>
		</Modal>
	);
};

export default RestoreModalCenter;
