// src/screens/LicenseCheckScreen.js
import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { COLORS } from '../constants/theme';

const LicenseCheckScreen = ({ navigation }) => {
  useEffect(() => {
    setTimeout(() => {
      navigation.replace('BranchSelection');
    }, 500);
  }, []);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={COLORS.primary} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default LicenseCheckScreen;