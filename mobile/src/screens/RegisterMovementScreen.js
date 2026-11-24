// src/screens/RegisterMovementScreen.js
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  KeyboardAvoidingView, Platform, TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { inventoryService } from '../services/inventoryService';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import AppButton from '../components/AppButton';
import AppInput from '../components/AppInput';
import { COLORS, SIZES, SHADOWS } from '../constants/theme';

const TYPE_CONFIG = {
  entrada: {
    label: 'Registrar Entrada',
    icon: 'arrow-down-circle',
    color: COLORS.success,
    description: 'Productos que ingresan al almacén',
  },
  salida: {
    label: 'Registrar Salida',
    icon: 'arrow-up-circle',
    color: COLORS.danger,
    description: 'Productos que salen del almacén',
  },
};

const RegisterMovementScreen = ({ route, navigation }) => {
  const { product, type: initialType = 'entrada' } = route.params || {};
  const { activeBranch } = useAuth();
  const { showLoader, hideLoader, showToast } = useApp();

  const [movType, setMovType] = useState(initialType);
  const [quantity, setQuantity] = useState('');
  const [notes, setNotes] = useState('');
  const [aisle, setAisle] = useState(product?.location?.aisle || '');
  const [shelf, setShelf] = useState(product?.location?.shelf || '');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const cfg = TYPE_CONFIG[movType];

  const validate = () => {
    const errs = {};
    if (!quantity || isNaN(quantity) || Number(quantity) <= 0) {
      errs.quantity = 'Ingresa una cantidad válida mayor a 0';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    if (!product?.id) {
      showToast('Primero escanea o selecciona un producto', 'error');
      navigation.navigate('ScanProduct');
      return;
    }
    setLoading(true);
    showLoader('Registrando movimiento...');

    try {
      await inventoryService.registerMovement({
        product_id: product?.id,
        branch_id: activeBranch?.id,
        type: movType,
        quantity: Number(quantity),
        notes: notes.trim() || null,
        location: aisle || shelf ? { aisle, shelf } : null,
      });

      showToast(`${movType === 'entrada' ? 'Entrada' : 'Salida'} registrada correctamente`, 'success');
      navigation.goBack();
    } catch (err) {
      showToast(err?.message || 'Error al registrar movimiento', 'error');
    } finally {
      setLoading(false);
      hideLoader();
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          {/* Tipo toggle */}
          <View style={styles.typeRow}>
            {Object.entries(TYPE_CONFIG).map(([key, val]) => (
              <TouchableOpacity
                key={key}
                style={[styles.typeBtn, movType === key && { borderColor: val.color, backgroundColor: `${val.color}18` }]}
                onPress={() => setMovType(key)}
              >
                <Ionicons name={val.icon} size={22} color={movType === key ? val.color : COLORS.textMuted} />
                <Text style={[styles.typeBtnLabel, movType === key && { color: val.color }]}>
                  {key.charAt(0).toUpperCase() + key.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Producto */}
          {product && (
            <View style={styles.productCard}>
              <Ionicons name="cube-outline" size={24} color={COLORS.primary} />
              <View style={styles.productInfo}>
                <Text style={styles.productName}>{product.name}</Text>
                {product.sku && <Text style={styles.productSku}>{product.sku}</Text>}
                <Text style={styles.currentStock}>Stock actual: <Text style={{ color: COLORS.primary, fontWeight: '700' }}>{product.stock ?? '—'}</Text></Text>
              </View>
            </View>
          )}

          {/* Cantidad */}
          <AppInput
            label="Cantidad *"
            value={quantity}
            onChangeText={(t) => {
              setQuantity(t);
              if (errors.quantity) setErrors((p) => ({ ...p, quantity: null }));
            }}
            placeholder="0"
            keyboardType="numeric"
            error={errors.quantity}
            leftIcon={<Ionicons name="layers-outline" size={20} color={COLORS.textMuted} />}
          />

          {/* Ubicación */}
          <Text style={styles.groupLabel}>Ubicación (opcional)</Text>
          <View style={styles.locationRow}>
            <View style={{ flex: 1 }}>
              <AppInput
                label="Pasillo"
                value={aisle}
                onChangeText={setAisle}
                placeholder="A1"
                autoCapitalize="characters"
              />
            </View>
            <View style={{ width: SIZES.sm }} />
            <View style={{ flex: 1 }}>
              <AppInput
                label="Anaquel"
                value={shelf}
                onChangeText={setShelf}
                placeholder="01"
              />
            </View>
          </View>

          {/* Notas */}
          <AppInput
            label="Notas (opcional)"
            value={notes}
            onChangeText={setNotes}
            placeholder="Descripción del movimiento..."
            leftIcon={<Ionicons name="document-text-outline" size={20} color={COLORS.textMuted} />}
          />

          <AppButton
            title={cfg.label}
            onPress={handleSubmit}
            loading={loading}
            icon={<Ionicons name={cfg.icon} size={20} color="#fff" />}
            style={{ marginTop: SIZES.sm }}
          />
          <AppButton
            title="Cancelar"
            onPress={() => navigation.goBack()}
            variant="outline"
            style={{ marginTop: SIZES.sm }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: SIZES.lg, paddingBottom: SIZES.xxl },
  typeRow: { flexDirection: 'row', gap: SIZES.sm, marginBottom: SIZES.lg },
  typeBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: SIZES.xs, paddingVertical: SIZES.md,
    borderRadius: SIZES.radiusMd, borderWidth: 2, borderColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  typeBtnLabel: { color: COLORS.textMuted, fontWeight: '700', fontSize: SIZES.fontSm },
  productCard: {
    flexDirection: 'row', alignItems: 'center', gap: SIZES.md,
    backgroundColor: COLORS.card, borderRadius: SIZES.radiusMd,
    padding: SIZES.md, borderWidth: 1, borderColor: COLORS.border,
    marginBottom: SIZES.lg, ...SHADOWS.card,
  },
  productInfo: { flex: 1 },
  productName: { color: COLORS.textPrimary, fontWeight: '700', fontSize: SIZES.fontMd },
  productSku: { color: COLORS.textMuted, fontSize: SIZES.fontXs, marginTop: 2 },
  currentStock: { color: COLORS.textSecondary, fontSize: SIZES.fontSm, marginTop: 4 },
  groupLabel: { color: COLORS.textMuted, fontSize: SIZES.fontXs, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: SIZES.xs },
  locationRow: { flexDirection: 'row' },
});

export default RegisterMovementScreen;
