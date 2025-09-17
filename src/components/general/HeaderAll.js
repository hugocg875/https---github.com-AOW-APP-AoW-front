import { Box, Button, HStack, Heading, useBreakpointValue } from '@chakra-ui/react';
import { PiCardsBold } from "react-icons/pi";
import { VscGraphLine } from "react-icons/vsc";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

// eslint-disable-next-line react/prop-types
export const HeaderAll = ({ title, children }) => {
    const { t } = useTranslation();
    const showText = useBreakpointValue({ base: false, md: true });

    return (
        <HStack justify={'space-between'} align="center" w="100%">
            <Box>
                <Heading>{title}</Heading>
            </Box>
            <HStack spacing={4}>
                <Button
                as={Link}
                to="/home"
                leftIcon={<PiCardsBold />}
                size={{ base: 'sm', md: 'md' }}
                px={{ base: 2, md: 4 }}
                iconSpacing={{ base: 1, md: 2 }}
                >
                {showText && t("Home")}
                </Button>
                <Button
                as={Link}
                to="/graphs"
                leftIcon={<VscGraphLine />}
                size={{ base: 'sm', md: 'md' }}
                px={{ base: 2, md: 4 }}
                iconSpacing={{ base: 1, md: 2 }}
                >
                {showText && t("Graphs")}
                </Button>

                {children}
            </HStack>
        </HStack>
    );
};
