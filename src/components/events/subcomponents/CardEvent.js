import {
  Text,
  Tag,
  TagLabel,
  IconButton,
  Tooltip,
  Stack,
  useToast,
  useDisclosure,
  Grid,
  GridItem,
  Box,
} from '@chakra-ui/react';
import { FaRegEye, FaRegEyeSlash, FaArrowUp, FaMapMarkerAlt } from 'react-icons/fa';
import { RxCross1 } from 'react-icons/rx';
import { useEffect, useState } from 'react';
import { convertDateAndTimeNow } from '../../../utils/ConvertDateNow';
import { calculateTimePassed } from '../../../utils/CalculateTimePassed';
import { deletedEvent, markAsReadEvent } from '../../../services/EventServices';
import { errorToast, okToast } from '../../../utils/toast';
import { ViewPatientModal } from '../../patients/modal/ViewPatientModal';
import { getPatient } from '../../../services/PatientServices';
import { AlertDeleteEvent } from './AlertDeleteEvent';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';

export const CardEvent = ({ event, setIsReload, isReload }) => {
  const {
    isOpen: isOpenModalViewPatient,
    onOpen: onOpenModalViewPatient,
    onClose: onCloseModalViewPatient,
  } = useDisclosure();
  const {
    isOpen: isOpenAlert,
    onOpen: onOpenAlert,
    onClose: onCloseAlert,
  } = useDisclosure();
  const toast = useToast();
  const [patient, setPatient] = useState({});
  const [activeAlert, setActiveAlert] = useState('white');
  const user = useSelector(state => state.auth.user);
  const [value, setValue] = useState('');
  const [title, setTitle] = useState('');
  const [colorTag, setColorTag] = useState('white');
  const [bgColorTag, setBgColorTag] = useState('teal300');
  const { t } = useTranslation();
  const [initialTab, setInitialTab] = useState(null);

  useEffect(() => {
    setValue('');
    setTitle('');
    setColorTag('white');
    setBgColorTag('teal300');
    setActiveAlert('white');

    switch (event?.name) {
      case 'SHOCK':
        setValue(event?.value?.heartRate);
        setTitle(t('Pulsaciones anormales'));
        setColorTag('black');
        setBgColorTag('white');
        setActiveAlert('red');
        break;
      case 'LOW_BATTERY':
        setValue(`${event?.value?.powerPercentage} %`);
        setTitle(t('Low battery'));
        setColorTag('black');
        setBgColorTag('yellow');
        setActiveAlert('white');
        break;
      case 'FALLDOWN':
        setTitle(t('Fall'));
        setColorTag('white');
        setBgColorTag('blue');
        setActiveAlert('red');
        break;
      case 'GEO_FENCE': {
        setTitle(t('Geofence notice'));
        const userLocale = user?.language || 'es-ES';
        const distanciaRaw = event?.value?.distance;
        const distanciaNum = Number(distanciaRaw);
        const distanciaFormateada = !isNaN(distanciaNum)
          ? distanciaNum.toLocaleString(userLocale, {
              minimumFractionDigits: 0,
              maximumFractionDigits: 0,
              useGrouping: true,
            })
          : distanciaRaw;

        setValue(`${distanciaFormateada} ${t('Meters outside')}`);
        setColorTag('black');
        setBgColorTag('white');
        setActiveAlert('red');
        break;
      }
      case 'MEDICINE_REMINDER':
        setTitle(t('Medication reminder'));
        setValue(event?.value?.reminderText || '');
        setColorTag('black');
        setActiveAlert('white');
        break;
      case 'OXYGEN':
        setTitle(t('Low oxygen saturation'));
        setValue(event?.value?.oxygen);
        setColorTag('black');
        setBgColorTag('white');
        setActiveAlert('red');
        break;
      case 'BLOOD_PRESSURE':
        setTitle(t('Blood pressure alert'));
        setValue(
          `${event?.value?.bloodPressure?.SYSTOLIC}/${event?.value?.bloodPressure?.DIASTOLIC} mmHg`,
        );
        setColorTag('black');
        setBgColorTag('white');
        setActiveAlert('red');
        break;
      case 'TEMPERATURE':
        setTitle(t('Temperature Alert'));
        setValue(`${event?.value?.temperature} ºC`);
        setColorTag('black');
        setBgColorTag('white');
        setActiveAlert('red');
        break;
      case 'POWER_OFF':
        setTitle(t('Off'));
        setActiveAlert('white');
        break;
      case 'WATCH_REMOVED':
        setTitle(t('Detached'));
        setActiveAlert('white');
        break;
      case 'WATCH_CONNECTED':
        setTitle(t('Connected'));
        setActiveAlert('white');
        break;
      case 'WATCH_DISCONNECTED':
        setTitle(t('Offline'));
        setActiveAlert('white');
        break;
      default:
        break;
    }
  }, [
    setBgColorTag,
    event?.name,
    event?.value?.heartRate,
    event?.value?.powerPercentage,
    user?.language,
    event?.value?.bloodPressure,
    event?.value?.reminderText,
    event?.value?.temperature,
    event?.value?.distance,
    event?.value?.oxygen,
    isReload,
    t,
  ]);

  const markAsRead = async () => {
    try {
      await markAsReadEvent(event?.eventId);
      setIsReload(true);
    } catch (error) {
      errorToast(toast, t('Error marking event'), error);
    }
  };

  const deleteEvent = async () => {
    try {
      await deletedEvent(event?.eventId);
      setIsReload(true);
      okToast(toast, t('Deleted event'));
    } catch (error) {
      errorToast(toast, t('Error deleting event'), error);
    }
  };

  // --- FUNCIÓN GENERAL ---
  const openProfilePatient = (whichTab = null) => {
    getPatient(event?.Patient?.patientId)
      .then(data => {
        setPatient(data);
        setInitialTab(whichTab);
        onOpenModalViewPatient();
      })
      .catch(error => {
        errorToast(toast, t('Error getting patient'), error);
      });
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <Box position="fixed" bottom="20px" right="20px">
        <IconButton aria-label="Scroll to top" icon={<FaArrowUp />} onClick={scrollToTop} />
      </Box>

      <Grid
        w="100%"
        h="100%"
        templateColumns={{ base: '1fr', xl: 'repeat(9, 2fr)' }}
        templateRows={{ base: 'repeat(5, 1fr)', xl: 'repeat(1, 1fr)' }}
        bg={activeAlert}
        opacity={event?.read === true ? '0.5' : '1'}
        p={3}
        gap={4}
        alignItems="center"
        color={activeAlert === 'red' ? 'white' : 'black'}
        borderRadius={5}
      >
        <GridItem colSpan={{ base: 1, xl: 2 }} textAlign={{ base: 'center', xl: 'left' }}>
          <Tag size="lg" borderRadius="full" bgColor={bgColorTag} color={colorTag}>
            <TagLabel fontSize="md" textAlign="center">
              {title}
            </TagLabel>
          </Tag>
        </GridItem>

        <GridItem colSpan={{ base: 1, xl: 2 }} textAlign={{ base: 'center', xl: 'left' }}>
          <Text fontSize={{ base: 'xl', xl: 'sm' }} fontWeight="bold">
            {convertDateAndTimeNow(event?.createdAt)}
          </Text>
          <Text fontSize="sm">
            {t('does')} {calculateTimePassed(event?.createdAt)}
          </Text>
        </GridItem>

        <GridItem
          colSpan={{ base: 1, xl: 2 }}
          onClick={() => openProfilePatient()}
          cursor="pointer"
          textAlign={{ base: 'center', xl: 'left' }}
        >
          <Text fontWeight="bold">
            {event?.Patient?.name} {event?.Patient?.lastname}
          </Text>
          <Text fontSize="sm">IMEI: {event?.SmartWatch?.imei}</Text>
        </GridItem>

        <GridItem colSpan={{ base: 1, xl: 2 }} textAlign={{ base: 'center', xl: 'center' }}>
          {value !== '' && <Text fontSize="sm">{value}</Text>}
        </GridItem>

        <GridItem colSpan={{ base: 1, xl: 1 }}>
          <Stack direction="row" justifyContent="center">
            {['GEOVALLA', 'GEO_FENCE'].includes(event?.name) && (
              <Tooltip label="Ver geovalla">
                <IconButton
                  aria-label="Ver geovalla"
                  icon={<FaMapMarkerAlt />}
                  onClick={() => openProfilePatient('smartwatch')}
                />
              </Tooltip>
            )}

            <Tooltip label={!event?.read ? t('Mark as read') : t('Unmark as read')}>
              <IconButton
                aria-label="Mark as read"
                icon={!event?.read ? <FaRegEye /> : <FaRegEyeSlash />}
                onClick={markAsRead}
              />
            </Tooltip>

            {!['cuidadora', 'auxiliar', 'enfermera', 'medico', 'limpiadora', 'fisio'].includes(user?.role) && (
              <Tooltip label={t('Delete')}>
                <>
                  <IconButton aria-label="Delete" icon={<RxCross1 />} onClick={onOpenAlert} />
                  <AlertDeleteEvent
                    isOpen={isOpenAlert}
                    onClose={onCloseAlert}
                    onDelete={() => deleteEvent(event?.eventId)}
                  />
                </>
              </Tooltip>
            )}
          </Stack>
        </GridItem>
      </Grid>

      <ViewPatientModal
        patient={patient}
        onClose={onCloseModalViewPatient}
        isOpen={isOpenModalViewPatient}
        initialTab={initialTab}
      />
    </>
  );
};
