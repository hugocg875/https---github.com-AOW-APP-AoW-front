import { Heading, Progress, Text, VStack, Button } from '@chakra-ui/react';
import { useEffect, useState } from 'react';

export const ProgressBarSteps = ({ dataPatient }) => {
    const [steps, setSteps] = useState(dataPatient?.steps || 0); // Estado para los pasos
    const [lastResetDate, setLastResetDate] = useState(new Date().toDateString()); // Fecha del último reinicio
    const [isCounting, setIsCounting] = useState(true); // Estado para activar/desactivar el recuento

    useEffect(() => {
        if (!isCounting) return; // Si el recuento está desactivado, no hacer nada

        // Verificar si es un nuevo día
        const interval = setInterval(() => {
            const currentDate = new Date().toDateString();
            if (currentDate !== lastResetDate) {
                setSteps(0); // Reinicia los pasos
                setLastResetDate(currentDate); // Actualiza la fecha del último reinicio
            }
        }, 1000 * 60 * 60); // Verifica cada hora

        return () => clearInterval(interval); // Limpia el intervalo al desmontar el componente
    }, [lastResetDate, isCounting]);

    const toggleCounting = () => {
        setIsCounting((prev) => !prev); // Alterna entre activar/desactivar el recuento
    };

    return (
        <VStack
            w="100%"
            spacing={4}
            alignItems="center"
            justifyContent="center"
            textAlign="center"
            p={4} // Agrega padding para evitar desbordamientos
        >
            <Text fontSize="md" fontWeight="bold">
                Pasos
            </Text>
            <Heading fontSize="lg">{steps}</Heading>
            <Progress
                w="90%" // Ajusta el ancho de la barra de progreso
                borderRadius="full"
                colorScheme="teal"
                value={steps}
                max={10000}
            />
            <Text fontSize="sm" fontWeight="bold">
                Objetivo: 10.000 pasos
            </Text>
            <Button
                colorScheme={isCounting ? 'red' : 'green'}
                bg={isCounting ? 'red' : 'green'}
                color="white"
                size="sm"
                onClick={toggleCounting}
                w="50%" // Ajusta el ancho del botón
            >
                {isCounting ? 'Detener recuento' : 'Activar recuento'}
            </Button>
        </VStack>
    );
};
