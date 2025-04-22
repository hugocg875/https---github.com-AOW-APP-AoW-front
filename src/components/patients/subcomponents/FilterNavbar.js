import {
	Box,
	FormControl,
	HStack,
	Input,
	Spacer,
	Stack,
	Switch,
	Text,
} from '@chakra-ui/react';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';

export const FilterNavbar = ({ onChangeSwitch }) => {
	const { selectCenter } = useSelector(state => state.selectedCenter);
	const { t } = useTranslation();
	return (
		<Stack
			direction={{ base: 'column', xl: 'row' }}
			p={3}
			gap={{ base: 0, xl: 10 }}
		>
			<HStack spacing={10}>
				<Box>
					<Text fontSize={'lg'} fontWeight={'bold'}>
						{t('All')}
					</Text>
				</Box>

				<FormControl>
					<Input
						bgColor={'white'}
						id='name'
						name='name'
						placeholder='Buscar paciente'
						autoComplete='off'
					/>
				</FormControl>
			</HStack>
			{selectCenter?.role === 'admin' && (
				<>
					<Spacer />
					<HStack spacing={3}>
						<Text fontSize={'sm'}>{t('All')}</Text>
						<Switch id='patientAssing' onChange={onChangeSwitch} />
						<Text fontSize={'sm'}>{t('Assigned')}</Text>
					</HStack>
				</>
			)}
		</Stack>
	);
};
