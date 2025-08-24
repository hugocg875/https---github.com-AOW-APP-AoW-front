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

/* ---------- util ---------- */
function formatThousands(n) {
  const x = Number(n);
  return Number.isFinite(x) ? x.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') : String(n ?? '');
}

/* Normaliza datos y garantiza timestamp numérico + alias de campos */
function normalizeData(data, dataKey) {
  const arr = Array.isArray(data) ? data : [];
  return arr.map((item) => {
    const created = item.timestamp ?? item.createdAt ?? item.date ?? item.datetime;
    const rec = {
      ...item,
      timestamp: created ? new Date(created).getTime() : undefined,
    };

    const isBP =
      dataKey === 'bloodPressure' ||
      (Array.isArray(dataKey) && dataKey.includes('sistolica') && dataKey.includes('diastolica'));

    if (isBP) {
      let bp = item.bloodPressure ?? item.bp ?? null;
      if (typeof bp === 'string') { try { bp = JSON.parse(bp); } catch {} }
      const sys = Number(item.sistolica ?? item.systolic ?? bp?.systolic ?? bp?.bloodPressure1 ?? bp?.SYSTOLIC);
      const dia = Number(item.diastolica ?? item.diastolic ?? bp?.diastolic ?? bp?.bloodPressure2 ?? bp?.DIASTOLIC);
      if (Number.isFinite(sys)) rec.sistolica = sys;
      if (Number.isFinite(dia)) rec.diastolica = dia;
    }

    const hr   = Number(item.heartRate   ?? item.hr   ?? item.pulse);
    const temp = Number(item.temperatura ?? item.temperature ?? item.temp);
    const spo2 = Number(item.oxygen      ?? item.spo2 ?? item.o2 ?? item.SpO2);
    const st   = Number(item.steps       ?? item.step);

    if (Number.isFinite(hr))   rec.heartRate   = hr;
    if (Number.isFinite(temp)) rec.temperatura = temp;
    if (Number.isFinite(spo2)) rec.oxygen      = spo2;
    if (Number.isFinite(st))   rec.steps       = st;

    return rec;
  });
}

