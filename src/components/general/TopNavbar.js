import PropTypes from 'prop-types';
import { Box, Flex, Stack } from '@chakra-ui/react';

export const TopNavbar = ({ children }) => {
	return (
		<>
			<Box bg={'teal300'} px={4}>
				<Flex
					h={16}
					alignItems={'center'}
					justifyContent={'space-between'}
				>
					<Flex alignItems={'center'}></Flex>
				</Flex>
			</Box>
			<Box>
				<Stack
					width={'calc(100vw - 170px)'}
					pos={'absolute'}
					top={'80px'}
					right={{ base: '0px', md: '35px' }}
				>
					<Box>{children}</Box>
				</Stack>
			</Box>
		</>
	);
};

TopNavbar.propTypes = {
	children: PropTypes.node.isRequired,
};
