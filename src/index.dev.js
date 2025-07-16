import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { Provider } from 'react-redux';
import { store } from './redux/store/store';
import * as serviceWorkerRegistration from './serviceWorkerRegistration';
import { PwaInstallProvider } from './hooks/PwaInstallContext'; // <-- Añadido aquí


// ----------------- Cookie login -----------------
import axios from 'axios';
axios.defaults.withCredentials = true;
axios.defaults.baseURL = 'https://api-dev-developers.angelsonwatch.com';
// ------------------------------------------------

const container = document.getElementById('root');
const root = ReactDOM.createRoot(container);

root.render(
	<BrowserRouter>
		<Provider store={store}>
			<PwaInstallProvider> {/* <-- ENVOLVER AQUÍ */}
				<App />
			</PwaInstallProvider>
		</Provider>
	</BrowserRouter>
);

// ----------------- SERVICE WORKER -----------------
serviceWorkerRegistration.register({
	onUpdate: async registration => {
		if (registration && registration.waiting) {
			await registration.unregister();
			registration.waiting.postMessage({ type: 'SKIP_WAITING' });
			window.location.reload();
		}
	},
});
