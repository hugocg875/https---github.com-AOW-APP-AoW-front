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

	const intervalOptions = ['Now', 10, 20, 30, 40, 50, 60];
	const defaultValue = parseInt(localStorage.getItem('refreshInterval')) || 30;

	const [selectedInterval, setSelectedInterval] = useState(defaultValue);
	const intervalRef = useRef(null);
	const previousIntervalRef = useRef(defaultValue);

	useEffect(() => {
		if (selectedInterval === 'Now') return;

		intervalRef.current = setInterval(() => {
			onRefresh();
		}, selectedInterval * 60000);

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
				description: `${t('Every')} ${value} ${t('min')}`,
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
					rightIcon={<ChevronDownIcon />}
					fontWeight="normal"
					h="32px"
					px="3"
					_hover={{ transform: 'translateY(-2px)', boxShadow: 'lg' }}
					_active={{ transform: 'translateY(0)', boxShadow: 'none' }}
					{...buttonProps}
				>
					{children || `${t('Refresh')} (${selectedInterval} ${t('min')})`}
				</MenuButton>
				<MenuList>
					{intervalOptions.map((opt) => (
						<MenuItem
							key={opt}
							onClick={() => handleSelection(opt)}
							color={opt === selectedInterval ? 'red' : 'black'}
							fontWeight={opt === selectedInterval ? 'bold' : 'normal'}
						>
							{opt === 'Now' ? t('Now') : `${opt} ${t('min')}`}
						</MenuItem>
					))}
				</MenuList>
			</Menu>
		</Stack>
	);
};
