// src/components/Toast.js
import React, { useEffect, useRef } from 'react';
import { Animated, Text, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { COLORS, SIZES } from '../constants/theme';

const ICONS = {
  success: { name: 'checkmark-circle', color: COLORS.success },
  error: { name: 'close-circle', color: COLORS.danger },
  warning: { name: 'warning', color: COLORS.warning },
  info: { name: 'information-circle', color: COLORS.info },
};

const Toast = () => {
  const { toast } = useApp();
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (toast) {
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.delay(2400),
        Animated.timing(opacity, { toValue: 0, duration: 300, useNativeDriver: true }),
      ]).start();
    }
  }, [toast]);

  if (!toast) return null;

  const icon = ICONS[toast.type] || ICONS.info;

  return (
    <Animated.View style={[styles.container, { opacity }]}>
      <View style={[styles.box, { borderLeftColor: icon.color }]}>
        <Ionicons name={icon.name} size={20} color={icon.color} />
        <Text style={styles.text}>{toast.message}</Text>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 90,
    left: SIZES.lg,
    right: SIZES.lg,
    zIndex: 9999,
  },
  box: {
    backgroundColor: COLORS.card,
    borderRadius: SIZES.radiusMd,
    padding: SIZES.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.sm,
    borderLeftWidth: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 10,
  },
  text: {
    color: COLORS.textPrimary,
    fontSize: SIZES.fontSm,
    flex: 1,
  },
});

export default Toast;
