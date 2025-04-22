import { Box, FormControl, HStack, Input, Stack, Text } from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';

export const FilterNavbar = () => {
    const { t } = useTranslation();
    return (
        <Stack p={3}>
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
                        placeholder='Buscar pulsador de emergencia'
                        autoComplete='off'
                    />
                </FormControl>
            </HStack>
        </Stack>
    );
};