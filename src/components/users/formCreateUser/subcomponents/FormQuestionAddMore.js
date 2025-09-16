// FRONTEND - src/components/users/formCreateUser/subcomponents/FormQuestionAddMore.js

import { Text, Button, Stack } from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';

export const FormQuestionAddMore = ({ userIdSelect, setUserIdSelect, onOpenAssignPatients }) => {
  const { t } = useTranslation();

  return (
    <Stack spacing={6} align="center" p={5}>
      <Text textAlign={'center'} fontSize={'xl'}>
        {t('Do you want to assign patients to this user?')}
      </Text>

      <Button colorScheme="teal" onClick={onOpenAssignPatients}>
        {t('Assign patients')}
      </Button>
    </Stack>
  );
};
