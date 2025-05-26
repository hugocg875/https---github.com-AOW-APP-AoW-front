import {
	Menu,
	MenuButton,
	MenuList,
	MenuItem,
	Button,
	useToast,
	Stack,
	Text,
} from '@chakra-ui/react';
import { ChevronDownIcon } from '@chakra-ui/icons';
import { useEffect, useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { errorToast } from '../../../../../utils/toast';
import axios from 'axios';

export const RefreshInterval = ({ onRefresh, imei }) => {
	const { t } = useTranslation();
	const toast = useToast();

	const intervalOptions = ['Ahora', 10, 20, 30, 40, 50, 60];
	const defaultValue = parseInt(localStorage.getItem('refreshInterval')) || 30;

	const [selectedInterval, setSelectedInterval] = useState(defaultValue);
	const intervalRef = useRef(null);
	const previousIntervalRef = useRef(defaultValue);

	// ⏱️ Intervalo automático
	useEffect(() => {
		if (selectedInterval === 'Ahora') return;

		intervalRef.current = setInterval(() => {
			onRefresh();
		}, selectedInterval * 60000);

		return () => clearInterval(intervalRef.current);
	}, [selectedInterval, onRefresh]);

	const handleSelection = async (value) => {
		if (intervalRef.current) clearInterval(intervalRef.current);

		if (value === 'Ahora') {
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
				description: `${t('Every')} ${value} ${t('minutes')}`,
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
		}, value * 60000);
	};

	return (
		<Stack spacing={1} align="center">
			<Menu>
				<MenuButton
					as={Button}
					size="sm"
					colorScheme="teal"
					rightIcon={<ChevronDownIcon />}
				>
					{t('Refresh')} ({selectedInterval} min)
				</MenuButton>
				<MenuList>
					{intervalOptions.map((opt) => (
						<MenuItem
							key={opt}
							onClick={() => handleSelection(opt)}
							color={opt === selectedInterval ? 'red' : 'black'} // ✅ Marcar seleccionado en rojo
							fontWeight={opt === selectedInterval ? 'bold' : 'normal'}
						>
							{opt === 'Ahora' ? t('Now') : `${opt} min`}
						</MenuItem>
					))}
				</MenuList>
			</Menu>
		</Stack>
	);
};
