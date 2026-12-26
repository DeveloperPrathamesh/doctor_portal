'use client';
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiRequest, setAuthFailureHandler } from '../lib/apiClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const res = await apiRequest('/auth/me');
      setUser(res?.data?.user || null);
      return res?.data?.user || null;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setAuthFailureHandler(() => {
      setUser(null);
    });
    refreshUser();
    return () => {
      setAuthFailureHandler(null);
    };
  }, [refreshUser]);

  const login = useCallback(async ({ identifier, password }) => {
    const res = await apiRequest('/auth/login', {
      method: 'POST',
      body: { identifier, password },
    });
    const loggedInUser = res?.data?.user || null;
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  const registerPatient = useCallback(async (payload) => {
    return apiRequest('/auth/register/patient', {
      method: 'POST',
      body: payload,
    });
  }, []);

  const registerDoctor = useCallback(async (payload) => {
    return apiRequest('/auth/register/doctor', {
      method: 'POST',
      body: payload,
    });
  }, []);

  const sendOtp = useCallback(async (phoneNumber) => {
    return apiRequest('/auth/otp/send', {
      method: 'POST',
      body: { phoneNumber },
    });
  }, []);

  const verifyOtp = useCallback(async ({ phoneNumber, otp }) => {
    return apiRequest('/auth/otp/verify', {
      method: 'POST',
      body: { phoneNumber, otp },
    });
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } finally {
      setUser(null);
    }
  }, []);

  const value = {
    user,
    loading,
    isAuthenticated: Boolean(user),
    hasRole: (role) => Boolean(user?.roles?.includes(role)),
    login,
    registerPatient,
    registerDoctor,
    sendOtp,
    verifyOtp,
    logout,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
