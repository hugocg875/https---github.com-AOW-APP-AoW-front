import { ChakraProvider, extendTheme } from '@chakra-ui/react';
import AppRoutes from './routes/AppRoutes';
import { theme } from './theme/awoTheme';
import './theme/app.css';
import { useSelector } from 'react-redux';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import './i18n';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useSaveRouteToCookie from './hooks/useSaveRouteToCookie';

function App() {
	const { isSuccess } = useSelector(state => state.auth);
	const navigate = useNavigate();

	useEffect(() => {
    const cookies = document.cookie.split(';').reduce((acc, cookie) => {
    	const [key, value] = cookie.trim().split('=');
      	acc[key] = decodeURIComponent(value);
    	return acc;
    }, {});

    const rutaGuardada = cookies.cookiesss;

	navigate(rutaGuardada);
	}, []);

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

	useSaveRouteToCookie();
	return (
		<ChakraProvider theme={extendedTheme}>
			<AppRoutes />
			<ToastContainer />
		</ChakraProvider>
	);
}



export default App;
