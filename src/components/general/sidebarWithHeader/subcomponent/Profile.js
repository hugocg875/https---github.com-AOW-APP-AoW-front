import { Avatar, Flex, HStack, Text, VStack } from '@chakra-ui/react';

export const Profile = () => {
	return (
		<HStack
			spacing={{ base: '0', md: '6' }}
			w={'full'}
			justifyContent={'center'}
		>
			<Flex
				h='20'
				alignItems='center'
				mx='8'
				justifyContent='space-between'
			>
				<HStack>
					<Avatar size={'sm'} src={'./avatars/notUser.png'} />
					<VStack
						display={{ base: 'none', md: 'flex' }}
						alignItems='flex-start'
						spacing='1px'
						ml='2'
					>
						<Text fontSize='sm'>aaa</Text>
						<Text fontSize='xs' color='gray.600'>
							Admin
						</Text>
					</VStack>
				</HStack>
			</Flex>
		</HStack>
	);
};
