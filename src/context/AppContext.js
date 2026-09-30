// src/context/AppContext.js
import React, { createContext, useContext, useState, useCallback } from 'react';

const AppContext = createContext(null);

export const AppProvider = ({ children }) => {
  const [globalLoading, setGlobalLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('Cargando...');
  const [toast, setToast] = useState(null);

  const showLoader = useCallback((msg = 'Cargando...') => {
    setLoadingMessage(msg);
    setGlobalLoading(true);
  }, []);

  const hideLoader = useCallback(() => {
    setGlobalLoading(false);
  }, []);

  const showToast = useCallback((message, type = 'info', duration = 3000) => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => setToast(null), duration);
  }, []);

  return (
    <AppContext.Provider
      value={{
        globalLoading,
        loadingMessage,
        toast,
        showLoader,
        hideLoader,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp debe usarse dentro de AppProvider');
  return ctx;
};
