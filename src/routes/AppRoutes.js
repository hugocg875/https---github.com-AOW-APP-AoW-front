// FRONTEND – src/routes/AppRoutes.js

import { memo, lazy, Suspense } from 'react';
import { Routes, Route, Outlet } from 'react-router-dom';
import { Center, Spinner } from '@chakra-ui/react';

// Layout y guard (ligeros, se importan estáticos)
import { LayoutMenu } from '../components/general/LayoutMenu';
import { PrivateRoute as AuthGuard } from './authGuard/auth.guards';

// ---- Cargas diferidas (named exports → wrap a default) ----
const Login = lazy(() =>
  import('../components/Login').then(m => ({ default: m.Login }))
);

const LogoutPage = lazy(() => import('../pages/Logout'));

const Home = lazy(() =>
  import('../pages/Home').then(m => ({ default: m.Home }))
);

const Graphs = lazy(() =>
  import('../pages/Graphs').then(m => ({ default: m.default }))
);

const ViewAllCenters = lazy(() =>
  import('../components/centers/ViewAllCenters').then(m => ({ default: m.ViewAllCenters }))
);

const ViewAllUsers = lazy(() =>
  import('../components/users/ViewAllUsers').then(m => ({ default: m.ViewAllUsers }))
);

const ViewAllDevices = lazy(() =>
  import('../components/watch/ViewAllDevices').then(m => ({ default: m.ViewAllDevices }))
);

const ViewAllCameras = lazy(() =>
  import('../components/cameras/ViewAllCameras').then(m => ({ default: m.ViewAllCameras }))
);

const ViewAllEmergencyButtons = lazy(() =>
  import('../components/emergencyButton/ViewAllEmergencyButtons').then(m => ({ default: m.ViewAllEmergencyButtons }))
);

const EventSelect = lazy(() =>
  import('../components/events/EventSelect').then(m => ({ default: m.EventSelect }))
);

const SmartwatchEvents = lazy(() =>
  import('../components/events/subcomponents/SmartwatchEvents').then(m => ({ default: m.SmartwatchEvents }))
);

const EmergencyButtonEvents = lazy(() =>
  import('../components/events/subcomponents/EmergencyButtonEvents')
);

const ViewAllPatients = lazy(() =>
  import('../components/patients/ViewAllPatients').then(m => ({ default: m.ViewAllPatients }))
);

const Meeting = lazy(() => import('../pages/Meeting'));

const PageError = lazy(() =>
  import('../components/general/PageError').then(m => ({ default: m.PageError }))
);

// Envoltura para privadas con menú
const PrivateShell = () => (
  <LayoutMenu>
    <Outlet />
  </LayoutMenu>
);

// eslint-disable-next-line react/display-name
const AppRoutes = memo(() => {
  return (
    <Suspense
      fallback={
        <Center minH="60vh">
          <Spinner thickness="3px" speed="0.65s" />
        </Center>
      }
    >
      <Routes>
        {/* Públicas */}
        <Route path="/" element={<Login />} />
        <Route path="/logout" element={<LogoutPage />} />

        {/* Privadas */}
        <Route element={<AuthGuard />}>
          <Route element={<PrivateShell />}>
            <Route path="/home" element={<Home />} />
            <Route path="/graphs" element={<Graphs />} />
            <Route path="/patients" element={<ViewAllPatients />} />
            <Route path="/users" element={<ViewAllUsers />} />
            <Route path="/centers" element={<ViewAllCenters />} />
            <Route path="/smartwatches" element={<ViewAllDevices />} />
            <Route path="/cameras" element={<ViewAllCameras />} />
            <Route path="/emergencybuttons" element={<ViewAllEmergencyButtons />} />
            <Route path="/events" element={<EventSelect />} />
            <Route path="/events/smartwatch" element={<SmartwatchEvents />} />
            <Route path="/events/emergency-button" element={<EmergencyButtonEvents />} />
            <Route path="/meeting" element={<Meeting />} />
          </Route>
        </Route>

        {/* Fallback */}
        <Route path="*" element={<PageError />} />
      </Routes>
    </Suspense>
  );
});

AppRoutes.displayName = 'AppRoutes';
export default AppRoutes;
