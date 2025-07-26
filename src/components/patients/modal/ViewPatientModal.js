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

export const ViewPatientModal = ({ onClose, isOpen, patient, isReload, setIsReload, initialTab }) => {
    const { t } = useTranslation();

    // Estados para controlar pestañas
    const [isSmartwatchTab, setIsSmartwatchTab] = useState(false);
    const [isEmergencyTab, setIsEmergencyTab] = useState(false);
    const [isSmartwatchConnected, setIsSmartwatchConnected] = useState(false);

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
                    w="96%"
                    h="50px"
                    display="flex"
                    justifyContent="space-between"
                    alignItems="center"
                    borderTopRadius="md"
                    mx="auto"
                >
                    {(isSmartwatchTab || isEmergencyTab) && (
                        <Tag
                            size={'md'} p={2} borderRadius='full' variant='solid'
                            bgColor={patient?.connectionStatus ? 'green' : 'red'}
                        >
                            <TagLabel>
                                {patient?.connectionStatus ? t('Active') : t('Inactive')}
                            </TagLabel>
                        </Tag>
                    )}
                    <ModalCloseButton position="static" />
                </Box>
                <ModalBody h='100%' overflowY='auto' p={0}>
                    <ProfilePatient
                        patient={patient}
                        isReload={isReload}
                        setIsReload={setIsReload}
                        initialTab={initialTab}
                        setIsSmartwatchTab={setIsSmartwatchTab}
                        setIsEmergencyTab={setIsEmergencyTab}
                        setIsSmartwatchConnected={setIsSmartwatchConnected}
                    />
                </ModalBody>
            </ModalContent>
        </Modal>
    );
};
