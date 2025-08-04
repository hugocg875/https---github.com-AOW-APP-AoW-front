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

/** Devuelve la parte AAAA-MM-DD en local-time (con ceros delante) */
const dayKey = (d) =>
  [
    d.getFullYear(),
    (d.getMonth() + 1).toString().padStart(2, '0'),
    d.getDate().toString().padStart(2, '0'),
  ].join('-');

/**
 * Devuelve un Date válido, tolerando distintos campos:
 *   • timestamp • createdAt • date
 */
const getRecordDate = (r) =>
  new Date(r.timestamp ?? r.createdAt ?? r.date);

/**
 * 🚧  FASE DE PRUEBA
 *     Mostramos simplemente el valor `steps` del último registro
 *     para verificar que los datos llegan al componente.
 *     label ⇒ 'Last record' (traducible) | 'No data'
 */
const getDailySteps = (records = []) => {
  if (!records.length) return { value: 0, label: 'No data' };

  // Orden ascendente y tomamos el último
  const sorted = [...records].sort(
    (a, b) => getRecordDate(a) - getRecordDate(b),
  );
  const last = sorted[sorted.length - 1];

  return {
    value: Number(last.steps) || 0,
    label: 'Last record',
  };
};

/* ------------------------------------------------------------------ */
/* Componente                                                         */
/* ------------------------------------------------------------------ */

/**
 * @param {object}  props
 * @param {Array<{timestamp?:string, createdAt?:string, steps:number}>} props.stepsRecords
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

  // Recalcula sólo cuando cambian los registros
  const { value: dailySteps, label: dayLabel } = useMemo(
    () => getDailySteps(stepsRecords),
    [stepsRecords],
  );

  const progressValue =
    typeof dailySteps === 'number' && !Number.isNaN(dailySteps)
      ? dailySteps
      : 0;

  return (
    <Stack w="100%" h="100%" justify="center" align="center" spacing={4}>
      {/* Encabezado */}
      <VStack spacing={1}>
        <Text>
          {t('Diary steps')}{' '}
          {dayLabel && dayLabel !== 'No data' ? t(dayLabel) : ''}
        </Text>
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
          {t('Objective')}: 6.000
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
