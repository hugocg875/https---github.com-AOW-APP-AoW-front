import {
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
import { useState, useEffect, useRef, useLayoutEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';

const useAutosizeOnVisibleAndValue = (ref, value, isVisible) => {
  const autosize = useCallback(() => {
    const el = ref?.current;
    if (!el) return;
    // No tocamos si el usuario lo hizo más grande manualmente y el contenido cabe.
    // Sólo garantizamos que, si el contenido es mayor, se expanda para mostrarlo entero.
    const prev = el.style.height;
    el.style.height = 'auto';
    const needed = `${el.scrollHeight}px`;
    // Si el usuario lo hizo más grande, scrollHeight será menor y no forzamos a encoger
    if (!prev || parseInt(prev, 10) < el.scrollHeight) {
      el.style.height = needed;
    } else {
      el.style.height = prev; // conserva tamaño manual mayor
    }
  }, [ref]);

  useLayoutEffect(() => {
    if (!isVisible) return;
    // 1ª pasada antes de pintar
    autosize();
    // 2ª pasada en el siguiente frame por si el modal/portal aplica estilos después
    const id = requestAnimationFrame(autosize);
    return () => cancelAnimationFrame(id);
  }, [isVisible, value, autosize]);
};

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

  // Si cambian los datos del paciente, refresca el estado
  useEffect(() => {
    setDiseases(patient?.diseases || '');
    setDiagnosis(patient?.diagnosis || '');
    setTreatments(patient?.treatments || '');
    setRemarks(patient?.remarks || '');
    setInitiateDate(patient?.initiateDate || '');
    setFinallyDate(patient?.finallyDate || '');
  }, [patient, isVisible]);

  // Autosize al hacerse visible y cuando cambia el contenido de cada campo
  useAutosizeOnVisibleAndValue(diseasesRef, diseases, isVisible);
  useAutosizeOnVisibleAndValue(diagnosisRef, diagnosis, isVisible);
  useAutosizeOnVisibleAndValue(treatmentsRef, treatments, isVisible);
  useAutosizeOnVisibleAndValue(remarksRef, remarks, isVisible);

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
      if (typeof onSaved === 'function') onSaved(updatedData);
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
      if (typeof onSaved === 'function') onSaved(cleared);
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
        mt={0}
        mb={4}
      >
        <VStack align="flex-start" spacing={0} w="170px" minW="120px" maxW="200px">
          <Text as='span' fontSize={{ base: 'sm', md: 'md' }} color="white" mb={1}>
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
            _focus={{ borderColor: "#319795", boxShadow: '0 0 0 2px #319795' }}
          />
        </VStack>

        <VStack align="flex-start" spacing={0} w="170px" minW="120px" maxW="200px">
          <Text as='span' fontSize={{ base: 'sm', md: 'md' }} color="white" mb={1}>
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
            _focus={{ borderColor: "#319795", boxShadow: '0 0 0 2px #319795' }}
          />
        </VStack>
      </Flex>

      {/* Enfermedades */}
      <Box w="100%" mb={2}>
        <Text color="white" mb={1}>{t('Diseases')}</Text>
        <Textarea
          ref={diseasesRef}
          name="diseases"
          fontSize="md"
          w="100%"
          value={diseases ?? ""}
          onChange={(e) => setDiseases(e.target.value)}
          placeholder={t('Enter diseases')}
          rows={3}             // Altura mínima 3 líneas
          resize="vertical"    // Permite estirar con el ratón
          bg="white"
          border="2px solid"
          borderColor="#81e6d9"
          borderRadius="xl"
          boxShadow="base"
          p={4}
          _focus={{ borderColor: "#319795", boxShadow: '0 0 0 2px #319795' }}
        />
      </Box>

      {/* Diagnósticos */}
      <Box w="100%" mb={2}>
        <Text color="white" mb={1}>{t('Diagnostic')}</Text>
        <Textarea
          ref={diagnosisRef}
          name="diagnosis"
          fontSize="md"
          w="100%"
          value={diagnosis ?? ""}
          onChange={(e) => setDiagnosis(e.target.value)}
          placeholder={t('Enter Diagnostic')}
          rows={3}
          resize="vertical"
          bg="white"
          border="2px solid"
          borderColor="#81e6d9"
          borderRadius="xl"
          boxShadow="base"
          p={4}
          _focus={{ borderColor: "#319795", boxShadow: '0 0 0 2px #319795' }}
        />
      </Box>

      {/* Tratamientos */}
      <Box w="100%" mb={2}>
        <Text color="white" mb={1}>{t('Treatments')}</Text>
        <Textarea
          ref={treatmentsRef}
          name="treatments"
          fontSize="md"
          w="100%"
          value={treatments ?? ""}
          onChange={(e) => setTreatments(e.target.value)}
          placeholder={t('Enter Treatment')}
          rows={3}
          resize="vertical"
          bg="white"
          border="2px solid"
          borderColor="#81e6d9"
          borderRadius="xl"
          boxShadow="base"
          p={4}
          _focus={{ borderColor: "#319795", boxShadow: '0 0 0 2px #319795' }}
        />
      </Box>

      {/* Observaciones */}
      <Box w="100%" mb={4}>
        <Text color="white" mb={1}>{t('Observations')}</Text>
        <Textarea
          ref={remarksRef}
          name="remarks"
          fontSize="md"
          w="100%"
          value={remarks ?? ""}
          onChange={(e) => setRemarks(e.target.value)}
          placeholder={t('Enter Observations')}
          rows={3}
          resize="vertical"
          bg="white"
          border="2px solid"
          borderColor="#81e6d9"
          borderRadius="xl"
          boxShadow="base"
          p={4}
          _focus={{ borderColor: "#319795", boxShadow: '0 0 0 2px #319795' }}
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
