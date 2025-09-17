import { useState, useEffect, useCallback } from 'react';
import {
  VStack, Text, Flex, Input, Select, Avatar, Heading, Box, IconButton, Menu, MenuButton,
  MenuList, MenuItem, Spacer
} from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { ImUsers } from 'react-icons/im';
import { MdOutlineArrowBackIos, MdArrowForwardIos } from "react-icons/md";

import { getAllPacients, getAllPatientVitalsData } from '../services/PatientServices';
import { VitalChart } from '../components/VitalChart';
import { ViewPatientModal } from '../components/patients/modal/ViewPatientModal';

const DOT_SIZE = 2;

const Y_LIMITS = {
  bloodPressure: { min: 30 },
  heartRate: { min: 40 },
  oxygen: { min: 85 },
  temperature: { min: 34 },
  steps: { min: 0 },
};

const getVersionedAvatar = (patient) => {
  const s3Base = 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/';
  if (!patient) return `${s3Base}default.png`;

  const photo = Array.isArray(patient.photoPatient)
    ? patient.photoPatient.find(f => f?.url)?.url
    : patient.photoPatient;

  const rawUrl = photo
    ? (photo.startsWith('http') ? photo : `${s3Base}${photo}`)
    : `${s3Base}default.png`;

  const version = patient?.photoUpdatedAt
    ? `?v=${new Date(patient.photoUpdatedAt).getTime()}`
    : '';

  return rawUrl.includes('?') ? rawUrl : rawUrl + version;
};

