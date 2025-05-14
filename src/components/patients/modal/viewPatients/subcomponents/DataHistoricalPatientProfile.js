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
	Button

} from '@chakra-ui/react';
import { getAllPatientVitalsData } from '../../../../../services/PatientServices';
import { errorToast } from '../../../../../utils/toast';
import { scrollbar } from '../../../../../data/CONSTANTS';
import { useTranslation } from 'react-i18next';
import { VitalChart } from '../../../../VitalChart';
import axios from 'axios';






export const DataHistoricalPatientProfile = ({ patient }) => {
	const [customInterval, setCustomInterval] = useState(30);
	const { patientId } = patient;
	const toast = useToast();
	const [selectedDate, setSelectedDate] = useState(
		new Date().toISOString().split('T')[0]
	);	
	const [historicalData, setHistoricalData] = useState({
		vitals: [],
		temperatures: [],
	});
	const [dataLoaded, setDataLoaded] = useState(false);
	const [noData, setNoData] = useState(false);
	const { t } = useTranslation();

	const handleDateChange = async e => {
		const date = e.target.value;
		setSelectedDate(date);
		await getHistoricalData(date);
	};
	
	const getHistoricalData = useCallback(async (date) => {
		try {
			const data = await getAllPatientVitalsData(patientId, date);
	
			if (data.length === 0) {
				setNoData(true);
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
		getHistoricalData(selectedDate);
	}, [getHistoricalData, selectedDate]);
	
	
	
	const renderVitalsByType = tipo => {
		const sortedData = [...historicalData.vitals].sort(
			(a, b) => new Date(a.createAt) - new Date(b.createAt)
		);
	
		let chartData = [];
	
		if (tipo === 'bloodPressure') {
			chartData = sortedData
				.filter(i => i.bloodPressure)
				.map(i => {
					const fecha = new Date(i.createAt);
					return {
						horaCompleta: fecha.toLocaleDateString('es-ES'), // "03/04/2025"
						hora: fecha.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), // "14:45"
						sistolica: i.bloodPressure.bloodPressure1,
					};
				});
		} else if (tipo === 'heartRate') {
			chartData = sortedData
				.filter(i => i.heartRate !== undefined)
				.map(i => {
					const fecha = new Date(i.createAt);
					return {
						horaCompleta: fecha.toLocaleDateString('es-ES'),
						hora: fecha.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
						timestamp: fecha.getTime(),
						heartRate: i.heartRate,
					};
				});
		} else if (tipo === 'oxygen') {
			chartData = sortedData
				.filter(i => i.oxygen !== undefined)
				.map(i => {
					const fecha = new Date(i.createAt);
					return {
						horaCompleta: fecha.toLocaleDateString('es-ES'),
						hora: fecha.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
						timestamp: fecha.getTime(),
						oxygen: i.oxygen,
					};
				});
		}
		
	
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
					? '#E53E3E' // rojo
					: tipo === 'heartRate'
					? '#D69E2E' // amarillo
					:'#3182ce' // azul para oxígeno
				}
			  />
			</Box>
		  );
		  
	};
	
	  
	const renderTemperatures = () => {
		const sortedData = [...historicalData.temperatures].sort(
			(a, b) => new Date(a.createAt) - new Date(b.createAt)
		);
	
		const chartData = sortedData.map(i => {
			const fecha = new Date(i.createAt);
			return {
				horaCompleta: fecha.toLocaleDateString('es-ES'),
				hora: fecha.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
				timestamp: fecha.getTime(),
				temperatura: i.temperature,
			};
		});
	
		return ( // ← ESTE RETURN ES CLAVE
			<VitalChart
				data={chartData}
				dataKey="temperatura"
				title={t('Temperature')}
				unit="°C"
				color="#38A169" // verde
			/>
		);
	};
	
	

	return (
		<VStack w='100%' spacing={4} px={{ base: 4, md: 6 }}>
			<Flex direction={{ base: 'column', md: 'row' }} justify="space-between" align="center" w="100%" gap={4}>
				{/* Fecha a la izquierda */}
				<FormControl w={{ base: '100%', md: '50%' }}>
          <FormLabel htmlFor='historicalDate' fontWeight='normal' mb={1}>
            <Text as='span' fontWeight='bold' fontSize={{ base: 'sm', md: 'md' }}>
              {t('Select date')}
            </Text>{' '}
            <Text as='span' fontSize={{ base: 'xs', md: 'md' }}>
              {t('Historical data date')}
            </Text>
          </FormLabel>
          <Input
            id='historicalDate'
            name='historicalDate'
            type='date'
            max={new Date().toISOString().split('T')[0]}
            value={selectedDate}
            onChange={handleDateChange}
            w='100%'
          />
        </FormControl>

        {/* Intervalo a la derecha */}
        <FormControl w={{ base: '100%', md: '30%' }} mt={{ md: 6 }}>
          <FormLabel fontWeight='normal' mb={1}>
            {t('Send interval (minutes)')}
          </FormLabel>
          <Input
            type='number'
            min={1}
            placeholder={t('Enter minutes')}
            value={customInterval}
            onChange={async (e) => {
              const newValue = e.target.value;
              setCustomInterval(newValue);
              try {
                await axios.post('/api/smartwatches/update-clock-notice', {
					imei: patient?.imei,
					clockNotice: parseInt(customInterval),
				});				
				
                console.log('Intervalo actualizado correctamente');
              } catch (err) {
                console.error('Error al actualizar intervalo', err);
              }
            }}
            w='100%'
          />
        </FormControl>
        <Button
			mt={{ base: 2, md: 12 }} // Ajustando la distancia para alinearlo con los otros campos
			colorScheme="teal"
			onClick={async () => {
				try {
				// 1) Enviar solo el intervalo actualizado al backend
				await axios.post('/api/smartwatches/update-clock-notice', {
					imei: patient?.imei,
					clockNotice: parseInt(customInterval),
				});				

				toast({
					title: t('Updated'),
					description: t('Interval updated successfully.'),
					status: 'success',
					duration: 3000,
					isClosable: true,
				});
				} catch (err) {
				toast({
					title: t('Error'),
					description: t('Error updating interval.'),
					status: 'error',
					duration: 3000,
					isClosable: true,
				});
				console.error('Error actualizando el intervalo', err);
				}
			}}
			>
			{t('Save')}
			</Button>





				</Flex>

			{dataLoaded && !noData && (
				<Tabs variant='enclosed' w='100%' mt={4}>
				<TabList>
				  <Tab>{t('Blood pressure')}</Tab>
				  <Tab>{t('Heart Rate')}</Tab>
				  <Tab>{t('Oxygen')}</Tab>
				  <Tab>{t('Temperature')}</Tab>
				</TabList>
				<TabPanels>
				  <TabPanel>{renderVitalsByType('bloodPressure')}</TabPanel>
				  <TabPanel>{renderVitalsByType('heartRate')}</TabPanel>
				  <TabPanel>{renderVitalsByType('oxygen')}</TabPanel>
				  <TabPanel>{renderTemperatures()}</TabPanel>
				</TabPanels>
			  </Tabs>
			  
			)}
			{noData && (
				<Box w='100%' mt={6}>
					<Text
						fontSize='lg'
						fontWeight='bold'
						color='red.600'
						textAlign='center'
					>
						{t('No historical data')}
					</Text>
				</Box>
			)}
		</VStack>
	);
};
