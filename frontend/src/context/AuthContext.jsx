import React, { createContext, useState, useContext, useEffect } from 'react';
import axios from 'axios';
import api from '../utils/api';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');

    if (token && userData) {
      const parsed = JSON.parse(userData);
      setUser(parsed);
      // Unblock the app immediately — don't wait for the refresh call
      setLoading(false);
      // Silently refresh role from DB in background (use plain axios to avoid
      // the auto-logout interceptor killing a fresh QR-login session on 401).
      const apiBase = import.meta.env.VITE_API_URL || '/api';
      axios.get(`${apiBase}/users/${parsed.id}`, { headers: { Authorization: `Bearer ${token}` } })
        .then(res => {
          const fresh = res.data?.user;
          if (fresh?.role && fresh.role !== parsed.role) {
            const updated = { ...parsed, role: fresh.role };
            localStorage.setItem('user', JSON.stringify(updated));
            setUser(updated);
          }
        })
        .catch(() => {/* ignore — keep cached user if refresh fails */});
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email, password, expectedRole) => {
    try {
      const authBase = import.meta.env.VITE_AUTH_API_URL || import.meta.env.VITE_USER_API_URL || '/api';
      const response = await api.post('/auth/login', { email, password, ...(expectedRole && { expectedRole }) }, { baseURL: authBase });
      const { mfaRequired, mfaToken, message, maskedPhone } = response.data;

      // MFA step — credentials OK, OTP sent to email (and SMS if phone registered)
      if (mfaRequired) {
        return { success: false, mfaRequired: true, mfaToken, message, maskedPhone: maskedPhone || null };
      }

      // Direct login (e.g. legacy path — shouldn't happen now but kept for safety)
      const { token, user: userData } = response.data;
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(userData));
      setUser(userData);
      return { success: true, role: userData.role };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.error || 'Login failed'
      };
    }
  };

  const verifyOtp = async (mfaToken, otp) => {
    try {
      const authBase = import.meta.env.VITE_AUTH_API_URL || import.meta.env.VITE_USER_API_URL || '/api';
      const response = await api.post('/auth/verify-otp', { mfaToken, otp }, { baseURL: authBase });
      const { token, user: userData } = response.data;
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(userData));
      setUser(userData);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.response?.data?.error || 'Invalid code' };
    }
  };

  const googleLogin = async (credential, expectedRole) => {
    try {
      const authBase = import.meta.env.VITE_AUTH_API_URL || import.meta.env.VITE_USER_API_URL || '/api';
      const response = await api.post('/auth/google-login', { credential, ...(expectedRole && { expectedRole }) }, { baseURL: authBase });
      const { token, user: userData } = response.data;
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(userData));
      setUser(userData);
      return { success: true, user: userData };
    } catch (error) {
      return { success: false, error: error.response?.data?.error || 'Google login failed' };
    }
  };

  const register = async (userData) => {
    try {
      const authBase = import.meta.env.VITE_AUTH_API_URL || import.meta.env.VITE_USER_API_URL || '/api';
      const response = await api.post('/auth/register', userData, { baseURL: authBase });
      const { token, user: newUser, pending } = response.data;

      // If the server did not issue a token the user is pending admin approval
      if (pending || !token) {
        return { success: true, pending: true, message: response.data.message };
      }

      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(newUser));
      setUser(newUser);

      return { success: true };
    } catch (error) {
      console.error('Registration error:', error);
      let errorMessage = 'Registration failed';
      
      if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.response?.data?.errors) {
        errorMessage = error.response.data.errors.map(e => e.msg).join(', ');
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      return { 
        success: false, 
        error: errorMessage
      };
    }
  };

  const updateUser = (nextUser) => {
    if (nextUser) {
      localStorage.setItem('user', JSON.stringify(nextUser));
      setUser(nextUser);
    } else {
      localStorage.removeItem('user');
      setUser(null);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, setUser, login, verifyOtp, googleLogin, register, logout, loading, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};
