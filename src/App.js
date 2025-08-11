import { ChakraProvider, extendTheme } from '@chakra-ui/react';
import AppRoutes from './routes/AppRoutes';
import { theme } from './theme/aowTheme';
import './theme/app.css';
import { useSelector } from 'react-redux';
import './i18n';
import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import useSaveRouteToCookie from './hooks/useSaveRouteToCookie';
import { APIProvider } from '@vis.gl/react-google-maps';

function App() {
  const { isSuccess } = useSelector(state => state.auth);
  const navigate = useNavigate();
  const location = useLocation();

  // Guardar ruta cada vez que navegas (hook pro)
  useSaveRouteToCookie();

  // PULL TO REFRESH GLOBAL (solo móviles, seguro)
  useEffect(() => {
    let startY = null;
    let isTouching = false;
    let scrolledEnough = false;

    function isMobileSafari() {
      return (
        /iP(ad|hone|od)/.test(navigator.userAgent) ||
        (navigator.userAgent.includes('Safari') && navigator.userAgent.includes('Mobile'))
      );
    }
    if (!isMobileSafari()) return;

    // Puedes activar para cualquier touch device si quieres
    function handleTouchStart(e) {
      if (window.scrollY === 0) {
        startY = e.touches[0].clientY;
        isTouching = true;
        scrolledEnough = false;
      }
    }

    function handleTouchMove(e) {
      if (!isTouching) return;
      const currentY = e.touches[0].clientY;
      if (currentY - startY > 350 && window.scrollY === 0 && !scrolledEnough) {
        scrolledEnough = true;
        window.location.reload();
      }
    }

    function handleTouchEnd() {
      isTouching = false;
      startY = null;
      scrolledEnough = false;
    }

    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, []);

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
      <APIProvider
        apiKey={process.env.REACT_APP_GOOGLE_MAPS_KEY}
        libraries={['places']}        // Carga única y controlada
        language="es"
        region="ES"
      >
        <AppRoutes />
      </APIProvider>
    </ChakraProvider>
  );
}

export default App;
