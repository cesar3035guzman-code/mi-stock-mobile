// src/context/AuthContext.js
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import apiClient from '../services/apiClient';
import { authService } from '../services/authService';
import { wearService } from '../services/wearService';
import { normalizeUser } from '../services/normalizers';

const AuthContext = createContext(null);

const STORAGE_KEYS = {
  consentAccepted: 'auth:consentAccepted',
  rememberedEmail: 'auth:rememberedEmail',
};

// expo-secure-store solo admite claves [A-Za-z0-9._-]
const SECURE_KEYS = {
  token: 'mistock.token',
  user: 'mistock.user',
  branch: 'mistock.branch',
};

const readJson = async (key) => {
  const raw = await SecureStore.getItemAsync(key);
  try { return raw ? JSON.parse(raw) : null; } catch { return null; }
};

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [activeBranch, setActiveBranch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [rememberedEmail, setRememberedEmailState] = useState('');
  const [watchStatus, setWatchStatus] = useState({ synced: false, nodes: [], error: null, at: null });
  const loggingOut = useRef(false);

  // ---------------------------------------------------------------- sesión local
  const clearLocalSession = useCallback(async () => {
    apiClient.clearAuthToken();
    setToken(null);
    setUser(null);
    setActiveBranch(null);
    setWatchStatus({ synced: false, nodes: [], error: null, at: null });
    await Promise.all(Object.values(SECURE_KEYS).map((k) => SecureStore.deleteItemAsync(k).catch(() => {})));
    await wearService.clearSession();
  }, []);

  useEffect(() => {
    // Token vencido en cualquier petición -> salir (el reloj también pierde la sesión).
    apiClient.onUnauthorized(() => {
      if (!loggingOut.current) clearLocalSession();
    });
    hydrateAuthState();
    return () => apiClient.onUnauthorized(null);
  }, []);

  const hydrateAuthState = async () => {
    try {
      const [storedConsent, storedEmail, storedToken, storedUser, storedBranch] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.consentAccepted),
        AsyncStorage.getItem(STORAGE_KEYS.rememberedEmail),
        SecureStore.getItemAsync(SECURE_KEYS.token),
        readJson(SECURE_KEYS.user),
        readJson(SECURE_KEYS.branch),
      ]);
      setConsentAccepted(storedConsent === 'true');
      setRememberedEmailState(storedEmail || '');
      if (storedToken && storedUser) {
        apiClient.setAuthToken(storedToken);
        setToken(storedToken);
        setUser(storedUser);
        setActiveBranch(storedBranch);
      }
    } catch (error) {
      console.warn('Error cargando datos de sesión local:', error);
    } finally {
      setLoading(false);
    }
  };

  // ---------------------------------------------------------------- smartwatch
  const syncWatch = useCallback(async () => {
    if (!wearService.isAvailable()) {
      setWatchStatus({ synced: false, nodes: [], error: 'Requiere build nativo de Android (no Expo Go).', at: null });
      return false;
    }
    if (!token || !activeBranch) return false;
    try {
      const [nodes] = await Promise.all([
        wearService.getConnectedNodes(),
        wearService.syncSession({ token, user, branch: activeBranch }),
      ]);
      setWatchStatus({ synced: true, nodes, error: null, at: new Date() });
      return true;
    } catch (error) {
      setWatchStatus({ synced: false, nodes: [], error: error?.message || 'No se pudo sincronizar', at: new Date() });
      return false;
    }
  }, [token, user, activeBranch]);

  // Cada vez que cambia la sesión o la sucursal, el reloj recibe los datos nuevos.
  useEffect(() => {
    if (token && activeBranch) syncWatch();
  }, [token, activeBranch]);

  // ---------------------------------------------------------------- acciones
  const login = async (email, password) => {
    const res = await authService.login(email.trim(), password);
    const newToken = res.data?.token || res.data?.access_token;
    if (!newToken) throw { message: 'El servidor no devolvió un token de acceso.' };
    const newUser = normalizeUser(res.data?.usuario || res.data?.user || { correo: email });

    apiClient.setAuthToken(newToken);
    await Promise.all([
      SecureStore.setItemAsync(SECURE_KEYS.token, newToken),
      SecureStore.setItemAsync(SECURE_KEYS.user, JSON.stringify(newUser)),
    ]);
    await setRememberedEmail(email);
    setUser(newUser);
    setToken(newToken);
    return newUser;
  };

  const logout = async () => {
    loggingOut.current = true;
    try {
      if (token) await authService.logout().catch(() => {});
    } finally {
      await clearLocalSession();
      loggingOut.current = false;
    }
  };

  const selectBranch = async (branch) => {
    await SecureStore.setItemAsync(SECURE_KEYS.branch, JSON.stringify(branch));
    setActiveBranch(branch);
  };

  const changeBranch = async () => {
    await SecureStore.deleteItemAsync(SECURE_KEYS.branch).catch(() => {});
    setActiveBranch(null);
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

  const role = String(user?.role || '').toLowerCase();

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        activeBranch,
        loading,
        isAuthenticated: !!token && !!user,
        hasBranch: !!activeBranch,
        consentAccepted,
        rememberedEmail,
        isOperario: !role.includes('admin') && !role.includes('supervisor'),
        isSupervisor: role.includes('admin') || role.includes('supervisor'),
        watchStatus,
        login,
        logout,
        selectBranch,
        changeBranch,
        syncWatch,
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