const Graphs = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();

  const [startDate, setStartDate] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);

  const [patientsData, setPatientsData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPatientIndex, setCurrentPatientIndex] = useState(0);

  const [modalPatient, setModalPatient] = useState(null);

  const initialChart = searchParams.get('chart') || 'all';
  const [selectedChart, setSelectedChart] = useState(initialChart);

  const chartOptions = [
    { value: 'all', label: t('All graphs') },
    { value: 'bloodPressure', label: t('Blood pressure') },
    { value: 'heartRate', label: t('Heart Rate') },
    { value: 'oxygen', label: t('Oxygen') },
    { value: 'temperature', label: t('Temperature') },
    { value: 'steps', label: t('Steps') },
  ];

  const fetchAllVitals = useCallback(async () => {
    try {
      setLoading(true);
      const allPatients = await getAllPacients();
      const activePatients = allPatients.filter(p => !p.deletedAt);

      const result = [];

      for (const patient of activePatients) {
        const res = await getAllPatientVitalsData(patient.patientId, startDate, endDate);
        if (res?.vitals?.length || res?.temperatures?.length) {
          result.push({
            patient,
            vitals: res.vitals || [],
            temperatures: res.temperatures || []
          });
        }
      }

      setPatientsData(result);
    } catch (error) {
      console.error('Error fetching vitals:', error);
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => { fetchAllVitals(); }, [fetchAllVitals]);

  const handleChartChange = (e) => {
    const value = e.target.value;
    setSelectedChart(value);
    setSearchParams({ chart: value });
    setCurrentPatientIndex(0);
  };

  const filterAndSort = (arr, field) =>
    [...arr]
      .filter(i => i?.[field] != null)
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      .map(i => ({
        hora: new Date(i.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        timestamp: new Date(i.createdAt).getTime(),
        [field]: Number(i[field])
      }));

  const paginatedPatient = patientsData[currentPatientIndex];

  return (
    <VStack w="100%" spacing={6} px={{ base: 2, md: 6 }} align="stretch">
        {/* Controles de fecha y tipo de gráfica */}
        <Flex direction="row" wrap="wrap" align="flex-end" gap={6} mb={4} mt={{ base: 4, md: 4 }}>
        <VStack align="flex-start" spacing={0}>
            <Text fontSize="sm" fontWeight="bold" color="gray.600" mb={1}>
            {t('Start date')}
            </Text>
            <Input
                type="date"
                value={startDate}
                max={endDate}
                onChange={e => setStartDate(e.target.value)}
                minW="120px"
                w={{ base: '140px', sm: '150px' }}
                maxW="100%"
                bg="white"
                border="2px solid #81e6d9"
                borderRadius="xl"
                boxShadow="base"
                _focus={{ borderColor: '#319795', boxShadow: '0 0 0 2px #319795' }}
            />
        </VStack>

        <VStack align="flex-start" spacing={0}>
            <Text fontSize="sm" fontWeight="bold" color="gray.600" mb={1}>
            {t('End date')}
            </Text>
            <Input
                type="date"
                value={endDate}
                onChange={e => setEndDate(e.target.value)}
                w={{ base: '140px', sm: '150px' }}
                max={new Date().toISOString().split('T')[0]}
                bg="white"
                border="2px solid #81e6d9"
                borderRadius="xl"
                boxShadow="base"
                _focus={{ borderColor: '#319795', boxShadow: '0 0 0 2px #319795' }}
            />
        </VStack>

        <VStack align="flex-start" spacing={0}>
            <Text fontSize="sm" fontWeight="bold" color="gray.600" mb={1}>
            {t('Select graph')}
            </Text>
            <Select
                value={selectedChart}
                onChange={handleChartChange}
                minW="140px"
                w={{ base: '140px', sm: '180px' }}
                maxW="100%"
                bg="white"
                border="2px solid #81e6d9"
                borderRadius="xl"
                boxShadow="base"
                _focus={{ borderColor: '#319795', boxShadow: '0 0 0 2px #319795' }}
            >
            {chartOptions.map(option => (
                <option key={option.value} value={option.value}>
                {option.label}
                </option>
            ))}
            </Select>
        </VStack>

        <Spacer />

        {selectedChart === 'all' && patientsData.length > 1 && (
            <VStack align="flex-start" spacing={0}>
            <Text fontSize="sm" fontWeight="bold" color="gray.600" mb={1}>
                {''}
            </Text>
            <Flex align="center" gap={4}>
                {currentPatientIndex > 0 && (
                <Flex
                    align="center"
                    gap={1}
                    cursor="pointer"
                    _hover={{ color: 'teal.600' }}
                    onClick={() => setCurrentPatientIndex(i => i - 1)}
                >
                    <Text _hover={{ textDecoration: 'underline' }}>
                    {patientsData[currentPatientIndex - 1]?.patient?.name}
                    </Text>
                    <MdOutlineArrowBackIos />
                </Flex>
                )}

                <Menu>
                <MenuButton
                    as={Box}
                    px={4}
                    py={2}
                    borderRadius="xl"
                    border="2px solid"
                    borderColor="#4fd1c5"
                    bg="white"
                    boxShadow="base"
                    _hover={{ borderColor: '#38b2ac' }}
                    _expanded={{ borderColor: '#319795' }}
                    cursor="pointer"
                >
                    <Flex align="center" gap={2}>
                    <ImUsers />
                    <Text fontSize="sm" fontWeight="medium">
                        {patientsData[currentPatientIndex]?.patient?.name}
                    </Text>
                    </Flex>
                </MenuButton>
                <MenuList>
                    {patientsData.map(({ patient }, index) => (
                    <MenuItem
                        key={patient.patientId}
                        onClick={() => setCurrentPatientIndex(index)}
                    >
                        {patient.name} {patient.lastname}
                    </MenuItem>
                    ))}
                </MenuList>
                </Menu>

                {currentPatientIndex < patientsData.length - 1 && (
                <Flex
                    align="center"
                    gap={1}
                    cursor="pointer"
                    _hover={{ color: 'teal.600' }}
                    onClick={() => setCurrentPatientIndex(i => i + 1)}
                >
                    <MdArrowForwardIos />
                    <Text _hover={{ textDecoration: 'underline' }}>
                    {patientsData[currentPatientIndex + 1]?.patient?.name}
                    </Text>
                </Flex>
                )}
            </Flex>
            </VStack>
        )}
      </Flex>

      {!loading && patientsData.length === 0 && (
        <Text fontSize="lg" color="gray.500">{t('No historical data')}</Text>
      )}

      {!loading && patientsData.length > 0 && (
        (selectedChart === 'all'
          ? [paginatedPatient]
          : patientsData
        ).map(({ patient, vitals, temperatures }) => (
          <Box key={patient.patientId} p={{ base: 2, md: 4 }} mb={6}>
            <Flex align="center" gap={4} mb={4} direction="row" flexWrap="wrap">
              <Avatar
                size="lg"
                name={patient.name}
                src={getVersionedAvatar(patient)}
                cursor="pointer"
                transition="transform 0.2s"
                _hover={{ transform: 'scale(1.08)' }}
                onClick={() => setModalPatient(patient)}
              />
              <Box>
                <Heading
                  size="md"
                  cursor="pointer"
                  _hover={{ textDecoration: 'underline', color: 'teal.600' }}
                  onClick={() => setModalPatient(patient)}
                >
                  {patient.name} {patient.lastname}
                </Heading>
                {patient?.zona && (
                  <Text fontSize="sm" color="gray.600" mt={1}>
                    {patient.zona} {' > '} {patient.planta} {' > '} {patient.habitacion} {' > '}
                    <Box
                      as="span"
                      px="2"
                      py="0.5"
                      border="1px solid #3b539c"
                      borderRadius="md"
                      display="inline-block"
                      ml={1}
                    >
                      {patient.cama}
                    </Box>
                  </Text>
                )}
              </Box>
            </Flex>

            {(selectedChart === 'all' || selectedChart === 'bloodPressure') && (
              <>
                <Text fontSize="md" mt={3}>{t('Blood pressure')}</Text>
                <VitalChart
                  data={vitals}
                  dotSize={DOT_SIZE}
                  dataKey={['sistolica', 'diastolica']}
                  unit="mmHg"
                  color="#E53E3E"
                  yMin={Y_LIMITS.bloodPressure.min}
                />
              </>
            )}

            {(selectedChart === 'all' || selectedChart === 'heartRate') && (
              <>
                <Text fontSize="md" mt={3}>{t('Heart Rate')}</Text>
                <VitalChart
                  data={filterAndSort(vitals, 'heartRate')}
                  dotSize={DOT_SIZE}
                  dataKey="heartRate"
                  unit="bpm"
                  color="#F6B93B"
                  yMin={Y_LIMITS.heartRate.min}
                />
              </>
            )}

            {(selectedChart === 'all' || selectedChart === 'oxygen') && (
              <>
                <Text fontSize="md" mt={3}>{t('Oxygen')}</Text>
                <VitalChart
                  data={filterAndSort(vitals, 'oxygen')}
                  dotSize={DOT_SIZE}
                  dataKey="oxygen"
                  unit="%"
                  color="#DA3085"
                  yMin={Y_LIMITS.oxygen.min}
                />
              </>
            )}

            {(selectedChart === 'all' || selectedChart === 'temperature') && (
              <>
                <Text fontSize="md" mt={3}>{t('Temperature')}</Text>
                <VitalChart
                  data={filterAndSort(temperatures, 'temperatura')}
                  dotSize={DOT_SIZE}
                  dataKey="temperatura"
                  unit="°C"
                  color="#3782F6"
                  yMin={Y_LIMITS.temperature.min}
                />
              </>
            )}

            {(selectedChart === 'all' || selectedChart === 'steps') && (
              <>
                <Text fontSize="md" mt={3}>{t('Steps')}</Text>
                <VitalChart
                  data={filterAndSort(vitals, 'steps')}
                  dotSize={DOT_SIZE}
                  dataKey="steps"
                  unit={t('steps')}
                  color="#E76F1C"
                  yMin={Y_LIMITS.steps.min}
                />
              </>
            )}
          </Box>
        ))
      )}

      {modalPatient && (
        <ViewPatientModal
          isOpen={!!modalPatient}
          onClose={() => setModalPatient(null)}
          patient={modalPatient}
        />
      )}
    </VStack>
  );
};

export default Graphs;
