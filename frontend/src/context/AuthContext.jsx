import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api.js';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [tenant, setTenant] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('accessToken');
      if (token) {
        try {
          const res = await api.get('/tenant');
          if (res.data.success) {
            setTenant(res.data.data);
            
            // Reconstruct user session details from localStorage
            const savedUser = JSON.parse(localStorage.getItem('user'));
            if (savedUser) setUser(savedUser);
          }
        } catch (err) {
          console.warn('[Auth] Failed to load tenant context.', err.message);
          logout();
        }
      }
      setLoading(false);
    };
    checkAuth();
  }, []);

  const signup = async (companyName, firstName, lastName, email, password) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/signup', {
        companyName,
        firstName,
        lastName,
        email,
        password,
      });

      if (res.data.success) {
        const { accessToken, refreshToken, user: userData, tenant: tenantData } = res.data.data;
        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', refreshToken);
        localStorage.setItem('user', JSON.stringify(userData));
        
        setUser(userData);
        setTenant(tenantData);
        return { success: true };
      }
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Registration failed. Please try again.',
      };
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      
      if (res.data.success) {
        const { mfaRequired, tempUserId } = res.data.data || {};
        
        if (mfaRequired) {
          return { success: true, mfaRequired: true, tempUserId };
        }

        const { accessToken, refreshToken, user: userData } = res.data.data;
        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', refreshToken);
        localStorage.setItem('user', JSON.stringify(userData));

        setUser(userData);
        
        // Fetch Tenant context
        const tenantRes = await api.get('/tenant');
        setTenant(tenantRes.data.data);

        return { success: true };
      }
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Invalid email or password.',
      };
    } finally {
      setLoading(false);
    }
  };

  const verifyMfa = async (tempUserId, token) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/mfa/login-verify', { tempUserId, token });
      if (res.data.success) {
        const { accessToken, refreshToken, user: userData } = res.data.data;
        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', refreshToken);
        localStorage.setItem('user', JSON.stringify(userData));

        setUser(userData);

        const tenantRes = await api.get('/tenant');
        setTenant(tenantRes.data.data);

        return { success: true };
      }
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Invalid code. Authentication failed.',
      };
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (err) {
      // Quietly logout locally regardless of server error
    } finally {
      localStorage.clear();
      setUser(null);
      setTenant(null);
      setLoading(false);
    }
  };

  const refreshTenant = async () => {
    try {
      const res = await api.get('/tenant');
      setTenant(res.data.data);
    } catch (err) {
      console.error('[Auth] Failed to refresh tenant state');
    }
  };

  return (
    <AuthContext.Provider value={{ user, tenant, loading, signup, login, verifyMfa, logout, refreshTenant }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
