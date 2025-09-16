// FRONTEND - src/components/Events/EventSelect.js
import { useEffect, useState } from 'react';
import {
  Box,
  Flex,
  Heading,
  Image,
  SimpleGrid,
  Stack,
  Button,
} from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';
import { getAllEventsNotRead } from '../../services/EventServices';
import { useNavigate } from 'react-router-dom';

const WATCH_EVENT_NAMES = new Set([
  'FALLDOWN',
  'LOW_BATTERY',
  'SHOCK',
  'POWER_OFF',
  'WATCH_REMOVED',
  'WATCH_CONNECTED',
  'WATCH_DISCONNECTED',
  'OXYGEN',
  'BLOOD_PRESSURE',
  'TEMPERATURE',
]);

const BUTTON_EVENT_NAMES = new Set([
  'SOS',
  'EMERGENCY',
  'GEO_FENCE',
]);

export const EventSelect = () => {
  const [hasWatchEvents, setHasWatchEvents] = useState(false);
  const [hasEmergencyButtonEvents, setHasEmergencyButtonEvents] = useState(false);
  const { t } = useTranslation();
  const navigate = useNavigate();

  useEffect(() => {
    let disposed = false;
    const ctrl = new AbortController();

    const normalizeHasWatch = (e) => {
      const assoc =
        e?.SmartWatch ?? e?.Smartwatch ?? e?.SmartWatches ?? null;
      const idHint = e?.watchId != null;
      const byName =
        typeof e?.name === 'string' && WATCH_EVENT_NAMES.has(e.name);
      return Boolean(assoc) || idHint || byName;
    };

    const normalizeHasButton = (e) => {
      const assoc =
        e?.EmergencyButton ?? e?.Emergencybutton ?? e?.EmergencyButtons ?? null;
      const idHint = e?.emergencyButtonId != null;
      const byName =
        typeof e?.name === 'string' && BUTTON_EVENT_NAMES.has(e.name);
      return Boolean(assoc) || idHint || byName;
    };

    const fetchEvents = async () => {
      try {
        const allEvents = await getAllEventsNotRead({ signal: ctrl.signal, silent: true });
        if (disposed) return;
        setHasWatchEvents(allEvents.some(normalizeHasWatch));
        setHasEmergencyButtonEvents(allEvents.some(normalizeHasButton));
      } catch {
        if (!disposed) {
          setHasWatchEvents(false);
          setHasEmergencyButtonEvents(false);
        }
      }
    };

    fetchEvents();
    return () => {
      disposed = true;
      ctrl.abort();
    };
  }, []);

  return (
    <Stack m={{ base: 5, lg: 10 }} spacing={8}>
      <Flex direction="column" align="center" justify="center" minHeight="70vh">
        <Heading mb={10} textAlign="center" size="lg">
          {t('Select device type')}
        </Heading>

        <SimpleGrid columns={{ base: 1, md: 2 }} spacing={40}>
          {/* SMARTWATCH */}
          <Box
            cursor={hasWatchEvents ? 'pointer' : 'not-allowed'}
            onClick={() => hasWatchEvents && navigate('/events/smartwatch')}
            opacity={hasWatchEvents ? 1 : 0.5}
            transition="transform 0.3s, box-shadow 0.3s"
            _hover={
              hasWatchEvents
                ? { transform: 'scale(1.05)', boxShadow: '0 0 15px rgba(0, 0, 0, 0.3)' }
                : {}
            }
            display="flex"
            justifyContent="center"
            borderRadius="10mm"
          >
            <Image
              src={hasWatchEvents ? '/images/watch_on.png' : '/images/watch_off.png'}
              alt="Smartwatch"
              boxSize={{ base: '250px', md: '350px' }}
              borderRadius="10mm"
            />
          </Box>

          {/* EMERGENCY BUTTON */}
          <Box
            cursor={hasEmergencyButtonEvents ? 'pointer' : 'not-allowed'}
            onClick={() => hasEmergencyButtonEvents && navigate('/events/emergency-button')}
            opacity={hasEmergencyButtonEvents ? 1 : 0.5}
            transition="transform 0.3s, box-shadow 0.3s"
            _hover={
              hasEmergencyButtonEvents
                ? { transform: 'scale(1.05)', boxShadow: '0 0 15px rgba(0, 0, 0, 0.3)' }
                : {}
            }
            display="flex"
            justifyContent="center"
            borderRadius="10mm"
          >
            <Image
              src={hasEmergencyButtonEvents ? '/images/token_on.png' : '/images/token_off.png'}
              alt="Emergency Button"
              boxSize={{ base: '250px', md: '350px' }}
              borderRadius="10mm"
            />
          </Box>
        </SimpleGrid>
      </Flex>
    </Stack>
  );
};
