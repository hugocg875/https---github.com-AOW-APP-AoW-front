// src/pages/Meeting.js
import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Center, Spinner, Text } from '@chakra-ui/react';

/**
 * Página puente:
 * - Lee datos de la URL (?room=...&nick=...&...)
 * - Los guarda en localStorage para el legacy
 * - Redirige directamente al HTML correcto (desktop o mobile)
 *
 * Acepta tanto "room" como "meetRoomId" por compatibilidad.
 */
export default function Meeting() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    try {
      const params = new URLSearchParams(location.search);

      // Compat: aceptar room o meetRoomId
      const room = params.get('room') || params.get('meetRoomId') || '';
      const nick = params.get('nick') || '';
      const tag = params.get('tag') || '';
      const password = params.get('password') || '';
      const watchId = params.get('watchId') || '';
      const emergencyButtonId = params.get('emergencyButtonId') || '';
      const username = params.get('username') || 'app';
      const type = params.get('type') || ''; // 'smartWatch' | 'emergencyButton'
      const prev = params.get('prev') || localStorage.getItem('aow_prev_path') || '/home';

      // Si no hay sala, volver atrás/home
      if (!room) {
        navigate(prev || '/home', { replace: true });
        return;
      }

      // Persistimos en localStorage para el stack legacy
      // (mantenemos las mismas claves que usabas antes)
      localStorage.setItem('meetRoomId', room);
      localStorage.setItem('meetNickName', nick || room);
      localStorage.setItem('meetTag', tag || '123456');
      localStorage.setItem('meetPassword', password || '123456');
      localStorage.setItem('meetUsername', username || 'app');
      localStorage.setItem('meetDeviceType', type || '');
      localStorage.setItem('aow_prev_path', prev);

      if (watchId) localStorage.setItem('meetWatchId', watchId);
      else localStorage.removeItem('meetWatchId');

      if (emergencyButtonId) localStorage.setItem('meetEmergencyButtonId', emergencyButtonId);
      else localStorage.removeItem('meetEmergencyButtonId');

      // Detección simple de móvil
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry/i.test(navigator.userAgent);

      // Redirigimos directamente al índice correspondiente
      const encodedRoom = encodeURIComponent(room);
      const target = isMobile
        ? `/mobile/index.html?meetRoomId=${encodedRoom}`
        : `/meeting/index.html?meetRoomId=${encodedRoom}`;

      // Importante: usar location.replace para salir del stack de React Router
      window.location.replace(target);
    } catch (_err) {
      // En caso de cualquier fallo, vuelve a home
      const prev = localStorage.getItem('aow_prev_path') || '/home';
      navigate(prev, { replace: true });
    }
  }, [location.search, navigate]);

  return (
    <Center w="100vw" h="100vh" flexDir="column" gap={3}>
      <Spinner size="xl" />
      <Text>Conectando a la videollamada…</Text>
    </Center>
  );
}
