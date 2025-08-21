import {
  Button,
  HStack,
  Select,
  Spacer,
  Stack,
  Text,
  VStack,
  useToast,
  useDisclosure,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ModalCloseButton,
  Wrap,
  WrapItem,
  Box
} from '@chakra-ui/react';
import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { assingSmartWatch, deleteWatch } from '../../../services/WatchService';
import { errorToast, okToast } from '../../../utils/toast';
import { getAllCenter } from '../../../services/CenterServices';
import { getAllPacientsToCenter } from '../../../services/PatientServices';
import { AlertDeleteDevice } from './AlertDeleteDevice';
import { useTranslation } from 'react-i18next';
import axios from 'axios';

const toastStylesSuccess = {
  backgroundColor: "#38A169",
  color: "white",
  paddingInline: "16px",
  paddingBlock: "12px",
  borderRadius: "8px",
  boxShadow: "0 0 10px rgba(0, 0, 0, 0.1)"
};

const toastStylesError = {
  backgroundColor: "#E53E3E",
  color: "white",
  paddingInline: "16px",
  paddingBlock: "12px",
  borderRadius: "8px",
  boxShadow: "0 0 10px rgba(0, 0, 0, 0.1)"
};

export const CardDevice = ({
  smartwatch,
  isReload,
  setIsReload,
  setIsUpdate,
  onOpen,
  setInputWatch,
}) => {
  const toast = useToast();

  // Normaliza IMEI: extrae dígitos y toma los 15 primeros
  const normalizeImei = (raw) => {
    if (!raw) return '';
    const digits = String(raw).replace(/\D+/g, '');
    return digits.length >= 15 ? digits.slice(0, 15) : digits;
  };

  const handleFindWatch = async (imei) => {
    try {
      await axios.post(`/watch/socket/find/${imei}`);
      toast({
        position: 'top',
        duration: 2000,
        isClosable: true,
        render: () => (
          <Box {...toastStylesSuccess}>
            <Text fontWeight="bold">Reloj localizado</Text>
            <Text fontSize="sm">Se ha enviado la señal al reloj para emitir un sonido.</Text>
          </Box>
        ),
      });
    } catch (error) {
      toast({
        position: 'top',
        duration: 2000,
        isClosable: true,
        render: () => (
          <Box {...toastStylesError}>
            <Text fontWeight="bold">Error al encontrar el reloj</Text>
            <Text fontSize="sm">
              {error.response?.data?.message || 'No se pudo enviar la señal'}
            </Text>
          </Box>
        ),
      });
    }
  };

  const {
    isOpen: isOpenAlert,
    onOpen: onOpenAlert,
    onClose: onCloseAlert,
  } = useDisclosure();
  const { user } = useSelector(state => state.auth);
  const [isAssing, setIsAssing] = useState(false);
  const [centers, setCenters] = useState([]);
  const [patients, setPatients] = useState([]);
  const [inputSelectAssingWatch, setInputSelectAssingWatch] = useState({
    watchId: smartwatch?.watchId,
    centerId: smartwatch?.Center?.centerId,
    patientId: smartwatch?.Patient?.patientId,
  });
  const [needReload, setNeedReload] = useState(true);
  const { t } = useTranslation();

  const handlerChangeAssing = e => {
    const { name, value } = e.target;
    const realValue = value === '' ? undefined : value;

    let data;

    if (name === 'centerId') {
      activateAssing();
      setNeedReload(true);
      data = {
        ...inputSelectAssingWatch,
        patientId: undefined,
        centerId: realValue,
      };
    } else {
      data = {
        ...inputSelectAssingWatch,
        [name]: realValue,
      };
    }

    setInputSelectAssingWatch(data);
  };

  const activateAssing = () => {
    setIsAssing(true);
    getAllCenter().then(centers => setCenters(centers));

    // Si ya hay centerId, precarga pacientes
    if (inputSelectAssingWatch?.centerId) allPatients();
  };

  const allPatients = async () => {
    if (inputSelectAssingWatch?.centerId === '') return;

    const list = await getAllPacientsToCenter(inputSelectAssingWatch?.centerId);

    // Añadir el paciente ya asignado si no viene en el listado
    if (smartwatch.Patient) {
      const exists = list.some(p => p.patientId === smartwatch.Patient.patientId);
      if (!exists) {
        list.push({
          patientId: smartwatch.Patient.patientId,
          name: smartwatch.Patient.name,
          lastname: smartwatch.Patient.lastname,
          dni: smartwatch.Patient.dni,
        });
      }
    }

    setPatients(list);
  };

  useEffect(() => {
    if (centers && isAssing && needReload) {
      setNeedReload(false);
      allPatients();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [centers, isAssing, needReload]);

  const updateWatch = () => {
    setIsUpdate(true);
    setInputWatch({
      watchId: smartwatch?.watchId,
      company: smartwatch?.company,
      model: smartwatch?.model,
      imei: smartwatch?.imei,
      phoneNumber: smartwatch?.phoneNumber,
      phoneAlert1: smartwatch?.phoneAlert1,
      phoneAlert2: smartwatch?.phoneAlert2,
      phoneAlertCentral: smartwatch?.phoneAlertCentral,
      patientId: smartwatch?.patientId,
      patientName: smartwatch?.patientName,
      patientLastname: smartwatch?.patientLastname,
      patientDni: smartwatch?.patientDni,
      centerId: smartwatch?.centerId,
      centerName: smartwatch?.centerName,
      full_imei: smartwatch?.full_imei,
    });
    onOpen();
  };

  const onDelete = async () => {
    try {
      const deleted = await deleteWatch(smartwatch?.watchId);

      if (deleted) {
        okToast(toast, t('Delete device'));
        setIsReload(prev => !prev);
      }
    } catch (error) {
      errorToast(toast, t('Error delete device'));
    }
  };

  const onSubmit = async () => {
    try {
      let dataToSend = inputSelectAssingWatch;

      if (patients.length === 0) {
        dataToSend = {
          ...dataToSend,
          patientId: undefined,
        };
        setInputSelectAssingWatch(dataToSend);
      }
      const rest = await assingSmartWatch(dataToSend);

      if (rest) {
        okToast(toast, t('Assigned device'));
        setIsAssing(false);
        setIsReload(prev => !prev);
      }
    } catch (error) {
      errorToast(toast, t('Error Assigned device'), error.message);
    }
  };

  const {
    isOpen: isOpenReconfigModal,
    onOpen: onOpenReconfigModal,
    onClose: onCloseReconfigModal,
  } = useDisclosure();

  const [selectedEnv, setSelectedEnv] = useState('old');
  const [selectedIp, setSelectedIp] = useState('dev');

  // Puedes cambiar estos valores por las IPs reales si lo necesitas
  const ipValues = {
    dev: '15.236.57.158', // IP desarrollo
    prod: '52.47.56.20',  // IP producción
    'api.angelsonwatch.com': 'api.angelsonwatch.com', // dominio api
  };

  const getApiUrl = () => {
    if (selectedEnv === 'old') return 'https://api.angelsonwatch.com/watch/socket/reconfig/';
    if (selectedEnv === 'dev') return 'https://api-dev-developers.angelsonwatch.com/watch/socket/reconfig/';
    if (selectedEnv === 'prod') return 'https://api-developers.angelsonwatch.com/watch/socket/reconfig/';
    return '';
  };

  const handleReconfigure = async () => {
    try {
      const apiUrl = getApiUrl();
      const response = await fetch(
        `${apiUrl}${smartwatch?.imei}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            imei: smartwatch?.imei,
            ip: ipValues[selectedIp],
            port: '9001',
          }),
        }
      );

      if (response.ok) {
        okToast(toast, t('Reconfiguration successful'));
        onCloseReconfigModal();
      } else {
        errorToast(toast, t('Reconfiguration failed'));
      }
    } catch (error) {
      errorToast(toast, t('Reconfiguration failed'), error.message);
    }
  };

  return (
    <VStack w={'100%'} gap={5} p={5} bg={'white'} borderRadius={5}>
      <Stack direction={{ base: 'column', xl: 'row' }} w='100%'>
        <HStack bgColor={'gray.100'} p={2} px={4} rounded={'lg'}>
          {!isAssing ? (
            <>
              <Text fontWeight={'bold'}>{t('Assigned to')}</Text>
              <Text>
                {smartwatch?.Center?.name
                  ? smartwatch?.Center.name
                  : t('Not assigned')}
              </Text>
            </>
          ) : (
            <>
              <Text fontWeight={'bold'}>{t('Assign')}</Text>
              <Select
                placeholder={t('Not center')}
                value={inputSelectAssingWatch?.centerId ?? ""}
                name='centerId'
                onChange={handlerChangeAssing}
                isDisabled={!user?.isAdmin}
              >
                {centers?.map(center => (
                  <option
                    key={String(center?.centerId ?? 'center-null')}
                    value={center?.centerId ?? ""}
                  >
                    {center?.name}
                  </option>
                ))}
              </Select>
            </>
          )}
        </HStack>
        <HStack bgColor={'gray.100'} p={2} rounded={'lg'}>
          {!isAssing ? (
            <>
              <Text fontWeight={'bold'}>{t('Assigned patient')}</Text>
              <Text>
                {smartwatch?.Patient
                  ? `${smartwatch?.Patient?.name} ${smartwatch?.Patient?.lastname} (${smartwatch?.Patient?.dni})`
                  : t('Not assigned')}
              </Text>
            </>
          ) : (
            <>
              <Text fontWeight={'bold'}>{t('Assign')}:</Text>
              <Select
                isDisabled={inputSelectAssingWatch.centerId === ''}
                value={inputSelectAssingWatch?.patientId ?? ""}
                placeholder={t('Not patient')}
                name='patientId'
                onChange={handlerChangeAssing}
              >
                {patients?.map(patient => (
                  <option
                    key={String(patient?.patientId ?? 'patient-null')}
                    value={patient?.patientId ?? ""}
                  >
                    {`${patient?.name} ${patient?.lastname} (${patient?.dni})`}
                  </option>
                ))}
              </Select>
            </>
          )}
        </HStack>
        <Spacer />
      </Stack>
      <Stack
        w={'100%'}
        direction={{ base: 'column', xl: 'row' }}
        justify={'space-between'}
      >
        <VStack gap={0} alignItems={'left'}>
          <HStack>
            <Text fontWeight={'bold'}>{t('Phone')}:</Text>
            <Text>{smartwatch?.phoneNumber}</Text>
          </HStack>
          <Spacer />
          <HStack>
            <Text fontWeight={'bold'}>{t('Model')}:</Text>
            <Text>
              {smartwatch?.company} / {smartwatch?.model}
            </Text>
          </HStack>
          <Spacer />
          <HStack>
            <HStack flexWrap="nowrap" maxW="100%" alignItems="center">
              <Text fontWeight={'bold'} whiteSpace="nowrap">{t('IMEI')}:</Text>
              <Text whiteSpace="nowrap" overflow="hidden" textOverflow="ellipsis">
                {smartwatch?.full_imei || smartwatch?.imei || t('Not available')}
              </Text>
            </HStack>
          </HStack>
        </VStack>

        <Wrap gap={3} justify="flex-end" align="center" w="100%">
          {!isAssing && (
            <WrapItem>
              <Button
                type="button"
                w={'full'}
                bg={'grayAow'}
                color={'white'}
                rounded={'md'}
                _hover={{
                  transform: 'translateY(-2px)',
                  boxShadow: 'lg',
                }}
                onClick={activateAssing}
              >
                {t('Assign')}
              </Button>
            </WrapItem>
          )}
          {isAssing ? (
            <>
              <WrapItem>
                <Button
                  type="button"
                  w={'full'}
                  bg={'teal300'}
                  color={'white'}
                  rounded={'md'}
                  mr={2}
                  _hover={{
                    transform: 'translateY(-2px)',
                    boxShadow: 'lg',
                  }}
                  onClick={onSubmit}
                >
                  {t('Save')}
                </Button>
                <Button
                  type="button"
                  w={'full'}
                  bg={'red'}
                  color={'white'}
                  rounded={'md'}
                  _hover={{
                    transform: 'translateY(-2px)',
                    boxShadow: 'lg',
                  }}
                  onClick={() => {
                    setIsAssing(false);
                    setInputSelectAssingWatch({
                      watchId: smartwatch?.watchId,
                      centerId: smartwatch?.Center?.centerId,
                      patientId: smartwatch?.Patient?.patientId,
                    });
                  }}
                >
                  {t('Cancel')}
                </Button>
              </WrapItem>
            </>
          ) : (
            user?.isAdmin && (
              <>
                <WrapItem>
                  <Button
                    type="button"
                    w={'full'}
                    bg={'teal300'}
                    color={'white'}
                    rounded={'md'}
                    _hover={{
                      transform: 'translateY(-2px)',
                      boxShadow: 'lg',
                    }}
                    onClick={updateWatch}
                  >
                    {t('Edit')}
                  </Button>
                </WrapItem>
                <WrapItem>
                  <Button
                    type="button"
                    w={'full'}
                    bg={'red'}
                    color={'white'}
                    rounded={'md'}
                    _hover={{
                      transform: 'translateY(-2px)',
                      boxShadow: 'lg',
                    }}
                    onClick={onOpenAlert}
                  >
                    {t('Delete')}
                  </Button>
                </WrapItem>
                <WrapItem>
                  <Button
                    type="button"
                    w={'full'}
                    bg={'blue.500'}
                    color={'white'}
                    rounded={'md'}
                    _hover={{
                      transform: 'translateY(-2px)',
                      boxShadow: 'lg',
                    }}
                    onClick={onOpenReconfigModal}
                  >
                    {t('Reconfigure')}
                  </Button>
                </WrapItem>
              </>
            )
          )}

          <AlertDeleteDevice
            isOpen={isOpenAlert}
            onClose={onCloseAlert}
            onDelete={onDelete}
          />

          <WrapItem>
            <Button
              type="button"
              size="sm"
              bg="#2D3748"
              color="white"
              borderRadius="md"
              w={'full'}
              h={10}
              _hover={{
                transform: 'translateY(-2px)',
                boxShadow: 'lg',
              }}
              onClick={() => handleFindWatch(normalizeImei(smartwatch?.full_imei || smartwatch?.imei))}
            >
              {t('Find')}
            </Button>
          </WrapItem>
        </Wrap>
      </Stack>

      <Modal isOpen={isOpenReconfigModal} onClose={onCloseReconfigModal}>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>{t('Reconfigure device')}</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <Text fontWeight={'bold'} mb={2}>{t('Current page')}:</Text>
            <Select
              mb={4}
              value={selectedEnv ?? ""}
              onChange={e => setSelectedEnv(e.target.value)}
            >
              <option value="old">api.angelsonwatch.com</option>
              <option value="dev">{t('Development page')}</option>
              <option value="prod">{t('Production page')}</option>
            </Select>
            <Text fontWeight={'bold'} mb={2}>{t('New page')}:</Text>
            <Select
              mb={4}
              value={selectedIp ?? ""}
              onChange={e => setSelectedIp(e.target.value)}
            >
              <option value="dev">{t('Development')}</option>
              <option value="prod">{t('Production')}</option>
              <option value="api.angelsonwatch.com">api.angelsonwatch.com</option>
            </Select>
          </ModalBody>
          <ModalFooter>
            <Button
              type="button"
              colorScheme="blue"
              mr={3}
              onClick={handleReconfigure}
              isDisabled={!selectedEnv || !selectedIp}
            >
              {t('Accept')}
            </Button>
            <Button type="button" onClick={onCloseReconfigModal}>{t('Cancel')}</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </VStack>
  );
};
