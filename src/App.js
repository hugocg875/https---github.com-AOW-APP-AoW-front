import { ChakraProvider, extendTheme } from '@chakra-ui/react';
import AppRoutes from './routes/AppRoutes';
import { theme } from './theme/awoTheme';
import './theme/app.css';
import { useSelector } from 'react-redux';
import './i18n';
import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import useSaveRouteToCookie from './hooks/useSaveRouteToCookie';

function App() {
  const { isSuccess } = useSelector(state => state.auth);
  const navigate = useNavigate();
  const location = useLocation();

  // Guardar ruta cada vez que navegas (hook pro)
  useSaveRouteToCookie();

  useEffect(() => {
    if (!isSuccess) return;

    const cookies = document.cookie.split(';').reduce((acc, cookie) => {
      const [key, value] = cookie.trim().split('=');
      acc[key] = decodeURIComponent(value);
      return acc;
    }, {});

    const rutaGuardada = cookies.cookiesss;

    const REDIRECT_FROM = ['/', '/login'];
    // Solo redirige desde "/" o "/login" si hay ruta guardada y es diferente y válida
    if (
      rutaGuardada &&
      REDIRECT_FROM.includes(location.pathname) &&
      !REDIRECT_FROM.includes(rutaGuardada) && // No redirige a / ni /login
      location.pathname !== rutaGuardada
    ) {
      navigate(rutaGuardada, { replace: true });
    }
    // Si estás en /users, /home, /loquesea y recargas, te quedas ahí
  }, [isSuccess, navigate, location.pathname]);

  const extendedTheme = extendTheme({
    ...theme,
    styles: {
      global: {
        body: {
          backgroundColor: isSuccess ? 'white' : 'black',
        },
      },
    },
  });

  return (
    <ChakraProvider theme={extendedTheme}>
      <AppRoutes />
    </ChakraProvider>
  );
}

export default App;
