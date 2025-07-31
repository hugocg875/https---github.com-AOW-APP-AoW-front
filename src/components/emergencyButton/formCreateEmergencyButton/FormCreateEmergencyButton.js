import { Box, Button, Flex, Stack, useToast } from '@chakra-ui/react';
import { FormEmergencyButtonData } from './subcomponents/FormEmergencyButtonData';
import { errorToast, okToast } from '../../../utils/toast';
import { createEmergencyButton, updateEmergencyButton } from '../../../services/EmergencyButtonsServices';
import { initialEmergencyButton } from '../../../data/initData';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
export const FormCreateEmergencyButton = ({
	onClose,
	inputEmergencyButton,
	setInputEmergencyButton,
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

    const hadlerChangeCreateEmergencyButton = e => {
        const { name, value } = e.target;
        setInputEmergencyButton({ ...inputEmergencyButton, [name]: value });
        if (process.env.NODE_ENV === 'development') {
            console.log('name', name, 'value', value, 'inputEmergencyButton', inputEmergencyButton);
        }
    };

    const [clickOnSubmit, setClickOnSubmit] = useState(false);

    const registerEmergencyButton = async (payload) => {
        try {
            const create = await createEmergencyButton(payload);    
            if (create) {
                onClose();
                okToast(toast, t('Device created'));
                setIsReload(!isReload);
                setInputEmergencyButton(initialEmergencyButton);
            }
        } catch (error) {
            errorToast(toast, t('Error create device'), error);
        }
    };

    const update = async () => {
        try {
            const update = await updateEmergencyButton(inputEmergencyButton);
    
            setIsUpdate(false);
            if (update) {
                onClose();
                setIsReload(!isReload);
                okToast(toast, t('Device updated'));
                setInputEmergencyButton(initialEmergencyButton);
            }
        } catch (error) {
            errorToast(toast, t('Error updating device'), error);
        }
    };

    const onSubmit = async (isConfirm = true) => {
    setClickOnSubmit(true);
    try {
        // Renombrar la variable durante la desestructuración
        const { imei, phoneNumber, full_imei: fullImei } = inputEmergencyButton;

        if ((!imei && !fullImei) || !phoneNumber) {
            return errorToast(toast, t('Required fields'));
        }

        // Usar la variable renombrada
        const fullImeiValue = inputEmergencyButton.full_imei || inputEmergencyButton.imei;
		const modifiedImei = modifyImei(fullImeiValue);

		const payload = {
            ...inputEmergencyButton,
            imei: modifiedImei || inputEmergencyButton.imei,
            // Mantener el nombre original en el payload para la API
            full_imei: fullImeiValue,
        };
        
        if (process.env.NODE_ENV === 'development') {
            console.log('Payload enviado:', payload);
        }
        
        if (isUpdate) {
            await updateEmergencyButton(payload);
            okToast(toast, t('Device updated'));
        } else {
            await registerEmergencyButton(payload);
        }

        onClose();
        setIsReload(!isReload);
        setInputEmergencyButton(initialEmergencyButton);
        setIsUpdate(false);
    } catch (error) {
        errorToast(toast, t('Error create device'), error.message);
    }
};

        return (
            <>
                <Flex align={'center'} justify={'center'}>
                    <Stack spacing={8} maxW={'lg'}>
                        <Box rounded={'lg'} bg={'white'}>
                            <FormEmergencyButtonData
                                hadlerChangeCreateEmergencyButton={hadlerChangeCreateEmergencyButton}
                                isUpdate={isUpdate}
                                inputEmergencyButton={inputEmergencyButton}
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
    