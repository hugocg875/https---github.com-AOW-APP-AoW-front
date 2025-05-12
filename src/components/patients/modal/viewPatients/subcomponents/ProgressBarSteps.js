import { useEffect, useState } from 'react';
import { Heading, Progress, Text, VStack, Button, HStack } from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';


export const ProgressBarSteps = ({ dailySteps, togglePause, resetSteps, isPaused }) => {
    const { t } = useTranslation();

    return (
        <>
            <VStack w={'100%'} spacing={0}>
                <Text>{t('Steps')}</Text>
                <Heading>{dailySteps.toLocaleString('es-ES')}</Heading>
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
                        colorScheme={isPaused ? 'red' : 'green'}
                        onClick={togglePause}
                    >
                        {isPaused ? t('Resume') : t('Pause')}
                    </Button>
                    <Button
                        colorScheme="blue"
                        onClick={resetSteps}
                    >
                        {t('Reset')}
                    </Button>
                </HStack>
            </VStack>
        </>
    );
};
