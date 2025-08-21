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
  isReload, // se mantiene por compatibilidad, pero usamos forma funcional
}) => {
  const { t } = useTranslation();
  const toast = useToast();

  // Normaliza IMEI: extrae dígitos y toma los 15 primeros
  const normalizeImei = (raw) => {
    if (!raw) return '';
    const digits = String(raw).replace(/\D+/g, '');
    return digits.length >= 15 ? digits.slice(0, 15) : digits;
  };

  const hadlerChangeCreateWatch = (e) => {
    const { name, value } = e.target;
    setInputWatch({ ...inputWatch, [name]: value });
  };

  const [clickOnSubmit, setClickOnSubmit] = useState(false);

  // Solo devuelve boolean; el flujo de UI se maneja en onSubmit
  const registerWatch = async (payload) => {
    const created = await createWatch(payload);
    return Boolean(created);
  };

  const onSubmit = async () => {
    setClickOnSubmit(true);
    try {
      const { imei, phoneNumber, full_imei: fullImei } = inputWatch;

      if ((!imei && !fullImei) || !phoneNumber) {
        return errorToast(toast, t('Required fields'));
      }

      const fullImeiValue = (fullImei || imei || '').trim();
      const normalizedImei = normalizeImei(fullImeiValue);

      if (normalizedImei.length !== 15) {
        return errorToast(toast, t('Error create device'), t('IMEI must have 15 digits'));
      }

      const payload = {
        ...inputWatch,
        imei: normalizedImei,     // el backend debe recibir el IMEI limpio
        full_imei: fullImeiValue, // conservamos el original por trazabilidad
      };

      if (isUpdate) {
        await updateWatch(payload);
        okToast(toast, t('Device updated'));
      } else {
        const ok = await registerWatch(payload);
        if (!ok) {
          return errorToast(toast, t('Error create device'), t('Unexpected response'));
        }
        okToast(toast, t('Device created'));
      }

      onClose();
      setIsReload((prev) => !prev);
      setInputWatch(initialWatch);
      setIsUpdate(false);
    } catch (error) {
      // Unificamos el manejo de errores a string comprensible
      const msg = error?.response?.data?.message || error?.message || String(error);
      errorToast(toast, t('Error create device'), msg);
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
            <Flex w="100%" gap={4} py={8} justify={'center'}>
              <Button
                type="button"
                loadingText="Submitting"
                size="lg"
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
                type="button"
                loadingText="Submitting"
                size="lg"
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
