import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    // Respect explicitly set Authorization headers (e.g., department tokens)
    if (!config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const msg = error.response?.data?.error || '';
      // Only force-logout when the token itself is invalid/expired, not on
      // permission errors (403 would be permission; some services return 401
      // for missing role — guard against logging out on those too).
      const isTokenError = /invalid|expired|authentication required/i.test(msg);
      const isAuthPath = error.config?.url?.includes('/auth/');
      if (isTokenError || isAuthPath) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
