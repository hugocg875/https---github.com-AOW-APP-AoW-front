import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  ReferenceArea,
  Legend,
} from 'recharts';
import { Box, Text } from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';

// === Función de formateo manual ===
function formatThousands(num) {
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export const MiniChart = ({ data = [], dataKey = 'value', stroke = '#38B2AC' }) => (
  <Box w="100%" h="46px" mt={3}>
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 4, right: 0, left: 0, bottom: 4 }}>
        <Line
          type="monotone"
          dataKey={dataKey}
          stroke={stroke}
          strokeWidth={2}
          dot={false}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  </Box>
);

export const VitalChart = ({
  data,
  dataKey,
  title,
  unit,
  color,
  dotSize = 2,
  yMin,
  yMax,
  showLegend = true,
}) => {
  const { t } = useTranslation();

  // Formato para los ticks del eje X (fecha DD/MM)
  const formatTick = (value) => {
    const date = new Date(value);
    const dia = String(date.getDate());
    const mes = date.getMonth();
    const monthsShort = t('monthsShort', { returnObjects: true });
    return `${dia}/${monthsShort[mes]}`;
  };

  // Formato para el eje Y (separador de miles en pasos)
  const formatYAxis = (value) => {
    if (dataKey === 'steps') {
      const num = Number(value);
      return formatThousands(num);
    }
    return value;
  };

  // Filtra valores de temperatura = 0 antes de mapear
  const filteredData =
    dataKey === "temperatura"
      ? data.filter(d => Number(d.temperatura) !== 0)
      : data;

  // Procesar datos para añadir el timestamp como número
  const processedData = data.map(d => {
    const timestamp = new Date(d.createdAt).getTime();
    return {
      ...d,
      timestamp,
    };
  });

  // Etiqueta traducida según la dataKey
  const dataKeyLabel = {
    sistolica: t('Systolic Pressure'),
    heartRate: t('Heart Rate'),
    oxygen: t('Oxygen'),
    temperatura: t('Temperature'),
    steps: t('Steps'),
    bloodPressure: t('Blood Pressure'),
  }[dataKey] || dataKey;

  // CUSTOM TOOLTIP (muestra separador de miles en pasos)
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const hora = payload[0].payload.hora || '';
      // Si estamos mostrando presión arterial (ambas líneas)
      const isBloodPressure = Array.isArray(dataKey) && dataKey.includes('sistolica') && dataKey.includes('diastolica');

      return (
        <Box
          background="white"
          border="2px solid #38B2AC"
          borderRadius="12px"
          p={3}
          boxShadow="lg"
          minW="130px"
          maxW="300px"
        >
          {dataKey !== 'steps' && (
            <Text fontSize="md" fontWeight="bold" color="#38B2AC" mb={1}>
              {t('Hour')}: <span style={{ color: "#222222" }}>{hora}</span>
            </Text>
          )}
          {isBloodPressure ? (
            <>
              <Text fontSize="md" color="#333333" mb={0.5}>
                {t('Systolic')}:&nbsp;
                <Text as="span" fontSize="md" fontWeight="bold" color="#E53E3E">
                  {payload[0]?.payload?.sistolica}
                </Text>
                <Text as="span" fontSize="sm" color="#444444" ml={1}>
                  {unit}
                </Text>
              </Text>
              <Text fontSize="md" color="#333333">
                {t('Diastolic')}:&nbsp;
                <Text as="span" fontSize="md" fontWeight="bold" color="#3182CE">
                  {payload[0]?.payload?.diastolica}
                </Text>
                <Text as="span" fontSize="sm" color="#444444" ml={1}>
                  {unit}
                </Text>
              </Text>
            </>
          ) : (
            <Text fontSize="md" color="#333333" mb={1}>
              {dataKeyLabel}:&nbsp;
              <Text as="span" fontSize="md" fontWeight="bold" color="#222">
                {dataKey === 'steps'
                  ? formatThousands(Number(payload[0].value))
                  : dataKey === 'temperatura'
                    ? Number(payload[0].value).toFixed(1)
                    : payload[0].value}
              </Text>
              <Text as="span" fontSize="sm" color="#444444" ml={1}>
                {unit}
              </Text>
            </Text>
          )}
        </Box>
      );
    }
    return null;
  };

  // ------------------ BANDAS DE COLOR ------------------
  let bands = [];

  // Detecta si estamos graficando presión arterial (ambas líneas)
  const isBloodPressure =
    Array.isArray(dataKey) &&
    dataKey.includes('sistolica') &&
    dataKey.includes('diastolica');

  if (isBloodPressure) {
    // Bandas para presión arterial (sistólica y diastólica)
    bands = [
      { y1: yMin ?? 0, y2: 80, color: 'rgba(229, 62, 62, 0.64)' },
      { y1: 80, y2: 90, color: 'rgba(253, 185, 50, 0.62)' },
      { y1: 90, y2: 120, color: 'rgba(56, 203, 137, 0.57)' },
      { y1: 120, y2: 140, color: 'rgba(253, 185, 50, 0.62)' },
      { y1: 140, y2: yMax, color: 'rgba(229, 62, 62, 0.64)' }
    ];
  } else if (dataKey === 'sistolica') {
    bands = [
      { y1: 90, y2: 120, color: 'rgba(56, 203, 137, 0.57))' },
      { y1: 120, y2: 140, color: 'rgba(253, 185, 50, 0.62)' },
      { y1: yMin ?? 80, y2: 90, color: 'rgba(229, 62, 62, 0.64)' },
      { y1: 140, y2: yMax, color: 'rgba(229, 62, 62, 0.64)' }
    ];
  } else if (dataKey === 'heartRate') {
    bands = [
      { y1: 60, y2: 100, color: 'rgba(56, 203, 137, 0.57)' },
      { y1: 50, y2: 60, color: 'rgba(253, 185, 50, 0.62)' },
      { y1: 100, y2: 120, color: 'rgba(253, 185, 50, 0.62)' },
      { y1: yMin ?? 40, y2: 50, color: 'rgba(229, 62, 62, 0.64)' },
      { y1: 120, y2: typeof yMax === "number" ? yMax : 140, color: 'rgba(229, 62, 62, 0.64)' }
    ];
  } else if (dataKey === 'oxygen') {
    bands = [
      { y1: 95, y2: 100, color: 'rgba(56, 203, 137, 0.57)' },
      { y1: 90, y2: 95, color: 'rgba(253, 185, 50, 0.62)' },
      { y1: yMin ?? 85, y2: 90, color: 'rgba(229, 62, 62, 0.64)' }
    ];
  } else if (dataKey === 'temperatura') {
    bands = [
      { y1: 36.0, y2: 37.2, color: 'rgba(56, 203, 137, 0.57)' },
      { y1: 35.5, y2: 36.0, color: 'rgba(253, 185, 50, 0.62)' },
      { y1: 37.2, y2: 38.0, color: 'rgba(253, 185, 50, 0.62)' },
      { y1: yMin ?? 34, y2: 35.5, color: 'rgba(229, 62, 62, 0.64)' },
      { y1: 38.0, y2: 40.0, color: 'rgba(229, 62, 62, 0.64)' },
      { y1: 40.0, y2: typeof yMax === "number" ? yMax : 42, color: 'rgba(229, 62, 62, 0.64)' }
    ];
  } else if (dataKey === 'steps') {
    bands = [
      { y1: yMin ?? 0, y2: 3000, color: 'rgba(229, 62, 62, 0.64)' },
      { y1: 3000, y2: 7000, color: 'rgba(253, 185, 50, 0.62)' },
      { y1: 7000, y2: typeof yMax === "number" ? yMax : 20000, color: 'rgba(56, 203, 137, 0.57)' }
    ];
  }

  return (
    <Box
      width="100%"
      mb={4}
      p={2}
      background="rgba(0, 0, 0, 0.4)" // Fondo blanco semitransparente
      boxShadow="md"
      style={{
        backdropFilter: "blur(1.5px)",
      }}
    >
      <Text
        fontSize="lg"
        fontWeight="bold"
        mb={2}
        textAlign="left"
        pl={0}
      >
        {/* Puedes mostrar aquí el título de la gráfica si quieres */}
      </Text>
      <ResponsiveContainer width="99%" height={300}>
        <LineChart data={processedData}>
          {/* DIBUJA BANDAS DE COLOR */}
          {bands.map((band, i) => (
            <ReferenceArea
              key={i}
              y1={band.y1}
              y2={band.y2}
              stroke="none"
              fill={band.color}
              ifOverflow="extendDomain"
            />
          ))}
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="timestamp"
            tickFormatter={formatTick}
            type="number"
            domain={['auto', 'auto']}
            scale="time"
            tick={{ fontSize: 11, fill: '#FFF' }}
            axisLine={{ stroke: '#FFF' }}
            tickLine={{ stroke: '#FFF' }}
            padding={{ left: 10, right: 10 }}
          />
          <YAxis
            width={40}
            tick={{ fontSize: 11, fill: '#FFF' }}
            axisLine={{ stroke: '#FFF' }}
            tickLine={{ stroke: '#FFF' }}
            domain={[
              typeof yMin === "number" ? yMin : 0,
              typeof yMax === "number" ? yMax : "auto"
            ]}
            tickFormatter={formatYAxis}
          />
          <Tooltip
            content={<CustomTooltip />}
            wrapperStyle={{ minWidth: '150px', zIndex: 9999 }}
          />
          {Array.isArray(dataKey) ? (
            <>
              <Line
                type="monotone"
                dataKey={dataKey[0]}
                name={t('Systolic')}
                stroke="#DA3085"
                dot={{ r: dotSize }}
                strokeWidth={3}
                activeDot={{ r: dotSize + 2 }}
              />
              <Line
                type="monotone"
                dataKey={dataKey[1]}
                name={t('Diastolic')}
                stroke="#1377d4ff"
                dot={{ r: dotSize }}
                strokeWidth={3}
                activeDot={{ r: dotSize + 2 }}
              />
            </>
          ) : (
            <Line
              type="monotone"
              dataKey={dataKey}
              stroke={color}
              dot={{ r: dotSize }}
              strokeWidth={3}
              activeDot={{ r: dotSize + 2 }}
            />
          )}
          {showLegend && (
            <Legend
              verticalAlign="bottom"
              align="center"
              iconType="plainline"
              height={30}
              wrapperStyle={{
                fontSize: '13px',
                marginTop: '-10px',
                color: '#FFF'
              }}
              formatter={(value) => {
                if (value === 'sistolica') return t('Systolic');
                if (value === 'diastolica') return t('Diastolic');
                return t(value);
              }}
            />
          )}
        </LineChart>
      </ResponsiveContainer>
    </Box>
  );
};
