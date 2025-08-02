import {
	Menu,
	MenuButton,
	MenuList,
	MenuItem,
	Button,
	useToast,
	Stack,
} from '@chakra-ui/react';
import { ChevronDownIcon } from '@chakra-ui/icons';
import { useEffect, useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { errorToast } from '../../../../../utils/toast';
import axios from 'axios';

export const RefreshInterval = ({ onRefresh, imei, buttonProps = {}, children }) => {
	const { t } = useTranslation();
	const toast = useToast();

	// Opciones de intervalo en horas
	const intervalOptions = ['Now', 1, 3, 6, 12, 24];
	// Valor por defecto: 6 horas
	const defaultValue = parseInt(localStorage.getItem('refreshInterval')) || 6;

	const [selectedInterval, setSelectedInterval] = useState(defaultValue);
	const intervalRef = useRef(null);
	const previousIntervalRef = useRef(defaultValue);

	// Función para mostrar "hour" o "hours" según el valor
	const getHourLabel = (value) => {
		// Si el valor es 1, usa la traducción de "hour", si no, la de "hours"
		return value === 1 ? t('hour') : t('hours');
	};

	useEffect(() => {
		if (selectedInterval === 'Now') return;

		// Limpiamos cualquier intervalo anterior
		if (intervalRef.current) clearInterval(intervalRef.current);

		// Iniciamos un nuevo intervalo en HORAS
		intervalRef.current = setInterval(() => {
			onRefresh();
		}, selectedInterval * 60 * 1000); // 1 hora = 60 minutos x 1000 ms

		// Limpiar el intervalo al desmontar o cambiar el intervalo
		return () => clearInterval(intervalRef.current);
	}, [selectedInterval, onRefresh]);

	const handleSelection = async (value) => {
		if (intervalRef.current) clearInterval(intervalRef.current);

		if (value === 'Now') {
			onRefresh();
			setSelectedInterval(previousIntervalRef.current);

			toast({
				title: t('Data refreshed'),
				status: 'info',
				duration: 2000,
				isClosable: true,
			});
			return;
		}

		previousIntervalRef.current = value;
		setSelectedInterval(value);
		localStorage.setItem('refreshInterval', value);

		try {
			await axios.post(`/watch/socket/updateInterval/${imei}`, {
				interval: value,
			});
			toast({
				title: t('Interval updated'),
				description: `${t('Every')} ${value} ${getHourLabel(value)}`,
				status: 'success',
				duration: 3000,
				isClosable: true,
			});
		} catch (error) {
			console.error('Error updating backend interval:', error);
			errorToast(toast, t('Error'), error.message || 'Error');
		}

		intervalRef.current = setInterval(() => {
			onRefresh();
		}, value * 60 * 60 * 1000); // value horas reales
	};

	return (
		<Stack spacing={1} align="center">
			<Menu>
				<MenuButton
					as={Button}
					size="sm"
					rightIcon={<ChevronDownIcon />}
					fontWeight="normal"
					h="32px"
					px="3"
					_hover={{ transform: 'translateY(-2px)', boxShadow: 'lg' }}
					_active={{ transform: 'translateY(0)', boxShadow: 'none' }}
					{...buttonProps}
				>
					{children || `${t('Refresh')} (${selectedInterval} ${getHourLabel(selectedInterval)})`}
				</MenuButton>
				<MenuList>
					{intervalOptions.map((opt) => (
						<MenuItem
							key={opt}
							onClick={() => handleSelection(opt)}
							color={opt === selectedInterval ? 'red' : 'black'}
							fontWeight={opt === selectedInterval ? 'bold' : 'normal'}
						>
							{opt === 'Now'
								? t('Now')
								: `${opt} ${getHourLabel(opt)}`}
						</MenuItem>
					))}
				</MenuList>
			</Menu>
		</Stack>
	);
};
