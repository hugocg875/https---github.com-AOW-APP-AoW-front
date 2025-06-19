import { ViewIcon, ViewOffIcon } from '@chakra-ui/icons';
import {
	Button,
	FormControl,
	FormLabel,
	HStack,
	Input,
	InputGroup,
	InputRightElement,
	Select,
	Stack,
} from '@chakra-ui/react';
import { useEffect, useState } from 'react';
import { getAllCenter } from '../../../../services/CenterServices';
import { getAllModels } from '../../../../services/CameraServices';
import { useTranslation } from 'react-i18next';

export const FormDataCamera = ({
	inputCamera,
	hadlerChangeCreateCamera,
	isUpdate,
	clickOnSubmit,
}) => {
	const [showPassword, setShowPassword] = useState(false);
	const [models, setModels] = useState([]);
	const [centers, setCenters] = useState([]);
	const { t } = useTranslation();

	useEffect(() => {
		const AllModels = async () => {
			const [centers, models] = await Promise.all([
				getAllCenter(),
				getAllModels(),
			]);

			setCenters(centers);
			setModels(models);
		};

		AllModels();
	}, []);

	const checkValue = (value, isOptional = true) => {
		if (isOptional) return clickOnSubmit && !value;
		return clickOnSubmit && (!value || value.trim() === '');
	};

	return (
		<Stack spacing={8} maxW={'lg'}>
			<HStack>
				<FormControl
					w={'50%'}
					id='serial'
					isRequired
					isInvalid={checkValue(inputCamera.serial, false)}
				>
					<FormLabel>{t('Serial number')}:</FormLabel>
					<Input
						name='serial'
						type='text'
						errorBorderColor='crimson'
						value={inputCamera?.serial ?? ""}
						onChange={hadlerChangeCreateCamera}
					/>
				</FormControl>

				<FormControl
					isRequired
					w={'50%'}
					isInvalid={clickOnSubmit && !inputCamera.model}
				>
					<FormLabel htmlFor='model' fontWeight={'normal'}>
						{t('Model')}
					</FormLabel>
					<Select
						placeholder={
							inputCamera?.model && isUpdate
								? inputCamera?.model
								: t('Select model')
						}
						id='model'
						name='model'
						errorBorderColor='crimson'
						onChange={hadlerChangeCreateCamera}
					>
						{models.map((model, index) => (
							<option key={index} value={model ?? ""}>
								{model}
							</option>
						))}
					</Select>
				</FormControl>
			</HStack>
			<Stack flexDirection={'row'}>
				<FormControl
					id='ip'
					isRequired
					isInvalid={checkValue(inputCamera.ip, false)}
				>
					<FormLabel>IP:</FormLabel>
					<Input
						name='ip'
						type='text'
						errorBorderColor='crimson'
						value={inputCamera?.ip ?? ""}
						onChange={hadlerChangeCreateCamera}
					/>
				</FormControl>
				<FormControl
					id='user'
					isRequired
					isInvalid={checkValue(inputCamera.user, false)}
				>
					<FormLabel>{t('User')}:</FormLabel>
					<Input
						name='user'
						type='text'
						errorBorderColor='crimson'
						value={inputCamera?.user ?? ""}
						onChange={hadlerChangeCreateCamera}
					/>
				</FormControl>
				<FormControl
					id='password'
					isRequired
					isInvalid={checkValue(inputCamera.password, false)}
				>
					<FormLabel>{t('Password')}:</FormLabel>
					<InputGroup>
						<Input
							name='password'
							type={showPassword ? 'text' : 'password'}
							errorBorderColor='crimson'
							value={inputCamera?.password ?? ""}
							onChange={hadlerChangeCreateCamera}
						/>
						<InputRightElement h={'full'}>
							<Button
								variant={'ghost'}
								onClick={() => {
									setShowPassword(
										showPassword => !showPassword,
									);
								}}
							>
								{showPassword ? <ViewIcon /> : <ViewOffIcon />}
							</Button>
						</InputRightElement>
					</InputGroup>
				</FormControl>
			</Stack>
			{!isUpdate && (
				<FormControl
					isRequired
					isInvalid={clickOnSubmit && !inputCamera.centerId}
				>
					<FormLabel htmlFor='centerId' fontWeight={'normal'}>
						{t('Assign center')}:
					</FormLabel>
					<Select
						placeholder={
							inputCamera?.centerName && isUpdate
								? inputCamera?.centerName
								: t('Select center')
						}
						id='centerId'
						name='centerId'
						errorBorderColor='crimson'
						onChange={hadlerChangeCreateCamera}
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
