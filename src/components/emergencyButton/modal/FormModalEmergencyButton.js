import {
    Modal,
    ModalBody,
    ModalCloseButton,
    ModalContent,
    ModalHeader,
    ModalOverlay,
} from '@chakra-ui/react';
import { FormCreateEmergencyButton } from '../formCreateEmergencyButton/FormCreateEmergencyButton';
import { initialEmergencyButton } from '../../../data/initData';
import { useTranslation } from 'react-i18next';
export const FormModalEmergencyButton = ({
    onClose,
    isOpen,
    isReload,
    setIsReload,
    inputEmergencyButton,
    setInputEmergencyButton,
    isUpdate,
    setIsUpdate,
}) => {
    const handleClose = () => {
        setIsUpdate(false);
        setInputEmergencyButton(initialEmergencyButton);
        onClose();
    };
    const { t } = useTranslation();
        return (
            <Modal
                size={'2xl'}
                closeOnOverlayClick={false}
                onClose={handleClose}
                isOpen={isOpen}
                isCentered
            >
                <ModalOverlay />
                <ModalContent>
                    <ModalHeader>
                        {isUpdate ? t('Edit button') : t('Create button')}
                    </ModalHeader>
                    <ModalCloseButton
                        onClick={() => {
                            setInputEmergencyButton(initialEmergencyButton);
                        }}
                    />
                    <ModalBody>
                        <FormCreateEmergencyButton
                            onClose={handleClose}
                            inputEmergencyButton={inputEmergencyButton}
                            setInputEmergencyButton={setInputEmergencyButton}
                            isReload={isReload}
                            setIsReload={setIsReload}
                            isUpdate={isUpdate}
                            setIsUpdate={setIsUpdate}
                        />
                    </ModalBody>
                </ModalContent>
            </Modal>
        );
}