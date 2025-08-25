import { useEffect, useState } from 'react';

/**
 * RechartsProvider carga el módulo 'recharts' una sola vez y entrega sus componentes
 * mediante un render-prop. Evita múltiples React.lazy anidados que pueden dejar
 * los gráficos sin renderizar en ciertas versiones.
 *
 * Uso:
 * <RechartsProvider fallback={null}>
 *   {({ ResponsiveContainer, LineChart, Line, ... }) => ( ... )}
 * </RechartsProvider>
 */
export default function RechartsProvider({ children, fallback = null }) {
  const [mod, setMod] = useState(null);

  useEffect(() => {
    let mounted = true;
    import('recharts')
      .then((m) => {
        if (mounted) setMod(m);
      })
      .catch(() => {
        if (mounted) setMod(null);
      });
    return () => {
      mounted = false;
    };
  }, []);

  if (!mod) return fallback;
  return children(mod);
}
