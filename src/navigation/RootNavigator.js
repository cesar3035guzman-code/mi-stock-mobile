// src/navigation/RootNavigator.js
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../constants/theme';

// Screens
import LoginScreen from '../screens/LoginScreen';
import WelcomeScreen from '../screens/WelcomeScreen';
import ConsentScreen from '../screens/ConsentScreen';
import LicenseCheckScreen from '../screens/LicenseCheckScreen';
import BranchSelectionScreen from '../screens/BranchSelectionScreen';
import HomeScreen from '../screens/HomeScreen';
import ScanProductScreen from '../screens/ScanProductScreen';
import ProductDetailScreen from '../screens/ProductDetailScreen';
import RegisterMovementScreen from '../screens/RegisterMovementScreen';
import AlertsScreen from '../screens/AlertsScreen';
import HistoryScreen from '../screens/HistoryScreen';

const Stack = createNativeStackNavigator();

const SCREEN_OPTIONS = {
  headerStyle: { backgroundColor: COLORS.surface },
  headerTintColor: COLORS.textPrimary,
  headerTitleStyle: { fontWeight: '700' },
  headerShadowVisible: false,
  contentStyle: { backgroundColor: COLORS.background },
};

// Auth stack (unauthenticated)
const AuthStack = ({ consentAccepted }) => (
  <Stack.Navigator screenOptions={{ ...SCREEN_OPTIONS, headerShown: false }}>
    {!consentAccepted && <Stack.Screen name="Welcome" component={WelcomeScreen} />}
    {!consentAccepted && <Stack.Screen name="Consent" component={ConsentScreen} />}
    <Stack.Screen name="Login" component={LoginScreen} />
  </Stack.Navigator>
);

// License check (authenticated but no branch)
const LicenseStack = () => (
  <Stack.Navigator screenOptions={SCREEN_OPTIONS}>
    <Stack.Screen name="LicenseCheck" component={LicenseCheckScreen} options={{ headerShown: false }} />
    <Stack.Screen name="BranchSelection" component={BranchSelectionScreen} options={{ title: 'Seleccionar Sucursal', headerLeft: () => null }} />
  </Stack.Navigator>
);

// Main app stack
const AppStack = () => (
  <Stack.Navigator screenOptions={SCREEN_OPTIONS}>
    <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'Mi-Stock', headerLargeTitle: false }} />
    <Stack.Screen name="ScanProduct" component={ScanProductScreen} options={{ headerShown: false }} />
    <Stack.Screen name="ProductDetail" component={ProductDetailScreen} options={{ title: 'Detalle del producto' }} />
    <Stack.Screen name="RegisterMovement" component={RegisterMovementScreen} options={({ route }) => ({
      title: route.params?.type === 'salida' ? 'Registrar Salida' : 'Registrar Entrada',
    })} />
    <Stack.Screen name="Alerts" component={AlertsScreen} options={{ title: 'Alertas de Stock' }} />
    <Stack.Screen name="History" component={HistoryScreen} options={{ title: 'Historial de Movimientos' }} />
  </Stack.Navigator>
);

const RootNavigator = () => {
  const { isAuthenticated, hasBranch, loading, consentAccepted } = useAuth();

  if (loading) return null; // SplashScreen lo maneja

  return (
    <NavigationContainer>
      {!isAuthenticated ? (
        <AuthStack consentAccepted={consentAccepted} />
      ) : !hasBranch ? (
        <LicenseStack />
      ) : (
        <AppStack />
      )}
    </NavigationContainer>
  );
};

export default RootNavigator;
