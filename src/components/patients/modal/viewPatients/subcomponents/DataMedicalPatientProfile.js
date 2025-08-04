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
	Flex,
	Box,
} from '@chakra-ui/react';
import { updatePatient } from '../../../../../services/PatientServices';
import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

export const DataMedicalPatientProfile = ({ patient, isVisible, onSaved }) => {
	const toast = useToast();
	const { t } = useTranslation();

	const [diseases, setDiseases] = useState(patient?.diseases || '');
	const [diagnosis, setDiagnosis] = useState(patient?.diagnosis || '');
	const [treatments, setTreatments] = useState(patient?.treatments || '');
	const [remarks, setRemarks] = useState(patient?.remarks || '');
	const [initiateDate, setInitiateDate] = useState(patient?.initiateDate || '');
	const [finallyDate, setFinallyDate] = useState(patient?.finallyDate || '');
	const patientId = patient.patientId;

	const diseasesRef = useRef(null);
	const diagnosisRef = useRef(null);
	const treatmentsRef = useRef(null);
	const remarksRef = useRef(null);

	// Si cambian los datos del paciente (cambio de pestaña, selección, etc.), actualiza el estado
	useEffect(() => {
		setDiseases(patient?.diseases || '');
		setDiagnosis(patient?.diagnosis || '');
		setTreatments(patient?.treatments || '');
		setRemarks(patient?.remarks || '');
		setInitiateDate(patient?.initiateDate || '');
		setFinallyDate(patient?.finallyDate || '');
	}, [patient, isVisible]);

	const autoResizeTextarea = (ref) => {
		if (ref?.current) {
			ref.current.style.height = 'auto';
			ref.current.style.height = `${ref.current.scrollHeight}px`;
		}
	};

	useEffect(() => {
		if (isVisible) {
			setTimeout(() => {
				autoResizeTextarea(diseasesRef);
				autoResizeTextarea(diagnosisRef);
				autoResizeTextarea(treatmentsRef);
				autoResizeTextarea(remarksRef);
			}, 0);
		}
	}, [isVisible, diseases, diagnosis, treatments, remarks]);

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

			await updatePatient(updatedData);

			toast({
				title: t('Updated data'),
				description: t('Medical data updated'),
				status: 'success',
				duration: 2000,
				isClosable: true,
			});

			if (typeof onSaved === 'function') {
				onSaved(updatedData);
			}
		} catch (error) {
			toast({
				title: 'Error',
				description: error.message || t('Error updating data'),
				status: 'error',
				duration: 2000,
				isClosable: true,
			});
		}
	};

	const handleErase = async () => {
		if (window.confirm(t('Are you sure you want to erase all medical data?'))) {
			const cleared = {
				patientId,
				diseases: '',
				diagnosis: '',
				treatments: '',
				remarks: '',
				initiateDate: '',
				finallyDate: '',
			};
			await updatePatient(cleared);
			setDiseases('');
			setDiagnosis('');
			setTreatments('');
			setRemarks('');
			setInitiateDate('');
			setFinallyDate('');
			toast({
				title: t('Form cleared'),
				status: 'info',
				duration: 1500,
				isClosable: true,
			});
			if (typeof onSaved === 'function') {
				onSaved(cleared);
			}
		}
	};

	return (
		<Stack direction={{ base: 'column' }} alignItems={'center'} h={'100%'}>
			{/* FECHAS */}
			<Flex
				direction="row"
				justify="flex-start"
				align="center"
				w="100%"
				gap={4}
				flexWrap="nowrap"
				mt={6}
				mb={2}
			>
				<VStack align="flex-start" spacing={0} w="170px" minW="120px" maxW="200px">
					<Text as='span'
						fontSize={{ base: 'sm', md: 'md' }}
						color="white"
						mb={1}>
						{t('Entry date')}
					</Text>
					<Input
						type="date"
						id="initiateDate"
						name="initiateDate"
						max={finallyDate || undefined}
						value={initiateDate ?? ''}
						onChange={(e) => setInitiateDate(e.target.value)}
						w="100%"
						bg="white"
						border="2px solid"
						borderColor="#81e6d9"
						borderRadius="xl"
						boxShadow="base"
						p={4}
						_focus={{
							borderColor: "#319795",
							boxShadow: '0 0 0 2px #319795'
						}}
					/>
				</VStack>
				<VStack align="flex-start" spacing={0} w="170px" minW="120px" maxW="200px">
					<Text as='span'
						fontSize={{ base: 'sm', md: 'md' }}
						color="white"
						mb={1}>
						{t('Discharge date')}
					</Text>
					<Input
						type="date"
						id="finallyDate"
						name="finallyDate"
						min={initiateDate || undefined}
						max={new Date().toISOString().split('T')[0]}
						value={finallyDate ?? ''}
						onChange={(e) => setFinallyDate(e.target.value)}
						w="100%"
						bg="white"
						border="2px solid"
						borderColor="#81e6d9"
						borderRadius="xl"
						boxShadow="base"
						p={4}
						_focus={{
							borderColor: "#319795",
							boxShadow: '0 0 0 2px #319795'
						}}
					/>
				</VStack>
			</Flex>

			{/* Enfermedades */}
			<Box w="100%" mb={4}>
				<Text color="white" mb={2}>{t('Diseases')}</Text>
				<Textarea
					ref={diseasesRef}
					fontSize="md"
					w="100%"
					value={diseases ?? ""}
					onChange={(e) => setDiseases(e.target.value)}
					placeholder={t('Enter diseases')}
					size="sm"
					resize="vertical"
					minHeight="80px"
					onInput={() => autoResizeTextarea(diseasesRef)}
					bg="white"
					border="2px solid"
					borderColor="#81e6d9"
					borderRadius="xl"
					boxShadow="base"
					p={4}
					_focus={{
						borderColor: "#319795",
						boxShadow: '0 0 0 2px #319795'
					}}
				/>
			</Box>

			{/* Diagnósticos */}
			<Box w="100%" mb={4}>
				<Text color="white" mb={2}>{t('Diagnostics')}</Text>
				<Textarea
					ref={diagnosisRef}
					fontSize="md"
					w="100%"
					value={diagnosis ?? ""}
					onChange={(e) => setDiagnosis(e.target.value)}
					placeholder={t('Enter Diagnostic')}
					size="sm"
					resize="vertical"
					minHeight="80px"
					onInput={() => autoResizeTextarea(diagnosisRef)}
					bg="white"
					border="2px solid"
					borderColor="#81e6d9"
					borderRadius="xl"
					boxShadow="base"
					p={4}
					_focus={{
						borderColor: "#319795",
						boxShadow: '0 0 0 2px #319795'
					}}
				/>
			</Box>

			{/* Tratamientos */}
			<Box w="100%" mb={4}>
				<Text color="white" mb={2}>{t('Treatments')}</Text>
				<Textarea
					ref={treatmentsRef}
					fontSize="md"
					w="100%"
					value={treatments ?? ""}
					onChange={(e) => setTreatments(e.target.value)}
					placeholder={t('Enter Treatment')}
					size="sm"
					resize="vertical"
					minHeight="80px"
					onInput={() => autoResizeTextarea(treatmentsRef)}
					bg="white"
					border="2px solid"
					borderColor="#81e6d9"
					borderRadius="xl"
					boxShadow="base"
					p={4}
					_focus={{
						borderColor: "#319795",
						boxShadow: '0 0 0 2px #319795'
					}}
				/>
			</Box>

			{/* Observaciones */}
			<Box w="100%" mb={4}>
				<Text color="white" mb={2}>{t('Observations')}</Text>
				<Textarea
					ref={remarksRef}
					fontSize="md"
					w="100%"
					value={remarks ?? ""}
					onChange={(e) => setRemarks(e.target.value)}
					placeholder={t('Enter Observations')}
					size="sm"
					resize="vertical"
					minHeight="80px"
					onInput={() => autoResizeTextarea(remarksRef)}
					bg="white"
					border="2px solid"
					borderColor="#81e6d9"
					borderRadius="xl"
					boxShadow="base"
					p={4}
					_focus={{
						borderColor: "#319795",
						boxShadow: '0 0 0 2px #319795'
					}}
				/>
			</Box>

			{/* Botones alineados a la derecha */}
			<Flex w="100%" justify="flex-end" mt={0} mb={8}>
				<Button variant="ghost" fontWeight='normal' color="white" mr={2} onClick={handleErase}>
					{t('Delete')}
				</Button>
				<Button colorScheme="teal" fontWeight='normal' onClick={handleSave}>
					{t('Save')}
				</Button>
			</Flex>
		</Stack>
	);
};
