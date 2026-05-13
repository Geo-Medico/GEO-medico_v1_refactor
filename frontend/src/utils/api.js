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
let _sessionExpiredShown = false;
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const msg = error.response?.data?.error || error.response?.data?.message || '';
      const isTokenError = /invalid.*(token|jwt|credential|signature)|token.*invalid|(jwt|token).*expired|expired.*(token|jwt)/i.test(msg);
      const isLoginPath = /\/auth\/(login|register|verify-otp|google-login)/i.test(error.config?.url || '');
      // Also auto-logout if we have a token but the server keeps rejecting it
      // (covers expired tokens that return a generic 401 without a specific message)
      const hasToken = !!localStorage.getItem('token');
      const isGeneric401 = hasToken && !msg && !isLoginPath; // authenticated request rejected silently
      if ((isTokenError || isGeneric401) && !isLoginPath) {
        if (!_sessionExpiredShown) {
          _sessionExpiredShown = true;
          // Show a brief notice before redirecting
          const banner = document.createElement('div');
          banner.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:99999;background:#d32f2f;color:#fff;text-align:center;padding:14px 16px;font-size:15px;font-family:sans-serif';
          banner.textContent = 'Your session has expired. Signing you in again…';
          document.body.appendChild(banner);
          setTimeout(() => {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/login';
          }, 1800);
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;
