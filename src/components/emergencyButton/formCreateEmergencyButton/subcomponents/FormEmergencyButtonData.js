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

export const FormEmergencyButtonData = ({
    hadlerChangeCreateEmergencyButton,
    inputEmergencyButton,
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

    const safeValue = (value) => {
        return value === null || value === undefined ? '' : String(value);
    };

    const checkValue = (value, isOptional = true) => {
		if (isOptional) return clickOnSubmit && !value;
		return clickOnSubmit && (!value || value.trim() === '');
	};

        return (
            <Stack spacing={8} maxW={'lg'}>
                <HStack>
                    <FormControl w={'50%'} id='company' isRequired>
                        <FormLabel>{t('Company')}:</FormLabel>
                        <Input
                            name='company'
                            type='text'
                            value={'3G'}
                            isDisabled
                            onChange={hadlerChangeCreateEmergencyButton}
                        />
                    </FormControl>
    
                    <FormControl isRequired w={'50%'}>
                        <FormLabel htmlFor='model' fontWeight={'normal'}>
                            {t('Model')}
                        </FormLabel>
                        <Input
                            name='model'
                            type='text'
                            value={'3G'}
                            isDisabled
                            onChange={hadlerChangeCreateEmergencyButton}
                        />
                    </FormControl>
                </HStack>
                <Stack flexDirection={'row'}>
                    <FormControl
                        id='imei'
                        isRequired
                        isInvalid={checkValue(inputEmergencyButton.imei, false)}
                    >
                        <FormLabel>IMEI:</FormLabel>
                        <Input
                            name='imei'
                            type='text'
                            errorBorderColor='crimson'
                            value={safeValue(inputEmergencyButton.imei)}
                            onChange={hadlerChangeCreateEmergencyButton}
                        />
                    </FormControl>
                    <FormControl id="phoneNumber" isRequired isInvalid={checkValue(inputEmergencyButton.phoneNumber)}>
                        <FormLabel>{t('Phone')}:</FormLabel>
                        <PhoneInput
                            country={'es'}
                            value={safeValue(inputEmergencyButton?.phoneNumber)}
                            onChange={(value) => {
                                console.log('Valor recibido de PhoneInput:', value);
                                // Asegurarse que value sea un string antes de usar replace
                                const valueStr = String(value || '');
                                const localPhoneNumber = valueStr.replace(/\D/g, '');
                                hadlerChangeCreateEmergencyButton({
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
                        isInvalid={clickOnSubmit && !inputEmergencyButton.centerId}
                    >
                        <FormLabel htmlFor='centerId' fontWeight={'normal'}>
                            {t('Assign center')}:
                        </FormLabel>
                        <Select
                            placeholder={
                                inputEmergencyButton?.centerName && isUpdate
                                    ? inputEmergencyButton?.centerName
                                    : t('Select center')
                            }
                            id='centerId'
                            name='centerId'
                            errorBorderColor='crimson'
                            onChange={hadlerChangeCreateEmergencyButton}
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