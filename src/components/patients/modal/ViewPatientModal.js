import { useState } from 'react';
import {
    Modal,
    ModalBody,
    ModalCloseButton,
    ModalContent,
    ModalOverlay,
    Box,
    Tag,
    TagLabel
} from '@chakra-ui/react';
import { ProfilePatient } from './viewPatients/ProfilePatient';
import { useTranslation } from 'react-i18next';

export const ViewPatientModal = ({
    onClose,
    isOpen,
    patient,
    isReload,
    setIsReload,
    initialTab
}) => {
    const { t } = useTranslation();

    // Estado para saber si está en la pestaña Smartwatch
    const [isSmartwatchTab, setIsSmartwatchTab] = useState(false);

    // Estado para saber si está en la pestaña Botón de Emergencia
    const [isEmergencyButtonTab, setIsEmergencyButtonTab] = useState(false);

    // Estado para guardar el estado de conexión del botón de emergencia
    const [dataPatientEmergencyButton, setDataPatientEmergencyButton] = useState({});

    return (
        <Modal
            size={{ base: 'full', lg: '6xl' }}
            closeOnOverlayClick={false}
            onClose={onClose}
            isOpen={isOpen}
            isCentered
        >
            <ModalOverlay />
            <ModalContent h='90%'>
                <Box
                    bg="#ffffffff"
                    w="98%"
                    h="50px"
                    display="flex"
                    alignItems="center"
                    borderTopRadius="md"
                    mx="auto"
                    position="relative"
                >
                    {/* Estado Smartwatch */}
                    {isSmartwatchTab && (
                        <Tag
                            size={'md'}
                            ml={2}
                            mt={2}
                            p={2}
                            borderRadius='full'
                            variant='solid'
                            bgColor={patient?.connectionStatus ? 'green' : 'red'}
                        >
                            <TagLabel>
                                {patient?.connectionStatus ? t('Active') : t('Inactive')}
                            </TagLabel>
                        </Tag>
                    )}
                    {/* Estado Emergency Button */}
                    {isEmergencyButtonTab && (
                        <Tag
                            size={'md'}
                            ml={2}
                            mt={2}
                            p={2}
                            borderRadius='full'
                            variant='solid'
                            bgColor={dataPatientEmergencyButton?.connectionStatus ? 'green' : 'red'}
                        >
                            <TagLabel>
                                {dataPatientEmergencyButton?.connectionStatus ? t('Active') : t('Inactive')}
                            </TagLabel>
                        </Tag>
                    )}
                    <ModalCloseButton
                        position="absolute"
                        top="10px"
                        right="0px"
                        zIndex="10"
                    />
                </Box>
                <ModalBody h='100%' overflowY='auto' p={0}>
                    <ProfilePatient
                        patient={patient}
                        isReload={isReload}
                        setIsReload={setIsReload}
                        initialTab={initialTab}
                        setIsSmartwatchTab={setIsSmartwatchTab}
                        setIsEmergencyButtonTab={setIsEmergencyButtonTab}
                        setDataPatientEmergencyButton={setDataPatientEmergencyButton}
                    />
                </ModalBody>
            </ModalContent>
        </Modal>
    );
};
