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

  const modifyImei = (imei = '') => {
    const s = String(imei);
    return s.length > 5 ? s.slice(4, -1) : s;
  };

  const hadlerChangeCreateEmergencyButton = e => {
    const { name, value } = e.target;
    setInputEmergencyButton({ ...inputEmergencyButton, [name]: value });
  };

  const [clickOnSubmit, setClickOnSubmit] = useState(false);

  const registerEmergencyButton = async (payload) => {
    try {
      const created = await createEmergencyButton(payload);
      return !!created;
    } catch (error) {
      errorToast(toast, t('Error create device'), error);
      return false;
    }
  };

  const onSubmit = async () => {
    setClickOnSubmit(true);
    try {
      const { imei, phoneNumber, full_imei: fullImei } = inputEmergencyButton;

      if ((!imei && !fullImei) || !phoneNumber) {
        return errorToast(toast, t('Required fields'));
      }

      const fullImeiValue = fullImei || imei || '';
      const modifiedImei = modifyImei(fullImeiValue);

      const payload = {
        ...inputEmergencyButton,
        imei: modifiedImei || imei,
        full_imei: fullImeiValue,
      };
      
      let ok = false;
      if (isUpdate) {
        await updateEmergencyButton(payload);
        okToast(toast, t('Device updated'));
        ok = true;
      } else {
        ok = await registerEmergencyButton(payload);
        if (ok) okToast(toast, t('Device created'));
      }

      if (ok) {
        onClose();
        setIsReload(prev => !prev);
        setInputEmergencyButton(initialEmergencyButton);
        setIsUpdate(false);
      }
    } catch (error) {
      errorToast(toast, t('Error create device'), error?.message || error);
    }
  };

  return (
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
              _hover={{ bg: 'gray.600', color: 'white' }}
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
              _hover={{ bg: 'gray.600', color: 'white' }}
              onClick={onSubmit}
            >
              {isUpdate ? t('Update') : t('Save')}
            </Button>
          </Flex>
        </Box>
      </Stack>
    </Flex>
  );
};
