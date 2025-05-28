import { Box, Button, Flex, Stack, useToast } from '@chakra-ui/react';
import { FormWatchData } from './subcomponents/FormWatchData';
import { errorToast, okToast } from '../../../utils/toast';
import { createWatch, updateWatch } from '../../../services/WatchService';
import { initialWatch } from '../../../data/initData';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
export const FormCreateWatch = ({
	onClose,
	inputWatch,
	setInputWatch,
	isUpdate,
	setIsUpdate,
	setIsReload,
	isReload,
}) => {
	const { t } = useTranslation();
	const toast = useToast();
	const modifyImei = (imei) => {	
		return imei.slice(4,-1);
	};

	const hadlerChangeCreateWatch = e => {
        const { name, value } = e.target;
        
        // Make sure value is treated as a string when needed
        const processedValue = typeof value === 'object' && value !== null 
            ? JSON.stringify(value) 
            : value;
            
        setInputWatch({ ...inputWatch, [name]: processedValue });
		console.log("name", name, "value", value, "inputWatch", inputWatch);
    };
	
	const [clickOnSubmit, setClickOnSubmit] = useState(false);

const registerWatch = async (payload) => {
	try {
		const create = await createWatch(payload);

		if (create) {
			onClose();
			okToast(toast, t('Device created'));
			setIsReload(!isReload);
			setInputWatch(initialWatch);
		}
	} catch (error) {
		errorToast(toast, t('Error create device'), error);
	}
};


	const update = async () => {
		try {
			const update = await updateWatch(inputWatch);

			setIsUpdate(false);
			if (update) {
				onClose();
				setIsReload(!isReload);
				okToast(toast, t('Device updated'));
				setInputWatch(initialWatch);
			}
		} catch (error) {
			errorToast(toast, t('Error updating device'), error);
		}
	};


const onSubmit = async (isConfirm = true) => {
	setClickOnSubmit(true);
	try {
		const { imei, phoneNumber, fullImei } = inputWatch;

		if ((!imei && !fullImei) || !phoneNumber) {
			return errorToast(toast, 'Rellena los campos requeridos');
		}

		const fullImeiValue = fullImei || imei;
		const modifiedImei = modifyImei(fullImeiValue);

		const payload = {
			...inputWatch,
			imei: modifiedImei,
			full_imei: fullImeiValue, // este nombre lo exige el backend
		};



		if (isUpdate) {
			await updateWatch(payload);
			okToast(toast, t('Device updated'));
		} else {
			await registerWatch(payload);
		}


		onClose();
		setIsReload(!isReload);
		setInputWatch(initialWatch);
		setIsUpdate(false);
	} catch (error) {
		errorToast(toast, 'Error al crear el dispositivo', error.message);
	}
};

	

	return (
		<>
			<Flex align={'center'} justify={'center'}>
				<Stack spacing={8} maxW={'lg'}>
					<Box rounded={'lg'} bg={'white'}>
						<FormWatchData
							hadlerChangeCreateWatch={hadlerChangeCreateWatch}
							isUpdate={isUpdate}
							inputWatch={inputWatch}
							clickOnSubmit={clickOnSubmit}
						/>
						<Flex w='100%' gap={4} py={8} justify={'center'}>
							<Button
								loadingText='Submitting'
								size='lg'
								w={'50%'}
								variant={'redAow'}
								transition={'0.5s'}
								_hover={{
									bg: 'gray.600',
									color: 'white',
								}}
								onClick={onClose}
							>
								{t('Cancel')}
							</Button>
							<Button
								loadingText='Submitting'
								size='lg'
								w={'50%'}
								variant={'teal300'}
								transition={'0.5s'}
								_hover={{
									bg: 'gray.600',
									color: 'white',
								}}
								onClick={onSubmit}
							>
								{isUpdate ? t('Update') : t('Save')}
							</Button>
						</Flex>
					</Box>
				</Stack>
			</Flex>
		</>
	);
};
