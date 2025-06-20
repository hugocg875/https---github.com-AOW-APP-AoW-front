// src/pages/logout.js
import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { logout } from '../redux/reducers/AuthReducer';
import { Navigate } from 'react-router-dom';

const LogoutPage = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    // Limpieza completa
    localStorage.removeItem('token');
    dispatch(logout());
  }, [dispatch]);

  // Redirige inmediatamente
  return <Navigate to="/" replace />;
};

export default LogoutPage;
