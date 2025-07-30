import { useState, useEffect, useCallback } from 'react';
import {
  FormControl,
  FormLabel,
  Input,
  VStack,
  Text,
  Box,
  Flex,
  useToast,
} from '@chakra-ui/react';
import { getAllPatientVitalsData } from '../../../../../services/PatientServices';
import { errorToast } from '../../../../../utils/toast';
import { scrollbar } from '../../../../../data/CONSTANTS';
import { useTranslation } from 'react-i18next';
import { VitalChart } from '../../../../VitalChart';

/**
 * Componente: DataHistoricalPatientProfile
 * Muestra el histórico de datos vitales del paciente con selección de rango de fechas.
 * Incluye gráficas para presión arterial, frecuencia cardíaca, oxígeno, temperatura y pasos.
 */
export const DataHistoricalPatientProfile = ({ patient, refresh, onRefreshed }) => {
  const { patientId } = patient;
  const toast = useToast();
  const { t } = useTranslation();

  // ----------------------------- ESTADOS -----------------------------
  // Por defecto, la fecha de inicio es hace 30 días.
  const getDefaultStartDate = () => {
    const today = new Date();
    today.setDate(today.getDate() - 30);
    return today.toISOString().split('T')[0];
  };
  const [startDate, setStartDate] = useState(getDefaultStartDate());
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [historicalData, setHistoricalData] = useState({
    vitals: [],
    temperatures: [],
  });
  const [dataLoaded, setDataLoaded] = useState(false);
  const [noData, setNoData] = useState(false);

  // ------------------------- CONFIGURA LÍMITES EJE Y -------------------------
  // Modifica aquí los límites de cada gráfica de forma independiente:
  const Y_LIMITS = {
    bloodPressure: { min: 80, max: 200 },     // mmHg
    heartRate: { min: 40, max: 140 },         // bpm
    oxygen: { min: 85, max: 100 },            // %
    temperature: { min: 34, max: 42 },        // ºC
    steps: { min: 0, max: 15000 },        // Sin límite superior
  };

  // ------------------------- CARGA DE DATOS -------------------------
  const getHistoricalData = useCallback(async (start, end) => {
    try {
      const data = await getAllPatientVitalsData(patientId, start, end);
      // DEBUG: Log datos crudos recibidos
      // console.log('DATA VITALS RAW:', data);
      if (!data || (!data.vitals?.length && !data.temperatures?.length)) {
        setNoData(true);
        setDataLoaded(false);
      } else {
        setHistoricalData({
          vitals: data.vitals || [],
          temperatures: data.temperatures || [],
        });
        setDataLoaded(true);
        setNoData(false);
      }
    } catch (error) {
      errorToast(toast, t('Error getting data'));
    }
  }, [patientId, toast, t]);

  useEffect(() => {
    if (startDate && endDate) {
      getHistoricalData(startDate, endDate);
    }
  }, [startDate, endDate, getHistoricalData]);
    useEffect(() => {
    if (refresh) {
      getHistoricalData(startDate, endDate).then(() => {
        if (onRefreshed) onRefreshed();
      });
    }
    // eslint-disable-next-line
  }, [refresh]);

  // ------------------------ RENDER GRÁFICAS ------------------------
  // Tamaño global de los puntos de las gráficas (modifica aquí)
  const DOT_SIZE = 2;

  // ----- PRESIÓN ARTERIAL, FRECUENCIA CARDÍACA, OXÍGENO -----
  const renderVitalsByType = (tipo, dotSize) => {
    // Ordena datos por fecha
    const sortedData = [...historicalData.vitals].sort(
      (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
    );
    let chartData = [];

    if (tipo === 'bloodPressure') {
      chartData = sortedData
        .filter(i =>
          i.bloodPressure !== undefined &&
          i.bloodPressure !== null &&
          i.bloodPressure !== '' &&
          i.bloodPressure !== 'null'
        )
        .map(i => {
          const fecha = new Date(i.createdAt);
          let bp = { bloodPressure1: null, bloodPressure2: null };
          try {
            bp = typeof i.bloodPressure === 'string'
              ? JSON.parse(i.bloodPressure)
              : i.bloodPressure;
          } catch (e) {
            bp = i.bloodPressure || { bloodPressure1: null, bloodPressure2: null };
          }
          return {
            horaCompleta: fecha.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' }),
            hora: fecha.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            createdAt: i.createdAt,
            sistolica: bp.bloodPressure1 !== undefined && bp.bloodPressure1 !== null ? Number(bp.bloodPressure1) : null,
            diastolica: bp.bloodPressure2 !== undefined && bp.bloodPressure2 !== null ? Number(bp.bloodPressure2) : null,
          };
        });
    } else if (tipo === 'heartRate') {
      chartData = sortedData
        .filter(i => i.heartRate !== undefined && i.heartRate !== null && i.heartRate !== '')
        .map(i => {
          const fecha = new Date(i.createdAt);
          return {
            horaCompleta: fecha.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' }),
            hora: fecha.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            createdAt: i.createdAt,
            timestamp: fecha.getTime(),
            heartRate: Number(i.heartRate),
          };
        });
    } else if (tipo === 'oxygen') {
      chartData = sortedData
        .filter(i => i.oxygen !== undefined && i.oxygen !== null && i.oxygen !== '')
        .map(i => {
          const fecha = new Date(i.createdAt);
          return {
            horaCompleta: fecha.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' }),
            hora: fecha.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            createdAt: i.createdAt,
            timestamp: fecha.getTime(),
            oxygen: Number(i.oxygen),
          };
        });
    }

    // Si no hay datos, muestra solo los ejes de la gráfica vacía.
    if (!chartData.length) {
      return (
        <Box w='100%' h='400px' mb={8} overflowY='auto' sx={scrollbar}>
          <VitalChart
            data={[]} // Para mostrar ejes vacíos
            dotSize={dotSize}
            dataKey={
              tipo === 'bloodPressure'
                ? 'sistolica'
                : tipo === 'heartRate'
                ? 'heartRate'
                : 'oxygen'
            }
            title={t(
              tipo === 'bloodPressure'
                ? 'Systolic Pressure'
                : tipo === 'heartRate'
                ? 'Heart Rate'
                : 'Oxygen'
            )}
            unit={tipo === 'bloodPressure' ? 'mmHg' : tipo === 'heartRate' ? 'bpm' : '%'}
            color={
              tipo === 'bloodPressure'
                ? '#E53E3E'
                : tipo === 'heartRate'
                ? '#D69E2E'
                : '#3182ce'
            }
            yMin={typeof Y_LIMITS[tipo]?.min === "number" ? Y_LIMITS[tipo].min : undefined}
            yMax={typeof Y_LIMITS[tipo]?.max === "number" ? Y_LIMITS[tipo].max : undefined}
          />
        </Box>
      );
    }

    // Renderiza la gráfica con datos y límites personalizados
    return (
      <Box w='100%' h='400px' mb={8} overflowY='auto' sx={scrollbar}>
        <VitalChart
          data={chartData}
          dotSize={dotSize}
          dataKey={
            tipo === 'bloodPressure'
              ? 'sistolica'
              : tipo === 'heartRate'
              ? 'heartRate'
              : 'oxygen'
          }
          title={''}
          unit={tipo === 'bloodPressure' ? 'mmHg' : tipo === 'heartRate' ? 'bpm' : '%'}
          color={
            tipo === 'bloodPressure'
              ? '#E53E3E'
              : tipo === 'heartRate'
              ? '#D69E2E'
              : '#3182ce'
          }
          yMin={typeof Y_LIMITS[tipo]?.min === "number" ? Y_LIMITS[tipo].min : undefined}
          yMax={typeof Y_LIMITS[tipo]?.max === "number" ? Y_LIMITS[tipo].max : undefined}
        />
      </Box>
    );
  };

  // ----- TEMPERATURA -----
  const renderTemperatures = (dotSize) => {
    const sortedData = [...historicalData.temperatures].sort(
      (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
    );
    const chartData = sortedData
      .filter(i => i.temperature !== undefined && i.temperature !== null && i.temperature !== '')
      .map(i => {
        const fecha = new Date(i.createdAt);
        return {
          horaCompleta: fecha.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' }),
          hora: fecha.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          createdAt: i.createdAt,
          timestamp: fecha.getTime(),
          temperatura: Number(i.temperature),
        };
      });

    if (!chartData.length) {
      return (
        <Box w='100%' h='400px' mb={8} overflowY='auto' sx={scrollbar}>
          <VitalChart
            data={[]}
            dotSize={dotSize}
            dataKey="temperature"
            title={t('Temperature')}
            unit="ºC"
            color="#805AD5"
            yMin={typeof Y_LIMITS.temperature?.min === "number" ? Y_LIMITS.temperature.min : undefined}
            yMax={typeof Y_LIMITS.temperature?.max === "number" ? Y_LIMITS.temperature.max : undefined}
          />
        </Box>
      );
    }
    return (
      <Box w='100%' h='400px' mb={8} overflowY='auto' sx={scrollbar}>
        <VitalChart
          data={chartData}
          dotSize={dotSize}
          dataKey='temperatura'
          title={''}
          unit='°C'
          color='#38A169'
          yMin={typeof Y_LIMITS.temperature?.min === "number" ? Y_LIMITS.temperature.min : undefined}
          yMax={typeof Y_LIMITS.temperature?.max === "number" ? Y_LIMITS.temperature.max : undefined}
        />
      </Box>
    );
  };

  // ----- PASOS -----
  const renderStepsChart = (dotSize) => {
    const sortedData = [...historicalData.vitals].sort(
      (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
    );
    const chartData = sortedData
      .filter(i => i.steps !== undefined && i.steps !== null && i.steps !== '')
      .map(i => {
        const fecha = new Date(i.createdAt);
        return {
          horaCompleta: fecha.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' }),
          hora: fecha.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          createdAt: i.createdAt,
          timestamp: fecha.getTime(),
          steps: Number(i.steps),
        };
      });

    if (!chartData.length) {
      return (
        <Box w='100%' h='400px' mb={8} overflowY='auto' sx={scrollbar}>
          <VitalChart
            data={[]}
            dotSize={dotSize}
            dataKey="steps"
            title={''}
            unit={t('steps')}
            color="#319795"
            yMin={typeof Y_LIMITS.steps?.min === "number" ? Y_LIMITS.steps.min : undefined}
            yMax={typeof Y_LIMITS.steps?.max === "number" ? Y_LIMITS.steps.max : undefined}
          />
        </Box>
      );
    }
    return (
      <Box w='100%' h='400px' mb={8} overflowY='auto' sx={scrollbar}>
        <VitalChart
          data={chartData}
          dotSize={dotSize}
          dataKey='steps'
          title={t('Steps')}
          unit=''
          color='#805AD5'
          yMin={typeof Y_LIMITS.steps?.min === "number" ? Y_LIMITS.steps.min : undefined}
          yMax={typeof Y_LIMITS.steps?.max === "number" ? Y_LIMITS.steps.max : undefined}
        />
      </Box>
    );
  };

  // ------------------------- RENDER PRINCIPAL -------------------------
  return (
    <VStack w='100%' spacing={4} px={{ base: 4, md: 6 }}>
      {/* Filtros de fecha */}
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
            {t('Start date')}
          </Text>
          <Input
            id='startDate'
            name='startDate'
            type='date'
            max={endDate}
            value={startDate ?? ''}
            onChange={e => setStartDate(e.target.value)}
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
          <Text as='span' fontWeight='bold' fontSize={{ base: 'sm', md: 'md' }} mb={1}>
            {t('End date')}
          </Text>
          <Input
            id='endDate'
            name='endDate'
            type='date'
            min={startDate}
            max={new Date().toISOString().split('T')[0]}
            value={endDate ?? ''}
            onChange={e => setEndDate(e.target.value)}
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

      {dataLoaded && !noData && (
        <Box w="100%" mt={4}>
          <Text fontWeight="bold" mb={2}>{t('Blood pressure')}</Text>
          {renderVitalsByType('bloodPressure', DOT_SIZE)}

          <Text fontWeight="bold" mb={2}>{t('Heart Rate')}</Text>
          {renderVitalsByType('heartRate', DOT_SIZE)}

          <Text fontWeight="bold" mb={2}>{t('Oxygen')}</Text>
          {renderVitalsByType('oxygen', DOT_SIZE)}

          <Text fontWeight="bold" mb={2}>{t('Temperature')}</Text>
          {renderTemperatures(DOT_SIZE)}

          <Text fontWeight="bold" mb={2}>{t('Steps')}</Text>
          {renderStepsChart(DOT_SIZE)}
        </Box>
      )}
      {/* Mensaje si no hay datos */}
      {noData && (
        <Box w='100%' mt={6}>
          <Text fontSize='lg' fontWeight='bold' color='red.600' textAlign='center'>
            {t('No historical data')}
          </Text>
        </Box>
      )}
    </VStack>
  );
};
