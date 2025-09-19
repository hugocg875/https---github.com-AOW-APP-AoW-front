// src/utils/battery.js
import {
  TbBatteryVerticalOff,
  TbBatteryVertical,
  TbBatteryVertical1,
  TbBatteryVertical2,
  TbBatteryVertical3,
  TbBatteryVertical4,
  TbBatteryVerticalFilled,
} from "react-icons/tb";

// (mantén COLOR_NORMAL / WARN / DANGER como los tengas)
export function batteryIcon(percent, isOnline) {
  // Apagado / desconectado
  if (!isOnline) return TbBatteryVerticalOff;
  if (percent == null) return TbBatteryVerticalOff;

  // Rangos pedidos
  if (percent <= 15) return TbBatteryVertical;        // 0–15%
  if (percent <= 40) return TbBatteryVertical1;       // 16–40%
  if (percent <= 60) return TbBatteryVertical2;       // 41–60%
  if (percent <= 80) return TbBatteryVertical3;       // 61–80%
  if (percent <= 95) return TbBatteryVertical4;       // 81–95%
  return TbBatteryVerticalFilled;                     // 96–100%
}
