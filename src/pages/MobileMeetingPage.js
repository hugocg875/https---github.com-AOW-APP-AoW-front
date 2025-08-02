import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Center, Spinner, Text } from '@chakra-ui/react';

export default function MobileMeetingPage() {
  const navigate = useNavigate();

  useEffect(() => {
    const meetRoomId = localStorage.getItem('meetRoomId');
    if (!meetRoomId) {
      const prev = localStorage.getItem('aow_prev_path') || '/home';
      navigate(prev, { replace: true });
      return;
    }
    // Redirige al HTML legacy móvil
    window.location.replace(`/mobile/index.html?meetRoomId=${meetRoomId}`);
  }, [navigate]);

  return (
    <Center w="100vw" h="100vh" flexDir="column" gap={3}>
      <Spinner size="xl" />
      <Text>Conectando a la videollamada móvil…</Text>
    </Center>
  );
}
