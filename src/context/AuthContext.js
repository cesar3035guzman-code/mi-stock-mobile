// src/context/AuthContext.js
import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const AuthContext = createContext(null);

const STORAGE_KEYS = {
  consentAccepted: 'auth:consentAccepted',
  rememberedEmail: 'auth:rememberedEmail',
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [activeBranch, setActiveBranch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [rememberedEmail, setRememberedEmailState] = useState('');

  useEffect(() => {
    hydrateAuthState();
  }, []);

  const hydrateAuthState = async () => {
    try {
      const [storedConsent, storedEmail] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.consentAccepted),
        AsyncStorage.getItem(STORAGE_KEYS.rememberedEmail),
      ]);

      setConsentAccepted(storedConsent === 'true');
      setRememberedEmailState(storedEmail || '');
    } catch (error) {
      console.warn('Error cargando datos de sesión local:', error);
    } finally {
      setLoading(false);
    }
  };

  const login = (email) => {
    setRememberedEmail(email);
    setUser({
      name: email.split('@')[0],
      email,
      role: 'operario',
    });
  };

  const acceptConsents = async () => {
    setConsentAccepted(true);
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.consentAccepted, 'true');
    } catch (error) {
      console.warn('No se pudo guardar la aceptación de políticas:', error);
    }
  };

  const setRememberedEmail = async (email) => {
    const normalizedEmail = (email || '').trim();
    setRememberedEmailState(normalizedEmail);
    try {
      if (normalizedEmail) {
        await AsyncStorage.setItem(STORAGE_KEYS.rememberedEmail, normalizedEmail);
      } else {
        await AsyncStorage.removeItem(STORAGE_KEYS.rememberedEmail);
      }
    } catch (error) {
      console.warn('No se pudo guardar el correo recordado:', error);
    }
  };

  const logout = () => {
    setUser(null);
    setActiveBranch(null);
  };

  const selectBranch = (branch) => {
    setActiveBranch(branch);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        activeBranch,
        loading,
        isAuthenticated: !!user,
        hasBranch: !!activeBranch,
        consentAccepted,
        rememberedEmail,
        isOperario: true,
        isSupervisor: false,
        login,
        logout,
        selectBranch,
        acceptConsents,
        setRememberedEmail,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
};