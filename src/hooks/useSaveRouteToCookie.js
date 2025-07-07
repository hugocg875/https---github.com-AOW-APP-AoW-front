import { useLocation } from 'react-router-dom';
import { useEffect } from 'react';

const useSaveRouteToCookie = () => {
  const location = useLocation();

  useEffect(() => {
    // Guarda la ruta en cookie SIEMPRE que cambie
    if (location.pathname !== '/' && location.pathname !== '/login') {
      // Solo guardamos si NO estamos en la landing ni en login
      const base = `cookiesss=${encodeURIComponent(location.pathname)}; path=/; max-age=86400; SameSite=Lax`;
      const secure = window.location.protocol === 'https:' ? '; Secure' : '';
      document.cookie = base + secure;
    }
    // Si quieres limpiar la cookie en login/logout, hazlo ahí, no aquí
  }, [location.pathname]);
};

export default useSaveRouteToCookie;
