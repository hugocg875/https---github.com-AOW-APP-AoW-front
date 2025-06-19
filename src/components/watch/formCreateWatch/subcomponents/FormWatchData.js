import {
	FormControl,
	FormLabel,
	HStack,
	Input,
	Select,
	Stack,
} from '@chakra-ui/react';
import { useEffect, useState } from 'react';
import { getAllCenter } from '../../../../services/CenterServices';
import PhoneInput from 'react-phone-input-2';
import 'react-phone-input-2/lib/style.css';
import { useTranslation } from 'react-i18next';
export const FormWatchData = ({
	hadlerChangeCreateWatch,
	inputWatch,
	isUpdate,
	clickOnSubmit,
}) => {
	const [centers, setCenters] = useState([]);
	const { t } = useTranslation();
	useEffect(() => {
		const AllCenters = async () => {
			const centers = await getAllCenter();

			setCenters(centers);
		};

		AllCenters();
	}, []);


	const checkValue = (value, isOptional = true) => {
		if (!clickOnSubmit) return false;
		if (isOptional) return !value;
		if (typeof value !== 'string') return true;
		const trimmedValue = value.trim();
		return trimmedValue === '' || !/^\d{15}$/.test(trimmedValue);
	};

	return (
		<Stack spacing={8} maxW={'lg'}>
			<HStack>
				<FormControl w={'50%'} id='company' isRequired>
					<FormLabel>{t('Company')}:</FormLabel>
					<Input
						name='company'
						type='text'
						value={'3G' ?? ""}
						isDisabled
						onChange={hadlerChangeCreateWatch}
					/>
				</FormControl>

				<FormControl isRequired w={'50%'}>
					<FormLabel htmlFor='model' fontWeight={'normal'}>
						{t('Model')}:
					</FormLabel>
					<Input
						name='model'
						type='text'
						value={'3G' ?? ""}
						isDisabled
						onChange={hadlerChangeCreateWatch}
					/>
				</FormControl>
			</HStack>
			<Stack flexDirection={'row'}>
				<FormControl id='full_imei' isRequired isInvalid={checkValue(inputWatch.full_imei, false)}>
					<FormLabel>IMEI:</FormLabel>
					<Input
						name='full_imei'
						type='text'
						errorBorderColor='crimson'
						value={inputWatch?.full_imei ?? ""}
						onChange={hadlerChangeCreateWatch}
					/>
				</FormControl>
				<FormControl id="phoneNumber" isRequired isInvalid={checkValue(inputWatch.phoneNumber)}>
					<FormLabel>{t('Phone')}:</FormLabel>
					<PhoneInput
						country={'es'}
						value={inputWatch?.phoneNumber ?? ""}
						onChange={(value) => {
							const cleanNumber = value.replace(/^\+\d+\s*/, ''); // quita el prefijo si el usuario lo logra escribir
							hadlerChangeCreateWatch({
								target: { name: 'phoneNumber', value: cleanNumber }
							});
						}}
						inputStyle={{
							width: '100%',
							paddingLeft: '58px',
						}}
						buttonStyle={{
							borderRadius: '6px',
						}}
						containerStyle={{
							width: '100%',
						}}
						inputProps={{
							onKeyDown: (e) => {
								// Bloquear el movimiento del cursor a la parte del prefijo
								const input = e.target;
								const prefixLength = input.value.indexOf(' ') + 1;
								if (input.selectionStart < prefixLength) {
									input.setSelectionRange(prefixLength, prefixLength);
								}
							},
							onClick: (e) => {
								// Igual que arriba, al hacer clic no dejar que el cursor se ponga en el prefijo
								const input = e.target;
								const prefixLength = input.value.indexOf(' ') + 1;
								setTimeout(() => {
									if (input.selectionStart < prefixLength) {
										input.setSelectionRange(prefixLength, prefixLength);
									}
								}, 0);
							}
						}}
					/>

				</FormControl>
			</Stack>
			{!isUpdate && (
				<FormControl
					isRequired
					isInvalid={clickOnSubmit && !inputWatch.centerId}
				>
					<FormLabel htmlFor='centerId' fontWeight={'normal'}>
						{t('Assign center')}:
					</FormLabel>
					<Select
						placeholder={
							inputWatch?.centerName && isUpdate
								? inputWatch?.centerName
								: t('Select center')
						}
						id='centerId'
						name='centerId'
						errorBorderColor='crimson'
						onChange={hadlerChangeCreateWatch}
					>
						{centers.map(center => (
							<option
								key={center.centerId}
								value={center.centerId ?? ""}
							>
								{center.name}
							</option>
						))}
					</Select>
				</FormControl>
			)}
		</Stack>
	);
};
