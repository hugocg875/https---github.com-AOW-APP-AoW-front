import {
	Stack,
	Input,
	Select,
	Textarea,
	FormControl,
	FormLabel,
	Button,
	useToast
} from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import dayjs from 'dayjs';

export const FormScheduleData = ({ inputUser, setInputUser, clickOnSubmit }) => {
	const { t } = useTranslation();
	const toast = useToast();
	const caregiverName = localStorage.getItem('username') || 'Cuidador';

	const [form, setForm] = useState({
		timestamp: dayjs().format('YYYY-MM-DD HH:mm:ss'),
		type: inputUser.schedule?.type || '',
		address: inputUser.schedule?.address || '',
		notes: inputUser.schedule?.notes || ''
	});

	const handleChange = (e) => {
		const { name, value } = e.target;
		setForm(prev => ({ ...prev, [name]: value }));

		setInputUser(prev => ({
			...prev,
			schedule: {
				...prev.schedule,
				[name]: value
			}
		}));
	};

	const handleSubmit = () => {
		toast({
			title: t('Saved successfully'),
			description: `${caregiverName} - ${form.type}`,
			status: 'success',
			duration: 3000,
			isClosable: true
		});
	};

	return (
		<Stack spacing={4}>
			<FormControl isDisabled>
				<FormLabel>{t('Timestamp')}</FormLabel>
				<Input value={form.timestamp} isReadOnly />
			</FormControl>

			<FormControl isDisabled>
				<FormLabel>{t('Caregiver')}</FormLabel>
				<Input value={caregiverName} isReadOnly />
			</FormControl>

			<FormControl isRequired={clickOnSubmit}>
				<FormLabel>{t('Entry / Exit')}</FormLabel>
				<Select name="type" onChange={handleChange} value={form.type}>
					<option value="">{t('Select')}</option>
					<option value="entry">{t('Entry')}</option>
					<option value="exit">{t('Exit')}</option>
				</Select>
			</FormControl>

			<FormControl isRequired={clickOnSubmit}>
				<FormLabel>{t('Patient address')}</FormLabel>
				<Select name="address" onChange={handleChange} value={form.address}>
					<option value="">{t('Select address')}</option>
					<option value={inputUser?.address1}>{inputUser?.address1}</option>
					{inputUser?.address2 && <option value={inputUser?.address2}>{inputUser?.address2}</option>}
				</Select>
			</FormControl>

			<FormControl>
				<FormLabel>{t('Observations')}</FormLabel>
				<Textarea name="notes" value={form.notes} onChange={handleChange} />
			</FormControl>

			<Button colorScheme="teal" onClick={handleSubmit}>
				{t('Save')}
			</Button>
		</Stack>
	);
};
