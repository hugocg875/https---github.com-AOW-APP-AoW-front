import { useState, useEffect, useCallback } from 'react';
import {
  VStack, Text, Flex, Input, Select, Avatar, Heading, Box, Menu, MenuButton,
  MenuList, MenuItem, Spacer, Switch, SimpleGrid, Spinner
} from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { ImUsers } from 'react-icons/im';
import { MdOutlineArrowBackIos, MdArrowForwardIos } from "react-icons/md";
import { CgReorder } from "react-icons/cg";
import { TfiLayoutGrid2Alt } from "react-icons/tfi";
import { FaThList } from "react-icons/fa";
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';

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
  const [orderedPatients, setOrderedPatients] = useState([]);
  useEffect(() => {
    if (patientsData.length > 0) {
      const savedOrder = sessionStorage.getItem("orderedPatients");

      if (savedOrder) {
        const ids = JSON.parse(savedOrder);

        // Reordenamos según lo guardado
        const ordered = ids
          .map(id => patientsData.find(p => p.patient.patientId === id))
          .filter(Boolean);

        // Añadimos pacientes que no estuvieran en sessionStorage
        const missing = patientsData.filter(
          p => !ids.includes(p.patient.patientId)
        );

        setOrderedPatients([...ordered, ...missing]);
      } else {
        setOrderedPatients(patientsData);
      }
    }
  }, [patientsData]);

  const [loading, setLoading] = useState(true);
  const [currentPatientIndex, setCurrentPatientIndex] = useState(0);

  const [modalPatient, setModalPatient] = useState(null);
  const [isGridView, setIsGridView] = useState(false);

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

  const onDragEnd = (result) => {
    if (!result.destination) return;

    const newOrder = Array.from(orderedPatients);
    const [moved] = newOrder.splice(result.source.index, 1);
    newOrder.splice(result.destination.index, 0, moved);

    setOrderedPatients(newOrder);

    sessionStorage.setItem(
      "orderedPatients",
      JSON.stringify(
        [...new Set(newOrder.map(p => p.patient.patientId))]
      )
    );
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

        {selectedChart !== 'all' && (
          <Box ml="auto">
            <Flex
              align="flex-end"
              gap={2}
              mb="8px"
              display={{ base: "none", md: "flex" }}
            >
              <FaThList
                size={20}
                color={isGridView ? "#A0AEC0" : "#319795"}
                cursor="pointer"
                onClick={() => setIsGridView(false)}
              />
              <Switch
                size="md"
                isChecked={isGridView}
                onChange={() => setIsGridView(!isGridView)}
                sx={{
                  ".chakra-switch__track": { bg: "#38A169 !important" },
                  ".chakra-switch__thumb": { bg: "white" },
                }}
              />
              <TfiLayoutGrid2Alt
                size={20}
                color={isGridView ? "#319795" : "#A0AEC0"}
                cursor="pointer"
                onClick={() => setIsGridView(true)}
              />
            </Flex>
          </Box>
        )}
        <Spacer />

        {loading && (
        <Flex position="fixed" inset={0} bg="blackAlpha.200" zIndex={2000} align="center" justify="center">
            <Spinner thickness="7px" size="xl" speed="0.6s" color="teal.400" />
        </Flex>
        )}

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
        selectedChart === 'all' ? (
          [paginatedPatient].map(({ patient, vitals, temperatures }) => (
            <Box key={patient.patientId} p={{ base: 2, md: 4 }} mb={6} bg="gray.100" borderRadius="lg" _dark={{ bg: 'gray.700' }}>
              {/* 🔹 Cabecera con avatar y datos del paciente */}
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
                    <Text fontSize="sm" color="#1f4edbff" mt={1}>
                      {patient.zona} {' > '} {patient.planta} {' > '} {patient.habitacion} {' > '}
                      <Box
                        as="span"
                        px="2"
                        py="0.5"
                        border="1px solid #1f4edbff"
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

              {/* 🔹 Todas las gráficas del paciente */}
              <Text fontSize="md" mt={3}>{t('Blood pressure')}</Text>
              <VitalChart
                data={vitals}
                dotSize={DOT_SIZE}
                dataKey={['sistolica', 'diastolica']}
                unit="mmHg"
                color="#E53E3E"
                yMin={Y_LIMITS.bloodPressure.min}
              />

              <Text fontSize="md" mt={3}>{t('Heart Rate')}</Text>
              <VitalChart
                data={filterAndSort(vitals, 'heartRate')}
                dotSize={DOT_SIZE}
                dataKey="heartRate"
                unit="bpm"
                color="#F6B93B"
                yMin={Y_LIMITS.heartRate.min}
              />

              <Text fontSize="md" mt={3}>{t('Oxygen')}</Text>
              <VitalChart
                data={filterAndSort(vitals, 'oxygen')}
                dotSize={DOT_SIZE}
                dataKey="oxygen"
                unit="%"
                color="#DA3085"
                yMin={Y_LIMITS.oxygen.min}
              />

              <Text fontSize="md" mt={3}>{t('Temperature')}</Text>
              <VitalChart
                data={filterAndSort(temperatures, 'temperature')}
                dotSize={DOT_SIZE}
                dataKey="temperature"
                unit="°C"
                color="#3782F6"
                yMin={Y_LIMITS.temperature.min}
              />

              <Text fontSize="md" mt={3}>{t('Steps')}</Text>
              <VitalChart
                data={filterAndSort(vitals, 'steps')}
                dotSize={DOT_SIZE}
                dataKey="steps"
                unit={t('steps')}
                color="#E76F1C"
                yMin={Y_LIMITS.steps.min}
              />
            </Box>
          ))
        ) : isGridView ? (
          // 🔹 Vista GRID
          <DragDropContext onDragEnd={onDragEnd}>
            <Droppable droppableId="patients-grid">
              {(provided) => (
                <SimpleGrid
                  columns={{ base: 1, md: 2 }}
                  spacing={6}
                  {...provided.droppableProps}
                  ref={provided.innerRef}
                >
                  {orderedPatients.map(({ patient, vitals, temperatures }, index) => (
                    <Draggable
                      key={`patient-${patient.patientId || index}`}
                      draggableId={`patient-${patient.patientId || index}`}
                      index={index}
                    >
                      {(provided) => (
                        <Box
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          {...provided.dragHandleProps}
                          p={{ base: 2, md: 4 }}
                          borderWidth="1px"
                          borderColor="gray.200"
                          borderRadius="lg"
                          shadow="sm"
                          bg="gray.200"
                          _dark={{ bg: 'gray.700', borderColor: 'gray.600' }}
                        >
                          <Flex align="center" gap={4} mb={4}>
                            <Avatar
                              size="lg"
                              name={patient.name}
                              src={getVersionedAvatar(patient)}
                              onClick={() => setModalPatient(patient)}
                              cursor="pointer"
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
                                <Text fontSize="sm" color="#1f4edbff" mt={1}>
                                    {patient.zona} {' > '} {patient.planta} {' > '} {patient.habitacion} {' > '}
                                    <Box as="span" px="2" py="0.5" border="1px solid #1f4edbff" borderRadius="md" display="inline-block" ml={1}>
                                    {patient.cama}
                                    </Box>
                                </Text>
                                )}
                            </Box>

                            {/* 🔹 Icono de arrastre (GRID) */}
                            <Box
                                ml="auto"
                                color="gray.500"
                                cursor="grab"
                                {...provided.dragHandleProps}
                            >
                                <CgReorder size={22} />
                            </Box>
                          </Flex>

                          {/* Gráficos dinámicos */}
                          {selectedChart === "bloodPressure" && (
                            <VitalChart
                              data={vitals}
                              dotSize={DOT_SIZE}
                              dataKey={["sistolica", "diastolica"]}
                              unit="mmHg"
                              color="#E53E3E"
                              yMin={Y_LIMITS.bloodPressure.min}
                            />
                          )}
                          {selectedChart === "heartRate" && (
                            <VitalChart
                              data={filterAndSort(vitals, "heartRate")}
                              dotSize={DOT_SIZE}
                              dataKey="heartRate"
                              unit="bpm"
                              color="#F6B93B"
                              yMin={Y_LIMITS.heartRate.min}
                            />
                          )}
                          {selectedChart === "oxygen" && (
                            <VitalChart
                              data={filterAndSort(vitals, "oxygen")}
                              dotSize={DOT_SIZE}
                              dataKey="oxygen"
                              unit="%"
                              color="#DA3085"
                              yMin={Y_LIMITS.oxygen.min}
                            />
                          )}
                            {selectedChart === "temperature" && (
                            <VitalChart
                                data={filterAndSort(temperatures, "temperatura").filter(d => d.temperatura >= 35)}
                                dotSize={DOT_SIZE}
                                dataKey="temperatura"
                                unit="°C"
                                color="#3782F6"
                                yMin={Y_LIMITS.temperature.min}
                            />
                            )}
                          {selectedChart === "steps" && (
                            <VitalChart
                              data={filterAndSort(vitals, "steps")}
                              dotSize={DOT_SIZE}
                              dataKey="steps"
                              unit={t("steps")}
                              color="#E76F1C"
                              yMin={Y_LIMITS.steps.min}
                            />
                          )}
                        </Box>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </SimpleGrid>
              )}
            </Droppable>
          </DragDropContext>
        ) : (
          // 🔹 Vista LISTA
          <DragDropContext onDragEnd={onDragEnd}>
            <Droppable droppableId="patients">
              {(provided) => (
                <VStack {...provided.droppableProps} ref={provided.innerRef} spacing={6} align="stretch">
                  {orderedPatients.map(({ patient, vitals, temperatures }, index) => (
                    <Draggable
                      key={`patient-${patient.patientId || index}`}
                      draggableId={`patient-${patient.patientId || index}`}
                      index={index}
                    >
                      {(provided, snapshot) => (
                        <Box
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          {...provided.dragHandleProps}
                          bg="gray.200"
                          borderRadius="lg"
                          borderWidth="1px"
                          borderColor="gray.200"
                          p={{ base: 2, md: 4 }}
                          _dark={{ bg: 'gray.700', borderColor: 'gray.600' }}
                        >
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
                                <Text fontSize="sm" color="#1f4edbff" mt={1}>
                                  {patient.zona} {' > '} {patient.planta} {' > '} {patient.habitacion} {' > '}
                                  <Box
                                    as="span"
                                    px="2"
                                    py="0.5"
                                    border="1px solid #1f4edbff"
                                    borderRadius="md"
                                    display="inline-block"
                                    ml={1}
                                  >
                                    {patient.cama}
                                  </Box>
                                </Text>
                              )}
                            </Box>

                            {/* 🔹 Icono de arrastre (LISTA) */}
                            <Box
                              ml="auto"
                              color="gray.500"
                              cursor={snapshot.isDragging ? "grabbing" : "grab"}
                              {...provided.dragHandleProps}
                            >
                              <CgReorder size={22} />
                            </Box>
                          </Flex>

                          {/* 🔹 Gráficas según selectedChart */}
                          {selectedChart === 'bloodPressure' && (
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
                          {selectedChart === 'heartRate' && (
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
                          {selectedChart === 'oxygen' && (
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
                          {selectedChart === 'temperature' && (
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
                          {selectedChart === 'steps' && (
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
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </VStack>
              )}
            </Droppable>
          </DragDropContext>
        )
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
