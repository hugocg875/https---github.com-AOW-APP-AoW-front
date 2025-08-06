import { useMemo } from 'react';
import {
  Stack,
  Flex,
  VStack,
  HStack,
  Text,
  Heading,
  Progress,
  Image,
  Button,
  Box,
} from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';
import { MiniChart } from '../../../../MiniChart';

/* ------------------------------------------------------------------ */
/* Utils                                                              */
/* ------------------------------------------------------------------ */

// Añade puntos como separador de miles → 5550 ⇒ "5.550"
const formatThousands = (n) =>
  typeof n === 'number' && !Number.isNaN(n)
    ? n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')
    : '—';

const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** Devuelve un Date válido a partir de distintos campos comunes */
const getRecordDate = (r) => new Date(r.timestamp ?? r.createdAt ?? r.date);

// ---------------------------- PASOS --------------------------------
// Devuelve: hoy, ayer, total7d, trend (últimos 7 días ordenados)
const getStepsStats = (vitalsArray = []) => {
  const now = new Date();
  const todayYMD = now.toISOString().slice(0, 10);
  const yesterday = new Date(now); yesterday.setDate(now.getDate() - 1);
  const yestYMD = yesterday.toISOString().slice(0, 10);
  const weekAgoTs = now.getTime() - ONE_WEEK_MS;

  // Solo registros de los últimos 7 días con steps válidos
  const ordered = vitalsArray
    .filter(
      v => v.steps !== undefined && v.steps !== null && v.steps !== '' &&
            new Date(v.createdAt).getTime() >= weekAgoTs,
    )
    .map(v => ({ steps: Number(v.steps), createdAt: new Date(v.createdAt) }))
    .sort((a, b) => a.createdAt - b.createdAt);

  if (!ordered.length) return { today: 0, yesterday: 0, total7d: 0, trend: [] };

  // Agrupar por día -> último valor del día (el más representativo)
  const lastByDay = {};
  ordered.forEach(r => {
    const ymd = r.createdAt.toISOString().slice(0, 10);
    lastByDay[ymd] = r.steps;
  });

  const stepsToday = lastByDay[todayYMD] ?? 0;
  const stepsYesterday = lastByDay[yestYMD] ?? 0;

  // Calcular total caminado en los últimos 7 días como sumatorio de diferencias entre días consecutivos
  let total7d = 0;
  const dayKeys = Object.keys(lastByDay).sort(); // asc
  for (let i = 1; i < dayKeys.length; i++) {
    total7d += Math.max(0, (lastByDay[dayKeys[i]] ?? 0) - (lastByDay[dayKeys[i - 1]] ?? 0));
  }

  return {
    today: stepsToday,
    yesterday: stepsYesterday,
    total7d,
    trend: ordered,
  };
};

/* ------------------------------------------------------------------ */
/* Componente                                                         */
/* ------------------------------------------------------------------ */

/**
 * Muestra estadísticas diarias de pasos + barra de progreso + controles.
 * @param {object}  props
 * @param {Array<{timestamp?:string, createdAt?:string, date?:string, steps:number}>} props.stepsRecords
 * @param {() => void} props.togglePause
 * @param {() => void} props.resetSteps
 * @param {boolean}  props.isPaused
 */
export const ProgressBarSteps = ({ stepsRecords = [], togglePause, resetSteps, isPaused }) => {
  const { t } = useTranslation();

  // Memoizamos para evitar cálculos caros en cada render
  const stats = useMemo(() => getStepsStats(stepsRecords), [stepsRecords]);
  const progressValue = typeof stats.today === 'number' ? stats.today : 0;

  return (
    <Stack w="100%" h="100%" spacing={4} justify="center" align="center">
      {/* Encabezado con icono + pasos de hoy */}
      <Flex align="flex-start" w="100%" px={2}>
        <Image src="/steps.png" alt="Steps" boxSize="40px" mt={1} objectFit="contain" />
        <Box ml={3}>
          <Flex align="flex-end">
            <Heading size="lg" lineHeight={1}>
              {formatThousands(stats.today)}
            </Heading>
            <Text ml={1} mb={1} fontSize="md">
              {t('steps')}
            </Text>
          </Flex>
          <Text fontSize="md" mt={-1}>
            {t('Steps today')}
          </Text>
        </Box>
      </Flex>

      {/* Barra de progreso hacia objetivo */}
      <VStack spacing={1} w="90%">
        <Progress borderRadius="full" colorScheme="teal" w="100%" value={progressValue} max={10000} />
        <Text fontWeight="normal">
          {t('Objective')}: 10.000
        </Text>
      </VStack>

      {/* Estadísticas adicionales */}
      <HStack spacing={8} w="100%" px={4} justify="space-between">
        {/* Ayer */}
        <VStack spacing={0} align="flex-start">
          <Text fontWeight="bold">{formatThousands(stats.yesterday)}</Text>
          <Text fontSize="sm" color="whiteAlpha.800">
            {t('Yesterday')}
          </Text>
        </VStack>
        {/* Últimos 7 días */}
        <VStack spacing={0} align="flex-start">
          <Text fontWeight="bold">{formatThousands(stats.total7d)}</Text>
          <Text fontSize="sm" color="whiteAlpha.800">
            {t('Last 7 days')}
          </Text>
        </VStack>
      </HStack>

      {/* Mini‑gráfica de tendencia */}
      <Box w="100%" pt={2} pb={0}>
        <MiniChart data={stats.trend} dataKey="steps" stroke="#E56E1C" height={40} />
      </Box>

      {/* Controles */}
      <HStack spacing={4} pt={1}>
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
