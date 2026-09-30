// src/constants/theme.js

export const COLORS = {
  // Backgrounds
  background: '#0A1628',
  surface: '#0F1F3D',
  card: '#152744',
  cardHover: '#1A3057',
  border: '#1E3A5F',

  // Brand
  primary: '#1E88E5',
  primaryDark: '#1565C0',
  primaryLight: '#42A5F5',

  // Semantic
  success: '#00C853',
  warning: '#FFB300',
  danger: '#F44336',
  info: '#29B6F6',

  // Text
  textPrimary: '#FFFFFF',
  textSecondary: '#90A4AE',
  textMuted: '#546E7A',
  textDisabled: '#37474F',

  // Misc
  white: '#FFFFFF',
  black: '#000000',
  overlay: 'rgba(0,0,0,0.6)',
  transparent: 'transparent',
};

export const FONTS = {
  regular: 'System',
  medium: 'System',
  bold: 'System',
};

export const SIZES = {
  // Spacing
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,

  // Font sizes
  fontXs: 11,
  fontSm: 13,
  fontMd: 15,
  fontLg: 18,
  fontXl: 22,
  fontXxl: 28,
  fontTitle: 34,

  // Border radius
  radiusSm: 8,
  radiusMd: 12,
  radiusLg: 16,
  radiusXl: 24,
  radiusFull: 999,

  // Button height
  buttonHeight: 56,
  inputHeight: 52,
};

export const SHADOWS = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  button: {
    shadowColor: '#1E88E5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 6,
  },
};
