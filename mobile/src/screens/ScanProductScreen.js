// src/screens/ScanProductScreen.js
import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Vibration } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { inventoryService } from '../services/inventoryService';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { COLORS, SIZES } from '../constants/theme';

const ScanProductScreen = ({ navigation }) => {
  const { activeBranch } = useAuth();
  const { showToast } = useApp();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [torch, setTorch] = useState(false);

  const handleBarcodeScanned = async ({ type, data }) => {
    if (scanned) return;
    setScanned(true);
    Vibration.vibrate(100);

    try {
      const res = await inventoryService.getProductByBarcode(data, activeBranch?.id);
      const product = res.data;
      navigation.replace('ProductDetail', { product });
    } catch (err) {
      showToast(
        err?.type === 'NOT_FOUND' ? `Producto no encontrado: ${data}` : 'Error al buscar producto',
        'error'
      );
      setTimeout(() => setScanned(false), 2000);
    }
  };

  if (!permission) return <View style={styles.safe} />;

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.permissionContainer}>
          <Ionicons name="camera-outline" size={64} color={COLORS.textMuted} />
          <Text style={styles.permissionTitle}>Permiso de cámara</Text>
          <Text style={styles.permissionText}>
            Mi-Stock necesita acceso a la cámara para escanear códigos de barras y QR.
          </Text>
          <TouchableOpacity style={styles.grantBtn} onPress={requestPermission}>
            <Text style={styles.grantBtnText}>Permitir cámara</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFillObject}
        facing="back"
        enableTorch={torch}
        onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
        barcodeScannerSettings={{
          barcodeTypes: [
            'qr', 'ean13', 'ean8', 'code128', 'code39',
            'code93', 'upc_a', 'upc_e', 'pdf417', 'aztec',
          ],
        }}
      />

      {/* Overlay */}
      <View style={styles.overlay}>
        {/* Top bar */}
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="close" size={26} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.topTitle}>Escanear producto</Text>
          <TouchableOpacity style={styles.iconBtn} onPress={() => setTorch(!torch)}>
            <Ionicons name={torch ? 'flash' : 'flash-outline'} size={24} color={torch ? COLORS.warning : '#fff'} />
          </TouchableOpacity>
        </View>

        {/* Viewfinder */}
        <View style={styles.viewfinderWrap}>
          <View style={styles.viewfinder}>
            <View style={[styles.corner, styles.cornerTL]} />
            <View style={[styles.corner, styles.cornerTR]} />
            <View style={[styles.corner, styles.cornerBL]} />
            <View style={[styles.corner, styles.cornerBR]} />
          </View>
          <Text style={styles.hint}>
            {scanned ? '🔍 Buscando producto...' : 'Apunta al código de barras o QR'}
          </Text>
        </View>

        {/* Bottom */}
        <View style={styles.bottomBar}>
          <TouchableOpacity
            style={styles.manualBtn}
            onPress={() => navigation.navigate('ProductDetail', { manual: true })}
          >
            <Ionicons name="search-outline" size={18} color={COLORS.primary} />
            <Text style={styles.manualBtnText}>Buscar manualmente</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const CORNER_SIZE = 28;
const CORNER_BORDER = 4;

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  container: { flex: 1, backgroundColor: '#000' },
  overlay: { flex: 1, backgroundColor: 'transparent' },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SIZES.lg,
    paddingTop: 56,
    paddingBottom: SIZES.md,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  topTitle: { color: '#fff', fontSize: SIZES.fontLg, fontWeight: '700' },
  iconBtn: {
    width: 40, height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  viewfinderWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  viewfinder: {
    width: 260,
    height: 260,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: CORNER_SIZE,
    height: CORNER_SIZE,
    borderColor: COLORS.primary,
  },
  cornerTL: { top: 0, left: 0, borderTopWidth: CORNER_BORDER, borderLeftWidth: CORNER_BORDER },
  cornerTR: { top: 0, right: 0, borderTopWidth: CORNER_BORDER, borderRightWidth: CORNER_BORDER },
  cornerBL: { bottom: 0, left: 0, borderBottomWidth: CORNER_BORDER, borderLeftWidth: CORNER_BORDER },
  cornerBR: { bottom: 0, right: 0, borderBottomWidth: CORNER_BORDER, borderRightWidth: CORNER_BORDER },
  hint: { color: 'rgba(255,255,255,0.75)', marginTop: SIZES.lg, fontSize: SIZES.fontSm, textAlign: 'center' },
  bottomBar: {
    paddingBottom: 48,
    paddingHorizontal: SIZES.lg,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    paddingTop: SIZES.md,
  },
  manualBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.xs,
    paddingVertical: SIZES.sm,
    paddingHorizontal: SIZES.lg,
    borderRadius: SIZES.radiusFull,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  manualBtnText: { color: COLORS.primary, fontSize: SIZES.fontSm, fontWeight: '600' },
  permissionContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: SIZES.xl, gap: SIZES.md },
  permissionTitle: { fontSize: SIZES.fontXl, fontWeight: '700', color: COLORS.textPrimary },
  permissionText: { color: COLORS.textMuted, textAlign: 'center', lineHeight: 22 },
  grantBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: SIZES.md,
    paddingHorizontal: SIZES.xl,
    borderRadius: SIZES.radiusMd,
    marginTop: SIZES.md,
  },
  grantBtnText: { color: '#fff', fontWeight: '700', fontSize: SIZES.fontMd },
});

export default ScanProductScreen;
