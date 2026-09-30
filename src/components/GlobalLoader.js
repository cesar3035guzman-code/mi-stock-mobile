// src/components/GlobalLoader.js
import React from 'react';
import { View, ActivityIndicator, Text, StyleSheet, Modal } from 'react-native';
import { useApp } from '../context/AppContext';
import { COLORS, SIZES } from '../constants/theme';

const GlobalLoader = () => {
  const { globalLoading, loadingMessage } = useApp();

  return (
    <Modal visible={globalLoading} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.overlay}>
        <View style={styles.box}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.text}>{loadingMessage}</Text>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'center',
    alignItems: 'center',
  },
  box: {
    backgroundColor: COLORS.card,
    borderRadius: SIZES.radiusLg,
    padding: SIZES.xl,
    alignItems: 'center',
    gap: SIZES.md,
    minWidth: 160,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  text: {
    color: COLORS.textSecondary,
    fontSize: SIZES.fontSm,
    marginTop: SIZES.sm,
  },
});

export default GlobalLoader;
