import {
  Stack,
  VStack,
  Text,
  Box,
  Image,
  Flex,
  useDisclosure,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalBody,
  IconButton,
  Portal,
  Link,
  HStack
} from '@chakra-ui/react';
import { CloseIcon } from '@chakra-ui/icons';
import { calculateAge } from '../../../../../utils/CalculateAge';
import { useTranslation } from 'react-i18next';
import { useState, useEffect, useMemo } from 'react';
import { BsFillTelephoneForwardFill } from 'react-icons/bs';

export const DataPersonalPatientProfile = ({ patient, isReload }) => {
  const [cacheBuster, setCacheBuster] = useState(Date.now());
  const { isOpen, onOpen, onClose } = useDisclosure(); // Chakra modal para imagen
  const { t } = useTranslation();
  const [imageError, setImageError] = useState(false);

  // ¿El dispositivo parece poder llamar? (heurística simple por UA)
  const canDeviceMakeCalls = useMemo(() => {
    if (typeof navigator === 'undefined') return false;
    const ua = navigator.userAgent || navigator.vendor || '';
    return /Android|iPhone|iPod|Windows Phone|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  }, []);

  useEffect(() => {
    setCacheBuster(Date.now());
    setImageError(false);
  }, [isReload]);

  const getPatientImageUrl = () => {
    if (imageError) {
      return 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';
    }

    let url;

    if (patient?.photoPatient?.url) {
      url = patient.photoPatient.url;
    } else if (
      Array.isArray(patient?.photoPatient) &&
      patient.photoPatient.length > 0 &&
      patient.photoPatient[0]?.url
    ) {
      url = patient.photoPatient[0].url;
    } else if (patient?.photoPatient && typeof patient.photoPatient === 'string' && patient.photoPatient !== '') {
      url = `https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/${patient.photoPatient}`;
    } else if (patient?.dni) {
      url = `https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/${patient.dni}.png`;
    } else {
      url = 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';
    }

    const param = patient?.photoUpdatedAt
      ? new Date(patient.photoUpdatedAt).getTime()
      : cacheBuster;

    return `${url}?v=${param}`;
  };

  const haveContact =
    patient?.contactName ||
    patient?.phoneContact ||
    patient?.addressContact ||
    patient?.emailContact;

  const havePhoneAlert =
    patient?.phoneAlert1 ||
    patient?.phoneAlert2 ||
    patient?.phoneAlertCentral;

  const phoneContactHref = (patient?.phoneContact
    ? `tel:${String(patient.phoneContact).replace(/[^\d+]/g, '')}`
    : '');

  return (
    <Stack flexDirection={'column'} gap={{ base: 5, xl: 5 }}>
      {/* HEADER único: Foto → Nombre → Cartel ubicación */}
      <Flex
        direction="column"
        align="center"
        justify="center"
        w="100%"
        p={4}
        pt={{ base: 8, md: 4 }}
        borderRadius={10}
        position="relative"
      >
        {/* Foto (única) */}
        <Box
          border="4px solid #ECF0F3"
          borderRadius="full"
          overflow="hidden"
          boxShadow="sm"
          transition="box-shadow 0.2s, border-color 0.2s"
          cursor="pointer"
          _hover={{ boxShadow: '0 0 0 0px #3b539c44', borderColor: '#279083' }}
          onClick={onOpen}
          w="120px"
          h="120px"
          display="flex"
          alignItems="center"
          justifyContent="center"
        >
          <Image
            boxSize="120px"
            rounded="full"
            objectFit="cover"
            src={getPatientImageUrl()}
            alt="Foto del paciente"
            onError={(e) => {
              e.target.src = 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';
            }}
          />
        </Box>

        {/* Nombre (único) */}
        <Text fontSize="lg" color="white" fontWeight="normal" mt={2}>
          {patient?.name || t('No data')}
        </Text>

        {/* Cartel ubicación (debajo del nombre y centrado) */}
        {patient?.zona && (
          <Box
            mt={2}
            px={3}
            py={1}
            border="1px solid #3b539c"
            borderRadius="10px"
            fontSize="sm"
            color="#3b539c"
            fontWeight="500"
            textAlign="center"
            w="fit-content"
            maxW="90%"
            bg="white"
            wordBreak="break-word"
            boxShadow="sm"
          >
            {patient.zona} {' > '} {patient.planta} {' > '} {patient.habitacion} {' > '}
            <Box
              as="span"
              px="2"
              py="0.5"
              border="1px solid #3b539c"
              borderRadius="md"
              display="inline-block"
            >
              {patient.cama}
            </Box>
          </Box>
        )}
      </Flex>

{/* OVERLAY flotante sin bloquear scroll */}
<Portal>
  {isOpen && (
    <Box
      position="fixed"
      inset="0"
      bg="rgba(0,0,0,0.6)"
      display="flex"
      alignItems="center"
      justifyContent="center"
      zIndex="modal"
      onClick={onClose}
    >
      <Box
        border="4px solid #3b539c"
        borderRadius="xl"
        bg="white"
        p={2}
        maxW="90vw"
        maxH="80vh"
        display="flex"
        alignItems="center"
        justifyContent="center"
        position="relative"
        onClick={(e) => e.stopPropagation()}
      >
        <IconButton
          icon={<CloseIcon />}
          aria-label="Cerrar"
          position="absolute"
          top={4}
          right={4}
          zIndex={10}
          onClick={onClose}
          bg="white"
          borderRadius="full"
          size="sm"
          _hover={{ bg: "gray.200" }}
        />
        <Image
          src={getPatientImageUrl()}
          alt="Foto del paciente"
          maxW="80vw"
          maxH="70vh"
          borderRadius="lg"
          onError={() => setImageError(true)}
        />
      </Box>
    </Box>
  )}
</Portal>

      {/* Recuadros con datos */}
      <Stack direction={{ base: 'column', lg: 'row' }} spacing={2} w="100%">
        {/* Datos personales */}
        <Box
          w={{ base: '100%', lg: '33%' }}
          bgColor="#7acfceff"
          p={4}
          borderRadius={10}
          boxShadow="md"
        >
          <Text fontWeight="bold" mb={3} textAlign="center" textTransform="uppercase">
            {t('Personal Data')}
          </Text>
          <Stack gap={2}>
            <Stack spacing={0} align="center">
              <Text fontWeight={'bold'} textAlign="center">{t('ID Card')}</Text>
              <Text textAlign="center">{patient?.dni}</Text>
            </Stack>
            <Stack spacing={0} align="center">
              <Text fontWeight={'bold'} textAlign="center">{t('Name')}</Text>
              <Text textAlign="center">{patient?.name}</Text>
            </Stack>
            <Stack spacing={0} align="center">
              <Text fontWeight={'bold'} textAlign="center">{t('Surnames')}</Text>
              <Text textAlign="center">{patient?.lastname}</Text>
            </Stack>
            <Stack spacing={0} align="center">
              <Text fontWeight={'bold'} textAlign="center">{t('Sex')}</Text>
              <Text textAlign="center">
                {patient?.sex ? patient?.sex : t('No data')}
              </Text>
            </Stack>
            <Stack spacing={0} align="center">
              <Text fontWeight={'bold'} textAlign="center">{t('Age')}</Text>
              <Text textAlign="center">
                {patient?.birthdate
                  ? `${calculateAge(patient?.birthdate)} años`
                  : t('No data')}
              </Text>
            </Stack>
          </Stack>
        </Box>

        {/* Datos médicos */}
        <Box
          w={{ base: '100%', lg: '33%' }}
          bgColor="#7acfceff"
          p={4}
          borderRadius={10}
          boxShadow="md"
        >
          <Text fontWeight="bold" mb={3} textAlign="center" textTransform="uppercase">
            {t('Medic Data')}
          </Text>
          <Stack gap={2}>
            <Stack spacing={0} align="center">
              <Text fontWeight={'bold'} textAlign="center">{t('Social Security')}</Text>
              <Text textAlign="center">{patient?.inss ? patient?.inss : t('No data')}</Text>
            </Stack>
            <Stack spacing={0} align="center">
              <Text fontWeight={'bold'} textAlign="center">{t('Medical History')}</Text>
              <Text textAlign="center">{patient?.medicalHistory ? patient?.medicalHistory : t('No data')}</Text>
            </Stack>
            <Stack spacing={0} align="center">
              <Text fontWeight={'bold'} textAlign="center">{t('Private Insurance')}</Text>
              <Text textAlign="center">{patient?.privateInsurance ? patient?.privateInsurance : t('No data')}</Text>
            </Stack>
          </Stack>
        </Box>

        {/* Datos de contacto */}
        <Box
          w={{ base: '100%', lg: '33%' }}
          bgColor="#7acfceff"
          p={4}
          borderRadius={10}
          boxShadow="md"
        >
          <Text fontWeight="bold" mb={3} textAlign="center" textTransform="uppercase">
            {t('Contact information')}
          </Text>
          <Stack gap={2}>
            <Stack spacing={0} align="center">
              <Text fontWeight={'bold'} textAlign="center">{t('Email')}</Text>
              <Text textAlign="center">{patient?.email}</Text>
            </Stack>
            <Stack spacing={0} align="center">
              <Text fontWeight={'bold'} textAlign="center">{t('Telephone')}</Text>
              {/* Teléfono del familiar: click-to-call en móviles + icono */}
              {patient?.phone === 0 || !patient?.phone ? (
                <Text textAlign="center">{t('No Data')}</Text>
              ) : canDeviceMakeCalls ? (
                <HStack spacing={2}>
                  <Link
                    as="a"
                    href={`tel:${String(patient.phone).replace(/[^\d+]/g, '')}`}
                    color="teal.700"
                    _hover={{ textDecoration: 'underline', color: 'teal.800' }}
                  >
                    {patient.phone}
                  </Link>
                  <Link
                    as="a"
                    href={`tel:${String(patient.phone).replace(/[^\d+]/g, '')}`}
                    color="teal.700"
                    aria-label={t('Call')}
                    _hover={{ color: 'teal.800' }}
                  >
                    <BsFillTelephoneForwardFill />
                  </Link>
                </HStack>
              ) : (
                <Text textAlign="center">{patient.phone}</Text>
              )}
            </Stack>
          </Stack>
        </Box>
      </Stack>

      {/* Persona de contacto y teléfonos de alerta */}
      {(haveContact || havePhoneAlert) && (
        <Box
          bgColor={'gray.700'}
          p={5}
          borderRadius={10}
          width={'100%'}
          mt={{ base: 0, xl: 0 }}
          mb={6}
          overflowY="auto"
          maxHeight={{ base: 'auto', sm: 'auto' }}
        >
          <Text fontWeight={'bold'} color={'white'} textAlign={'center'} textTransform={'uppercase'}>
            {t('Contact and alert')}
          </Text>

          <Stack direction={{ base: 'column', xl: 'row' }} spacing={{ base: 5, xl: 10 }} mt={5}>
            {/* Columna izquierda: familiar */}
            <VStack alignItems="center" spacing={3} flexBasis={{ base: '100%', xl: '50%' }}>
              <Stack spacing={0} align="center">
                <Text fontWeight={'bold'} color={'teal.300'} textAlign="center">{t('Name')}</Text>
                <Text color={'white'} textAlign="center">
                  {patient?.contactName || t('Not specified')}
                </Text>
              </Stack>

              <Stack spacing={0} align="center">
                <Text fontWeight={'bold'} color={'teal.300'} textAlign="center">{t('Phone')}</Text>
                {patient?.phoneContact ? (
                  canDeviceMakeCalls ? (
                    <HStack spacing={2}>
                      <Link
                        as="a"
                        href={phoneContactHref}
                        color="teal.200"
                        _hover={{ textDecoration: 'underline', color: 'teal.100' }}
                      >
                        {patient.phoneContact}
                      </Link>
                      <Link
                        as="a"
                        href={phoneContactHref}
                        color="teal.200"
                        aria-label={t('Call')}
                        _hover={{ color: 'teal.100' }}
                      >
                        <BsFillTelephoneForwardFill />
                      </Link>
                    </HStack>
                  ) : (
                    <Text color={'white'} textAlign="center">
                      {patient.phoneContact}
                    </Text>
                  )
                ) : (
                  <Text color={'white'} textAlign="center">
                    {t('Not specified')}
                  </Text>
                )}
              </Stack>

              <Stack spacing={0} align="center">
                <Text fontWeight={'bold'} color={'teal.300'} textAlign="center">{t('Address')}</Text>
                <Text color={'white'} textAlign="center">
                  {patient?.addressContact || t('Not specified')}
                </Text>
              </Stack>

              <Stack spacing={0} align="center">
                <Text fontWeight={'bold'} color={'teal.300'} textAlign="center">{t('Email')}</Text>
                <Text color={'white'} textAlign="center">
                  {patient?.emailContact || t('Not specified')}
                </Text>
              </Stack>
            </VStack>

            {/* Columna derecha: teléfonos de alerta (sin click-to-call por ahora) */}
            <VStack alignItems="center" spacing={2} flexBasis={{ base: '100%', xl: '50%' }}>
              <Stack spacing={0} align="center">
                <Text fontWeight={'bold'} color={'teal.300'} textAlign="center">{t('Alert Telephone')} 1</Text>
                <Text color={'white'} textAlign="center">
                  {patient?.phoneAlert1 || t('Not specified')}
                </Text>
              </Stack>

              <Stack spacing={0} align="center">
                <Text fontWeight={'bold'} color={'teal.300'} textAlign="center">{t('Alert Telephone')} 2</Text>
                <Text color={'white'} textAlign="center">
                  {patient?.phoneAlert2 || t('Not specified')}
                </Text>
              </Stack>

              <Stack spacing={0} align="center">
                <Text fontWeight={'bold'} color={'teal.300'} textAlign="center">{t('Central Alert')}</Text>
                <Text color={'white'} textAlign="center">
                  {patient?.phoneAlertCentral || t('Not specified')}
                </Text>
              </Stack>
            </VStack>
          </Stack>
        </Box>
      )}
    </Stack>
  );
};
