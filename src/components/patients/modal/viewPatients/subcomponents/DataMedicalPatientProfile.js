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
} from '@chakra-ui/react';
import { updatePatient } from '../../../../../services/PatientServices';
import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

/**
 * Componente para editar los datos médicos del paciente.
 * Llama a la función onSaved (si se pasa como prop) tras guardar.
 */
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
	}, [isVisible]);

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

			const updatedPatient = await updatePatient(updatedData);
			setDiseases(updatedPatient.diseases);
			setDiagnosis(updatedPatient.diagnosis);
			setTreatments(updatedPatient.treatments);
			setRemarks(updatedPatient.remarks);
			setInitiateDate(updatedPatient.initiateDate);
			setFinallyDate(updatedPatient.finallyDate);

			toast({
				title: t('Updated data'),
				description: t('Medical data updated'),
				status: 'success',
				duration: 2000,
				isClosable: true,
			});

			// Llamar al callback si existe, para refrescar la lista, cerrar modal, etc.
			if (typeof onSaved === 'function') {
				onSaved(updatedPatient);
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

	return (
		<Stack direction={{ base: 'column' }} alignItems={'center'} h={'100%'}>
			{/* FECHAS - ahora arriba */}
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
					<Text as='span' fontWeight='bold' fontSize={{ base: 'sm', md: 'md' }} mb={1}>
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
					/>
				</VStack>
				<VStack align="flex-start" spacing={0} w="170px" minW="120px" maxW="200px">
					<Text as='span' fontWeight='bold' fontSize={{ base: 'sm', md: 'md' }} mb={1}>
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
					/>
				</VStack>
			</Flex>
			<VStack w="100%" spacing={4}>
				<Text fontWeight={'bold'}>{t('Diseases')}</Text>
				<Textarea
					ref={diseasesRef}
					w="100%"
					value={diseases ?? ""}
					onChange={(e) => setDiseases(e.target.value)}
					placeholder={t('Enter diseases')}
					size="sm"
					resize="vertical"
					minHeight="80px"
					onInput={() => autoResizeTextarea(diseasesRef)}
				/>
			</VStack>
			<Spacer />
			<VStack w="100%" spacing={4}>
				<Text fontWeight={'bold'}>{t('Diagnostics')}</Text>
				<Textarea
					ref={diagnosisRef}
					w="100%"
					value={diagnosis ?? ""}
					onChange={(e) => setDiagnosis(e.target.value)}
					placeholder={t('Enter Diagnostic')}
					size="sm"
					resize="vertical"
					minHeight="80px"
					onInput={() => autoResizeTextarea(diagnosisRef)}
				/>
			</VStack>
			<Spacer />
			<VStack w="100%" spacing={4}>
				<Text fontWeight={'bold'}>{t('Treatments')}</Text>
				<Textarea
					ref={treatmentsRef}
					w="100%"
					value={treatments ?? ""}
					onChange={(e) => setTreatments(e.target.value)}
					placeholder={t('Enter Treatment')}
					size="sm"
					resize="vertical"
					minHeight="80px"
					onInput={() => autoResizeTextarea(treatmentsRef)}
				/>
			</VStack>
			<Spacer />
			<VStack w="100%" spacing={4}>
				<Text fontWeight={'bold'}>{t('Observations')}</Text>
				<Textarea
					ref={remarksRef}
					w="100%"
					value={remarks ?? ""}
					onChange={(e) => setRemarks(e.target.value)}
					placeholder={t('Enter Observations')}
					size="sm"
					resize="vertical"
					minHeight="80px"
					onInput={() => autoResizeTextarea(remarksRef)}
				/>
			</VStack>
			<Spacer />
			<Button mt={4} colorScheme="teal" onClick={handleSave}>
				{t('Save')}
			</Button>
		</Stack>
	);
};
