import {
	HStack,
	Input,
	Select,
	Textarea,
	FormControl,
	FormLabel,
	Stack,
	Flex
} from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';
import dayjs from 'dayjs';
import { getCountries } from '../../../../services/getCountries';
import { getProvincies } from '../../../../services/getProvincies';
import { getCities } from '../../../../services/getCities';

export const FormScheduleData = ({
	inputUser,
	setInputUser,
	clickOnSubmit,
	handleChangeUser,
}) => {
	const { t } = useTranslation();
	const caregiverName = localStorage.getItem('username') || 'Cuidador';

	const [countries, setCountries] = useState([]);
	const [provincies, setProvincies] = useState([]);
	const [cities, setCities] = useState([]);

	useEffect(() => {
		getCountries().then(setCountries);
	}, []);

	useEffect(() => {
		if (inputUser?.scheduleCountry) {
			getProvincies(inputUser.scheduleCountry).then(setProvincies);
		}
	}, [inputUser?.scheduleCountry]);

	useEffect(() => {
		if (inputUser?.scheduleProvince) {
			getCities(inputUser.scheduleProvince).then(setCities);
		}
	}, [inputUser?.scheduleProvince]);

	useEffect(() => {
		if (!inputUser.scheduleTimestamp) {
			setInputUser(prev => ({
				...prev,
				scheduleTimestamp: dayjs().format('YYYY-MM-DD HH:mm:ss'),
				scheduleCaregiver: caregiverName,
			}));
		}
	}, [inputUser, setInputUser, caregiverName]);

	const checkValue = (value, isOptional = true) => {
		if (isOptional) return clickOnSubmit && !value;
		return clickOnSubmit && (!value || value.trim() === '');
	};

	return (
		<Flex flexDirection="column" gap={5}>
			<HStack w="100%">
				<FormControl isDisabled>
					<FormLabel>{t('Timestamp')}</FormLabel>
					<Input value={inputUser.scheduleTimestamp || ''} isReadOnly />
				</FormControl>
				<FormControl isDisabled>
					<FormLabel>{t('Caregiver')}</FormLabel>
					<Input value={caregiverName} isReadOnly />
				</FormControl>
				<FormControl isRequired={clickOnSubmit} isInvalid={checkValue(inputUser.scheduleType, false)}>
					<FormLabel>{t('Entry / Exit')}</FormLabel>
					<Select name="scheduleType" onChange={handleChangeUser} value={inputUser.scheduleType || ''}>
						<option value="">{t('Select')}</option>
						<option value="entry">{t('Entry')}</option>
						<option value="exit">{t('Exit')}</option>
					</Select>
				</FormControl>
			</HStack>

			<HStack w="100%">
				<FormControl isRequired={clickOnSubmit} isInvalid={checkValue(inputUser.scheduleCountry)}>
					<FormLabel>{t('Country')}</FormLabel>
					<Select name="scheduleCountry" value={inputUser.scheduleCountry || ''} onChange={handleChangeUser}>
						<option value="">{t('Select')}</option>
						{countries.map(c => (
							<option key={c.id} value={c.id}>{c.country}</option>
						))}
					</Select>
				</FormControl>

				<FormControl isRequired={clickOnSubmit} isInvalid={checkValue(inputUser.scheduleProvince)}>
					<FormLabel>{t('Province')}</FormLabel>
					<Select
						name="scheduleProvince"
						value={inputUser.scheduleProvince || ''}
						onChange={handleChangeUser}
						isDisabled={!inputUser.scheduleCountry}
					>
						<option value="">{t('Select')}</option>
						{provincies.map(p => (
							<option key={p.id} value={p.id}>{p.province}</option>
						))}
					</Select>
				</FormControl>

				<FormControl isRequired={clickOnSubmit} isInvalid={checkValue(inputUser.scheduleCity)}>
					<FormLabel>{t('City')}</FormLabel>
					<Select
						name="scheduleCity"
						value={inputUser.scheduleCity || ''}
						onChange={handleChangeUser}
						isDisabled={!inputUser.scheduleProvince}
					>
						<option value="">{t('Select')}</option>
						{cities.map(c => (
							<option key={c.id} value={c.id}>{c.city}</option>
						))}
					</Select>
				</FormControl>

				<FormControl>
					<FormLabel>{t('Postal code')}</FormLabel>
					<Input name="schedulePostalCode" value={inputUser.schedulePostalCode || ''} onChange={handleChangeUser} />
				</FormControl>

				<FormControl>
					<FormLabel>{t('Street address')}</FormLabel>
					<Input name="scheduleAddressLine" value={inputUser.scheduleAddressLine || ''} onChange={handleChangeUser} />
				</FormControl>
			</HStack>

			<FormControl>
				<FormLabel>{t('Observations')}</FormLabel>
				<Textarea name="scheduleNotes" value={inputUser.scheduleNotes || ''} onChange={handleChangeUser} />
			</FormControl>
		</Flex>
	);
};
