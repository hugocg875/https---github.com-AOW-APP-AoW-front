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

export const FilterNavbar = ({ onChangeSwitch }) => {
	const { selectCenter } = useSelector(state => state.selectedCenter);
	return (
		<Stack
			direction={{ base: 'column', xl: 'row' }}
			p={3}
			gap={{ base: 0, xl: 10 }}
		>
			<HStack spacing={10}>
				<Box>
					<Text fontSize={'lg'} fontWeight={'bold'}>
						Todos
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
						<Text fontSize={'sm'}>Todos</Text>
						<Switch id='patientAssing' onChange={onChangeSwitch} />
						<Text fontSize={'sm'}>Asignados</Text>
					</HStack>
				</>
			)}
		</Stack>
	);
};
