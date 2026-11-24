// src/screens/ProductDetailScreen.js
import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { inventoryService } from '../services/inventoryService';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import AppButton from '../components/AppButton';
import { COLORS, SIZES, SHADOWS } from '../constants/theme';

const ROW = ({ label, value, highlight }) => (
  <View style={styles.row}>
    <Text style={styles.rowLabel}>{label}</Text>
    <Text style={[styles.rowValue, highlight && { color: COLORS.primary, fontWeight: '700' }]}>{value ?? '—'}</Text>
  </View>
);

const ProductDetailScreen = ({ route, navigation }) => {
  const { product: initialProduct } = route.params || {};
  const { activeBranch } = useAuth();
  const { showToast } = useApp();

  const [product, setProduct] = useState(initialProduct || null);
  const [loading, setLoading] = useState(!initialProduct);

  useEffect(() => {
    if (!initialProduct && route.params?.productId) {
      loadProduct(route.params.productId);
    }
  }, []);

  const loadProduct = async (id) => {
    try {
      const res = await inventoryService.getProductById(id, activeBranch?.id);
      setProduct(res.data);
    } catch {
      showToast('Error al cargar producto', 'error');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const stockColor =
    !product ? COLORS.textMuted
    : product.stock <= product.min_stock ? COLORS.danger
    : product.stock <= product.min_stock * 1.5 ? COLORS.warning
    : COLORS.success;

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator color={COLORS.primary} size="large" />
        </View>
      </SafeAreaView>
    );
  }

  if (!product) return null;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Stock hero */}
        <View style={styles.hero}>
          <View style={styles.productIconWrap}>
            <Ionicons name="cube-outline" size={42} color={COLORS.primary} />
          </View>
          <Text style={styles.productName}>{product.name}</Text>
          {product.sku && <Text style={styles.productSku}>SKU: {product.sku}</Text>}
          {product.barcode && (
            <View style={styles.barcodeTag}>
              <Ionicons name="barcode-outline" size={14} color={COLORS.textMuted} />
              <Text style={styles.barcodeText}>{product.barcode}</Text>
            </View>
          )}
          {/* Stock badge */}
          <View style={[styles.stockBadge, { backgroundColor: `${stockColor}22`, borderColor: `${stockColor}44` }]}>
            <Text style={[styles.stockNum, { color: stockColor }]}>{product.stock ?? 0}</Text>
            <Text style={[styles.stockLabel, { color: stockColor }]}>unidades</Text>
          </View>
        </View>

        {/* Info card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Información del producto</Text>
          <ROW label="Categoría" value={product.category} />
          <ROW label="Stock mínimo" value={product.min_stock} />
          <ROW label="Ubicación" value={product.location_text || (product.location ? `Pasillo ${product.location.aisle} · Anaquel ${product.location.shelf}` : null)} highlight />
          <ROW label="Unidad" value={product.unit} />
          {product.description && <ROW label="Descripción" value={product.description} />}
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <AppButton
            title="Registrar Entrada"
            onPress={() => navigation.navigate('RegisterMovement', { product, type: 'entrada' })}
            icon={<Ionicons name="arrow-down-circle-outline" size={20} color="#fff" />}
          />
          <AppButton
            title="Registrar Salida"
            onPress={() => navigation.navigate('RegisterMovement', { product, type: 'salida' })}
            variant="danger"
            icon={<Ionicons name="arrow-up-circle-outline" size={20} color="#fff" />}
            style={{ marginTop: SIZES.sm }}
          />
          <AppButton
            title="Ver historial"
            onPress={() => navigation.navigate('History', { productId: product.id })}
            variant="outline"
            style={{ marginTop: SIZES.sm }}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  hero: {
    alignItems: 'center',
    paddingHorizontal: SIZES.lg,
    paddingTop: SIZES.lg,
    paddingBottom: SIZES.xl,
  },
  productIconWrap: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: `${COLORS.primary}22`,
    justifyContent: 'center', alignItems: 'center',
    marginBottom: SIZES.md,
  },
  productName: { fontSize: SIZES.fontXl, fontWeight: '800', color: COLORS.textPrimary, textAlign: 'center' },
  productSku: { color: COLORS.textMuted, fontSize: SIZES.fontSm, marginTop: 4 },
  barcodeTag: {
    flexDirection: 'row', alignItems: 'center', gap: SIZES.xs,
    backgroundColor: COLORS.surface, paddingVertical: 4, paddingHorizontal: SIZES.sm,
    borderRadius: SIZES.radiusFull, marginTop: SIZES.sm,
    borderWidth: 1, borderColor: COLORS.border,
  },
  barcodeText: { color: COLORS.textMuted, fontSize: SIZES.fontXs, fontFamily: 'monospace' },
  stockBadge: {
    marginTop: SIZES.lg, paddingVertical: SIZES.md, paddingHorizontal: SIZES.xl,
    borderRadius: SIZES.radiusXl, borderWidth: 1, alignItems: 'center',
  },
  stockNum: { fontSize: 48, fontWeight: '900', lineHeight: 52 },
  stockLabel: { fontSize: SIZES.fontSm, fontWeight: '600', marginTop: 2 },
  card: {
    backgroundColor: COLORS.card, marginHorizontal: SIZES.lg,
    borderRadius: SIZES.radiusLg, padding: SIZES.md,
    borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.card,
  },
  cardTitle: { fontSize: SIZES.fontMd, fontWeight: '700', color: COLORS.textPrimary, marginBottom: SIZES.md },
  row: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: SIZES.sm, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  rowLabel: { color: COLORS.textMuted, fontSize: SIZES.fontSm },
  rowValue: { color: COLORS.textPrimary, fontSize: SIZES.fontSm, maxWidth: '55%', textAlign: 'right' },
  actions: { padding: SIZES.lg, paddingBottom: SIZES.xl },
});

export default ProductDetailScreen;
