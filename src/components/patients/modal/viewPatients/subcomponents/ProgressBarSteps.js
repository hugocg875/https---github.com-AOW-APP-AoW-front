import { Heading, Progress, Text, VStack } from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';

export const ProgressBarSteps = ({ dataPatient }) => {
	const { t } = useTranslation();

	return (
		<>
			<VStack w={'100%'} spacing={0}>
				<Text>{t('Steps')}</Text>
				<Heading>{dataPatient?.steps}</Heading>
			</VStack>
			<VStack w={'100%'} spacing={0}>
				<Progress
					w={'50%'}
					borderRadius={'full'}
					colorScheme={'teal'}
					value={dataPatient?.steps}
					max={10000}
				/>
				<Text fontWeight={'bold'}>{t('Objective')} 10.000</Text>
			</VStack>
		</>
	);
};
