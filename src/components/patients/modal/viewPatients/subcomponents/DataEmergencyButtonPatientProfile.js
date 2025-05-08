import {
    AbsoluteCenter,
    Heading,
    Spacer,
    Spinner,
    Stack,
    Tag,
    TagLabel,
    Text,
    VStack,
    Wrap,
    WrapItem,
    useToast,
    WrapItem,
} from '@chakra-ui/react';
import { LocationPatientProfile } from './LocationPatientProfile';
import { convertMinSeconds } from '../../../../../utils/ConvertMinSeconds';
import { ProgressBarSteps } from './ProgressBarSteps';
import CreateMeetingComponent from './CreateMeetingComponent';
import { errorToast, okToast } from '../../../../../utils/toast';
import { sendReconfigureSos } from '../../../../../services/PatientServices';
import { useTranslation } from 'react-i18next';
export const DataEmergencyButtonPatientProfile = ({
    dataPatientEmergencyButton,
    refreschDataEmergencyButton,
    refreshDataPatientEmergencyButton,
    refreshCounter,
    patient,
}) => {
    const time = convertMinSeconds(refreshCounter);
    const { t } = useTranslation();
    const isConnected = dataPatientEmergencyButton.connectionStatus === true;
    const toast = useToast();

    const resendSOS = async () => {
        if (!isConnected)
            return errorToast(
                toast,
                'ERROR',
                t('Device no connected'),
            );

        try {
            await sendReconfigureSos(patient.patientId);
            okToast(
                toast,
                t('Correct request'),
                t('SOS reconfiguration'),
            );
        } catch (error) {
            errorToast(toast, t('ERROR SENDING'), error);
        }
    };

    return (
        <Stack w={'100%'} direction={'column'} gap={5}>
            <Wrap spacing={4} align="center">
            <WrapItem>
                <Stack direction={'row'} alignItems={'center'} gap={5}>
                    <Text fontWeight={'bold'} fontSize={'sm'}>
                        {t('Device status')}
                    </Text>
                    <Tag
                        size={'sm'}
                        p={2}
                        borderRadius='full'
                        variant='solid'
                        bgColor={isConnected ? 'green' : 'red'}
                    >
                        <TagLabel>
                            {isConnected ? t('Active') : t('Inactive')}
                        </TagLabel>
                    </Tag>
                </Stack>
                </WrapItem>
                <Spacer />
                <WrapItem>
                <Tag
                    size={'sm'}
                    p={2}
                    borderRadius='full'
                    variant='solid'
                    colorScheme='teal'
                    cursor={'pointer'}
                    onClick={() => resendSOS()}
                >
                    <TagLabel>{t('Resend SOS')}</TagLabel>
                </Tag>
                </WrapItem>
                                
                <WrapItem>
                <Tag
                    size={'sm'}
                    p={2}
                    borderRadius='full'
                    variant='solid'
                    colorScheme='teal'
                    cursor={'pointer'}
                    onClick={() => refreschDataEmergencyButton()}
                >
                    <TagLabel>{t('Refresh')}</TagLabel>
                </Tag>
                </WrapItem>
            </Wrap>
            <CreateMeetingComponent emergencyButton={patient?.EmergencyButton} />
            {Object.keys(dataPatientEmergencyButton).length === 0 ? (
                <Stack>
                    <AbsoluteCenter>
                        <Text>{t('No button assigned')}</Text>
                    </AbsoluteCenter>
                </Stack>
            ) : !refreshDataPatientEmergencyButton ? (
                <Stack
    direction={'column'}
    gap={{ base: 1, sm: 3, xl: 1 }}
    overflowY={'auto'}
    maxH={{ base: '68vh', lg: 'none' }}
>
    {/* Primera fila: 2 recuadros */}
    <Stack direction={{ base: 'column', lg: 'row' }} spacing={2}>
        {/* Primer recuadro (ProgressBarSteps) */}
        <Stack
            w={{ base: '100%', lg: '50%' }}
            h={{ base: '10rem', sm: '10rem', xl: '10rem' }}
            bgColor={'gray.200'}
            borderRadius={10}
            justify={'center'}
            gap={10}
        >
            <ProgressBarSteps dataPatient={dataPatientEmergencyButton} />
        </Stack>
        
        {/* Segundo recuadro (primer mapa) */}
        <Stack
            w={{ base: '100%', lg: '50%' }}
            h={{ base: '10rem', sm: '10rem', xl: '10rem' }}
            bgColor={'white'}
            borderRadius={10}
            overflow={'hidden'}
            position={'relative'}
        >
            <LocationPatientProfile
                latitude={patient?.refLocation?.lat}
                longitude={patient?.refLocation?.lon}
                accuracy={patient?.refLocation?.accuracy}
            />
            <AbsoluteCenter
                top={6}
                bgColor={'rgba(0, 0, 0, 0.5)'}
                color={'white'}
                p={2}
                borderRadius={8}
            >
                <Text fontSize={'md'} fontWeight={'bold'}>
                    {t('Geofence radius')}{' '}
                    {patient?.refLocation?.accuracy || 'N/A'}{' '}
                    {t('Meters')}
                </Text>
            </AbsoluteCenter>
        </Stack>
    </Stack>
    
    {/* Segunda fila: 1 recuadro grande */}
    <Stack
        w={'100%'}
        h={{ base: '20rem', xl: '20rem' }}
        bgColor={'white'}
        borderRadius={10}
        mt={'2'}
        overflow={'hidden'}
    >
        <LocationPatientProfile
            latitude={dataPatientEmergencyButton?.lastLocation?.lat}
            longitude={dataPatientEmergencyButton?.lastLocation?.lon}
            accuracy={dataPatientEmergencyButton?.lastLocation?.accuracy}
        />
    </Stack>
</Stack>
            ) : (
                <VStack h={'70vh'} alignItems={'center'} justify={'center'}>
                    <Heading zIndex={5}>{time}</Heading>
                    <Text>{t('Collecting patient data')}</Text>
                    <Spinner />
                </VStack>
            )}
        </Stack>
    );
};
