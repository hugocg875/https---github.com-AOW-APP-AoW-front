import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Center, Spinner, Text } from '@chakra-ui/react';

export default function Meeting() {
  const navigate = useNavigate();

  useEffect(() => {
    // DEBUG: puedes activar para ver qué hay en localStorage
    // console.log('DEBUG localStorage:', {...localStorage});

    const meetRoomId = localStorage.getItem('meetRoomId');
    if (!meetRoomId) {
      // Si faltan datos, vuelve a la página anterior o home
      const prev = localStorage.getItem('aow_prev_path') || '/home';
      navigate(prev, { replace: true });
      return;
    }
    // Redirige al HTML legacy (ajusta la ruta si tu index.html está en otra carpeta)
    window.location.replace(`/meeting/index.html?meetRoomId=${meetRoomId}`);
  }, [navigate]);

  return (
    <Center w="100vw" h="100vh" flexDir="column" gap={3}>
      <Spinner size="xl" />
      <Text>Conectando a la videollamada…</Text>
    </Center>
  );
}
