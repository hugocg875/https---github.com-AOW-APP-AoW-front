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
	const toast = useToast();
<<<<<<< HEAD
    const { t } = useTranslation();
=======
	const modifyImei = (imei) => {
		return imei; // No recorta nada, solo devuelve el IMEI tal cual
	};

>>>>>>> 1f777ab1ee93240c231856866921bb6281737f44
	const hadlerChangeCreateWatch = e => {
        const { name, value } = e.target;
        
        // Make sure value is treated as a string when needed
        const processedValue = typeof value === 'object' && value !== null 
            ? JSON.stringify(value) 
            : value;
            
        setInputWatch({ ...inputWatch, [name]: processedValue });
    };

	const [clickOnSubmit, setClickOnSubmit] = useState(false);

	const registerWatch = async () => {
		try {
			const create = await createWatch(inputWatch);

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
<<<<<<< HEAD
	const onSubmit = async (isConfirm = true) => {
		setClickOnSubmit(true);
		try {
			const { imei, phoneNumber } = inputWatch;
			if (imei.trim() === '' || !phoneNumber) {
				return errorToast(toast, t('Required fields'));
			}

			if (isUpdate) {
				await update();
			} else {
				await registerWatch();
			}
		} catch (error) {
			errorToast(toast, t('Error create device'), error.message);
		}
	};
=======


	const onSubmit = async (isConfirm = true) => {
		setClickOnSubmit(true);
		try {
			const { imei, phoneNumber } = inputWatch;
			if (imei.trim() === '' || !phoneNumber) {
				return errorToast(toast, 'Rellena los campos requeridos');
			}
			const modifiedImei = modifyImei(imei); // Ahora no recorta, manda el IMEI completo
			setInputWatch((prevState) => ({
				...prevState,
				imei: modifiedImei,
			}));

    if (isUpdate) {
      await update();
    } else {
      await registerWatch();
    }
  } catch (error) {
    errorToast(toast, 'Error al crear el dispositivo', error.message);
  }
};

>>>>>>> 1f777ab1ee93240c231856866921bb6281737f44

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
