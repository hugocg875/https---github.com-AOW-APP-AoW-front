import React from 'react';
import { useSelector } from 'react-redux';
import { Navigate, Outlet, useLocation } from 'react-router-dom';

/**
 * Guard simple:
 * - No lanza bootstrap ni side-effects.
 * - Si `ready` es false, no hace nada (App ya muestra su loader).
 * - Si `ready` es true y no hay usuario, redirige a /.
 * - Si hay usuario, renderiza la ruta hija (<Outlet/>).
 */
export function PrivateRoute() {
  const { ready, user } = useSelector((s) => s.auth || {});
  const location = useLocation();

  if (!ready) return null;                           // deja que App muestre el loader
  if (!user)  return <Navigate to='/' replace state={{ from: location }} />;

  return <Outlet />;
}

// Export por compatibilidad con tu import en AppRoutes
export { PrivateRoute as default };
