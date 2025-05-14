// src/hooks/useSaveRouteToCookie.js
import { useLocation } from 'react-router-dom';
import { useEffect } from 'react';

const useSaveRouteToCookie = () => {
	const location = useLocation();

	useEffect(() => {
		document.cookie = `cookiesss=${encodeURIComponent(location.pathname)}; path=/; max-age=86400; SameSite=None; Secure`;
	}, [location.pathname]);
};

export default useSaveRouteToCookie;
