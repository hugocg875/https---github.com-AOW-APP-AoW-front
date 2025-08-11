import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { Provider } from 'react-redux';
import { store } from './redux/store/store';
import * as serviceWorkerRegistration from './serviceWorkerRegistration';
import './setupAxios';

// ----------------- Cookie login -----------------
import axios from 'axios';
import { API_ROUTE } from './data/CONSTANTS';
import { PwaInstallProvider } from './hooks/PwaInstallContext'; // <-- Añadido aquí
axios.defaults.withCredentials = true;
axios.defaults.baseURL = API_ROUTE;
// ------------------------------------------------

const container = document.getElementById('root');
const root = ReactDOM.createRoot(container);

root.render(
  <BrowserRouter
    future={{
      v7_startTransition: true,
      v7_relativeSplatPath: true,
    }}
  >
    <Provider store={store}>
      <PwaInstallProvider>
        <App />
      </PwaInstallProvider>
    </Provider>
  </BrowserRouter>
);

// ----------------- SERVICE WORKER -----------------
serviceWorkerRegistration.register({
  onUpdate: async (registration) => {
    if (registration && registration.waiting) {
      await registration.unregister();
      registration.waiting.postMessage({ type: 'SKIP_WAITING' });
      window.location.reload();
    }
  },
});
