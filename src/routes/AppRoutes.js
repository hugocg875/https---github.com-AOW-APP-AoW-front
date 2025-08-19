import { memo } from 'react';
import { Routes, Route, Outlet } from 'react-router-dom';

import { Login } from '../components/Login';
import LogoutPage from '../pages/Logout';

import { Home } from '../pages/Home';
import { ViewAllCenters } from '../components/centers/ViewAllCenters';
import { ViewAllUsers } from '../components/users/ViewAllUsers';
import { ViewAllDevices } from '../components/watch/ViewAllDevices';
import { ViewAllCameras } from '../components/cameras/ViewAllCameras';
import { ViewAllEmergencyButtons } from '../components/emergencyButton/ViewAllEmergencyButtons';
import { EventSelect } from '../components/events/EventSelect';
import { ViewAllPatients } from '../components/patients/ViewAllPatients';

import Meeting from '../pages/Meeting';

import { LayoutMenu } from '../components/general/LayoutMenu';
import { PageError } from '../components/general/PageError';

// ⬅️ usa la exportación real y aliásala a AuthGuard
import { PrivateRoute as AuthGuard } from './authGuard/auth.guards';

/**
 * Envoltura para las rutas privadas que añade el LayoutMenu.
 * Usa <Outlet /> para renderizar la ruta hija activa.
 */
const PrivateShell = () => (
  <LayoutMenu>
    <Outlet />
  </LayoutMenu>
);

// eslint-disable-next-line react/display-name
const AppRoutes = memo(() => {
  return (
    <Routes>
      {/* Públicas */}
      <Route path='/' element={<Login />} />
      <Route path='/logout' element={<LogoutPage />} />

      {/* Privadas (protegidas por AuthGuard) */}
      <Route element={<AuthGuard />}>
        {/* Layout solo para las privadas */}
        <Route element={<PrivateShell />}>
          <Route path='/home' element={<Home />} />
          <Route path='/patients' element={<ViewAllPatients />} />
          <Route path='/users' element={<ViewAllUsers />} />
          <Route path='/centers' element={<ViewAllCenters />} />
          <Route path='/smartwatches' element={<ViewAllDevices />} />
          <Route path='/cameras' element={<ViewAllCameras />} />
          <Route path='/emergencybuttons' element={<ViewAllEmergencyButtons />} />
          <Route path='/events' element={<EventSelect />} />
          <Route path='/meeting' element={<Meeting />} />
        </Route>
      </Route>

      {/* Fallback */}
      <Route path='*' element={<PageError />} />
    </Routes>
  );
});

AppRoutes.displayName = 'AppRoutes';
export default AppRoutes;
