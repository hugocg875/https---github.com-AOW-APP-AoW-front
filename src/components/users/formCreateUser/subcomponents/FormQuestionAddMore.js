import { Text } from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';

export const FormQuestionAddMore = () => {
	const { t } = useTranslation();

	return (
		<Text textAlign={'center'} fontSize={'xl'} p={5}>
			{t('Add centers and patients to a user')}
		</Text>
	);
};
