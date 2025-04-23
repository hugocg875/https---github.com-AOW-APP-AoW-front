import { Box, HStack, Heading } from '@chakra-ui/react';

// eslint-disable-next-line react/prop-types
export const HeaderAll = ({ title, children }) => {
    return (
        <HStack justify={'space-between'} align="center" w="100%">
            <Box>
                <Heading>{title}</Heading>
            </Box>
            <HStack spacing={4}>
                {children} {/* Renderiza contenido adicional pasado como children */}
            </HStack>
        </HStack>
    );
};
