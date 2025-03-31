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
						id='searchName'
						name='name'
						placeholder='Buscar usuario'
						autoComplete='off'
					/>
				</FormControl>
			</HStack>
		</Stack>
	);
};
