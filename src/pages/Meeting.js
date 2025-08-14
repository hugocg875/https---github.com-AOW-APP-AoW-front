import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Center, Spinner, Text } from '@chakra-ui/react';

function uaIsMobile() {
  return /Android|webOS|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}

export default function Meeting() {
  const navigate = useNavigate();
  const { search } = useLocation();

  useEffect(() => {
    // 1) Primero buscamos params en la URL (nuevo flujo)
    const url = new URL(window.location.href);
    const p = (k, def='') => url.searchParams.get(k) ?? def;

    // 2) Si no hay params, intentamos localStorage (flujo viejo)
    const meetRoomId = p('room') || localStorage.getItem('meetRoomId');
    if (!meetRoomId) {
      const prev = localStorage.getItem('aow_prev_path') || '/home';
      navigate(prev, { replace: true });
      return;
    }

    // 3) Normalizamos todos los campos
    const meetData = {
      room:            p('room')            || localStorage.getItem('meetRoomId')          || '',
      nick:            p('nick')            || localStorage.getItem('meetNickName')        || '',
      tag:             p('tag')             || localStorage.getItem('meetTag')             || '123456',
      password:        p('password')        || localStorage.getItem('meetPassword')        || '123456',
      username:        p('username')        || localStorage.getItem('meetUsername')        || 'app',
      watchId:         p('watchId')         || localStorage.getItem('meetWatchId')         || '',
      emergencyButtonId: p('emergencyButtonId') || localStorage.getItem('meetEmergencyButtonId') || '',
      type:            p('type')            || localStorage.getItem('meetType')            || 'smartWatch',
      prev:            p('prev')            || localStorage.getItem('aow_prev_path')       || '/home',
    };

    // 4) Guardamos en localStorage porque el HTML legacy lo usa
    localStorage.setItem('meetRoomId', meetData.room);
    localStorage.setItem('meetNickName', meetData.nick);
    localStorage.setItem('meetTag', meetData.tag);
    localStorage.setItem('meetPassword', meetData.password);
    localStorage.setItem('meetUsername', meetData.username);
    localStorage.setItem('meetWatchId', meetData.watchId);
    localStorage.setItem('meetEmergencyButtonId', meetData.emergencyButtonId);
    localStorage.setItem('meetType', meetData.type);
    localStorage.setItem('aow_prev_path', meetData.prev);

    // 5) Elegimos HTML según UA (sin más redirecciones dentro de los HTML)
    const target = uaIsMobile() ? '/mobile/index.html' : '/meeting/index.html';

    // 6) Reenviamos también por querystring (por si el legacy quiere leerlos)
    const qs = new URLSearchParams({
      meetRoomId: meetData.room,
      meetNickName: meetData.nick,
      meetTag: meetData.tag,
      meetPassword: meetData.password,
      meetUsername: meetData.username,
      meetWatchId: meetData.watchId,
      meetEmergencyButtonId: meetData.emergencyButtonId,
      meetType: meetData.type,
    }).toString();

    window.location.replace(`${target}?${qs}`);
  }, [navigate, search]);

  return (
    <Center w="100vw" h="100vh" flexDir="column" gap={3}>
      <Spinner size="xl" />
      <Text>Conectando a la videollamada…</Text>
    </Center>
  );
}
