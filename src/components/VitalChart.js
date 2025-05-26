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
import { useTranslation } from 'react-i18next'; // 👈 importar i18n

export const VitalChart = ({ data, dataKey, title, unit, color }) => {
  const { t } = useTranslation();

  const formatTick = (value) => {
    const date = new Date(value);
    const dia = String(date.getDate()).padStart(2, '0');
    const mes = String(date.getMonth() + 1).padStart(2, '0');
    const año = date.getFullYear();
    return `${dia}/${mes}/${año}`;
  };

  const processedData = data.map(d => {
    const [dia, mes, año] = d.horaCompleta.split('/');
    const [hora, minuto] = d.hora.split(':');
    const timestamp = new Date(año, mes - 1, dia, hora, minuto).getTime();

    return {
      ...d,
      timestamp,
    };
  });

  const dataKeyLabel = {
    sistolica: t('Systolic Pressure'),
    heartRate: t('Heart Rate'),
    oxygen: t('Oxygen'),
    temperatura: t('Temperature'),
  }[dataKey] || dataKey;

  return (
    <Box w="100%" h="300px" mb={4}>
      <Text fontSize="lg" fontWeight="bold" mb={2}>
        {title}
      </Text>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={processedData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="timestamp"
            tickFormatter={formatTick}
            type="number"
            domain={['auto', 'auto']}
            scale="time"
          />
          <YAxis />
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
            dot={{ r: 4, fill: color }}
            activeDot={{ r: 6, fill: color }}
          />
        </LineChart>
      </ResponsiveContainer>
    </Box>
  );
};
