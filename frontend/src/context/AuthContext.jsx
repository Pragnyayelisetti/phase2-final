import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi, setAccessToken, setAuthFailureHandler } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(true);

  const clearClientSession = useCallback(() => {
    setAccessToken('');
    setToken('');
    setUser(null);
    try {
      sessionStorage.clear();
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    setAuthFailureHandler(() => {
      clearClientSession();
    });
    return () => setAuthFailureHandler(null);
  }, [clearClientSession]);

  // On mount, silently restore session via HttpOnly refresh-token cookie (never from localStorage)
  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      try {
        const data = await authApi.refresh();
        if (active && data?.access_token) {
          setAccessToken(data.access_token);
          setToken(data.access_token);
          setUser(data.user || null);
        }
      } catch {
        if (active) {
          clearClientSession();
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };
    bootstrap();
    return () => {
      active = false;
    };
  }, [clearClientSession]);

  const fetchCurrentUser = useCallback(async () => {
    try {
      const userData = await authApi.getMe();
      setUser(userData);
    } catch {
      clearClientSession();
    }
  }, [clearClientSession]);

  const login = async (emailOrUsername, password) => {
    const data = await authApi.login(emailOrUsername, password);
    setAccessToken(data.access_token);
    setToken(data.access_token);
    setUser(data.user);
    return data;
  };

  const register = async (email, username, password) => {
    const data = await authApi.register(email, username, password);
    setAccessToken(data.access_token);
    setToken(data.access_token);
    setUser(data.user);
    return data;
  };

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Always clear local state even if backend cookie was already gone
    } finally {
      clearClientSession();
    }
  }, [clearClientSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout,
        clearClientSession,
        refreshUser: fetchCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
