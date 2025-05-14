import { useEffect, useState } from 'react';
import { Heading, Progress, Text, VStack, Button, HStack } from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';


export const ProgressBarSteps = ({ dataPatient }) => {
    const [dailySteps, setDailySteps] = useState(dataPatient?.steps || 0);
    const [isPaused, setIsPaused] = useState(false); // Estado para pausar el contador

    const { t } = useTranslation();

    useEffect(() => {
        // Función para reiniciar los pasos a las 00:00
        const resetStepsAtMidnight = () => {
            const now = new Date();
            const timeUntilMidnight =
                new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0) -
                now;

            // Configurar un timeout para reiniciar los pasos a las 00:00
            const timeout = setTimeout(() => {
                if (!isPaused) {
                    setDailySteps(0); // Reinicia los pasos si no está pausado
                }
                resetStepsAtMidnight(); // Configura el próximo reinicio
            }, timeUntilMidnight);

            return () => clearTimeout(timeout); // Limpia el timeout si el componente se desmonta
        };

        resetStepsAtMidnight();
    }, [isPaused]); // Dependencia para que respete el estado de pausa

    useEffect(() => {
        // Actualiza los pasos diarios si cambia dataPatient y no está pausado
        if (!isPaused) {
            setDailySteps(dataPatient?.steps || 0);
        }
    }, [dataPatient, isPaused]);

    const togglePause = () => {
        setIsPaused(prev => !prev); // Alterna entre pausado y no pausado
    };

    const resetSteps = () => {
        setDailySteps(0); // Reinicia los pasos a 0
    };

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
                        {isPaused ? 'Reanudar' : t('Pause')}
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
