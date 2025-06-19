import {
	HStack,
	Input,
	Select,
	Textarea,
	FormControl,
	FormLabel,
	Flex,
	Button,
	Box,
	Text,
	useColorModeValue,
	Stack,
} from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';
import { useEffect, useState, useRef } from 'react';
import dayjs from 'dayjs';
import { getCountries } from '../../../../services/getCountries';
import { getProvincies } from '../../../../services/getProvincies';
import { getCities } from '../../../../services/getCities';

export const FormScheduleData = ({ inputUser, setInputUser, clickOnSubmit }) => {
	const { t } = useTranslation();
	const caregiverName = localStorage.getItem('username') || 'Cuidador';

	const [resolvedAddress, setResolvedAddress] = useState({
		countryName: '',
		provinceName: '',
		cityName: '',
	});

	const scrollRef = useRef();

	useEffect(() => {
		if (scrollRef.current) {
			scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
		}
	}, [inputUser.scheduleList?.length]);

	useEffect(() => {
		const loadResolvedAddress = async () => {
			if (!inputUser?.country || !inputUser?.province || !inputUser?.city) return;

			const [allCountries, allProvinces, allCities] = await Promise.all([
				getCountries(),
				getProvincies(inputUser.country),
				getCities(inputUser.province),
			]);

			const country = allCountries.find(c => String(c.id) === String(inputUser.country));
			const province = allProvinces.find(p => String(p.id) === String(inputUser.province));
			const city = allCities.find(c => String(c.id) === String(inputUser.city));

			setResolvedAddress({
				countryName: country?.name || '',
				provinceName: province?.name || '',
				cityName: city?.name || '',
			});
		};

		loadResolvedAddress();
	}, [inputUser?.country, inputUser?.province, inputUser?.city]);

	const handleScheduleChange = (index, field, value) => {
		const updatedList = [...(inputUser.scheduleList || [])];
		updatedList[index] = { ...updatedList[index], [field]: value };
		setInputUser(prev => ({ ...prev, scheduleList: updatedList }));
	};

	const addSchedule = () => {
		const newSchedule = {
			scheduleTimestamp: dayjs().format('YYYY-MM-DD HH:mm:ss'),
			scheduleCaregiver: caregiverName,
			scheduleType: '',
			scheduleCountry: resolvedAddress.countryName,
			scheduleProvince: resolvedAddress.provinceName,
			scheduleCity: resolvedAddress.cityName,
			schedulePostalCode: inputUser?.postalCode || '',
			scheduleAddressLine: inputUser?.address || '',
			scheduleNotes: '',
		};
		setInputUser(prev => ({
			...prev,
			scheduleList: [...(prev.scheduleList || []), newSchedule],
		}));
	};

	const removeSchedule = index => {
		setInputUser(prev => ({
			...prev,
			scheduleList: prev.scheduleList.filter((_, i) => i !== index),
		}));
	};

	const checkValue = (value, isOptional = true) => {
		if (isOptional) return clickOnSubmit && !value;
		return clickOnSubmit && (!value || value.trim() === '');
	};

	const bgCard = useColorModeValue('white', 'gray.800');
	const bgScroll = useColorModeValue('gray.50', 'gray.700');

	const formatFullAddress = schedule => {
		const parts = [
			schedule.scheduleAddressLine,
			schedule.schedulePostalCode ? `CP ${schedule.schedulePostalCode}` : '',
			schedule.scheduleCity,
			schedule.scheduleProvince,
			schedule.scheduleCountry,
		];
		return parts.filter(Boolean).join(', ');
	};

	return (
		<Flex direction="column" gap={6}>
			<Flex justify="space-between" align="center">
				<Text fontSize="xl" fontWeight="bold">
					{t('Schedule List')}
				</Text>
				<Button colorScheme="blue" onClick={addSchedule}>
					{t('Add schedule')}
				</Button>
			</Flex>

			<Box
				ref={scrollRef}
				bg={bgScroll}
				borderRadius="lg"
				p={4}
				maxH="500px"
				overflowY="auto"
				boxShadow="sm"
				sx={{
					scrollbarWidth: 'thin',
					'&::-webkit-scrollbar': { width: '6px' },
					'&::-webkit-scrollbar-thumb': {
						backgroundColor: 'rgba(0, 0, 0, 0.2)',
						borderRadius: '8px',
					},
				}}
			>
				<Stack spacing={6}>
					{(inputUser.scheduleList || []).map((schedule, index) => (
						<Box key={index} bg={bgCard} p={5} borderRadius="md" boxShadow="base">
							<HStack justify="space-between" mb={2}>
								<FormLabel fontWeight="bold" m={0}>
									{t('Schedule')} #{index + 1}
								</FormLabel>
								<Button size="sm" colorScheme="red" onClick={() => removeSchedule(index)}>
									{t('Delete')}
								</Button>
							</HStack>

							<Stack spacing={4}>
								<HStack spacing={4}>
									<FormControl isDisabled>
										<FormLabel>{t('Timestamp')}</FormLabel>
										<Input value={schedule.scheduleTimestamp ?? ""} isReadOnly />
									</FormControl>
									<FormControl isDisabled>
										<FormLabel>{t('Caregiver')}</FormLabel>
										<Input value={schedule.scheduleCaregiver ?? ""} isReadOnly />
									</FormControl>
									<FormControl isRequired={clickOnSubmit} isInvalid={checkValue(schedule.scheduleType, false)}>
										<FormLabel>{t('Entry / Exit')}</FormLabel>
										<Select
											value={schedule.scheduleType ?? ""}
											onChange={e => handleScheduleChange(index, 'scheduleType', e.target.value)}
										>
											<option value="">{t('Select')}</option>
											<option value="entry">{t('Entry')}</option>
											<option value="exit">{t('Exit')}</option>
										</Select>
									</FormControl>
								</HStack>

								<FormControl isDisabled>
									<FormLabel>{t('Full address')}</FormLabel>
									<Input value={formatFullAddress(schedule) ?? ""} readOnly />
								</FormControl>

								<FormControl>
									<FormLabel>{t('Observations')}</FormLabel>
									<Textarea
										value={schedule.scheduleNotes ?? ""}
										onChange={e => handleScheduleChange(index, 'scheduleNotes', e.target.value)}
									/>
								</FormControl>
							</Stack>
						</Box>
					))}
				</Stack>
			</Box>
		</Flex>
	);
};
