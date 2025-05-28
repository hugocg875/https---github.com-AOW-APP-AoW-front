import { useEffect, useState } from 'react';
import { Heading, Progress, Text, VStack, Button, HStack, Stack } from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';


export const ProgressBarSteps = ({ dailySteps, togglePause, resetSteps, isPaused }) => {
    const { t } = useTranslation();

    const stepsFormatted = typeof dailySteps === 'number'
        ? dailySteps.toLocaleString('es-ES')
            : 'Sin datos';

    return (
        <Stack w="100%" h="100%" justify="center" align="center" spacing={4}>
            <VStack spacing={1}>
                <Text>{t('Steps')}</Text>
                <Heading>
                    {stepsFormatted}
                </Heading>
            </VStack>

            <VStack spacing={1} w="80%">
                <Progress
                    w="100%"
                    borderRadius="full"
                    colorScheme="teal"
                    value={stepsFormatted || 0}
                    max={10000}
                />
                <Text fontWeight="bold">{t('Objective')} 10.000</Text>
            </VStack>

            <HStack spacing={4} justify="center">
                <Button
                    bg={isPaused ? 'red.500' : 'green.500'}
                    color="white"
                    _hover={{
                        transform: 'translateY(-2px)',
                        boxShadow: 'lg',
                    }}
                    onClick={togglePause}
                >
                    {isPaused ? t('Resume') : t('Pause')}
                </Button>
                <Button
                    colorScheme="blue"
                    _hover={{
                        transform: 'translateY(-2px)',
                        boxShadow: 'lg',
                    }}
                    onClick={resetSteps}
                >
                    {t('Reset')}
                </Button>
            </HStack>
        </Stack>
    );
};
