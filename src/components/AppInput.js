// src/components/AppInput.js
import React, { useState } from 'react';
import { View, TextInput, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SIZES } from '../constants/theme';

const AppInput = ({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry = false,
  keyboardType = 'default',
  autoCapitalize = 'none',
  error,
  leftIcon,
  editable = true,
  style,
  ...props
}) => {
  const [showPass, setShowPass] = useState(false);
  const [focused, setFocused] = useState(false);

  const isPassword = secureTextEntry;

  return (
    <View style={[styles.wrapper, style]}>
      {label && <Text style={styles.label}>{label}</Text>}

      <View
        style={[
          styles.inputContainer,
          focused && styles.focused,
          error && styles.errored,
          !editable && styles.disabled,
        ]}
      >
        {leftIcon && (
          <View style={styles.leftIcon}>
            {leftIcon}
          </View>
        )}

        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={COLORS.textMuted}
          secureTextEntry={isPassword && !showPass}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          editable={editable}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[
            styles.input,
            leftIcon && styles.inputWithLeft,
            isPassword && styles.inputWithRight,
          ]}
          {...props}
        />

        {isPassword && (
          <TouchableOpacity
            style={styles.eyeIcon}
            onPress={() => setShowPass(!showPass)}
          >
            <Ionicons
              name={showPass ? 'eye-off-outline' : 'eye-outline'}
              size={22}
              color={COLORS.textSecondary}
            />
          </TouchableOpacity>
        )}
      </View>

      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: SIZES.md,
  },
  label: {
    color: COLORS.textSecondary,
    fontSize: SIZES.fontSm,
    fontWeight: '600',
    marginBottom: SIZES.xs,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radiusMd,
    borderWidth: 1,
    borderColor: COLORS.border,
    height: SIZES.inputHeight,
  },
  focused: {
    borderColor: COLORS.primary,
  },
  errored: {
    borderColor: COLORS.danger,
  },
  disabled: {
    opacity: 0.5,
  },
  leftIcon: {
    paddingLeft: SIZES.md,
  },
  input: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: SIZES.fontMd,
    paddingHorizontal: SIZES.md,
    height: '100%',
  },
  inputWithLeft: {
    paddingLeft: SIZES.sm,
  },
  inputWithRight: {
    paddingRight: SIZES.xl,
  },
  eyeIcon: {
    position: 'absolute',
    right: SIZES.md,
    height: '100%',
    justifyContent: 'center',
  },
  errorText: {
    color: COLORS.danger,
    fontSize: SIZES.fontXs,
    marginTop: SIZES.xs,
  },
});

export default AppInput;
