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
  Heading,
  Divider,
  HStack,
} from '@chakra-ui/react';
import { updatePatient } from '../../../../../services/PatientServices';
import { useState, useEffect, useRef, useLayoutEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { BsBoxArrowDownRight } from 'react-icons/bs';

const useAutosizeOnVisibleAndValue = (ref, value, isVisible) => {
  const autosize = useCallback(() => {
    const el = ref?.current;
    if (!el) return;
    el.style.minHeight = '100px';
    if (el.scrollHeight > el.clientHeight) {
      el.style.height = `${el.scrollHeight}px`;
    }
  }, [ref]);

  useLayoutEffect(() => {
    if (!isVisible) return;
    autosize();
    const id = requestAnimationFrame(autosize);
    return () => cancelAnimationFrame(id);
  }, [isVisible, value, autosize]);
};

const ResizableTextarea = ({ textareaRef, value, onChange, placeholder }) => {
  const [resizing, setResizing] = useState(false);
  const [startY, setStartY] = useState(0);
  const [startHeight, setStartHeight] = useState(0);

  const handleMouseDown = (e) => {
    setResizing(true);
    setStartY(e.clientY);
    setStartHeight(textareaRef.current.offsetHeight);
    e.preventDefault();
  };

  const handleMouseMove = (e) => {
    if (!resizing) return;
    const diff = e.clientY - startY;
    textareaRef.current.style.height = `${startHeight + diff}px`;
  };

  const handleMouseUp = () => setResizing(false);

  return (
    <Box
      position="relative"
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      <Textarea
        ref={textareaRef}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        minH="100px"
        resize="none"
        bg="white"
        border="2px solid"
        borderColor="#81e6d9"
        borderRadius="xl"
        boxShadow="base"
        p={4}
        pr="30px"
        fontSize="md"
        _focus={{ borderColor: "#319795", boxShadow: '0 0 0 2px #319795' }}
      />
      <Box
        position="absolute"
        bottom="4px"
        right="4px"
        cursor="nwse-resize"
        color="gray.500"
        onMouseDown={handleMouseDown}
      >
        <BsBoxArrowDownRight />
      </Box>
    </Box>
  );
};

export const DataMedicalPatientProfile = ({ patient, isVisible, onSaved }) => {
  console.log("🚀 ~ DataMedicalPatientProfile ~ patient:", patient)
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

  useEffect(() => {
    setDiseases(patient?.diseases || '');
    setDiagnosis(patient?.diagnosis || '');
    setTreatments(patient?.treatments || '');
    setRemarks(patient?.remarks || '');
    setInitiateDate(patient?.initiateDate || '');
    setFinallyDate(patient?.finallyDate || '');
  }, [patient, isVisible]);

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
      {/* Cabecera como en Schedule: título + botones y separador */}
      <Box w="100%" mb={2}>
        <HStack justifyContent="space-between" alignItems="center" mb={1}>
          <Heading fontWeight="normal" color="white" size="md">
            {t('Medical data')}
          </Heading>
          <HStack spacing={2}>
            <Button variant="ghost" size="sm" fontWeight="normal" color="white" onClick={handleErase}>
              {t('Erase')}
            </Button>
            <Button colorScheme="teal" size="sm" fontWeight="normal" onClick={handleSave}>
              {t('Save')}
            </Button>
          </HStack>
        </HStack>
        <Divider />
      </Box>

      {/* FECHAS (mismo estilo que Histórico) */}
      <VStack w="100%" spacing={4} px={0}>
        <Flex
          direction="row"
          justify="flex-start"
          align="center"
          w="100%"
          gap={4}
          flexWrap="nowrap"
          mt={2}
          mb={2}
        >
          <VStack align="flex-start" spacing={0} w="170px" minW="120px" maxW="200px">
            <Text as='span' fontWeight='normal' fontSize={{ base: 'md', md: 'md' }} color="white" mb={1}>
              {t('Entry date')}
            </Text>
            <Input
              id='initiateDate'
              name='initiateDate'
              type='date'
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
            <Text as='span' fontWeight='normal' fontSize={{ base: 'md', md: 'md' }} color="white" mb={1}>
              {t('Discharge date')}
            </Text>
            <Input
              id='finallyDate'
              name='finallyDate'
              type='date'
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
      </VStack>

      {/* Campos */}
      <Box w="100%" mb={2}>
        <Text color="white" mb={1}>{t('Diseases')}</Text>
        <ResizableTextarea
          textareaRef={diseasesRef}
          value={diseases}
          onChange={(e) => setDiseases(e.target.value)}
          placeholder={t('Enter diseases')}
        />
      </Box>

      <Box w="100%" mb={2}>
        <Text color="white" mb={1}>{t('Diagnostic')}</Text>
        <ResizableTextarea
          textareaRef={diagnosisRef}
          value={diagnosis}
          onChange={(e) => setDiagnosis(e.target.value)}
          placeholder={t('Enter Diagnostic')}
        />
      </Box>

      <Box w="100%" mb={2}>
        <Text color="white" mb={1}>{t('Treatments')}</Text>
        <ResizableTextarea
          textareaRef={treatmentsRef}
          value={treatments}
          onChange={(e) => setTreatments(e.target.value)}
          placeholder={t('Enter Treatment')}
        />
      </Box>

      <Box w="100%" mb={4}>
        <Text color="white" mb={1}>{t('Observations')}</Text>
        <ResizableTextarea
          textareaRef={remarksRef}
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          placeholder={t('Enter Observations')}
        />
      </Box>
    </Stack>
  );
};
