import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

export const okToast = (title, message) => {
	toast.success(`${title}: ${message}`, {
		position: 'top-right',
		autoClose: 3000,
		hideProgressBar: false,
		closeOnClick: true,
		pauseOnHover: true,
		draggable: true,
		progress: undefined,
		theme: 'colored',
	});
};

export const errorToast = (title, message, duration = 3000) => {
	toast.error(`${title}: ${message}`, {
		position: 'top-right',
		autoClose: duration,
		hideProgressBar: false,
		closeOnClick: true,
		pauseOnHover: true,
		draggable: true,
		progress: undefined,
		theme: 'colored',
	});
};