export const VitalChart = ({
  data,
  dataKey,        // string | string[]
  unit,
  color,
  dotSize = 2,
  yMin,
  yMax,
  showLegend = true,
}) => {
  const { t } = useTranslation();
  const safeData = normalizeData(data, dataKey);

  const formatTick = (value) => {
    const d = new Date(value);
    const dia = String(d.getDate());
    const mes = d.getMonth();
    const monthsShort = t('monthsShort', { returnObjects: true }) || ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
    return `${dia}/${monthsShort?.[mes] ?? mes + 1}`;
  };

  const formatYAxis = (v) => (Array.isArray(dataKey) ? v : (dataKey === 'steps' ? formatThousands(v) : v));

  const isBP =
    dataKey === 'bloodPressure' ||
    (Array.isArray(dataKey) && dataKey.includes('sistolica') && dataKey.includes('diastolica'));

  const bands = (() => {
    if (isBP) {
      return [
        { y1: yMin ?? 30, y2: 60,  color: 'rgba(229,62,62,0.10)' },
        { y1: 60,  y2: 90,  color: 'rgba(253,186,50,0.15)' },
        { y1: 90,  y2: 120, color: 'rgba(56,203,137,0.12)' },
        { y1: 120, y2: yMax ?? 200, color: 'rgba(229,62,62,0.10)' },
      ];
    }
    if (dataKey === 'oxygen') {
      return [
        { y1: 95, y2: 100, color: 'rgba(56,203,137,0.12)' },
        { y1: 90, y2: 95,  color: 'rgba(253,186,50,0.15)' },
        { y1: yMin ?? 85, y2: 90,  color: 'rgba(229,62,62,0.10)' },
      ];
    }
    if (dataKey === 'temperatura') {
      return [
        { y1: 36.0, y2: 37.2, color: 'rgba(56,203,137,0.12)' },
        { y1: 35.5, y2: 36.0, color: 'rgba(253,186,50,0.15)' },
        { y1: 37.2, y2: 38.0, color: 'rgba(253,186,50,0.15)' },
        { y1: yMin ?? 34, y2: 35.5, color: 'rgba(229,62,62,0.10)' },
        { y1: 38.0, y2: yMax ?? 42, color: 'rgba(229,62,62,0.10)' },
      ];
    }
    if (dataKey === 'steps') {
      return [
        { y1: yMin ?? 0, y2: 3000,  color: 'rgba(229,62,62,0.10)' },
        { y1: 3000,     y2: 7000,  color: 'rgba(253,186,50,0.15)' },
        { y1: 7000,     y2: yMax ?? 20000, color: 'rgba(56,203,137,0.12)' },
      ];
    }
    return [];
  })();

  const series = isBP ? ['sistolica', 'diastolica'] : (Array.isArray(dataKey) ? dataKey : [dataKey]);

  const CustomTooltip = ({ active, payload }) => {
    if (!active || !payload || !payload.length) return null;
    const p = payload[0];
    const hora = p?.payload?.hora || '';
    return (
      <Box background="white" border="2px solid #38B2AC" borderRadius="12px" p={3} boxShadow="lg" minW="130px" maxW="300px">
        {dataKey !== 'steps' && (
          <Text fontSize="md" fontWeight="bold" color="#38B2AC" mb={1}>
            {t('Hour')}: <span style={{ color: '#222' }}>{hora}</span>
          </Text>
        )}
        {isBP ? (
          <>
            <Text fontSize="md" color="#333" mb={0.5}>
              {t('Systolic')}: <Text as="span" fontWeight="bold" color="#E53E3E">{p?.payload?.sistolica ?? '--'}</Text> <Text as="span" fontSize="sm" color="#444" ml={1}>{unit}</Text>
            </Text>
            <Text fontSize="md" color="#333">
              {t('Diastolic')}: <Text as="span" fontWeight="bold" color="#3182CE">{p?.payload?.diastolica ?? '--'}</Text> <Text as="span" fontSize="sm" color="#444" ml={1}>{unit}</Text>
            </Text>
          </>
        ) : (
          <Text fontSize="md" color="#333">
            {t('Value')}: <Text as="span" fontWeight="bold" color="#1A202C">{p?.value ?? '--'}</Text> {unit && <Text as="span" fontSize="sm" color="#444" ml={1}>{unit}</Text>}
          </Text>
        )}
      </Box>
    );
  };

  return (
    <Box width="100%" mb={0} p={2} background="white" boxShadow="md" style={{ backdropFilter: 'blur(1.5px)' }}>
      <Text fontSize="lg" fontWeight="bold" mb={2} textAlign="left" pl={0} />
      <ResponsiveContainer width="99%" height={300}>
        <LineChart data={safeData}>
          {bands.map((b, i) => (
            <ReferenceArea key={i} y1={b.y1} y2={b.y2} stroke="none" fill={b.color} ifOverflow="extendDomain" />
          ))}
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="timestamp"
            type="number"
            domain={['auto','auto']}
            scale="time"
            tickFormatter={formatTick}
            tick={{ fontSize: 11 }}
            axisLine={{ stroke: '#999' }}
            tickLine={{ stroke: '#999' }}
            padding={{ left: 10, right: 10 }}
          />
          <YAxis
            width={40}
            tick={{ fontSize: 11 }}
            axisLine={{ stroke: '#999' }}
            tickLine={{ stroke: '#999' }}
            domain={[ typeof yMin === 'number' ? yMin : 'auto', typeof yMax === 'number' ? yMax : 'auto' ]}
            tickFormatter={formatYAxis}
          />
          <Tooltip content={<CustomTooltip />} wrapperStyle={{ minWidth: '150px', zIndex: 9999 }} />
          {isBP
            ? (
              <>
                <Line type="monotone" dataKey="sistolica"  name={t('Systolic')}  stroke="#E53E3E" dot={{ r: dotSize }} strokeWidth={2} activeDot={{ r: dotSize + 2 }} />
                <Line type="monotone" dataKey="diastolica" name={t('Diastolic')} stroke="#3182CE" dot={{ r: dotSize }} strokeWidth={2} activeDot={{ r: dotSize + 2 }} />
              </>
            )
            : series.map((k, idx) => (
              <Line key={k} type="monotone" dataKey={k} stroke={idx === 0 ? color : '#3182CE'} dot={{ r: dotSize }} strokeWidth={2} activeDot={{ r: dotSize + 2 }} />
            ))
          }
          {showLegend && (
            <Legend
              verticalAlign="bottom"
              align="center"
              iconType="plainline"
              height={30}
              wrapperStyle={{ fontSize: '13px', marginTop: '-10px' }}
              formatter={(val) => (val === 'sistolica' ? t('Systolic') : val === 'diastolica' ? t('Diastolic') : t(val))}
            />
          )}
        </LineChart>
      </ResponsiveContainer>
    </Box>
  );
};
