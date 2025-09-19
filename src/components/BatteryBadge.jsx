import React from 'react';
import { Box, HStack, Icon, Text, Tooltip } from '@chakra-ui/react';
import { batteryIcon, colorBattery, formatBattery } from '../utils/battery';

// Pequeño visual reutilizable (icono + porcentaje)
export default function BatteryBadge({ percent, isCharging, showLabel = true, size = { base: 6, md: 7 } }) {
  const IconComp = batteryIcon(percent, isCharging);
  const color = colorBattery(percent);

  return (
    <Tooltip label={isCharging ? 'Cargando' : 'Batería'} hasArrow>
      <HStack spacing={2}>
        <Icon as={IconComp} boxSize={size} color={color} />
        {showLabel && (
          <Text color={color} fontSize="sm" whiteSpace="nowrap">
            {formatBattery(percent)}
          </Text>
        )}
      </HStack>
    </Tooltip>
  );
}
