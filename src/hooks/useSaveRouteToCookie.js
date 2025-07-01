// src/hooks/useSaveRouteToCookie.js
import { useLocation } from 'react-router-dom';
import { useEffect } from 'react';

const useSaveRouteToCookie = () => {
	const location = useLocation();

        useEffect(() => {
                const base = `cookiesss=${encodeURIComponent(location.pathname)}; path=/; max-age=86400; SameSite=Lax`;
                const secure = window.location.protocol === 'https:' ? '; Secure' : '';
                document.cookie = base + secure;
        }, [location.pathname]);
};

export default useSaveRouteToCookie;
