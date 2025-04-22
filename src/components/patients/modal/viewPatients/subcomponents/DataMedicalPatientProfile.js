import {
	HStack,
	Spacer,
	Stack,
	Text,
	VStack,
	Input,
	Textarea,
	Button,
	useToast,
} from '@chakra-ui/react';
import { updatePatient } from '../../../../../services/PatientServices';
import { useState } from 'react';

export const DataMedicalPatientProfile = ({ patient }) => {
	const toast = useToast();


	const [diseases, setDiseases] = useState(patient?.diseases || '');
	const [diagnosis, setDiagnosis] = useState(patient?.diagnosis || '');
	const [treatments, setTreatments] = useState(patient?.treatments || '');
	const [remarks, setRemarks] = useState(patient?.remarks || '');
	const [initiateDate, setInitiateDate] = useState(patient?.initiateDate || '');
	const [finallyDate, setFinallyDate] = useState(patient?.finallyDate || '');
	const patientId = patient.patientId;

	const handleSave = async () => {
		try {
			const updatedData = {
				patientId,
				diseases,
				diagnosis,
				treatments,
				remarks,
				initiateDate,
				finallyDate,
			};
	
			console.log('Paciente actualizado:', updatedData);
			const updatedPatient = await updatePatient(updatedData); 
			setDiseases(updatedPatient.diseases);
			setDiagnosis(updatedPatient.diagnosis);
			setTreatments(updatedPatient.treatments);
			setRemarks(updatedPatient.remarks);
			setInitiateDate(updatedPatient.initiateDate);
			setFinallyDate(updatedPatient.finallyDate);
	
			toast({
				title: 'Datos actualizados',
				description: 'Los datos médicos se han actualizado correctamente.',
				status: 'success',
				duration: 2000,
				isClosable: true,
			});
		} catch (error) {
			toast({
				title: 'Error',
				description: error.message || 'Hubo un problema al actualizar los datos.',
				status: 'error',
				duration: 2000,
				isClosable: true,
			});
		}
	};

	const autoResizeTextarea = (e) => {
		e.target.style.height = 'auto'; // Restablece la altura para recalcular
		e.target.style.height = `${e.target.scrollHeight}px`; // Ajusta la altura al contenido
	};



	return (
		<Stack direction={{ base: 'column' }} alignItems={'center'} h={'100%'}>
			<VStack w="100%" spacing={4}>
				<Text fontWeight={'bold'}>Enfermedades:</Text>
				<Input
					w="100%"
					value={diseases}
					onChange={(e) => setDiseases(e.target.value)}
					placeholder="Ingrese enfermedades"
					h="auto"
					onInput={autoResizeTextarea}
				/>
			</VStack>
			<Spacer />
			<VStack w="100%" spacing={4}>
				<Text fontWeight={'bold'}>Diagnósticos:</Text>
				<Input
					w="100%"
					value={diagnosis}
					onChange={(e) => setDiagnosis(e.target.value)}
					placeholder="Ingrese diagnóstico"
					h="auto"
					onInput={autoResizeTextarea}
				/>
			</VStack>
			<Spacer />
			<VStack w="100%" spacing={4}>
				<Text fontWeight={'bold'}>Tratamientos:</Text>
				<Textarea
					w="100%"
					value={treatments}
					onChange={(e) => setTreatments(e.target.value)}
					placeholder="Ingrese tratamientos"
					size="sm"
					resize="none"
					minHeight="80px"
					h="auto"
					onInput={autoResizeTextarea}
				/>
			</VStack>
			<Spacer />
			<VStack w="100%" spacing={4}>
				<Text fontWeight={'bold'}>Observaciones:</Text>
				<Textarea
					w="100%"
					value={remarks}
					onChange={(e) => setRemarks(e.target.value)}
					placeholder="Ingrese observaciones"
					size="sm"
					resize="none"
					minHeight="80px"
					h="auto"
					onInput={autoResizeTextarea}
				/>
			</VStack>
			<Spacer />
			<HStack gap={2}>
				<VStack w="100%">
					<Text fontWeight={'bold'}>Fecha de entrada</Text>
					<Input
						type="date"
						w="100%"
						value={initiateDate ? initiateDate.split('/').reverse().join('-') : ''} // Convierte dd/MM/yyyy → yyyy-MM-dd
						onChange={(e) => setInitiateDate(e.target.value)}
					/>
				</VStack>
				<Spacer />
				<VStack w="100%">
					<Text fontWeight={'bold'}>Fecha de alta</Text>
					<Input
						type="date"
						w="100%"
						value={finallyDate ? finallyDate.split('/').reverse().join('-') : ''}
						onChange={(e) => setFinallyDate(e.target.value)}
					/>
				</VStack>
				<Spacer />
			</HStack>

			<Button mt={4} colorScheme="teal" onClick={handleSave}>
				Guardar cambios
			</Button>
		</Stack>
	);
};
