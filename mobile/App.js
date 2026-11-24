// App.js
import React, { useCallback, useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import * as SplashScreen from 'expo-splash-screen';

import { AuthProvider } from './src/context/AuthContext';
import { AppProvider } from './src/context/AppContext';
import RootNavigator from './src/navigation/RootNavigator';
import GlobalLoader from './src/components/GlobalLoader';
import Toast from './src/components/Toast';

// Mantener splash visible mientras preparamos la app
SplashScreen.preventAutoHideAsync();

export default function App() {
  const [appReady, setAppReady] = useState(false);

  useEffect(() => {
    prepare();
  }, []);

  const prepare = async () => {
    try {
      // Aquí podrías cargar fuentes, assets, etc.
      await new Promise((resolve) => setTimeout(resolve, 500));
    } catch (e) {
      console.warn('Error en preparación:', e);
    } finally {
      setAppReady(true);
    }
  };

  const onLayoutRootView = useCallback(async () => {
    if (appReady) {
      await SplashScreen.hideAsync();
    }
  }, [appReady]);

  if (!appReady) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }} onLayout={onLayoutRootView}>
      <AppProvider>
        <AuthProvider>
          <StatusBar style="light" backgroundColor="#0A1628" />
          <RootNavigator />
          <GlobalLoader />
          <Toast />
        </AuthProvider>
      </AppProvider>
    </GestureHandlerRootView>
  );
}
