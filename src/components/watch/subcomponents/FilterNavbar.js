import { Box, FormControl, HStack, Input, Stack, Text } from '@chakra-ui/react';

export const FilterNavbar = () => {
	return (
		<Stack p={3}>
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
						placeholder='Buscar dispositivo'
						autoComplete='off'
					/>
				</FormControl>
			</HStack>
		</Stack>
	);
};
