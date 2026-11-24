// src/screens/LoginScreen.js
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import AppButton from '../components/AppButton';
import AppInput from '../components/AppInput';
import { COLORS, SIZES } from '../constants/theme';

const LoginScreen = () => {
  const { login, rememberedEmail } = useAuth();
  const { showToast } = useApp();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (rememberedEmail) {
      setEmail(rememberedEmail);
    }
  }, [rememberedEmail]);

  const validate = () => {
    const errs = {};
    if (!email.trim()) errs.email = 'El correo es requerido';
    if (!password.trim()) errs.password = 'La contraseña es requerida';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleLogin = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      // POST /auth/login { correo, password } (doc. sección 8.1)
      await login(email, password);
      // La navegación la maneja RootNavigator (isAuthenticated === true)
    } catch (err) {
      showToast(err?.message || 'No se pudo iniciar sesión', 'error', 4000);
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <View style={styles.logoCircle}>
              <Ionicons name="cube-outline" size={40} color={COLORS.primary} />
            </View>
            <Text style={styles.appName}>Mi-Stock</Text>
            <Text style={styles.tagline}>Gestión de inventario inteligente</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Iniciar Sesión</Text>
            <Text style={styles.cardSubtitle}>
              Ingresa con tu cuenta registrada en el portal web
            </Text>

            <AppInput
              label="Correo electrónico"
              value={email}
              onChangeText={(t) => {
                setEmail(t);
                if (errors.email) setErrors((p) => ({ ...p, email: null }));
              }}
              placeholder="usuario@empresa.com"
              keyboardType="email-address"
              error={errors.email}
              leftIcon={
                <Ionicons name="mail-outline" size={20} color={COLORS.textMuted} />
              }
            />

            <AppInput
              label="Contraseña"
              value={password}
              onChangeText={(t) => {
                setPassword(t);
                if (errors.password) setErrors((p) => ({ ...p, password: null }));
              }}
              placeholder="••••••••"
              secureTextEntry
              error={errors.password}
              leftIcon={
                <Ionicons name="lock-closed-outline" size={20} color={COLORS.textMuted} />
              }
            />

            <AppButton
              title="Ingresar"
              onPress={handleLogin}
              loading={loading}
              style={styles.loginBtn}
            />
          </View>

          <View style={styles.footer}>
            <Ionicons name="shield-checkmark-outline" size={14} color={COLORS.textMuted} />
            <Text style={styles.footerText}>
              Conexión segura · Solo operarios autorizados
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: SIZES.lg,
    paddingVertical: SIZES.xl,
  },
  header: { alignItems: 'center', marginBottom: SIZES.xl },
  logoCircle: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: COLORS.surface,
    justifyContent: 'center', alignItems: 'center',
    marginBottom: SIZES.md, borderWidth: 1, borderColor: COLORS.border,
  },
  appName: {
    fontSize: SIZES.fontTitle, fontWeight: '800',
    color: COLORS.textPrimary, letterSpacing: 1,
  },
  tagline: { fontSize: SIZES.fontSm, color: COLORS.textMuted, marginTop: SIZES.xs },
  card: {
    backgroundColor: COLORS.card, borderRadius: SIZES.radiusLg,
    padding: SIZES.lg, borderWidth: 1, borderColor: COLORS.border,
  },
  cardTitle: {
    fontSize: SIZES.fontXl, fontWeight: '700',
    color: COLORS.textPrimary, marginBottom: SIZES.xs,
  },
  cardSubtitle: {
    fontSize: SIZES.fontSm, color: COLORS.textMuted,
    marginBottom: SIZES.lg, lineHeight: 18,
  },
  loginBtn: { marginTop: SIZES.sm },
  footer: {
    flexDirection: 'row', justifyContent: 'center',
    alignItems: 'center', gap: SIZES.xs, marginTop: SIZES.xl,
  },
  footerText: { color: COLORS.textMuted, fontSize: SIZES.fontXs },
});

export default LoginScreen;