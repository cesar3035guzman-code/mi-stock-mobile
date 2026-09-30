// src/components/AppButton.js
import React from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  View,
} from 'react-native';
import { COLORS, SIZES, SHADOWS } from '../constants/theme';

const AppButton = ({
  onPress,
  title,
  loading = false,
  disabled = false,
  variant = 'primary', // 'primary' | 'secondary' | 'danger' | 'outline'
  size = 'lg',          // 'sm' | 'md' | 'lg'
  icon,
  style,
}) => {
  const isDisabled = disabled || loading;

  const variantStyles = {
    primary: {
      backgroundColor: COLORS.primary,
      borderColor: COLORS.primary,
    },
    secondary: {
      backgroundColor: COLORS.surface,
      borderColor: COLORS.border,
    },
    danger: {
      backgroundColor: COLORS.danger,
      borderColor: COLORS.danger,
    },
    outline: {
      backgroundColor: COLORS.transparent,
      borderColor: COLORS.primary,
    },
  };

  const heights = { sm: 40, md: 48, lg: 56 };
  const fontSizes = { sm: SIZES.fontSm, md: SIZES.fontMd, lg: SIZES.fontLg };

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.75}
      style={[
        styles.base,
        variantStyles[variant],
        { height: heights[size] },
        isDisabled && styles.disabled,
        variant === 'primary' && !isDisabled && SHADOWS.button,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={COLORS.white} size="small" />
      ) : (
        <View style={styles.content}>
          {icon && <View style={styles.iconWrap}>{icon}</View>}
          <Text
            style={[
              styles.text,
              { fontSize: fontSizes[size] },
              variant === 'outline' && { color: COLORS.primary },
              variant === 'secondary' && { color: COLORS.textSecondary },
            ]}
          >
            {title}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    width: '100%',
    borderRadius: SIZES.radiusMd,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SIZES.lg,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconWrap: {
    marginRight: SIZES.sm,
  },
  text: {
    color: COLORS.white,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  disabled: {
    opacity: 0.45,
  },
});

export default AppButton;
