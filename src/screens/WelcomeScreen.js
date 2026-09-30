import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SIZES } from '../constants/theme';

const WelcomeScreen = ({ navigation }) => {
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      navigation.replace('Consent');
    }, 1400);

    return () => clearTimeout(timeoutId);
  }, [navigation]);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.logoWrap}>
          <Ionicons name="cube-outline" size={52} color={COLORS.primary} />
        </View>

        <Text style={styles.title}>Mi-Stock</Text>
        <Text style={styles.subtitle}>Control de inventario</Text>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SIZES.lg,
  },
  logoWrap: {
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SIZES.lg,
  },
  title: {
    fontSize: SIZES.fontTitle,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: SIZES.xs,
    letterSpacing: 1,
  },
  subtitle: {
    fontSize: SIZES.fontSm,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
});

export default WelcomeScreen;
