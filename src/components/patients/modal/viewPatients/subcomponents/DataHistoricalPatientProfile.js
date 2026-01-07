import { useState, useEffect, useCallback, useRef } from 'react';
import {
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
export const DataHistoricalPatientProfile = ({ patient, refresh, onRefreshed, scrollTo, onScrollConsumed }) => {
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

  const bpRef = useRef(null);
  const hrRef = useRef(null);
  const oxyRef = useRef(null);
  const tempRef = useRef(null);
  const stepsRef = useRef(null);

  // métrica pendiente de hacer scroll (heartRate | oxygen | bloodPressure | temperature | steps)
  const [pendingFocusMetric, setPendingFocusMetric] = useState(null);

  // ------------------------- CONFIGURA LÍMITES EJE Y -------------------------
  // Límites mínimos recomendados, los máximos ahora se calculan dinámicamente.
  const Y_LIMITS = {
    bloodPressure: { min: 30 },     // mmHg
    heartRate: { min: 40 },
    oxygen: { min: 85 },
    temperature: { min: 34 },
    steps: { min: 0 },
  };

  // ------------------------- CARGA DE DATOS -------------------------
  const getHistoricalData = useCallback(async (start, end) => {
    try {
      const data = await getAllPatientVitalsData(patientId, start, end);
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

  // Si el icono dejó una métrica en window antes de que este componente montara
  useEffect(() => {
    if (window.__historicalFocusMetric) {
      setPendingFocusMetric(window.__historicalFocusMetric);
      try { delete window.__historicalFocusMetric; } catch {}
    }
  }, []);

  useEffect(() => {
    const handleFocus = (e) => {
      const metric = e?.detail?.metric;
      if (metric) setPendingFocusMetric(metric); // solo guardamos; el scroll lo haremos cuando esté listo
    };
    window.addEventListener('historical-focus', handleFocus);
    return () => window.removeEventListener('historical-focus', handleFocus);
  }, []);

  // ✅ Camino por props: si el padre nos pasa scrollTo, enfocamos esa métrica
  useEffect(() => {
    if (!scrollTo) return;
    setPendingFocusMetric(scrollTo);
    onScrollConsumed?.();
  }, [scrollTo, onScrollConsumed]);

  useEffect(() => {
    if (!dataLoaded || noData || !pendingFocusMetric) return;

    const map = {
      bloodPressure: bpRef.current,
      heartRate: hrRef.current,
      oxygen: oxyRef.current,
      temperature: tempRef.current,
      steps: stepsRef.current,
    };
    const target = map[pendingFocusMetric];

    if (target) {
      // 1º frame: asegúrate de que las gráficas hayan renderizado (VitalChart)
      requestAnimationFrame(() => {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    // consume la métrica pendiente
    setPendingFocusMetric(null);
  }, [dataLoaded, noData, pendingFocusMetric]);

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

    // ----- PRESIÓN ARTERIAL -----
    if (tipo === 'bloodPressure') {
      chartData = sortedData.map(i => {
        const fecha = new Date(i.createdAt);
        let bp = { bloodPressure1: null, bloodPressure2: null };
        console.log("🚀 ~ renderVitalsByType ~ bp:", bp)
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
          sistolica: bp.bloodPressure1 !== undefined && bp.bloodPressure1 !== null
            ? Number(bp.bloodPressure1)
            : (bp.SYSTOLIC !== undefined && bp.SYSTOLIC !== null ? Number(bp.SYSTOLIC) : null),
          diastolica: bp.bloodPressure2 !== undefined && bp.bloodPressure2 !== null
            ? Number(bp.bloodPressure2)
            : (bp.DIASTOLIC !== undefined && bp.DIASTOLIC !== null ? Number(bp.DIASTOLIC) : null),
        };
      });

      // --- Calcular el máximo mostrado en el periodo filtrado ---
      // Si no hay datos, ponemos un máximo "razonable" para no romper el render.
      let yMax = 200; // valor por defecto si no hay datos
      if (chartData.length > 0) {
        const maxSistolica = Math.max(...chartData.map(d => d.sistolica || 0));
        const maxDiastolica = Math.max(...chartData.map(d => d.diastolica || 0));
        // Ponemos un margen +5% al máximo, pero nunca menor que 140.
        yMax = Math.ceil(Math.max(maxSistolica, maxDiastolica, 140) * 1.05);
      }

      // Si no hay datos, muestra solo los ejes de la gráfica vacía.
      if (!chartData.length) {
        return (
          <Box w='100%' h='400px' mb={8} overflowY='auto' sx={scrollbar}>
            <VitalChart
              data={[]} // Para mostrar ejes vacíos
              dotSize={dotSize}
              dataKey={['sistolica', 'diastolica']}
              title={t('Systolic Pressure')}
              unit='mmHg'
              color='#E53E3E'
              yMin={Y_LIMITS.bloodPressure.min}
              yMax={200}
            />
          </Box>
        );
      }

      return (
        <Box w='100%' h='400px' mb={8} overflowY='auto' sx={scrollbar}>
          <VitalChart
            data={chartData}
            dotSize={dotSize}
            dataKey={['sistolica', 'diastolica']}
            title={''}
            unit='mmHg'
            color='#E53E3E'
            yMin={Y_LIMITS.bloodPressure.min}
            yMax={yMax}
          />
        </Box>
      );
    }

    // ----- FRECUENCIA CARDÍACA -----
    if (tipo === 'heartRate') {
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
      // Máximo dinámico
      let yMax = 140;
      if (chartData.length > 0) {
        const maxHeartRate = Math.max(...chartData.map(d => d.heartRate || 0));
        yMax = Math.ceil(Math.max(maxHeartRate, 100) * 1.05);
      }
      if (!chartData.length) {
        return (
          <Box w='100%' h='400px' mb={8} overflowY='auto' sx={scrollbar}>
            <VitalChart
              data={[]}
              dotSize={dotSize}
              dataKey='heartRate'
              title={t('Heart Rate')}
              unit='bpm'
              color='#F6B93B'
              yMin={Y_LIMITS.heartRate.min}
              yMax={140}
              showLegend={false}
            />
          </Box>
        );
      }
      return (
        <Box w='100%' h='400px' mb={8} overflowY='auto' sx={scrollbar}>
          <VitalChart
            data={chartData}
            dotSize={dotSize}
            dataKey='heartRate'
            title={''}
            unit='bpm'
            color='#F6B93B'
            yMin={Y_LIMITS.heartRate.min}
            yMax={yMax}
            showLegend={false}
          />
        </Box>
      );
    }

    // ----- OXÍGENO -----
    if (tipo === 'oxygen') {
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
      // Máximo dinámico
      let yMax = 100;
      if (chartData.length > 0) {
        const maxOxygen = Math.max(...chartData.map(d => d.oxygen || 0));
        yMax = Math.ceil(Math.max(maxOxygen, 99));
      }
      if (!chartData.length) {
        return (
          <Box w='100%' h='400px' mb={8} overflowY='auto' sx={scrollbar}>
            <VitalChart
              data={[]}
              dotSize={dotSize}
              dataKey='oxygen'
              title={t('Oxygen')}
              unit='%'
              color='#DA3085'
              yMin={Y_LIMITS.oxygen.min}
              yMax={100}
              showLegend={false}
            />
          </Box>
        );
      }
      return (
        <Box w='100%' h='400px' mb={8} overflowY='auto' sx={scrollbar}>
          <VitalChart
            data={chartData}
            dotSize={dotSize}
            dataKey='oxygen'
            title={''}
            unit='%'
            color='#DA3085'
            yMin={Y_LIMITS.oxygen.min}
            yMax={yMax}
            showLegend={false}
          />
        </Box>
      );
    }
  };

  // ----- TEMPERATURA -----
  const renderTemperatures = (dotSize) => {
    const sortedData = [...historicalData.temperatures].sort(
      (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
    );
    const chartData = sortedData
      .filter(i =>
        i.temperature !== undefined &&
        i.temperature !== null &&
        i.temperature !== '' &&
        Number(i.temperature) >= 30         // <--- DESCARTA TODO < 30ºC
      )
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

    // Máximo dinámico temperatura
    let yMax = 42;
    if (chartData.length > 0) {
      const maxTemp = Math.max(...chartData.map(d => d.temperatura || 0));
      yMax = Math.ceil(Math.max(maxTemp, 39) * 1.03);
    }
    if (!chartData.length) {
      return (
        <Box w='100%' h='400px' mb={8} overflowY='auto' sx={scrollbar}>
          <VitalChart
            data={[]}
            dotSize={dotSize}
            dataKey="temperatura"
            title={t('Temperature')}
            unit="ºC"
            color="#3782F6"
            yMin={Y_LIMITS.temperature.min}
            yMax={42}
            showLegend={false}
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
          color='#3782F6'
          yMin={Y_LIMITS.temperature.min}
          yMax={yMax}
          showLegend={false}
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

    // Máximo dinámico para pasos
    let yMax = 15000;
    if (chartData.length > 0) {
      const maxSteps = Math.max(...chartData.map(d => d.steps || 0));
      yMax = Math.ceil(Math.max(maxSteps, 10000) * 1.10);
    }
    if (!chartData.length) {
      return (
        <Box w='100%' h='400px' mb={8} overflowY='auto' sx={scrollbar}>
          <VitalChart
            data={[]}
            dotSize={dotSize}
            dataKey="steps"
            title={''}
            unit={t('steps')}
            color="#E76F1C"
            yMin={Y_LIMITS.steps.min}
            yMax={15000}
            showLegend={false}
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
          color='#E76F1C'
          yMin={Y_LIMITS.steps.min}
          yMax={yMax}
          showLegend={false}
        />
      </Box>
    );
  };

  // ------------------------- RENDER PRINCIPAL -------------------------
  return (
    <VStack w='100%' spacing={{ base: 2, md: 4 }} px={{ base: 0, md: 6 }}>
      {/* Filtros de fecha */}
      <Flex
        direction="row"
        justify="flex-start"
        align="center"
        w="100%"
        gap={4}
        flexWrap="nowrap"
        mt={{ base: 0, md: 4 }}
        mb={2}
      >
        <VStack align="flex-start" spacing={0} w="170px" minW="120px" maxW="200px">
          <Text as='span' fontWeight='normal' fontSize={{ base: 'md', md: 'md' }} color="white"  mb={1}>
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
          <Text as='span' fontWeight='normal' fontSize={{ base: 'md', md: 'md' }} color="white" mb={1}>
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
        <Box w="100%" mt={{ base: 0, md: 2 }}>
          <Text ref={bpRef} fontWeight="normal" color="white" mb={1} fontSize={{ base: 'xl', md: 'lg' }}>
            {t('Blood pressure')}
          </Text>
          {renderVitalsByType('bloodPressure', DOT_SIZE)}

          <Text ref={hrRef} fontWeight="normal" color="white" mb={1} fontSize={{ base: 'xl', md: 'lg' }}>
            {t('Heart Rate')}
          </Text>
          {renderVitalsByType('heartRate', DOT_SIZE)}

          <Text ref={oxyRef} fontWeight="normal" color="white" mb={1} fontSize={{ base: 'xl', md: 'lg' }}>
            {t('Oxygen')}
          </Text>
          {renderVitalsByType('oxygen', DOT_SIZE)}

          <Text ref={tempRef} fontWeight="normal" color="white" mb={1} fontSize={{ base: 'xl', md: 'lg' }}>
            {t('Temperature')}
          </Text>
          {renderTemperatures(DOT_SIZE)}

          <Text ref={stepsRef} fontWeight="normal" color="white" mb={1} fontSize={{ base: 'xl', md: 'lg' }}>
            {t('Steps')}
          </Text>
          {renderStepsChart(DOT_SIZE)}
        </Box>
      )}

      {/* Mensaje si no hay datos */}
      {noData && (
        <Box w='100%' mt={6}>
          <Text fontSize='lg' fontWeight='normal' color='white' textAlign='center'>
            {t('No historical data')}
          </Text>
        </Box>
      )}
    </VStack>
  );
};
