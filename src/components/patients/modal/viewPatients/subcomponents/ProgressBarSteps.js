import { useMemo } from 'react';
import {
  Heading,
  Progress,
  Text,
  VStack,
  Button,
  HStack,
  Stack,
} from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';

/* ------------------------------------------------------------------ */
/* Utils                                                              */
/* ------------------------------------------------------------------ */

/** Añade puntos cada 3 dígitos → 5550 ⇒ "5.550" */
const formatThousands = (n) =>
  typeof n === 'number' && !Number.isNaN(n)
    ? n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')
    : 'Sin datos';

/** Devuelve la parte AAAA-MM-DD en local-time, con ceros delante */
const dayKey = (d) =>
  [
    d.getFullYear(),
    (d.getMonth() + 1).toString().padStart(2, '0'),
    d.getDate().toString().padStart(2, '0'),
  ].join('-');

/**
 * Diferencia de pasos:
 *   • último registro del día actual
 *   • último registro del día anterior
 * @param {Array<{ timestamp: string|number|Date, steps: number }>} records
 */
const getDailySteps = (records = []) => {
  if (!records.length) return 0;

  // Orden ascendente por fecha
  const sorted = [...records].sort(
    (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
  );

  const latest = sorted[sorted.length - 1];               // último registro (hoy)
  const todayKey = dayKey(new Date(latest.timestamp));

  let latestYesterday = null;

  // Recorremos hacia atrás hasta encontrar el último registro de AYER
  for (let i = sorted.length - 1; i >= 0; i--) {
    const key = dayKey(new Date(sorted[i].timestamp));
    if (key !== todayKey) {
      latestYesterday = sorted[i];
      break;
    }
  }

  // Si no hay registro de ayer ⇒ 0
  if (!latestYesterday) return 0;

  const diff = latest.steps - latestYesterday.steps;
  return diff >= 0 ? diff : 0; // evita negativos si el contador se reinicia
};

/* ------------------------------------------------------------------ */
/* Componente                                                         */
/* ------------------------------------------------------------------ */

/**
 * @param {object}  props
 * @param {Array<{timestamp: string|number|Date, steps:number}>} props.stepsRecords
 * @param {function} togglePause
 * @param {function} resetSteps
 * @param {boolean}  isPaused
 */
export const ProgressBarSteps = ({
  stepsRecords,
  togglePause,
  resetSteps,
  isPaused,
}) => {
  const { t } = useTranslation();

  // Se recalcula sólo cuando cambian los registros
  const dailySteps = useMemo(() => getDailySteps(stepsRecords), [stepsRecords]);

  const progressValue =
    typeof dailySteps === 'number' && !Number.isNaN(dailySteps)
      ? dailySteps
      : 0;

  return (
    <Stack w="100%" h="100%" justify="center" align="center" spacing={4}>
      {/* Encabezado */}
      <VStack spacing={1}>
        <Text>{t('Diary steps')}</Text>
        <Heading>{formatThousands(dailySteps)}</Heading>
      </VStack>

      {/* Barra de progreso */}
      <VStack spacing={1} w="80%">
        <Progress
          w="100%"
          borderRadius="full"
          colorScheme="teal"
          value={progressValue}
          max={10000}
        />
        <Text fontWeight="bold">
          {t('Objective')} 10.000
        </Text>
      </VStack>

      {/* Botones */}
      <HStack spacing={4} justify="center">
        <Button
          bg={isPaused ? 'red.500' : 'green.500'}
          color="white"
          _hover={{ transform: 'translateY(-2px)', boxShadow: 'lg' }}
          onClick={togglePause}
        >
          {isPaused ? t('Resume') : t('Pause')}
        </Button>
        <Button
          colorScheme="blue"
          _hover={{ transform: 'translateY(-2px)', boxShadow: 'lg' }}
          onClick={resetSteps}
        >
          {t('Reset')}
        </Button>
      </HStack>
    </Stack>
  );
};
