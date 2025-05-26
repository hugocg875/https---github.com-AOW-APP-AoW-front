import { useEffect, useState } from 'react';
import { Heading, Progress, Text, VStack, Button, HStack } from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';


export const ProgressBarSteps = ({ dailySteps, togglePause, resetSteps, isPaused }) => {
    const { t } = useTranslation();

    const stepsFormatted = typeof dailySteps === 'number'
        ? dailySteps.toLocaleString('es-ES')
            : 'Sin datos';

    return (
        <>
            <VStack w={'100%'} spacing={0}>
                <Text>{t('Steps')}</Text>
                <Heading>{stepsFormatted}</Heading>
            </VStack>
            <VStack w={'100%'} spacing={0}>
                <Progress
                    w={'50%'}
                    borderRadius={'full'}
                    colorScheme={'teal'}
                    value={dailySteps}
                    max={10000}
                />
                <Text fontWeight={'bold'}>{t('Objective')} 10.000</Text>
            </VStack>
            <VStack w={'100%'} spacing={4}>
                <HStack spacing={4}>
                    <Button
                        bg={isPaused ? 'red' : 'green'} // Forzar el color de fondo
                        color="white" // Forzar el color del texto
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
            </VStack>
        </>
    );
};
