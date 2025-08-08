import React from 'react';
import {
  Button,
  AlertDialog,
  AlertDialogOverlay,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogBody,
  AlertDialogFooter
} from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';

export const AlertDeleteReminder = ({ isOpen, onClose, onDelete, reminderId }) => {
  const cancelRef = React.useRef();
  const { t } = useTranslation();

  return (
    <AlertDialog
      isOpen={isOpen}
      leastDestructiveRef={cancelRef}
      onClose={onClose}
    >
      <AlertDialogOverlay>
        <AlertDialogContent>
          <AlertDialogHeader fontSize="lg" fontWeight="bold">
            {t('Delete Reminder')}
          </AlertDialogHeader>

          <AlertDialogBody>
            {t('Are you sure you want to delete this reminder? This action cannot be undone.')}
          </AlertDialogBody>

          <AlertDialogFooter>
            <Button ref={cancelRef} onClick={onClose}>
              {t('Cancel')}
            </Button>
            <Button
              variant={'redAow'}
              onClick={() => onDelete(reminderId)} // ✅ ahora pasa el id
              ml={3}
            >
              {t('Delete')}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialogOverlay>
    </AlertDialog>
  );
};
