import axios from 'axios';
import { API_ROUTE } from './data/CONSTANTS';

axios.defaults.withCredentials = true;
axios.defaults.baseURL = API_ROUTE;

axios.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);
