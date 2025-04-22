import { ChakraProvider, extendTheme } from '@chakra-ui/react';
import AppRoutes from './routes/AppRoutes';
import { theme } from './theme/awoTheme';
import './theme/app.css';
import { useSelector } from 'react-redux';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import './i18n';

function App() {
	const { isSuccess } = useSelector(state => state.auth);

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
			<AppRoutes />
			<ToastContainer />
		</ChakraProvider>
	);
}

export default App;
