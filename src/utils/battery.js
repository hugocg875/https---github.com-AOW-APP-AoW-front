// Devuelve color/ícono/valor normalizados para cualquier “paciente” o “watch”

import {
  LuBattery, LuBatteryCharging, LuBatteryFull, LuBatteryMedium
} from 'react-icons/lu';

// Colores que ya usas
export const COLOR_NORMAL = '#85f895ff';
export const COLOR_WARN   = '#ffb84dff';
export const COLOR_DANGER = '#ff0008ea';

// 1) Extracción robusta del porcentaje desde distintas formas de backend
export function readBatteryFromPatient(patient) {
  if (!patient) return { percent: null, isCharging: null, updatedAt: null, source: null };

  const w = patient.SmartWatch || patient.watch || {};
  const v = patient.vitals || patient.lastVitals || {};

  // Intentos por orden de preferencia
  const percent =
    w.powerPercentage ??
    w.lastPowerPercentage ??
    w.batteryPercent ??
    v.battery ??
    null;

  const isCharging =
    w.isCharging ?? w.charging ?? null;

  const updatedAt =
    w.updatedAt || v.updatedAt || patient.updatedAt || null;

  return {
    percent: typeof percent === 'number' ? Math.max(0, Math.min(100, percent)) : null,
    isCharging,
    updatedAt,
    source: w.powerPercentage != null ? 'watch.powerPercentage'
      : w.lastPowerPercentage != null ? 'watch.lastPowerPercentage'
      : w.batteryPercent != null ? 'watch.batteryPercent'
      : v.battery != null ? 'vitals.battery'
      : null
  };
}

// 2) Semáforo
export function colorBattery(n) {
  if (n == null) return COLOR_NORMAL;
  if (n < 20) return COLOR_DANGER;
  if (n < 40) return COLOR_WARN;
  return COLOR_NORMAL;
}

// 3) Icono sugerido según nivel/estado
export function batteryIcon(n, isCharging) {
  if (isCharging) return LuBatteryCharging;
  if (n == null) return LuBattery;
  if (n >= 90) return LuBatteryFull;
  if (n >= 40) return LuBatteryMedium;
  return LuBattery;
}

// 4) Formateo corto
export function formatBattery(n) {
  return n == null ? '—' : `${Math.round(n)}%`;
}
