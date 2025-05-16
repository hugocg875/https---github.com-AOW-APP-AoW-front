import {
    AlertDialog,
    AlertDialogBody,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogContent,
    AlertDialogOverlay,
    Button,
} from '@chakra-ui/react';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';

export const AlertRestorePatient = ({ isOpen, onClose, onRestore }) => {
    const cancelRef = useRef();
    const { t } = useTranslation();

    return (
        <>
            <AlertDialog
                isOpen={isOpen}
                leastDestructiveRef={cancelRef}
                onClose={onClose}
            >
                <AlertDialogOverlay>
                    <AlertDialogContent>
                        <AlertDialogHeader fontSize='lg' fontWeight='bold'>
                            {t('Restore patient')}
                        </AlertDialogHeader>

                        <AlertDialogBody>
                            {t('restore this patient?')}
                        </AlertDialogBody>

                        <AlertDialogFooter
                            display={'flex'}
                            flexDirection={'row'}
                            justifyContent={'center'}
                            gap={5}
                        >
                            <Button
                                bg={'green'}
                                color={'white'}
                                onClick={() => {
                                    onClose();
                                    onRestore();
                                }}
                                ml={3}
                            >
                                {t('restore')}
                            </Button>
                            <Button
                                variant={'teal300'}
                                ref={cancelRef}
                                onClick={onClose}
                            >
                                {t('Cancel')}
                            </Button>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialogOverlay>
            </AlertDialog>
        </>
    );
};