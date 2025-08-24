import { useEffect, useRef, useState } from 'react';
import { Box } from '@chakra-ui/react';
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
} from 'recharts';

/* hook tamaño contenedor para evitar width/height 0 */
function useElementSize() {
  const ref = useRef(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const cr = entries[0]?.contentRect;
      if (cr) setSize({ width: cr.width, height: cr.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, ...size };
}

export const MiniChart = ({
  data = [],
  dataKey = 'value',
  stroke = '#38B2AC',
  yDomain,                      // 👈 dominio Y compartido opcional
  xDataKey = 'createdAt',       // 👈 por defecto usamos tus datos (createdAt)
  containerProps = {},          // 👈 para anular mt/h en superposición
}) => {
  const { ref, width, height } = useElementSize();
  return (
    <Box w="100%" h="46px" mt={3} ref={ref} {...containerProps}>
      {width > 0 && height > 0 && (
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={Array.isArray(data) ? data : []} margin={{ top: 4, right: 0, left: 0, bottom: 4 }}>
            <Line type="monotone" dataKey={dataKey} stroke={stroke} strokeWidth={2} dot={false} isAnimationActive={false} />
            <XAxis hide dataKey={xDataKey} />
            <YAxis hide domain={yDomain ?? ['auto', 'auto']} />   {/* 👈 aplica dominio común */}
            <Tooltip wrapperStyle={{ display: 'none' }} />
          </LineChart>
        </ResponsiveContainer>
      )}
    </Box>
  );
};
