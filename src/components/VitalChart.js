import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { Box, Text } from '@chakra-ui/react';
import { useTranslation } from 'react-i18next'; // Importar i18n para traducción

/**
 * Componente VitalChart
 * Renderiza una gráfica temporal con puntos de tamaño configurable.
 *
 * @param {Array} data - Datos a graficar.
 * @param {string} dataKey - Clave del dato a graficar.
 * @param {string} title - Título de la gráfica.
 * @param {string} unit - Unidad del dato.
 * @param {string} color - Color de la línea y puntos.
 * @param {number} dotSize - Tamaño de los puntos en la gráfica.
 */
export const VitalChart = ({
  data,
  dataKey,
  title,
  unit,
  color,
  dotSize = 2, // Valor por defecto, cámbialo aquí si quieres otro por defecto
}) => {
  const { t, i18n } = useTranslation();

  // // Formato para los ticks del eje X (fecha DD/MM/YYYY)
  // const formatTick = (value) => {
  //   const date = new Date(value);
  //   const dia = String(date.getDate()).padStart(2, '0');
  //   const mes = String(date.getMonth() + 1).padStart(2, '0');
  //   const año = date.getFullYear();
  //   return `${dia}/${mes}/${año}`;
  // };

  // Nuevo formato DD/mes-corto traducible
  const formatTick = (value) => {
    const date = new Date(value);
    const dia = String(date.getDate());
    const mes = date.getMonth();
    const monthsShort = t('monthsShort', { returnObjects: true });
    return `${dia}/${monthsShort[mes]}`;
  };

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
    pasos: t('Steps'),
    bloodPressure: t('Blood Pressure'),
  }[dataKey] || dataKey;

  return (
    <Box width="100%" mb={4} p={0}>
      <Text
        fontSize="lg"
        fontWeight="bold"
        mb={2}
        textAlign="left" // <-- alineación izquierda explícita
        pl={0} // <-- elimina cualquier padding lateral
      >
        {title}
      </Text>
      <ResponsiveContainer width="99%" height={300}>
        <LineChart data={processedData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="timestamp"
            tickFormatter={formatTick}
            type="number"
            domain={['auto', 'auto']}
            scale="time"
            tick={{ fontSize: 11 }} // fuente pequeña para eje X
            axisLine={{ stroke: '#999' }}
            tickLine={{ stroke: '#999' }}
            padding={{ left: 10, right: 10 }}
          />
          <YAxis width={20}
            tick={{ fontSize: 11 }}
            axisLine={{ stroke: '#999' }}
            tickLine={{ stroke: '#999' }}
          />
          <Tooltip
            formatter={(value) => [`${dataKeyLabel} : ${value} ${unit}`]}
            labelFormatter={(_, payload) => `${t('Hour')}: ${payload?.[0]?.payload?.hora || ''}`}
            contentStyle={{
              fontSize: '0.75em',
              backgroundColor: 'white',
              border: '1px solid #ccc',
              borderRadius: '0.25em',
            }}
            labelStyle={{ fontSize: '0.7em' }}
            itemStyle={{ fontSize: '0.7em' }}
          />
          <Line
            type="monotone"
            dataKey={dataKey}
            stroke={color}
            strokeWidth={2}
            dot={{ r: dotSize, fill: color }}
            activeDot={{ r: dotSize + 2, fill: color }}
          />
        </LineChart>
      </ResponsiveContainer>
    </Box>
  );
};
