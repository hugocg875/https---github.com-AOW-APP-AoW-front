import { useState, useEffect, useCallback } from 'react';
import {
  FormControl,
  FormLabel,
  Input,
  VStack,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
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

export const DataHistoricalPatientProfile = ({ patient }) => {
  const { patientId } = patient;
  const toast = useToast();
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [historicalData, setHistoricalData] = useState({
    vitals: [],
    temperatures: [],
  });
  const [dataLoaded, setDataLoaded] = useState(false);
  const [noData, setNoData] = useState(false);
  const { t } = useTranslation();

  const getHistoricalData = useCallback(async (start, end) => {
    try {
      const data = await getAllPatientVitalsData(patientId, start, end);
      // Log datos crudos recibidos
      console.log('DATA VITALS RAW:', data);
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

  // --- Debug logs de entrada de datos para cada tipo ---
  useEffect(() => {
    if (historicalData.vitals.length) {
      console.log("VITALS:", historicalData.vitals);
      console.log("BP ENTRADAS:", historicalData.vitals.map(i => i.bloodPressure));
      console.log("STEPS ENTRADAS:", historicalData.vitals.map(i => i.steps));
    }
  }, [historicalData.vitals]);

  // --- BLOOD PRESSURE ---
  const renderVitalsByType = tipo => {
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
      console.log('chartData bloodPressure', chartData);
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
    // log para todos los tipos
    console.log('chartData', tipo, chartData);

    // --- Si no hay datos, muestra aviso ---
    if (!chartData.length) {
      return (
        <Text color='red.500' fontWeight='bold' py={5} textAlign='center'>
          {t('No data available')}
        </Text>
      );
    }

    // --- Si es bloodPressure, podrías querer mostrar ambas líneas (sistolica/diastolica) ---
    // Aquí solo se pasa la sistólica, si quieres ambas, tienes que adaptar <VitalChart>
    return (
      <Box w='100%' h='400px' overflowY='auto' sx={scrollbar}>
        <VitalChart
          data={chartData}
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
        />
      </Box>
    );
  };

  // --- TEMPERATURE ---
  const renderTemperatures = () => {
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
        <Text color='red.500' fontWeight='bold' py={5} textAlign='center'>
          {t('No data available')}
        </Text>
      );
    }
    return (
      <VitalChart
        data={chartData}
        dataKey='temperatura'
        title={t('Temperature')}
        unit='°C'
        color='#38A169'
      />
    );
  };

  // --- STEPS ---
  const renderStepsChart = () => {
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
    console.log("STEPS chartData", chartData);

    if (!chartData.length) {
      return (
        <Text color='red.500' fontWeight='bold' py={5} textAlign='center'>
          {t('No data available')}
        </Text>
      );
    }
    return (
      <VitalChart
        data={chartData}
        dataKey='steps'
        title={t('Steps')}
        unit=''
        color='#805AD5'
      />
    );
  };

  return (
    <VStack w='100%' spacing={4} px={{ base: 4, md: 6 }}>
      <Flex direction={{ base: 'column', md: 'row' }} justify='space-between' align='center' w='100%' gap={4}>
        {/* Fecha de inicio */}
        <FormControl w={{ base: '100%', md: '45%' }}>
          <FormLabel htmlFor='startDate' fontWeight='normal' mb={1}>
            <Text as='span' fontWeight='bold' fontSize={{ base: 'sm', md: 'md' }}>
              {t('Start date')}
            </Text>
          </FormLabel>
          <Input
            id='startDate'
            name='startDate'
            type='date'
            max={endDate}
            value={startDate ?? ''}
            onChange={e => setStartDate(e.target.value)}
          />
        </FormControl>
        {/* Fecha de fin */}
        <FormControl w={{ base: '100%', md: '45%' }}>
          <FormLabel htmlFor='endDate' fontWeight='normal' mb={1}>
            <Text as='span' fontWeight='bold' fontSize={{ base: 'sm', md: 'md' }}>
              {t('End date')}
            </Text>
          </FormLabel>
          <Input
            id='endDate'
            name='endDate'
            type='date'
            min={startDate}
            max={new Date().toISOString().split('T')[0]}
            value={endDate ?? ''}
            onChange={e => setEndDate(e.target.value)}
          />
        </FormControl>
      </Flex>
      {dataLoaded && !noData && (
        <Tabs variant='enclosed' w='100%' mt={4}>
          <TabList>
            <Tab>{t('Blood pressure')}</Tab>
            <Tab>{t('Heart Rate')}</Tab>
            <Tab>{t('Oxygen')}</Tab>
            <Tab>{t('Temperature')}</Tab>
            <Tab>{t('Steps')}</Tab>
          </TabList>
          <TabPanels>
            <TabPanel>{renderVitalsByType('bloodPressure')}</TabPanel>
            <TabPanel>{renderVitalsByType('heartRate')}</TabPanel>
            <TabPanel>{renderVitalsByType('oxygen')}</TabPanel>
            <TabPanel>{renderTemperatures()}</TabPanel>
            <TabPanel>{renderStepsChart()}</TabPanel>
          </TabPanels>
        </Tabs>
      )}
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
