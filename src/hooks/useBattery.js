import { useEffect, useRef, useState, useCallback } from 'react';
import { readBatteryFromPatient } from '../utils/battery';

// Hook genérico: lee batería de un paciente y refresca cada X ms.
// Si en el futuro tienes un endpoint específico, pásale un fetcher opcional.
export default function useBattery({ patient, intervalMs = 30_000, fetcher } = {}) {
  const [state, setState] = useState(() => readBatteryFromPatient(patient));
  const timer = useRef(null);

  const load = useCallback(async () => {
    // 1) si hay fetcher (p.ej. por IMEI) úsalo
    if (typeof fetcher === 'function') {
      try {
        const remote = await fetcher(patient);
        if (remote && typeof remote.percent === 'number') {
          setState({
            percent: Math.max(0, Math.min(100, remote.percent)),
            isCharging: !!remote.isCharging,
            updatedAt: remote.updatedAt || null,
            source: remote.source || 'remote'
          });
          return;
        }
      } catch (e) {
        console.warn('useBattery fetcher error', e);
      }
    }
    // 2) fallback: leer del objeto paciente
    setState(readBatteryFromPatient(patient));
  }, [patient, fetcher]);

  useEffect(() => {
    let disposed = false;
    const run = async () => { if (!disposed) await load(); };
    run();

    const onVis = () => {
      if (document.hidden) {
        if (timer.current) { clearInterval(timer.current); timer.current = null; }
      } else {
        run();
        if (!timer.current) timer.current = setInterval(run, intervalMs);
      }
    };

    if (!document.hidden) {
      timer.current = setInterval(run, intervalMs);
    }

    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('focus', run);

    return () => {
      disposed = true;
      if (timer.current) clearInterval(timer.current);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('focus', run);
    };
  }, [load, intervalMs]);

  return state; // { percent, isCharging, updatedAt, source }
}
