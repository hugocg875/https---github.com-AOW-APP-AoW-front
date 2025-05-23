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
} from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';
import dayjs from 'dayjs';
import { getCountries } from '../../../../services/getCountries';
import { getProvincies } from '../../../../services/getProvincies';
import { getCities } from '../../../../services/getCities';

export const FormScheduleData = ({ inputUser, setInputUser, clickOnSubmit }) => {
	const { t } = useTranslation();
	const caregiverName = localStorage.getItem('username') || 'Cuidador';

	const [countries, setCountries] = useState([]);
	const [provinciesMap, setProvinciesMap] = useState({});
	const [citiesMap, setCitiesMap] = useState({});




	useEffect(() => {
		getCountries().then(setCountries);
	}, []);

	const handleScheduleChange = (index, field, value) => {
		const updatedList = [...(inputUser.scheduleList || [])];
		updatedList[index] = { ...updatedList[index], [field]: value };
		setInputUser(prev => ({ ...prev, scheduleList: updatedList }));
	};

	const handleCountryChange = async (index, countryId) => {
		console.log('Country selected:', countryId);

		const updatedList = [...(inputUser.scheduleList || [])];
		updatedList[index] = {
			...updatedList[index],
			scheduleCountry: String(countryId),
			scheduleProvince: '',
			scheduleCity: '',
		};
		setInputUser(prev => ({ ...prev, scheduleList: updatedList }));

		const provs = await getProvincies(countryId);
		setProvinciesMap(prev => ({ ...prev, [index]: provs }));
		setCitiesMap(prev => ({ ...prev, [index]: [] }));
	};


	const handleProvinceChange = async (index, provinceId) => {
		const updatedList = [...(inputUser.scheduleList || [])];
		updatedList[index] = {
			...updatedList[index],
			scheduleProvince: provinceId,
			scheduleCity: '',
		};
		setInputUser(prev => ({ ...prev, scheduleList: updatedList }));

		const cits = await getCities(provinceId);
		setCitiesMap(prev => ({ ...prev, [index]: cits }));
	};

	const handleCityChange = (index, cityId) => {
		const updatedList = [...(inputUser.scheduleList || [])];
		updatedList[index] = {
			...updatedList[index],
			scheduleCity: cityId,
		};
		setInputUser(prev => ({ ...prev, scheduleList: updatedList }));
	};

	const addSchedule = () => {
		const newSchedule = {
			scheduleTimestamp: dayjs().format('YYYY-MM-DD HH:mm:ss'),
			scheduleCaregiver: caregiverName,
			scheduleType: '',
			scheduleCountry: '',
			scheduleProvince: '',
			scheduleCity: '',
			schedulePostalCode: '',
			scheduleAddressLine: '',
			scheduleNotes: '',
		};
		setInputUser(prev => {
			const updated = {
				...prev,
				scheduleList: [...(prev.scheduleList || []), newSchedule],
			};
			console.log('✅ Horario añadido:', updated.scheduleList);
			return updated;
		});
	};


	const removeSchedule = index => {
		setInputUser(prev => ({
			...prev,
			scheduleList: prev.scheduleList.filter((_, i) => i !== index),
		}));

		setProvinciesMap(prev => {
			const { [index]: _, ...rest } = prev;
			return rest;
		});
		setCitiesMap(prev => {
			const { [index]: _, ...rest } = prev;
			return rest;
		});
	};

	const checkValue = (value, isOptional = true) => {
		if (isOptional) return clickOnSubmit && !value;
		return clickOnSubmit && (!value || value.trim() === '');
	};



	return (
		<Flex flexDirection="column" gap={6}>
			{(inputUser.scheduleList || []).map((schedule, index) => (
				<Box key={index} borderWidth={1} p={4} borderRadius="md">
					<HStack justify="space-between" mb={2}>
						<FormLabel>{t('Schedule')} #{index + 1}</FormLabel>
						<Button size="sm" colorScheme="red" onClick={() => removeSchedule(index)}>
							{t('Delete')}
						</Button>
					</HStack>

					<HStack w="100%">
						<FormControl isDisabled>
							<FormLabel>{t('Timestamp')}</FormLabel>
							<Input value={schedule.scheduleTimestamp} isReadOnly />
						</FormControl>
						<FormControl isDisabled>
							<FormLabel>{t('Caregiver')}</FormLabel>
							<Input value={schedule.scheduleCaregiver} isReadOnly />
						</FormControl>
						<FormControl isRequired={clickOnSubmit} isInvalid={checkValue(schedule.scheduleType, false)}>
							<FormLabel>{t('Entry / Exit')}</FormLabel>
							<Select
								value={schedule.scheduleType}
								onChange={e => handleScheduleChange(index, 'scheduleType', e.target.value)}
							>
								<option value="">{t('Select')}</option>
								<option value="entry">{t('Entry')}</option>
								<option value="exit">{t('Exit')}</option>
							</Select>
						</FormControl>
					</HStack>

					<HStack w="100%" mt={4}>
						<FormControl isRequired={clickOnSubmit} isInvalid={checkValue(schedule.scheduleCountry)}>
							<FormLabel>{t('Country')}</FormLabel>
							<Select
								name="scheduleCountry"
								value={String(schedule.scheduleCountry)} // 🔹 fuerza string
								onChange={e => handleCountryChange(index, e.target.value)}
							>
								<option value="">{t('Select')}</option>
								{countries.map(country => (
									<option key={country.id} value={String(country.id)}> {/* 🔹 fuerza string */}
										{country.name}
									</option>
								))}
							</Select>

						</FormControl>


						<FormControl isRequired={clickOnSubmit} isInvalid={checkValue(schedule.scheduleProvince)}>
							<FormLabel>{t('Province')}</FormLabel>
							<Select
								value={schedule.scheduleProvince}
								onChange={e => handleProvinceChange(index, e.target.value)}
								isDisabled={!schedule.scheduleCountry}
							>
								<option value="">{t('Select')}</option>
								{(provinciesMap[index] || []).map(p => (
									<option key={p.id} value={p.id}>{p.name}</option>
								))}
							</Select>
						</FormControl>

						<FormControl isRequired={clickOnSubmit} isInvalid={checkValue(schedule.scheduleCity)}>
							<FormLabel>{t('City')}</FormLabel>
							<Select
								value={schedule.scheduleCity}
								onChange={e => handleCityChange(index, e.target.value)}
								isDisabled={!schedule.scheduleProvince}
							>
								<option value="">{t('Select')}</option>
								{(citiesMap[index] || []).map(c => (
									<option key={c.id} value={c.id}>{c.name}</option>
								))}
							</Select>
						</FormControl>
					</HStack>

					<HStack w="100%" mt={4}>
						<FormControl>
							<FormLabel>{t('Postal code')}</FormLabel>
							<Input
								value={schedule.schedulePostalCode}
								onChange={e => handleScheduleChange(index, 'schedulePostalCode', e.target.value)}
							/>
						</FormControl>
						<FormControl>
							<FormLabel>{t('Street address')}</FormLabel>
							<Input
								value={schedule.scheduleAddressLine}
								onChange={e => handleScheduleChange(index, 'scheduleAddressLine', e.target.value)}
							/>
						</FormControl>
					</HStack>

					<FormControl mt={4}>
						<FormLabel>{t('Observations')}</FormLabel>
						<Textarea
							value={schedule.scheduleNotes}
							onChange={e => handleScheduleChange(index, 'scheduleNotes', e.target.value)}
						/>
					</FormControl>
				</Box>
			))}

			<Button mt={4} colorScheme="blue" onClick={addSchedule}>
				{t('Add schedule')}
			</Button>
		</Flex>
	);
};
