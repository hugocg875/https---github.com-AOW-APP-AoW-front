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

export const FormWatchData = ({
	hadlerChangeCreateWatch,
	inputWatch,
	isUpdate,
	clickOnSubmit,
}) => {
	const [centers, setCenters] = useState([]);

	useEffect(() => {
		const AllCenters = async () => {
			const centers = await getAllCenter();

			setCenters(centers);
		};

		AllCenters();
	}, []);


	const checkValue = (value, isOptional = true) => {
		if (isOptional) return clickOnSubmit && !value;
		return clickOnSubmit && (!value || value.trim() === '' || !/^\d{15}$/.test(value));
	};

	return (
		<Stack spacing={8} maxW={'lg'}>
			<HStack>
				<FormControl w={'50%'} id='company' isRequired>
					<FormLabel>Compañía:</FormLabel>
					<Input
						name='company'
						type='text'
						value={'3G'}
						isDisabled
						onChange={hadlerChangeCreateWatch}
					/>
				</FormControl>

				<FormControl isRequired w={'50%'}>
					<FormLabel htmlFor='model' fontWeight={'normal'}>
						Modelo
					</FormLabel>
					<Input
						name='model'
						type='text'
						value={'3G'}
						isDisabled
						onChange={hadlerChangeCreateWatch}
					/>
				</FormControl>
			</HStack>
			<Stack flexDirection={'row'}>
				<FormControl id='imei' isRequired isInvalid={checkValue(inputWatch.imei, false)}>
					<FormLabel>IMEI:</FormLabel>
					<Input
						name='imei'
						type='text'
						errorBorderColor='crimson'
						value={inputWatch?.imei}
						onChange={hadlerChangeCreateWatch}
					/>
				</FormControl>

				<FormControl id="phoneNumber" isRequired isInvalid={checkValue(inputWatch.phoneNumber)}>
					<FormLabel>Teléfono:</FormLabel>
					<PhoneInput
						country={'es'}
						value={inputWatch?.phoneNumber || ''}
						onChange={(value) => {
							console.log('Valor recibido de PhoneInput:', value);
							const localPhoneNumber = value.replace(/\D/g, '');
							hadlerChangeCreateWatch({
								target: { name: 'phoneNumber', value: localPhoneNumber || '' }
							});
						}}
						inputStyle={{ width: '100%' }}
						buttonStyle={{ borderRadius: '6px' }}
					/>
				</FormControl>
			</Stack>
			{!isUpdate && (
				<FormControl
					isRequired
					isInvalid={clickOnSubmit && !inputWatch.centerId}
				>
					<FormLabel htmlFor='centerId' fontWeight={'normal'}>
						Asignar un centro:
					</FormLabel>
					<Select
						placeholder={
							inputWatch?.centerName && isUpdate
								? inputWatch?.centerName
								: 'Seleccione un centro'
						}
						id='centerId'
						name='centerId'
						errorBorderColor='crimson'
						onChange={hadlerChangeCreateWatch}
					>
						{centers.map(center => (
							<option
								key={center.centerId}
								value={center.centerId}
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
